import { logger } from '../utils/logger';
import { MaxRetriesExceededError, RetryableError } from '../utils/errors';

/**
 * Retry policy configuration and execution
 */

export interface RetryConfig {
  maxRetries: number;
  baseDelay: number; // milliseconds
  maxDelay: number; // milliseconds
  backoffMultiplier: number;
  retryableErrors: string[];
}

export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: parseInt(process.env.MAX_RETRIES || '3'),
  baseDelay: parseInt(process.env.RETRY_DELAY_MS || '1000'),
  maxDelay: 30000,
  backoffMultiplier: 2,
  retryableErrors: [
    'ECONNREFUSED',
    'ETIMEDOUT',
    'ENOTFOUND',
    'RATE_LIMIT',
    'SERVICE_UNAVAILABLE',
    'RETRYABLE_ERROR',
  ],
};

/**
 * Determine if an error is retryable
 */
export const isRetryableError = (error: Error, config: RetryConfig = DEFAULT_RETRY_CONFIG): boolean => {
  if (error instanceof RetryableError) {
    return true;
  }

  const errorMessage = error.message.toUpperCase();
  const errorName = error.name.toUpperCase();

  return config.retryableErrors.some(
    (retryableError) =>
      errorMessage.includes(retryableError) || errorName.includes(retryableError)
  );
};

/**
 * Calculate delay with exponential backoff
 */
export const calculateDelay = (
  attemptNumber: number,
  config: RetryConfig = DEFAULT_RETRY_CONFIG
): number => {
  const delay = config.baseDelay * Math.pow(config.backoffMultiplier, attemptNumber - 1);
  return Math.min(delay, config.maxDelay);
};

/**
 * Sleep utility
 */
const sleep = (ms: number): Promise<void> => {
  return new Promise((resolve) => setTimeout(resolve, ms));
};

/**
 * Execute a function with retry logic
 */
export async function executeWithRetry<T>(
  fn: () => Promise<T>,
  context: string,
  config: RetryConfig = DEFAULT_RETRY_CONFIG
): Promise<T> {
  let lastError: Error | null = null;
  let attempt = 0;

  while (attempt < config.maxRetries) {
    attempt++;

    try {
      logger.debug(`${context} - Attempt ${attempt}/${config.maxRetries}`);
      const result = await fn();
      
      if (attempt > 1) {
        logger.info(`${context} - Succeeded on attempt ${attempt}`);
      }
      
      return result;
    } catch (error) {
      lastError = error as Error;
      
      if (!isRetryableError(lastError, config)) {
        logger.error(`${context} - Non-retryable error`, { error: lastError.message });
        throw lastError;
      }

      if (attempt >= config.maxRetries) {
        break;
      }

      const delay = calculateDelay(attempt, config);
      logger.warn(
        `${context} - Attempt ${attempt} failed, retrying in ${delay}ms`,
        { error: lastError.message }
      );
      
      await sleep(delay);
    }
  }

  throw new MaxRetriesExceededError(
    `${context} failed after ${config.maxRetries} attempts: ${lastError?.message}`,
    config.maxRetries
  );
}
