import { randomUUID } from 'crypto';
import { WorkflowState, WorkflowStep, WebsiteReportInput } from '../utils/schema';
import { structureValidator } from '../validators/structureValidator';
import { contentValidator } from '../validators/contentValidator';
import { logger } from '../utils/logger';

/**
 * Website to Report Workflow
 * Fetches a website, summarizes it, structures sections, validates, and outputs
 */

export const createWebsiteReportWorkflow = (input: WebsiteReportInput): WorkflowState => {
  const workflowId = randomUUID();
  logger.info(`Creating website report workflow: ${workflowId}`, { url: input.url });

  const steps: WorkflowStep[] = [
    {
      id: `${workflowId}-step-1`,
      name: 'fetch-website',
      tool: 'web-fetcher',
      status: 'pending',
      input: {
        url: input.url,
        cleanHtml: true,
        convertToMarkdown: true,
      },
      retryCount: 0,
    },
    {
      id: `${workflowId}-step-2`,
      name: 'summarize-content',
      tool: 'summarizer',
      status: 'pending',
      input: {
        content: '{{fetch-website.content}}', // Will be replaced with actual content
        sections: input.sections || ['overview', 'key-points', 'details'],
        style: 'detailed',
      },
      retryCount: 0,
    },
    {
      id: `${workflowId}-step-3`,
      name: 'format-report',
      tool: 'formatter',
      status: 'pending',
      input: {
        content: '{{summarize-content.summary}}',
        format: input.format || 'markdown',
        metadata: {
          title: '{{fetch-website.title}}',
          date: new Date().toISOString().split('T')[0],
        },
      },
      retryCount: 0,
    },
  ];

  // Prepare step inputs from context
  const prepareStepInputs = (steps: WorkflowStep[], context: any): WorkflowStep[] => {
    return steps.map((step) => {
      const processedInput = JSON.parse(
        JSON.stringify(step.input).replace(
          /\{\{([^}]+)\}\}/g,
          (match, path) => {
            const value = path.split('.').reduce((obj: any, key: string) => obj?.[key], context);
            return JSON.stringify(value);
          }
        )
      );
      return { ...step, input: processedInput };
    });
  };

  const workflow: WorkflowState = {
    workflowId,
    type: 'website-report',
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
 * Validate website report output
 */
export const validateWebsiteReport = (report: any): boolean => {
  const structureResult = structureValidator.validate(report.content || report, [
    {
      type: 'format',
      format: 'markdown',
    },
  ]);

  const contentResult = contentValidator.validate(report.content || report, [
    {
      type: 'wordCount',
      minWordCount: 100,
    },
    {
      type: 'notEmpty',
    },
  ]);

  const isValid = structureResult.valid && contentResult.valid;

  if (!isValid) {
    logger.warn('Website report validation failed', {
      structureErrors: structureResult.errors,
      contentErrors: contentResult.errors,
    });
  }

  return isValid;
};
