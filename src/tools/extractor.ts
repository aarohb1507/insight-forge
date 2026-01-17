import { z } from 'zod';
import { BaseTool } from './toolRegistry';
import { logger } from '../utils/logger';
import { getLLMClient } from '../llm/client';
import { SYSTEM_PROMPTS, TASK_PROMPTS } from '../llm/prompts';

/**
 * Extractor Tool - Extracts structured data from text using LLM
 */

const ExtractorInputSchema = z.object({
  content: z.string(),
  fields: z.array(z.string()),
  format: z.enum(['json', 'table']).default('json'),
});

const ExtractorOutputSchema = z.object({
  extracted: z.record(z.any()),
  confidence: z.record(z.number()).optional(),
  format: z.enum(['json', 'table']),
});

type ExtractorInput = z.infer<typeof ExtractorInputSchema>;
type ExtractorOutput = z.infer<typeof ExtractorOutputSchema>;

export class ExtractorTool extends BaseTool<ExtractorInput, ExtractorOutput> {
  name = 'extractor';
  description = 'Extracts structured data from text content';
  inputSchema = ExtractorInputSchema;
  outputSchema = ExtractorOutputSchema;

  async run(input: ExtractorInput, context?: Record<string, any>): Promise<ExtractorOutput> {
    const validatedInput = this.validateInput(input);
    logger.tool(this.name, `Extracting fields from content`, {
      contentLength: validatedInput.content.length,
      fieldCount: validatedInput.fields.length,
    });

    const llmClient = getLLMClient();

    try {
      // Generate extraction prompt
      const prompt = TASK_PROMPTS.EXTRACT_METRICS(validatedInput.content, validatedInput.fields);

      const response = await llmClient.simpleComplete(
        prompt,
        SYSTEM_PROMPTS.EXTRACTOR,
        {
          temperature: 0.3, // Lower temperature for more deterministic extraction
          maxTokens: 1500,
        }
      );

      // Parse JSON response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('Failed to parse JSON from LLM response');
      }

      const parsed = JSON.parse(jsonMatch[0]);

      // Separate confidence scores if present
      const extracted: Record<string, any> = {};
      const confidence: Record<string, number> = {};

      for (const field of validatedInput.fields) {
        if (field in parsed) {
          if (typeof parsed[field] === 'object' && 'value' in parsed[field]) {
            extracted[field] = parsed[field].value;
            confidence[field] = parsed[field].confidence || 1.0;
          } else {
            extracted[field] = parsed[field];
            confidence[field] = 1.0;
          }
        } else {
          extracted[field] = null;
          confidence[field] = 0.0;
        }
      }

      const output: ExtractorOutput = {
        extracted,
        confidence,
        format: validatedInput.format,
      };

      logger.tool(this.name, `Successfully extracted fields`, {
        extractedCount: Object.keys(extracted).filter((k) => extracted[k] !== null).length,
        totalFields: validatedInput.fields.length,
      });

      return this.validateOutput(output);
    } catch (error) {
      throw new Error(
        `Failed to extract data: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }
}
