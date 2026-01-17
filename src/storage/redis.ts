import Redis from 'ioredis';
import { logger } from '../utils/logger';
import { StorageError } from '../utils/errors';

/**
 * Redis client for storing workflow state and context
 */

let redisClient: Redis | null = null;

export const initRedis = (): Redis => {
  if (redisClient) return redisClient;

  try {
    redisClient = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      password: process.env.REDIS_PASSWORD || undefined,
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      maxRetriesPerRequest: 3,
    });

    redisClient.on('connect', () => {
      logger.info('Redis connected successfully');
    });

    redisClient.on('error', (err) => {
      logger.error('Redis connection error', { error: err.message });
    });

    return redisClient;
  } catch (error) {
    throw new StorageError(
      `Failed to initialize Redis: ${error instanceof Error ? error.message : 'Unknown error'}`,
      'init'
    );
  }
};

export const getRedisClient = (): Redis => {
  if (!redisClient) {
    return initRedis();
  }
  return redisClient;
};

export const closeRedis = async (): Promise<void> => {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
    logger.info('Redis connection closed');
  }
};

/**
 * Helper functions for workflow state management
 */

const WORKFLOW_PREFIX = 'workflow:';
const WORKFLOW_TTL = 60 * 60 * 24 * 7; // 7 days

export const saveWorkflowState = async (workflowId: string, state: any): Promise<void> => {
  const client = getRedisClient();
  const key = `${WORKFLOW_PREFIX}${workflowId}`;

  try {
    await client.setex(key, WORKFLOW_TTL, JSON.stringify(state));
    logger.debug(`Workflow state saved: ${workflowId}`);
  } catch (error) {
    throw new StorageError(
      `Failed to save workflow state: ${error instanceof Error ? error.message : 'Unknown error'}`,
      'save'
    );
  }
};

export const getWorkflowState = async (workflowId: string): Promise<any | null> => {
  const client = getRedisClient();
  const key = `${WORKFLOW_PREFIX}${workflowId}`;

  try {
    const data = await client.get(key);
    if (!data) return null;
    return JSON.parse(data);
  } catch (error) {
    throw new StorageError(
      `Failed to get workflow state: ${error instanceof Error ? error.message : 'Unknown error'}`,
      'get'
    );
  }
};

export const deleteWorkflowState = async (workflowId: string): Promise<void> => {
  const client = getRedisClient();
  const key = `${WORKFLOW_PREFIX}${workflowId}`;

  try {
    await client.del(key);
    logger.debug(`Workflow state deleted: ${workflowId}`);
  } catch (error) {
    throw new StorageError(
      `Failed to delete workflow state: ${error instanceof Error ? error.message : 'Unknown error'}`,
      'delete'
    );
  }
};

export const saveContext = async (
  workflowId: string,
  key: string,
  value: any
): Promise<void> => {
  const client = getRedisClient();
  const contextKey = `${WORKFLOW_PREFIX}${workflowId}:context:${key}`;

  try {
    await client.setex(contextKey, WORKFLOW_TTL, JSON.stringify(value));
  } catch (error) {
    throw new StorageError(
      `Failed to save context: ${error instanceof Error ? error.message : 'Unknown error'}`,
      'save-context'
    );
  }
};

export const getContext = async (workflowId: string, key: string): Promise<any | null> => {
  const client = getRedisClient();
  const contextKey = `${WORKFLOW_PREFIX}${workflowId}:context:${key}`;

  try {
    const data = await client.get(contextKey);
    if (!data) return null;
    return JSON.parse(data);
  } catch (error) {
    throw new StorageError(
      `Failed to get context: ${error instanceof Error ? error.message : 'Unknown error'}`,
      'get-context'
    );
  }
};
