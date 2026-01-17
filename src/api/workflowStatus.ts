import { FastifyRequest, FastifyReply } from 'fastify';
import { getWorkflowState } from '../storage/redis';
import { getWorkflow } from '../storage/postgres';
import { logger } from '../utils/logger';

/**
 * Get workflow status
 * GET /workflow/status/:workflowId
 */

interface StatusParams {
  workflowId: string;
}

export const getWorkflowStatus = async (
  request: FastifyRequest<{ Params: StatusParams }>,
  reply: FastifyReply
) => {
  const { workflowId } = request.params;

  try {
    // Try to get from Redis first (current state)
    let workflow = await getWorkflowState(workflowId);

    // If not in Redis, try PostgreSQL (completed workflows)
    if (!workflow) {
      workflow = await getWorkflow(workflowId);
    }

    if (!workflow) {
      return reply.status(404).send({
        error: 'Workflow not found',
        workflowId,
      });
    }

    // Return workflow status
    return reply.status(200).send({
      workflowId: workflow.workflowId,
      type: workflow.type,
      status: workflow.status,
      currentStep: workflow.currentStepIndex,
      totalSteps: workflow.steps?.length || 0,
      result: workflow.result,
      error: workflow.error,
      createdAt: workflow.createdAt,
      updatedAt: workflow.updatedAt,
      completedAt: workflow.completedAt,
      steps: workflow.steps?.map((step: any) => ({
        name: step.name,
        tool: step.tool,
        status: step.status,
        error: step.error,
      })),
    });
  } catch (error) {
    logger.error('Error fetching workflow status', {
      error: error instanceof Error ? error.message : 'Unknown error',
      workflowId,
    });

    return reply.status(500).send({
      error: 'Failed to fetch workflow status',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
