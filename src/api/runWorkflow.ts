import { FastifyRequest, FastifyReply } from 'fastify';
import { WorkflowType } from '../utils/schema';
import { WorkflowFactory } from '../workflows/workflowFactory';
import { createStateMachine } from '../state-machine/machine';
import { logger } from '../utils/logger';

/**
 * Run a workflow
 * POST /workflow/run
 */

interface RunWorkflowBody {
  type: WorkflowType;
  input: any;
  async?: boolean;
}

export const runWorkflow = async (
  request: FastifyRequest<{ Body: RunWorkflowBody }>,
  reply: FastifyReply
) => {
  const { type, input, async: isAsync } = request.body;

  try {
    // Validate workflow type
    if (!WorkflowFactory.isSupported(type)) {
      return reply.status(400).send({
        error: 'Invalid workflow type',
        availableTypes: WorkflowFactory.getAvailableTypes(),
      });
    }

    // Create workflow
    const workflow = WorkflowFactory.create(type, input);
    logger.workflow(workflow.workflowId, `Workflow created: ${type}`);

    // Create state machine
    const stateMachine = createStateMachine(workflow);

    if (isAsync) {
      // Execute asynchronously
      stateMachine.execute().catch((error) => {
        logger.error(`Async workflow ${workflow.workflowId} failed`, {
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      });

      return reply.status(202).send({
        workflowId: workflow.workflowId,
        status: 'pending',
        message: 'Workflow started asynchronously',
      });
    } else {
      // Execute synchronously
      const result = await stateMachine.execute();

      return reply.status(200).send({
        workflowId: result.workflowId,
        type: result.type,
        status: result.status,
        result: result.result,
        createdAt: result.createdAt,
        completedAt: result.completedAt,
      });
    }
  } catch (error) {
    logger.error('Workflow execution error', {
      error: error instanceof Error ? error.message : 'Unknown error',
      type,
    });

    return reply.status(500).send({
      error: 'Workflow execution failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
