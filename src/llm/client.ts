import OpenAI from 'openai';
import { logger } from '../utils/logger';
import { LLMError } from '../utils/errors';

/**
 * LLM Client - Unified interface for multiple LLM providers
 */

export type LLMProvider = 'openai' | 'groq';

export interface LLMConfig {
  provider: LLMProvider;
  model: string;
  apiKey: string;
  baseURL?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMResponse {
  content: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

class LLMClient {
  private clients: Map<LLMProvider, OpenAI> = new Map();
  private defaultProvider: LLMProvider;
  private fallbackProvider?: LLMProvider;

  constructor() {
    this.defaultProvider = (process.env.PRIMARY_LLM_PROVIDER as LLMProvider) || 'groq';
    this.fallbackProvider = (process.env.FALLBACK_LLM_PROVIDER as LLMProvider) || 'openai';

    this.initializeProviders();
  }

  private initializeProviders(): void {
    // Initialize Groq
    if (process.env.GROQ_API_KEY) {
      this.clients.set(
        'groq',
        new OpenAI({
          apiKey: process.env.GROQ_API_KEY,
          baseURL: 'https://api.groq.com/openai/v1',
        })
      );
      logger.info('Groq LLM client initialized');
    }

    // Initialize OpenAI
    if (process.env.OPENAI_API_KEY) {
      this.clients.set(
        'openai',
        new OpenAI({
          apiKey: process.env.OPENAI_API_KEY,
        })
      );
      logger.info('OpenAI LLM client initialized');
    }

    if (this.clients.size === 0) {
      logger.warn('No LLM providers configured');
    }
  }

  private getClient(provider: LLMProvider): OpenAI {
    const client = this.clients.get(provider);
    if (!client) {
      throw new LLMError(`LLM provider not configured: ${provider}`, provider);
    }
    return client;
  }

  private getModelForProvider(provider: LLMProvider): string {
    if (provider === 'groq') {
      return process.env.PRIMARY_MODEL || 'llama3-70b-8192';
    } else if (provider === 'openai') {
      return process.env.FALLBACK_MODEL || 'gpt-3.5-turbo';
    }
    return 'gpt-3.5-turbo';
  }

  /**
   * Generate completion with automatic fallback
   */
  async complete(
    messages: LLMMessage[],
    options?: {
      provider?: LLMProvider;
      model?: string;
      temperature?: number;
      maxTokens?: number;
      stream?: boolean;
    }
  ): Promise<LLMResponse> {
    const provider = options?.provider || this.defaultProvider;
    const model = options?.model || this.getModelForProvider(provider);
    const temperature = options?.temperature ?? 0.7;
    const maxTokens = options?.maxTokens || 2000;

    try {
      logger.debug(`LLM request to ${provider}/${model}`, {
        messageCount: messages.length,
        temperature,
        maxTokens,
      });

      const client = this.getClient(provider);
      const response = await client.chat.completions.create({
        model,
        messages: messages as any,
        temperature,
        max_tokens: maxTokens,
      });

      const content = response.choices[0]?.message?.content || '';
      const usage = response.usage
        ? {
            promptTokens: response.usage.prompt_tokens,
            completionTokens: response.usage.completion_tokens,
            totalTokens: response.usage.total_tokens,
          }
        : undefined;

      logger.debug(`LLM response from ${provider}/${model}`, {
        contentLength: content.length,
        usage,
      });

      return { content, usage };
    } catch (error) {
      logger.error(`LLM request failed for ${provider}/${model}`, {
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      // Try fallback provider
      if (this.fallbackProvider && provider !== this.fallbackProvider) {
        logger.info(`Trying fallback provider: ${this.fallbackProvider}`);
        return this.complete(messages, {
          ...options,
          provider: this.fallbackProvider,
          model: this.getModelForProvider(this.fallbackProvider),
        });
      }

      throw new LLMError(
        `LLM completion failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        provider,
        error instanceof Error ? error : undefined
      );
    }
  }

  /**
   * Simple completion with just a prompt
   */
  async simpleComplete(
    prompt: string,
    systemPrompt?: string,
    options?: {
      provider?: LLMProvider;
      temperature?: number;
      maxTokens?: number;
    }
  ): Promise<string> {
    const messages: LLMMessage[] = [];

    if (systemPrompt) {
      messages.push({ role: 'system', content: systemPrompt });
    }

    messages.push({ role: 'user', content: prompt });

    const response = await this.complete(messages, options);
    return response.content;
  }
}

// Singleton instance
let llmClient: LLMClient | null = null;

export const getLLMClient = (): LLMClient => {
  if (!llmClient) {
    llmClient = new LLMClient();
  }
  return llmClient;
};

export { LLMClient };
