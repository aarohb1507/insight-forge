import { z } from 'zod';
import { BaseTool } from './toolRegistry';
import { logger } from '../utils/logger';
import { getLLMClient } from '../llm/client';
import { SYSTEM_PROMPTS, TASK_PROMPTS } from '../llm/prompts';

/**
 * Summarizer Tool - Summarizes content using LLM
 */

const SummarizerInputSchema = z.object({
  content: z.string(),
  sections: z.array(z.string()).optional(),
  maxLength: z.number().optional(),
  style: z.enum(['concise', 'detailed', 'technical']).default('concise'),
});

const SummarizerOutputSchema = z.object({
  summary: z.string(),
  sections: z.record(z.string()).optional(),
  metadata: z
    .object({
      originalLength: z.number(),
      summaryLength: z.number(),
      compressionRatio: z.number(),
    })
    .optional(),
});

type SummarizerInput = z.infer<typeof SummarizerInputSchema>;
type SummarizerOutput = z.infer<typeof SummarizerOutputSchema>;

export class SummarizerTool extends BaseTool<SummarizerInput, SummarizerOutput> {
  name = 'summarizer';
  description = 'Summarizes text content using LLM';
  inputSchema = SummarizerInputSchema;
  outputSchema = SummarizerOutputSchema;

  async run(input: SummarizerInput, context?: Record<string, any>): Promise<SummarizerOutput> {
    const validatedInput = this.validateInput(input);
    logger.tool(this.name, `Summarizing content`, {
      contentLength: validatedInput.content.length,
      sections: validatedInput.sections?.length || 0,
    });

    const llmClient = getLLMClient();

    try {
      // Generate summary
      const prompt = TASK_PROMPTS.SUMMARIZE_WEBSITE(
        validatedInput.content,
        validatedInput.sections
      );

      const response = await llmClient.simpleComplete(
        prompt,
        SYSTEM_PROMPTS.SUMMARIZER,
        {
          temperature: 0.5,
          maxTokens: validatedInput.maxLength || 2000,
        }
      );

      const summary = response.trim();

      // Parse sections if requested
      let sections: Record<string, string> | undefined;
      if (validatedInput.sections && validatedInput.sections.length > 0) {
        sections = this.parseSectionsFromSummary(summary, validatedInput.sections);
      }

      const output: SummarizerOutput = {
        summary,
        sections,
        metadata: {
          originalLength: validatedInput.content.length,
          summaryLength: summary.length,
          compressionRatio: validatedInput.content.length / summary.length,
        },
      };

      logger.tool(this.name, `Successfully created summary`, {
        summaryLength: summary.length,
        compressionRatio: output.metadata?.compressionRatio.toFixed(2),
      });

      return this.validateOutput(output);
    } catch (error) {
      throw new Error(
        `Failed to summarize content: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  private parseSectionsFromSummary(
    summary: string,
    requestedSections: string[]
  ): Record<string, string> {
    const sections: Record<string, string> = {};

    // Simple parsing - look for markdown headers
    const lines = summary.split('\n');
    let currentSection: string | null = null;
    let currentContent: string[] = [];

    for (const line of lines) {
      const headerMatch = line.match(/^#+\s+(.+)$/);
      if (headerMatch) {
        // Save previous section
        if (currentSection && currentContent.length > 0) {
          sections[currentSection] = currentContent.join('\n').trim();
        }

        // Start new section
        currentSection = headerMatch[1].toLowerCase().trim();
        currentContent = [];
      } else if (currentSection) {
        currentContent.push(line);
      }
    }

    // Save last section
    if (currentSection && currentContent.length > 0) {
      sections[currentSection] = currentContent.join('\n').trim();
    }

    return sections;
  }
}
