import { z } from 'zod';

/**
 * Base schemas for workflow system
 */

export const WorkflowTypeSchema = z.enum([
  'website-report',
  'document-metrics',
  'rag-qa',
  'research-report',
  'text-improve',
]);

export type WorkflowType = z.infer<typeof WorkflowTypeSchema>;

export const WorkflowStatusSchema = z.enum([
  'pending',
  'running',
  'completed',
  'failed',
  'cancelled',
]);

export type WorkflowStatus = z.infer<typeof WorkflowStatusSchema>;

export const StepStatusSchema = z.enum(['pending', 'running', 'completed', 'failed', 'skipped']);

export type StepStatus = z.infer<typeof StepStatusSchema>;

/**
 * Workflow Step Schema
 */
export const WorkflowStepSchema = z.object({
  id: z.string(),
  name: z.string(),
  tool: z.string(),
  status: StepStatusSchema,
  input: z.record(z.any()),
  output: z.record(z.any()).optional(),
  error: z.string().optional(),
  retryCount: z.number().default(0),
  startedAt: z.date().optional(),
  completedAt: z.date().optional(),
});

export type WorkflowStep = z.infer<typeof WorkflowStepSchema>;

/**
 * Workflow State Schema
 */
export const WorkflowStateSchema = z.object({
  workflowId: z.string(),
  type: WorkflowTypeSchema,
  status: WorkflowStatusSchema,
  currentStepIndex: z.number().default(0),
  steps: z.array(WorkflowStepSchema),
  context: z.record(z.any()).default({}),
  result: z.record(z.any()).optional(),
  error: z.string().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
  completedAt: z.date().optional(),
});

export type WorkflowState = z.infer<typeof WorkflowStateSchema>;

/**
 * Tool Input/Output Schemas
 */
export const ToolInputSchema = z.record(z.any());
export const ToolOutputSchema = z.record(z.any());

/**
 * Validation Result Schema
 */
export const ValidationResultSchema = z.object({
  valid: z.boolean(),
  errors: z.array(z.string()).default([]),
  warnings: z.array(z.string()).default([]),
});

export type ValidationResult = z.infer<typeof ValidationResultSchema>;

/**
 * Website Report Input Schema
 */
export const WebsiteReportInputSchema = z.object({
  url: z.string().url(),
  sections: z.array(z.string()).optional(),
  format: z.enum(['markdown', 'pdf']).default('markdown'),
});

export type WebsiteReportInput = z.infer<typeof WebsiteReportInputSchema>;

/**
 * Document Metrics Input Schema
 */
export const DocumentMetricsInputSchema = z.object({
  filePath: z.string(),
  requiredFields: z.array(z.string()),
  format: z.enum(['json', 'table']).default('json'),
});

export type DocumentMetricsInput = z.infer<typeof DocumentMetricsInputSchema>;

/**
 * RAG QA Input Schema
 */
export const RAGQAInputSchema = z.object({
  question: z.string(),
  knowledgeFiles: z.array(z.string()).optional(),
  maxSources: z.number().default(5),
});

export type RAGQAInput = z.infer<typeof RAGQAInputSchema>;

/**
 * Research Report Input Schema
 */
export const ResearchReportInputSchema = z.object({
  topic: z.string(),
  sections: z
    .array(z.string())
    .default(['overview', 'trends', 'competitors', 'opportunities']),
  format: z.enum(['markdown', 'pdf']).default('pdf'),
});

export type ResearchReportInput = z.infer<typeof ResearchReportInputSchema>;

/**
 * Text Improve Input Schema
 */
export const TextImproveInputSchema = z.object({
  text: z.string(),
  improvements: z
    .array(z.enum(['grammar', 'clarity', 'formatting', 'structure']))
    .default(['grammar', 'clarity']),
});

export type TextImproveInput = z.infer<typeof TextImproveInputSchema>;
