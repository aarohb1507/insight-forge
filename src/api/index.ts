import Fastify from 'fastify';
import cors from '@fastify/cors';
import { config } from 'dotenv';
import { runWorkflow } from './runWorkflow';
import { getWorkflowStatus } from './workflowStatus';
import { initRedis } from '../storage/redis';
import { initPostgres, initSchema } from '../storage/postgres';
import { initFileStorage } from '../storage/fileStorage';
import { initializeTools } from '../tools/toolRegistry';
import { logger } from '../utils/logger';

// Load environment variables
config();

/**
 * Initialize Fastify server
 */
const server = Fastify({
  logger: false, // Use our custom logger
  requestTimeout: 300000, // 5 minutes
});

/**
 * Setup CORS
 */
server.register(cors, {
  origin: true,
});

/**
 * Health check endpoint
 */
server.get('/health', async (request, reply) => {
  return { status: 'ok', timestamp: new Date().toISOString() };
});

/**
 * Workflow endpoints
 */
server.post('/workflow/run', runWorkflow);
server.get('/workflow/status/:workflowId', getWorkflowStatus);

/**
 * Available workflows endpoint
 */
server.get('/workflows', async (request, reply) => {
  const { WorkflowFactory } = await import('../workflows/workflowFactory');
  return {
    workflows: WorkflowFactory.getAvailableTypes(),
  };
});

/**
 * Error handler
 */
server.setErrorHandler((error, request, reply) => {
  logger.error('Server error', {
    error: error.message,
    url: request.url,
    method: request.method,
  });

  reply.status(500).send({
    error: 'Internal server error',
    message: error.message,
  });
});

/**
 * Initialize services and start server
 */
const start = async () => {
  try {
    // Initialize storage
    logger.info('Initializing storage services...');
    initRedis();
    initPostgres();
    await initSchema();
    initFileStorage();

    // Initialize tools
    logger.info('Initializing tools...');
    await initializeTools();

    // Start server
    const port = parseInt(process.env.PORT || '3000');
    const host = process.env.HOST || '0.0.0.0';

    await server.listen({ port, host });
    logger.info(`🚀 InsightForge server running at http://${host}:${port}`);
    logger.info(`📊 Health check: http://${host}:${port}/health`);
  } catch (error) {
    logger.error('Failed to start server', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    process.exit(1);
  }
};

/**
 * Graceful shutdown
 */
const shutdown = async (signal: string) => {
  logger.info(`${signal} received, shutting down gracefully...`);

  try {
    await server.close();
    const { closeRedis } = await import('../storage/redis');
    const { closePostgres } = await import('../storage/postgres');

    await closeRedis();
    await closePostgres();

    logger.info('Server shut down successfully');
    process.exit(0);
  } catch (error) {
    logger.error('Error during shutdown', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    process.exit(1);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

// Start the server
start();

export { server };
