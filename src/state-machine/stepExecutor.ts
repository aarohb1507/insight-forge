import { WorkflowStep, WorkflowState } from '../utils/schema';
import { logger } from '../utils/logger';
import { ToolExecutionError, WorkflowError } from '../utils/errors';
import { executeWithRetry, DEFAULT_RETRY_CONFIG } from './retryPolicy';
import { transitionStep, updateStepInState } from './transitions';
import { getToolRegistry } from '../tools/toolRegistry';
import { saveWorkflowStep } from '../storage/postgres';

/**
 * Step executor - executes individual workflow steps
 */

export interface StepExecutionResult {
  success: boolean;
  output?: any;
  error?: string;
}

/**
 * Execute a single workflow step
 */
export const executeStep = async (
  state: WorkflowState,
  step: WorkflowStep
): Promise<StepExecutionResult> => {
  const toolRegistry = getToolRegistry();

  logger.workflow(state.workflowId, `Executing step: ${step.name} (${step.tool})`);

  // Transition to running
  let updatedStep = transitionStep(step, 'running');
  state = updateStepInState(state, step.id, updatedStep);

  try {
    // Get the tool
    const tool = toolRegistry.getTool(step.tool);
    if (!tool) {
      throw new ToolExecutionError(`Tool not found: ${step.tool}`, step.tool);
    }

    // Execute with retry
    const output = await executeWithRetry(
      async () => {
        logger.tool(step.tool, 'Running tool', { input: step.input });
        return await tool.run(step.input, state.context);
      },
      `Step ${step.name}`,
      DEFAULT_RETRY_CONFIG
    );

    // Transition to completed
    updatedStep = transitionStep(updatedStep, 'completed');
    updatedStep.output = output;

    // Save step to database
    await saveWorkflowStep(state.workflowId, {
      ...updatedStep,
      index: state.steps.findIndex((s) => s.id === step.id),
    });

    logger.workflow(state.workflowId, `Step completed: ${step.name}`);

    return {
      success: true,
      output,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Step ${step.name} failed`, { error: errorMessage });

    // Increment retry count
    updatedStep.retryCount = (updatedStep.retryCount || 0) + 1;

    // Check if we should retry
    if (updatedStep.retryCount < DEFAULT_RETRY_CONFIG.maxRetries) {
      logger.workflow(
        state.workflowId,
        `Step ${step.name} will be retried (attempt ${updatedStep.retryCount})`
      );
      // Keep status as running for retry
    } else {
      // Mark as failed
      updatedStep = transitionStep(updatedStep, 'failed', errorMessage);
      
      // Save failed step
      await saveWorkflowStep(state.workflowId, {
        ...updatedStep,
        index: state.steps.findIndex((s) => s.id === step.id),
      });
    }

    return {
      success: false,
      error: errorMessage,
    };
  }
};

/**
 * Validate step input against tool schema
 */
export const validateStepInput = (step: WorkflowStep): boolean => {
  const toolRegistry = getToolRegistry();
  const tool = toolRegistry.getTool(step.tool);

  if (!tool) {
    throw new ToolExecutionError(`Tool not found: ${step.tool}`, step.tool);
  }

  try {
    tool.validateInput(step.input);
    return true;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown validation error';
    throw new WorkflowError(
      `Step input validation failed: ${errorMessage}`,
      '',
      step.name
    );
  }
};

/**
 * Prepare step context from previous outputs
 */
export const prepareStepContext = (state: WorkflowState, stepIndex: number): any => {
  const context = { ...state.context };

  // Add outputs from previous steps to context
  for (let i = 0; i < stepIndex; i++) {
    const prevStep = state.steps[i];
    if (prevStep.output) {
      context[`step_${i}_output`] = prevStep.output;
      context[prevStep.name] = prevStep.output;
    }
  }

  return context;
};
