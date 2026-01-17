import { randomUUID } from 'crypto';
import { WorkflowState, WorkflowStatus, WorkflowType } from '../utils/schema';
import { logger } from '../utils/logger';
import { WorkflowError } from '../utils/errors';
import {
  getCurrentStep,
  getNextStepIndex,
  isWorkflowComplete,
  hasWorkflowFailed,
  updateStepInState,
  transitionStep,
} from './transitions';
import { executeStep, prepareStepContext } from './stepExecutor';
import { saveWorkflowState } from '../storage/redis';
import { saveWorkflow } from '../storage/postgres';

/**
 * State machine orchestrator - manages workflow execution
 */

export class StateMachine {
  private state: WorkflowState;

  constructor(state: WorkflowState) {
    this.state = state;
  }

  /**
   * Get current workflow state
   */
  getState(): WorkflowState {
    return this.state;
  }

  /**
   * Update workflow status
   */
  private updateWorkflowStatus(status: WorkflowStatus, error?: string): void {
    this.state.status = status;
    this.state.updatedAt = new Date();

    if (status === 'completed' || status === 'failed' || status === 'cancelled') {
      this.state.completedAt = new Date();
    }

    if (error) {
      this.state.error = error;
    }
  }

  /**
   * Save current state to storage
   */
  private async saveState(): Promise<void> {
    await saveWorkflowState(this.state.workflowId, this.state);
    await saveWorkflow(this.state);
  }

  /**
   * Execute the workflow
   */
  async execute(): Promise<WorkflowState> {
    logger.workflow(this.state.workflowId, `Starting workflow execution: ${this.state.type}`);

    this.updateWorkflowStatus('running');
    await this.saveState();

    try {
      while (!isWorkflowComplete(this.state)) {
        const currentStep = getCurrentStep(this.state);

        if (!currentStep) {
          break;
        }

        // Check if workflow has failed
        if (hasWorkflowFailed(this.state)) {
          throw new WorkflowError(
            'Workflow failed due to step failure',
            this.state.workflowId,
            currentStep.name
          );
        }

        // Prepare context for step
        this.state.context = prepareStepContext(this.state, this.state.currentStepIndex);

        // Execute step
        const result = await executeStep(this.state, currentStep);

        // Update step in state
        if (result.success) {
          this.state = updateStepInState(this.state, currentStep.id, {
            status: 'completed',
            output: result.output,
            completedAt: new Date(),
          });

          // Move to next step
          const nextIndex = getNextStepIndex(this.state);
          if (nextIndex !== null) {
            this.state.currentStepIndex = nextIndex;
          }
        } else {
          // Handle failure
          const step = this.state.steps.find((s) => s.id === currentStep.id);
          if (step && step.retryCount >= 3) {
            this.state = updateStepInState(this.state, currentStep.id, {
              status: 'failed',
              error: result.error,
              completedAt: new Date(),
            });
          }
          // If not max retries, the step will be retried in next iteration
        }

        // Save state after each step
        await this.saveState();
      }

      // Check final status
      if (hasWorkflowFailed(this.state)) {
        this.updateWorkflowStatus('failed', 'One or more steps failed');
      } else {
        this.updateWorkflowStatus('completed');
        
        // Compile final result from step outputs
        const finalResult: any = {};
        this.state.steps.forEach((step) => {
          if (step.output) {
            finalResult[step.name] = step.output;
          }
        });
        this.state.result = finalResult;
      }

      await this.saveState();
      logger.workflow(this.state.workflowId, `Workflow execution completed: ${this.state.status}`);

      return this.state;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error(`Workflow ${this.state.workflowId} failed`, { error: errorMessage });

      this.updateWorkflowStatus('failed', errorMessage);
      await this.saveState();

      throw error;
    }
  }

  /**
   * Cancel the workflow
   */
  async cancel(): Promise<void> {
    logger.workflow(this.state.workflowId, 'Cancelling workflow');
    this.updateWorkflowStatus('cancelled');
    await this.saveState();
  }

  /**
   * Resume a paused or failed workflow
   */
  async resume(): Promise<WorkflowState> {
    if (this.state.status !== 'failed' && this.state.status !== 'pending') {
      throw new WorkflowError(
        'Can only resume failed or pending workflows',
        this.state.workflowId
      );
    }

    logger.workflow(this.state.workflowId, 'Resuming workflow');
    return await this.execute();
  }
}

/**
 * Create a new state machine instance
 */
export const createStateMachine = (state: WorkflowState): StateMachine => {
  return new StateMachine(state);
};
