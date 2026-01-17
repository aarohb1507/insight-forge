/**
 * Custom error classes for InsightForge
 */

export class InsightForgeError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500
  ) {
    super(message);
    this.name = 'InsightForgeError';
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends InsightForgeError {
  constructor(message: string, public validationErrors: string[] = []) {
    super(message, 'VALIDATION_ERROR', 400);
    this.name = 'ValidationError';
  }
}

export class ToolExecutionError extends InsightForgeError {
  constructor(message: string, public toolName: string, public originalError?: Error) {
    super(message, 'TOOL_EXECUTION_ERROR', 500);
    this.name = 'ToolExecutionError';
  }
}

export class WorkflowError extends InsightForgeError {
  constructor(message: string, public workflowId: string, public step?: string) {
    super(message, 'WORKFLOW_ERROR', 500);
    this.name = 'WorkflowError';
  }
}

export class StorageError extends InsightForgeError {
  constructor(message: string, public operation: string) {
    super(message, 'STORAGE_ERROR', 500);
    this.name = 'StorageError';
  }
}

export class LLMError extends InsightForgeError {
  constructor(message: string, public provider: string, public originalError?: Error) {
    super(message, 'LLM_ERROR', 500);
    this.name = 'LLMError';
  }
}

export class RetryableError extends InsightForgeError {
  constructor(message: string, public retryAfter?: number) {
    super(message, 'RETRYABLE_ERROR', 503);
    this.name = 'RetryableError';
  }
}

export class MaxRetriesExceededError extends InsightForgeError {
  constructor(message: string, public attempts: number) {
    super(message, 'MAX_RETRIES_EXCEEDED', 500);
    this.name = 'MaxRetriesExceededError';
  }
}
