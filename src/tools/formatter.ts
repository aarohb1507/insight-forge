import { z } from 'zod';
import PDFDocument from 'pdfkit';
import { createWriteStream } from 'fs';
import { BaseTool } from './toolRegistry';
import { logger } from '../utils/logger';

/**
 * Formatter Tool - Formats content to various output formats
 */

const FormatterInputSchema = z.object({
  content: z.string(),
  format: z.enum(['markdown', 'pdf', 'json', 'html']),
  outputPath: z.string().optional(),
  metadata: z
    .object({
      title: z.string().optional(),
      author: z.string().optional(),
      date: z.string().optional(),
    })
    .optional(),
});

const FormatterOutputSchema = z.object({
  format: z.enum(['markdown', 'pdf', 'json', 'html']),
  content: z.string().optional(),
  filePath: z.string().optional(),
  metadata: z.record(z.any()).optional(),
});

type FormatterInput = z.infer<typeof FormatterInputSchema>;
type FormatterOutput = z.infer<typeof FormatterOutputSchema>;

export class FormatterTool extends BaseTool<FormatterInput, FormatterOutput> {
  name = 'formatter';
  description = 'Formats content to various output formats (Markdown, PDF, JSON, HTML)';
  inputSchema = FormatterInputSchema;
  outputSchema = FormatterOutputSchema;

  async run(input: FormatterInput, context?: Record<string, any>): Promise<FormatterOutput> {
    const validatedInput = this.validateInput(input);
    logger.tool(this.name, `Formatting content to ${validatedInput.format}`);

    try {
      switch (validatedInput.format) {
        case 'markdown':
          return this.formatMarkdown(validatedInput);
        case 'pdf':
          return await this.formatPDF(validatedInput);
        case 'json':
          return this.formatJSON(validatedInput);
        case 'html':
          return this.formatHTML(validatedInput);
        default:
          throw new Error(`Unsupported format: ${validatedInput.format}`);
      }
    } catch (error) {
      throw new Error(
        `Failed to format content: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  private formatMarkdown(input: FormatterInput): FormatterOutput {
    let markdown = '';

    if (input.metadata?.title) {
      markdown += `# ${input.metadata.title}\n\n`;
    }

    if (input.metadata?.author || input.metadata?.date) {
      markdown += `_`;
      if (input.metadata.author) markdown += `By ${input.metadata.author}`;
      if (input.metadata.author && input.metadata.date) markdown += ` | `;
      if (input.metadata.date) markdown += input.metadata.date;
      markdown += `_\n\n---\n\n`;
    }

    markdown += input.content;

    return {
      format: 'markdown',
      content: markdown,
      filePath: input.outputPath,
    };
  }

  private async formatPDF(input: FormatterInput): Promise<FormatterOutput> {
    return new Promise((resolve, reject) => {
      const outputPath = input.outputPath || `./tmp/output-${Date.now()}.pdf`;
      const doc = new PDFDocument();
      const stream = createWriteStream(outputPath);

      stream.on('finish', () => {
        logger.tool(this.name, `PDF created: ${outputPath}`);
        resolve({
          format: 'pdf',
          filePath: outputPath,
          metadata: input.metadata,
        });
      });

      stream.on('error', reject);

      doc.pipe(stream);

      // Add metadata
      if (input.metadata?.title) {
        doc.fontSize(20).text(input.metadata.title, { align: 'center' });
        doc.moveDown();
      }

      if (input.metadata?.author || input.metadata?.date) {
        doc.fontSize(12);
        if (input.metadata.author) doc.text(`Author: ${input.metadata.author}`);
        if (input.metadata.date) doc.text(`Date: ${input.metadata.date}`);
        doc.moveDown();
      }

      // Add content
      doc.fontSize(11).text(input.content, {
        align: 'left',
        lineGap: 5,
      });

      doc.end();
    });
  }

  private formatJSON(input: FormatterInput): FormatterOutput {
    const jsonContent = {
      metadata: input.metadata,
      content: input.content,
      generatedAt: new Date().toISOString(),
    };

    return {
      format: 'json',
      content: JSON.stringify(jsonContent, null, 2),
      filePath: input.outputPath,
    };
  }

  private formatHTML(input: FormatterInput): FormatterOutput {
    let html = '<!DOCTYPE html>\n<html>\n<head>\n';
    html += '<meta charset="UTF-8">\n';

    if (input.metadata?.title) {
      html += `<title>${input.metadata.title}</title>\n`;
    }

    html += '<style>\n';
    html += 'body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }\n';
    html += 'h1 { color: #333; }\n';
    html += '.metadata { color: #666; font-style: italic; margin-bottom: 20px; }\n';
    html += '</style>\n';
    html += '</head>\n<body>\n';

    if (input.metadata?.title) {
      html += `<h1>${input.metadata.title}</h1>\n`;
    }

    if (input.metadata?.author || input.metadata?.date) {
      html += '<div class="metadata">\n';
      if (input.metadata.author) html += `<p>By ${input.metadata.author}</p>\n`;
      if (input.metadata.date) html += `<p>${input.metadata.date}</p>\n`;
      html += '</div>\n';
    }

    // Convert markdown-style content to basic HTML
    const contentHtml = input.content
      .replace(/^# (.+)$/gm, '<h1>$1</h1>')
      .replace(/^## (.+)$/gm, '<h2>$1</h2>')
      .replace(/^### (.+)$/gm, '<h3>$1</h3>')
      .replace(/\n\n/g, '</p>\n<p>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>');

    html += `<div class="content">\n<p>${contentHtml}</p>\n</div>\n`;
    html += '</body>\n</html>';

    return {
      format: 'html',
      content: html,
      filePath: input.outputPath,
    };
  }
}
