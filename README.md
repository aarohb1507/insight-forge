# 🔥 InsightForge

> A workflow-driven agentic system that transforms raw websites, documents, text, RAG corpora, and research topics into clean, structured, validated reports through a deterministic state-machine orchestrator using AI as one tool among many.

![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Fastify](https://img.shields.io/badge/Fastify-000000?style=for-the-badge&logo=fastify&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-DC382D?style=for-the-badge&logo=redis&logoColor=white)

## 🎯 What is InsightForge?

InsightForge is **not a generic AI agent**. It's a **deterministic state-machine orchestrator** that uses AI as one tool among many to transform unstructured data into validated, structured outputs.

### Key Differentiators

✅ **Deterministic** - Predictable workflow execution with retry logic  
✅ **Reliable** - Multi-layer validation ensures output quality  
✅ **Multi-step** - Complex workflows broken into manageable steps  
✅ **Validated** - Every output validated against schemas and rules  
✅ **AI-assisted, not AI-dependent** - LLMs are tools, not the architecture  
✅ **Single-tenant PoC** - Production-ready MVP architecture  
✅ **Extendable** - Easy to add new workflows and tools

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Docker & Docker Compose
- Groq API Key (free tier available)
- OpenAI API Key (optional fallback)

### Installation

```bash
# Clone repository
git clone <your-repo-url>
cd insight-forge

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your API keys

# Start services
docker-compose up -d postgres redis

# Run development server
npm run dev
```

Server starts at `http://localhost:3000`

### Your First Workflow

```bash
# Test health
curl http://localhost:3000/health

# Run website summarization workflow
curl -X POST http://localhost:3000/workflow/run \
  -H "Content-Type: application/json" \
  -d '{
    "type": "website-report",
    "input": {
      "url": "https://example.com",
      "format": "markdown",
      "sections": ["overview", "key-points", "details"]
    }
  }'
```

---

## 📋 Core Features & Workflows

### 1. Website → Report

**Transform any website into a structured summary**

```json
{
  "type": "website-report",
  "input": {
    "url": "https://example.com",
    "format": "markdown",
    "sections": ["overview", "key-points"]
  }
}
```

**Pipeline**: Fetch URL → Clean HTML → Summarize → Structure → Validate → Output

### 2. Document → Metrics

**Extract structured data from PDFs, DOCs, TXT**

```json
{
  "type": "document-metrics",
  "input": {
    "filePath": "/path/to/document.pdf",
    "requiredFields": ["revenue", "growth", "region"],
    "format": "json"
  }
}
```

**Pipeline**: Parse Doc → Extract Metrics → Validate Types → Output JSON

### 3. RAG → Answer (TODO)

**Answer questions using knowledge base**

```json
{
  "type": "rag-qa",
  "input": {
    "question": "What is the company's revenue?",
    "knowledgeFiles": ["report.pdf", "financials.doc"],
    "maxSources": 5
  }
}
```

**Pipeline**: Embed Files → Query Vector DB → Retrieve Context → Generate Answer → Cite Sources

### 4. Research Topic → Report (TODO)

**Generate market research reports**

```json
{
  "type": "research-report",
  "input": {
    "topic": "AI market trends 2024",
    "sections": ["overview", "trends", "competitors"],
    "format": "pdf"
  }
}
```

**Pipeline**: Web Search → Extract Key Points → Synthesize → Compile Report → Export PDF

### 5. Text → Improved

**Enhance text quality (grammar, clarity, structure)**

```json
{
  "type": "text-improve",
  "input": {
    "text": "Your raw text here...",
    "improvements": ["grammar", "clarity", "formatting"]
  }
}
```

**Pipeline**: Clean Text → Improve → Validate → Output

---

## 🏗️ Architecture

### High-Level Pipeline

```
User Input
   ↓
Planner (LLM) - Optional
   ↓
State Machine (Orchestrator)
   ↓
Execute Steps (Tools: Web, Parser, LLM, etc.)
   ↓
Validate Output (Multi-layer)
   ↓
Store Results (Redis + Postgres)
   ↓
Format & Return (Markdown/JSON/PDF)
```

### Core Components

#### 1. **State Machine** (`src/state-machine/`)
- Deterministic step execution
- Automatic retry with exponential backoff
- State persistence in Redis
- Transition management

#### 2. **Tools** (`src/tools/`)
- `WebFetcher` - Fetch and clean web content
- `DocParser` - Parse PDFs, DOCs, TXT
- `Summarizer` - LLM-powered summarization
- `Extractor` - Structured data extraction
- `Formatter` - Output formatting (MD, PDF, JSON, HTML)

#### 3. **Validators** (`src/validators/`)
- `StructureValidator` - Schema, sections, keys
- `ContentValidator` - Word count, completeness
- `RuleValidator` - Business rules, ranges, types
- `CitationValidator` - Source references

#### 4. **Storage** (`src/storage/`)
- **Redis** - Workflow state & context
- **PostgreSQL** - Persistence & history
- **FileStorage** - Temporary uploads

#### 5. **LLM Client** (`src/llm/`)
- Multi-provider support (Groq, OpenAI)
- Automatic fallback
- Prompt templates
- Token management

---

## 🗂️ Project Structure

```
insight-forge/
├── src/
│   ├── api/                 # Fastify API server
│   │   ├── index.ts         # Server entry point
│   │   ├── runWorkflow.ts   # POST /workflow/run
│   │   └── workflowStatus.ts # GET /workflow/status/:id
│   │
│   ├── state-machine/       # Workflow orchestrator
│   │   ├── machine.ts       # State machine implementation
│   │   ├── stepExecutor.ts  # Step execution logic
│   │   ├── transitions.ts   # State transitions
│   │   └── retryPolicy.ts   # Retry configuration
│   │
│   ├── workflows/           # Workflow definitions
│   │   ├── websiteReport.ts
│   │   ├── documentMetrics.ts
│   │   ├── textImprove.ts
│   │   └── workflowFactory.ts
│   │
│   ├── tools/               # Tool implementations
│   │   ├── toolRegistry.ts  # Tool registration
│   │   ├── webFetcher.ts
│   │   ├── docParser.ts
│   │   ├── summarizer.ts
│   │   ├── extractor.ts
│   │   └── formatter.ts
│   │
│   ├── validators/          # Validation framework
│   │   ├── structureValidator.ts
│   │   ├── contentValidator.ts
│   │   ├── ruleValidator.ts
│   │   └── citationValidator.ts
│   │
│   ├── llm/                 # LLM integration
│   │   ├── client.ts        # Multi-provider client
│   │   └── prompts.ts       # Prompt templates
│   │
│   ├── storage/             # Data persistence
│   │   ├── redis.ts
│   │   ├── postgres.ts
│   │   └── fileStorage.ts
│   │
│   └── utils/               # Utilities
│       ├── schema.ts        # Type definitions
│       ├── errors.ts        # Custom errors
│       └── logger.ts        # Logging
│
├── Dockerfile               # Container image
├── docker-compose.yml       # Service orchestration
├── package.json             # Dependencies
├── tsconfig.json            # TypeScript config
├── .env.example             # Environment template
├── DEPLOYMENT.md            # Deployment guide
└── README.md                # This file
```

---

## 🔌 API Reference

### POST `/workflow/run`

Execute a workflow synchronously or asynchronously.

**Request Body**:
```json
{
  "type": "website-report",
  "input": { /* workflow-specific input */ },
  "async": false
}
```

**Response (Sync)**:
```json
{
  "workflowId": "abc-123",
  "type": "website-report",
  "status": "completed",
  "result": { /* workflow output */ },
  "createdAt": "2024-01-17T10:00:00Z",
  "completedAt": "2024-01-17T10:01:23Z"
}
```

**Response (Async)**:
```json
{
  "workflowId": "abc-123",
  "status": "pending",
  "message": "Workflow started asynchronously"
}
```

### GET `/workflow/status/:workflowId`

Check workflow execution status.

**Response**:
```json
{
  "workflowId": "abc-123",
  "type": "website-report",
  "status": "running",
  "currentStep": 2,
  "totalSteps": 3,
  "steps": [
    {
      "name": "fetch-website",
      "tool": "web-fetcher",
      "status": "completed"
    },
    {
      "name": "summarize-content",
      "tool": "summarizer",
      "status": "running"
    }
  ],
  "createdAt": "2024-01-17T10:00:00Z",
  "updatedAt": "2024-01-17T10:00:45Z"
}
```

### GET `/workflows`

List available workflow types.

**Response**:
```json
{
  "workflows": [
    "website-report",
    "document-metrics",
    "text-improve",
    "rag-qa",
    "research-report"
  ]
}
```

### GET `/health`

Health check endpoint.

**Response**:
```json
{
  "status": "ok",
  "timestamp": "2024-01-17T10:00:00Z"
}
```

---

## 🛠️ Development

### Run Tests

```bash
npm test
```

### Lint Code

```bash
npm run lint
```

### Format Code

```bash
npm run format
```

### Build

```bash
npm run build
```

### Watch Mode

```bash
npm run dev
```

---

## 🚢 Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed deployment instructions.

### Quick Deploy with Docker

```bash
# Set environment variables
cp .env.example .env
# Edit .env

# Start all services
docker-compose up -d

# Check logs
docker-compose logs -f insightforge
```

### Deploy to Cloud

**Render** (Recommended for PoC):
1. Create PostgreSQL + Redis on Render
2. Deploy web service from GitHub
3. Set environment variables
4. Done! 🎉

**Railway**:
1. Connect GitHub repo
2. Add PostgreSQL + Redis
3. Auto-deploys on push

**Cost**: ₹0-150/month for free tier PoC

---

## ⚙️ Configuration

### Environment Variables

```bash
# Server
PORT=3000
NODE_ENV=development

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# PostgreSQL
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=insightforge
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_password

# LLM Providers
GROQ_API_KEY=your_groq_key
OPENAI_API_KEY=your_openai_key
PRIMARY_LLM_PROVIDER=groq
PRIMARY_MODEL=llama3-70b-8192

# Retry Policy
MAX_RETRIES=3
RETRY_DELAY_MS=1000

# File Storage
FILE_STORAGE_PATH=./tmp/uploads
MAX_FILE_SIZE_MB=10
```

---

## 🧪 Testing

### Manual Testing

```bash
# Test website workflow
curl -X POST http://localhost:3000/workflow/run \
  -H "Content-Type: application/json" \
  -d '{
    "type": "website-report",
    "input": {
      "url": "https://news.ycombinator.com",
      "format": "markdown"
    }
  }'

# Check status
curl http://localhost:3000/workflow/status/<workflow-id>
```

### Example Workflows

See `examples/` folder for sample requests:
- `website-report.json`
- `document-metrics.json`
- `text-improve.json`

---

## 📊 Monitoring & Observability

### Logs

```bash
# View application logs
tail -f logs/app.log

# Docker logs
docker-compose logs -f insightforge
```

### Metrics

- Workflow completion rate
- Average execution time
- Tool success/failure rates
- LLM token usage

### Health Checks

```bash
# Application health
curl http://localhost:3000/health

# Redis
docker-compose exec redis redis-cli ping

# PostgreSQL
docker-compose exec postgres pg_isready
```

---

## 🔒 Security

- ✅ Environment variable for secrets
- ✅ Input validation with Zod
- ✅ SQL injection protection (parameterized queries)
- ✅ Rate limiting (TODO)
- ✅ API authentication (TODO)
- ✅ HTTPS in production

---

## 🤝 Contributing

Contributions welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

---

## 📝 License

MIT License - see [LICENSE](./LICENSE) file.

---

## 🙏 Acknowledgments

- Built with [Fastify](https://www.fastify.io/)
- LLM support via [Groq](https://groq.com/) & [OpenAI](https://openai.com/)
- Inspired by workflow orchestration patterns

---

## 📞 Support

- **Issues**: [GitHub Issues](https://github.com/yourusername/insight-forge/issues)
- **Discussions**: [GitHub Discussions](https://github.com/yourusername/insight-forge/discussions)

---

## 🗺️ Roadmap

### v0.1 (Current) - MVP
- [x] Core state machine
- [x] 3 workflows (website, document, text)
- [x] Basic validation
- [x] Docker deployment

### v0.2 (Next)
- [ ] RAG workflow implementation
- [ ] Research report workflow
- [ ] API authentication
- [ ] Rate limiting
- [ ] Frontend dashboard

### v1.0 (Future)
- [ ] Multi-tenant support
- [ ] Workflow scheduling
- [ ] Advanced analytics
- [ ] Plugin system
- [ ] GraphQL API

---

**Built with ❤️ by [Your Name]**

⭐ Star this repo if you find it useful!
