import { WorkflowStep, WorkflowState, StepStatus } from '../utils/schema';
import { logger } from '../utils/logger';

/**
 * State transitions for the workflow state machine
 */

export type TransitionCondition = (state: WorkflowState, step: WorkflowStep) => boolean;

export interface Transition {
  from: StepStatus;
  to: StepStatus;
  condition?: TransitionCondition;
}

/**
 * Valid state transitions
 */
export const STEP_TRANSITIONS: Transition[] = [
  { from: 'pending', to: 'running' },
  { from: 'running', to: 'completed' },
  { from: 'running', to: 'failed' },
  { from: 'failed', to: 'running' }, // Allow retry
  { from: 'running', to: 'skipped' },
];

/**
 * Check if a transition is valid
 */
export const isValidTransition = (from: StepStatus, to: StepStatus): boolean => {
  return STEP_TRANSITIONS.some((t) => t.from === from && t.to === to);
};

/**
 * Transition a step to a new status
 */
export const transitionStep = (
  step: WorkflowStep,
  newStatus: StepStatus,
  error?: string
): WorkflowStep => {
  if (!isValidTransition(step.status, newStatus)) {
    logger.warn(`Invalid transition: ${step.status} -> ${newStatus} for step ${step.id}`);
  }

  const updatedStep: WorkflowStep = {
    ...step,
    status: newStatus,
  };

  switch (newStatus) {
    case 'running':
      updatedStep.startedAt = new Date();
      break;
    case 'completed':
    case 'failed':
    case 'skipped':
      updatedStep.completedAt = new Date();
      if (error) {
        updatedStep.error = error;
      }
      break;
  }

  return updatedStep;
};

/**
 * Determine next step index
 */
export const getNextStepIndex = (state: WorkflowState): number | null => {
  const currentIndex = state.currentStepIndex;
  
  // Check if there are more steps
  if (currentIndex + 1 >= state.steps.length) {
    return null; // No more steps
  }

  return currentIndex + 1;
};

/**
 * Check if workflow is complete
 */
export const isWorkflowComplete = (state: WorkflowState): boolean => {
  const allStepsProcessed = state.steps.every(
    (step) => step.status === 'completed' || step.status === 'skipped' || step.status === 'failed'
  );

  return allStepsProcessed;
};

/**
 * Check if workflow has failed
 */
export const hasWorkflowFailed = (state: WorkflowState): boolean => {
  // Workflow fails if any step fails and can't be retried
  return state.steps.some((step) => step.status === 'failed' && step.retryCount >= 3);
};

/**
 * Get current active step
 */
export const getCurrentStep = (state: WorkflowState): WorkflowStep | null => {
  if (state.currentStepIndex >= state.steps.length) {
    return null;
  }
  return state.steps[state.currentStepIndex];
};

/**
 * Update step in state
 */
export const updateStepInState = (
  state: WorkflowState,
  stepId: string,
  updates: Partial<WorkflowStep>
): WorkflowState => {
  return {
    ...state,
    steps: state.steps.map((step) =>
      step.id === stepId ? { ...step, ...updates } : step
    ),
    updatedAt: new Date(),
  };
};
