import { Pool, PoolClient } from 'pg';
import { logger } from '../utils/logger';
import { StorageError } from '../utils/errors';

/**
 * PostgreSQL client for persistent storage
 */

let pool: Pool | null = null;

export const initPostgres = (): Pool => {
  if (pool) return pool;

  try {
    pool = new Pool({
      host: process.env.POSTGRES_HOST || 'localhost',
      port: parseInt(process.env.POSTGRES_PORT || '5432'),
      database: process.env.POSTGRES_DB || 'insightforge',
      user: process.env.POSTGRES_USER || 'postgres',
      password: process.env.POSTGRES_PASSWORD || '',
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    pool.on('connect', () => {
      logger.info('PostgreSQL connected successfully');
    });

    pool.on('error', (err) => {
      logger.error('PostgreSQL connection error', { error: err.message });
    });

    return pool;
  } catch (error) {
    throw new StorageError(
      `Failed to initialize PostgreSQL: ${error instanceof Error ? error.message : 'Unknown error'}`,
      'init'
    );
  }
};

export const getPool = (): Pool => {
  if (!pool) {
    return initPostgres();
  }
  return pool;
};

export const closePostgres = async (): Promise<void> => {
  if (pool) {
    await pool.end();
    pool = null;
    logger.info('PostgreSQL connection closed');
  }
};

/**
 * Initialize database schema
 */
export const initSchema = async (): Promise<void> => {
  const client = await getPool().connect();

  try {
    await client.query('BEGIN');

    // Workflows table
    await client.query(`
      CREATE TABLE IF NOT EXISTS workflows (
        id VARCHAR(255) PRIMARY KEY,
        type VARCHAR(50) NOT NULL,
        status VARCHAR(50) NOT NULL,
        input JSONB NOT NULL,
        result JSONB,
        error TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
        completed_at TIMESTAMP
      )
    `);

    // Workflow steps table
    await client.query(`
      CREATE TABLE IF NOT EXISTS workflow_steps (
        id SERIAL PRIMARY KEY,
        workflow_id VARCHAR(255) REFERENCES workflows(id) ON DELETE CASCADE,
        step_index INTEGER NOT NULL,
        name VARCHAR(255) NOT NULL,
        tool VARCHAR(100) NOT NULL,
        status VARCHAR(50) NOT NULL,
        input JSONB NOT NULL,
        output JSONB,
        error TEXT,
        retry_count INTEGER DEFAULT 0,
        started_at TIMESTAMP,
        completed_at TIMESTAMP,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      )
    `);

    // Create indexes
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_workflows_status ON workflows(status);
      CREATE INDEX IF NOT EXISTS idx_workflows_type ON workflows(type);
      CREATE INDEX IF NOT EXISTS idx_workflows_created_at ON workflows(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_workflow_steps_workflow_id ON workflow_steps(workflow_id);
    `);

    // RAG embeddings table (optional - if using pgvector)
    await client.query(`
      CREATE TABLE IF NOT EXISTS rag_embeddings (
        id SERIAL PRIMARY KEY,
        workflow_id VARCHAR(255),
        document_name VARCHAR(500),
        chunk_text TEXT NOT NULL,
        chunk_index INTEGER,
        metadata JSONB,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      )
    `);

    await client.query('COMMIT');
    logger.info('Database schema initialized successfully');
  } catch (error) {
    await client.query('ROLLBACK');
    throw new StorageError(
      `Failed to initialize schema: ${error instanceof Error ? error.message : 'Unknown error'}`,
      'init-schema'
    );
  } finally {
    client.release();
  }
};

/**
 * Workflow persistence functions
 */

export const saveWorkflow = async (workflow: any): Promise<void> => {
  const client = await getPool().connect();

  try {
    await client.query(
      `INSERT INTO workflows (id, type, status, input, result, error, created_at, updated_at, completed_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (id) DO UPDATE SET
         status = $3,
         result = $5,
         error = $6,
         updated_at = $8,
         completed_at = $9`,
      [
        workflow.workflowId,
        workflow.type,
        workflow.status,
        JSON.stringify(workflow.input || {}),
        workflow.result ? JSON.stringify(workflow.result) : null,
        workflow.error || null,
        workflow.createdAt,
        workflow.updatedAt,
        workflow.completedAt || null,
      ]
    );
  } catch (error) {
    throw new StorageError(
      `Failed to save workflow: ${error instanceof Error ? error.message : 'Unknown error'}`,
      'save-workflow'
    );
  } finally {
    client.release();
  }
};

export const getWorkflow = async (workflowId: string): Promise<any | null> => {
  const client = await getPool().connect();

  try {
    const result = await client.query('SELECT * FROM workflows WHERE id = $1', [workflowId]);
    if (result.rows.length === 0) return null;

    const row = result.rows[0];
    return {
      workflowId: row.id,
      type: row.type,
      status: row.status,
      input: row.input,
      result: row.result,
      error: row.error,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      completedAt: row.completed_at,
    };
  } catch (error) {
    throw new StorageError(
      `Failed to get workflow: ${error instanceof Error ? error.message : 'Unknown error'}`,
      'get-workflow'
    );
  } finally {
    client.release();
  }
};

export const saveWorkflowStep = async (workflowId: string, step: any): Promise<void> => {
  const client = await getPool().connect();

  try {
    await client.query(
      `INSERT INTO workflow_steps 
       (workflow_id, step_index, name, tool, status, input, output, error, retry_count, started_at, completed_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        workflowId,
        step.index,
        step.name,
        step.tool,
        step.status,
        JSON.stringify(step.input),
        step.output ? JSON.stringify(step.output) : null,
        step.error || null,
        step.retryCount || 0,
        step.startedAt || null,
        step.completedAt || null,
      ]
    );
  } catch (error) {
    throw new StorageError(
      `Failed to save workflow step: ${error instanceof Error ? error.message : 'Unknown error'}`,
      'save-step'
    );
  } finally {
    client.release();
  }
};
