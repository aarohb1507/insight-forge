import { z } from 'zod';
import { logger } from '../utils/logger';
import { ToolExecutionError } from '../utils/errors';

/**
 * Base Tool interface and registry
 */

export interface Tool<TInput = any, TOutput = any> {
  name: string;
  description: string;
  inputSchema: z.ZodSchema<TInput>;
  outputSchema: z.ZodSchema<TOutput>;
  
  /**
   * Validate input against schema
   */
  validateInput(input: unknown): TInput;
  
  /**
   * Validate output against schema
   */
  validateOutput(output: unknown): TOutput;
  
  /**
   * Execute the tool
   */
  run(input: TInput, context?: Record<string, any>): Promise<TOutput>;
}

/**
 * Abstract base class for tools
 */
export abstract class BaseTool<TInput = any, TOutput = any> implements Tool<TInput, TOutput> {
  abstract name: string;
  abstract description: string;
  abstract inputSchema: z.ZodSchema<TInput>;
  abstract outputSchema: z.ZodSchema<TOutput>;

  validateInput(input: unknown): TInput {
    try {
      return this.inputSchema.parse(input);
    } catch (error) {
      throw new ToolExecutionError(
        `Input validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        this.name,
        error instanceof Error ? error : undefined
      );
    }
  }

  validateOutput(output: unknown): TOutput {
    try {
      return this.outputSchema.parse(output);
    } catch (error) {
      logger.warn(`Output validation failed for tool ${this.name}`, {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      // Don't throw - just log warning
      return output as TOutput;
    }
  }

  abstract run(input: TInput, context?: Record<string, any>): Promise<TOutput>;
}

/**
 * Tool Registry - manages available tools
 */
class ToolRegistry {
  private tools: Map<string, Tool> = new Map();

  register(tool: Tool): void {
    if (this.tools.has(tool.name)) {
      logger.warn(`Tool ${tool.name} is being re-registered`);
    }
    this.tools.set(tool.name, tool);
    logger.debug(`Tool registered: ${tool.name}`);
  }

  getTool(name: string): Tool | undefined {
    return this.tools.get(name);
  }

  getAllTools(): Tool[] {
    return Array.from(this.tools.values());
  }

  listTools(): string[] {
    return Array.from(this.tools.keys());
  }

  hasTool(name: string): boolean {
    return this.tools.has(name);
  }
}

// Singleton instance
let toolRegistry: ToolRegistry | null = null;

export const getToolRegistry = (): ToolRegistry => {
  if (!toolRegistry) {
    toolRegistry = new ToolRegistry();
  }
  return toolRegistry;
};

/**
 * Initialize and register all tools
 */
export const initializeTools = async (): Promise<void> => {
  const registry = getToolRegistry();

  // Import and register all tools
  const { WebFetcherTool } = await import('./webFetcher');
  const { DocParserTool } = await import('./docParser');
  const { SummarizerTool } = await import('./summarizer');
  const { ExtractorTool } = await import('./extractor');
  const { FormatterTool } = await import('./formatter');

  registry.register(new WebFetcherTool());
  registry.register(new DocParserTool());
  registry.register(new SummarizerTool());
  registry.register(new ExtractorTool());
  registry.register(new FormatterTool());

  logger.info(`Initialized ${registry.listTools().length} tools`);
};
