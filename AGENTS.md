# AGENTS.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Build & Run Commands

- **Dev server (hot reload):** `npm run dev` — runs `tsx watch src/api/index.ts`, server at http://localhost:3000
- **Build:** `npm run build` — TypeScript compilation via `tsc`, output to `dist/`
- **Start (production):** `npm run start` — runs `node dist/api/index.js`
- **Lint:** `npm run lint` — ESLint on `src/**/*.ts`
- **Format:** `npm run format` — Prettier on `src/**/*.ts`
- **Test:** `npm test` — Jest (no jest.config file exists yet; ts-jest is installed as a dev dependency)
- **Run a single test:** `npx jest path/to/file.test.ts`
- **Infrastructure:** `docker-compose up -d postgres redis` — starts PostgreSQL 15 and Redis 7 locally

## Required Services

The server requires both Redis and PostgreSQL running before startup. The `start()` function in `src/api/index.ts` initializes Redis, Postgres (with auto-schema migration), file storage, and the tool registry in that order.

## Environment Setup

Copy `.env.example` to `.env`. Key variables:
- `GROQ_API_KEY` (primary LLM provider) and optionally `OPENAI_API_KEY` (fallback)
- `PRIMARY_LLM_PROVIDER` defaults to `groq`, `FALLBACK_LLM_PROVIDER` defaults to `openai`
- Redis/Postgres connection details default to localhost with standard ports

## Architecture

InsightForge is a **deterministic state-machine orchestrator** that uses LLMs as one tool among many to transform unstructured inputs into validated, structured reports.

### Request Flow

1. **API** (`src/api/`) — Fastify server receives `POST /workflow/run` with a `type` and `input`
2. **WorkflowFactory** (`src/workflows/workflowFactory.ts`) — static factory that maps the workflow `type` string to a creator function, returning a `WorkflowState` with a pre-defined list of `WorkflowStep[]`
3. **StateMachine** (`src/state-machine/machine.ts`) — iterates through steps sequentially, calling `executeStep` for each. Persists state to both Redis (for fast lookup) and Postgres (for history) after every step.
4. **StepExecutor** (`src/state-machine/stepExecutor.ts`) — resolves the tool from `ToolRegistry`, runs it with retry logic, and feeds previous step outputs into the next step's context via `prepareStepContext`
5. **Tools** (`src/tools/`) — each tool extends `BaseTool<TInput, TOutput>` with Zod schemas for input/output validation. Tools are registered in `initializeTools()` in `toolRegistry.ts`.
6. **Validators** (`src/validators/`) — post-hoc validation of outputs (structure, content, rules, citations)
7. **Response** — final result is compiled from all step outputs and returned to caller

### Key Design Patterns

- **Singleton pattern** for infrastructure clients: `getToolRegistry()`, `getLLMClient()`, `getRedisClient()`, `getPool()` all lazily create and cache a single instance.
- **Zod everywhere**: all workflow inputs, tool inputs/outputs, and core types (`WorkflowState`, `WorkflowStep`, `ValidationResult`) are defined as Zod schemas in `src/utils/schema.ts`, with inferred TypeScript types.
- **Step inter-communication**: workflow definitions use `{{step-name.field}}` template syntax in step inputs. The `prepareStepContext` function in `stepExecutor.ts` populates context from prior step outputs using both `step_N_output` and `stepName` keys.
- **LLM fallback chain**: `LLMClient` in `src/llm/client.ts` uses the OpenAI SDK for both Groq (via custom baseURL) and OpenAI, with automatic fallback from primary to fallback provider on failure.
- **Retry with exponential backoff**: `executeWithRetry` in `src/state-machine/retryPolicy.ts` retries on network/rate-limit errors. Max retries default to 3 (configurable via `MAX_RETRIES` env var).
- **Error hierarchy**: custom error classes in `src/utils/errors.ts` — `InsightForgeError` base, with `ValidationError`, `ToolExecutionError`, `WorkflowError`, `StorageError`, `LLMError`, `RetryableError`, `MaxRetriesExceededError`.

### Implementing a New Workflow

1. Create `src/workflows/yourWorkflow.ts` exporting a `createYourWorkflow(input)` function that returns a `WorkflowState` with steps referencing registered tool names
2. Add the workflow type to `WorkflowTypeSchema` in `src/utils/schema.ts` and add an input schema
3. Add a case to `WorkflowFactory.create()` in `src/workflows/workflowFactory.ts`

### Implementing a New Tool

1. Create `src/tools/yourTool.ts` extending `BaseTool` with Zod input/output schemas
2. Register it in `initializeTools()` in `src/tools/toolRegistry.ts`
3. Reference it by `name` in workflow step definitions

### Unimplemented Features

`rag-qa` and `research-report` workflows are listed in `WorkflowFactory.getAvailableTypes()` but throw "not yet implemented" errors. The `rag_embeddings` Postgres table and ChromaDB dependency exist in anticipation of the RAG workflow.

## Code Style

- TypeScript strict mode with `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`
- Prettier: single quotes, trailing commas (es5), 100 char print width, 2-space indent
- ESLint: `@typescript-eslint/no-explicit-any` is a warning (not error); `no-console` is off
- Unused function parameters prefixed with `_` are allowed
