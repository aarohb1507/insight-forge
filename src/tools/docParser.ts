import { z } from 'zod';
import { readFileSync } from 'fs';
import * as pdfParse from 'pdf-parse';
import * as mammoth from 'mammoth';
import { BaseTool } from './toolRegistry';
import { logger } from '../utils/logger';

/**
 * Document Parser Tool - Parses PDFs, DOCs, and text files
 */

const DocParserInputSchema = z.object({
  filePath: z.string(),
  fileType: z.enum(['pdf', 'doc', 'docx', 'txt']).optional(),
});

const DocParserOutputSchema = z.object({
  filePath: z.string(),
  fileType: z.string(),
  content: z.string(),
  metadata: z
    .object({
      pages: z.number().optional(),
      wordCount: z.number(),
      charCount: z.number(),
    })
    .optional(),
});

type DocParserInput = z.infer<typeof DocParserInputSchema>;
type DocParserOutput = z.infer<typeof DocParserOutputSchema>;

export class DocParserTool extends BaseTool<DocParserInput, DocParserOutput> {
  name = 'doc-parser';
  description = 'Parses documents (PDF, DOC, DOCX, TXT) and extracts text content';
  inputSchema = DocParserInputSchema;
  outputSchema = DocParserOutputSchema;

  async run(input: DocParserInput): Promise<DocParserOutput> {
    const validatedInput = this.validateInput(input);
    logger.tool(this.name, `Parsing document: ${validatedInput.filePath}`);

    try {
      const buffer = readFileSync(validatedInput.filePath);
      const fileType = validatedInput.fileType || this.detectFileType(validatedInput.filePath);

      let content: string;
      let pages: number | undefined;

      switch (fileType) {
        case 'pdf':
          const pdfData = await pdfParse(buffer);
          content = pdfData.text;
          pages = pdfData.numpages;
          break;

        case 'doc':
        case 'docx':
          const docResult = await mammoth.extractRawText({ buffer });
          content = docResult.value;
          break;

        case 'txt':
          content = buffer.toString('utf-8');
          break;

        default:
          throw new Error(`Unsupported file type: ${fileType}`);
      }

      const wordCount = content.split(/\s+/).filter((w) => w.length > 0).length;
      const charCount = content.length;

      const output: DocParserOutput = {
        filePath: validatedInput.filePath,
        fileType,
        content,
        metadata: {
          pages,
          wordCount,
          charCount,
        },
      };

      logger.tool(this.name, `Successfully parsed document`, {
        fileType,
        wordCount,
        pages,
      });

      return this.validateOutput(output);
    } catch (error) {
      throw new Error(
        `Failed to parse document: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  private detectFileType(filePath: string): string {
    const extension = filePath.split('.').pop()?.toLowerCase();
    if (['pdf', 'doc', 'docx', 'txt'].includes(extension || '')) {
      return extension!;
    }
    throw new Error(`Cannot detect file type from: ${filePath}`);
  }
}
