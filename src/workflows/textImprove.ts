import { randomUUID } from 'crypto';
import { WorkflowState, WorkflowStep, TextImproveInput } from '../utils/schema';
import { contentValidator } from '../validators/contentValidator';
import { logger } from '../utils/logger';

/**
 * Text Improvement Workflow
 * Takes raw text, improves grammar/clarity/structure, validates, outputs
 */

export const createTextImproveWorkflow = (input: TextImproveInput): WorkflowState => {
  const workflowId = randomUUID();
  logger.info(`Creating text improvement workflow: ${workflowId}`);

  const steps: WorkflowStep[] = [
    {
      id: `${workflowId}-step-1`,
      name: 'improve-text',
      tool: 'summarizer', // Using summarizer with improvement prompt
      status: 'pending',
      input: {
        content: input.text,
        style: 'detailed',
        maxLength: input.text.length * 1.5, // Allow expansion
      },
      retryCount: 0,
    },
    {
      id: `${workflowId}-step-2`,
      name: 'format-output',
      tool: 'formatter',
      status: 'pending',
      input: {
        content: '{{improve-text.summary}}',
        format: 'markdown',
        metadata: {
          title: 'Improved Text',
          date: new Date().toISOString().split('T')[0],
        },
      },
      retryCount: 0,
    },
  ];

  const workflow: WorkflowState = {
    workflowId,
    type: 'text-improve',
    status: 'pending',
    currentStepIndex: 0,
    steps,
    context: { input },
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  return workflow;
};

/**
 * Validate improved text
 */
export const validateImprovedText = (improvedText: string, originalText: string): boolean => {
  const contentResult = contentValidator.validate(improvedText, [
    {
      type: 'notEmpty',
    },
    {
      type: 'wordCount',
      minWordCount: Math.floor(originalText.split(/\s+/).length * 0.8), // At least 80% of original
    },
  ]);

  const isValid = contentResult.valid;

  if (!isValid) {
    logger.warn('Improved text validation failed', {
      errors: contentResult.errors,
    });
  }

  return isValid;
};
