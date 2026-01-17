import { randomUUID } from 'crypto';
import { WorkflowState, WorkflowStep, DocumentMetricsInput } from '../utils/schema';
import { structureValidator } from '../validators/structureValidator';
import { ruleValidator } from '../validators/ruleValidator';
import { logger } from '../utils/logger';

/**
 * Document to Metrics Workflow
 * Parses document, extracts metrics, validates types, outputs JSON
 */

export const createDocumentMetricsWorkflow = (input: DocumentMetricsInput): WorkflowState => {
  const workflowId = randomUUID();
  logger.info(`Creating document metrics workflow: ${workflowId}`, {
    filePath: input.filePath,
  });

  const steps: WorkflowStep[] = [
    {
      id: `${workflowId}-step-1`,
      name: 'parse-document',
      tool: 'doc-parser',
      status: 'pending',
      input: {
        filePath: input.filePath,
      },
      retryCount: 0,
    },
    {
      id: `${workflowId}-step-2`,
      name: 'extract-metrics',
      tool: 'extractor',
      status: 'pending',
      input: {
        content: '{{parse-document.content}}',
        fields: input.requiredFields,
        format: 'json',
      },
      retryCount: 0,
    },
    {
      id: `${workflowId}-step-3`,
      name: 'format-output',
      tool: 'formatter',
      status: 'pending',
      input: {
        content: '{{extract-metrics.extracted}}',
        format: input.format || 'json',
        metadata: {
          title: 'Document Metrics Report',
          date: new Date().toISOString().split('T')[0],
        },
      },
      retryCount: 0,
    },
  ];

  const workflow: WorkflowState = {
    workflowId,
    type: 'document-metrics',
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
 * Validate document metrics output
 */
export const validateDocumentMetrics = (
  metrics: any,
  requiredFields: string[]
): boolean => {
  const structureResult = structureValidator.validate(metrics, [
    {
      type: 'keys',
      requiredKeys: requiredFields,
    },
  ]);

  const contentResult = ruleValidator.validate(metrics, [
    {
      type: 'custom',
      customValidator: (data) => {
        // Check that at least 50% of fields are non-null
        const nonNullCount = Object.values(data).filter((v) => v !== null).length;
        return nonNullCount >= requiredFields.length * 0.5;
      },
      customMessage: 'Less than 50% of required fields were extracted',
    },
  ]);

  const isValid = structureResult.valid && contentResult.valid;

  if (!isValid) {
    logger.warn('Document metrics validation failed', {
      structureErrors: structureResult.errors,
      ruleErrors: contentResult.errors,
    });
  }

  return isValid;
};
