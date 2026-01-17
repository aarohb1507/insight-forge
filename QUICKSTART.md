# Quick Start Guide - InsightForge

This guide will get you up and running with InsightForge in under 5 minutes.

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Set Up Environment

```bash
# Copy environment template
cp .env.example .env

# Edit .env and add your API keys
# Minimum required:
# - GROQ_API_KEY (get free at https://console.groq.com)
# - POSTGRES_PASSWORD (any secure password)
```

## Step 3: Start Services

```bash
# Start PostgreSQL and Redis with Docker
docker-compose up -d postgres redis

# Wait for services to be ready (5-10 seconds)
docker-compose ps
```

## Step 4: Run the Server

```bash
# Development mode with hot reload
npm run dev

# The server will start at http://localhost:3000
```

## Step 5: Test Your First Workflow

```bash
# Test health check
curl http://localhost:3000/health

# Run a website summarization workflow
curl -X POST http://localhost:3000/workflow/run \
  -H "Content-Type: application/json" \
  -d '{
    "type": "website-report",
    "input": {
      "url": "https://news.ycombinator.com",
      "format": "markdown",
      "sections": ["overview", "key-points"]
    }
  }'
```

## Common Commands

```bash
# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Restart services
docker-compose restart

# Check workflow status
curl http://localhost:3000/workflow/status/<workflow-id>

# List available workflows
curl http://localhost:3000/workflows
```

## Example Workflows

### 1. Website to Report
```json
{
  "type": "website-report",
  "input": {
    "url": "https://example.com",
    "format": "markdown"
  }
}
```

### 2. Document to Metrics
```json
{
  "type": "document-metrics",
  "input": {
    "filePath": "/path/to/document.pdf",
    "requiredFields": ["revenue", "growth", "date"],
    "format": "json"
  }
}
```

### 3. Text Improvement
```json
{
  "type": "text-improve",
  "input": {
    "text": "Your text here that needs improvement",
    "improvements": ["grammar", "clarity"]
  }
}
```

## Troubleshooting

### Port Already in Use
```bash
# Change PORT in .env file
PORT=3001
```

### Cannot Connect to Database
```bash
# Check if services are running
docker-compose ps

# Restart services
docker-compose restart postgres redis
```

### LLM API Errors
- Verify your GROQ_API_KEY is correct
- Check API quota at https://console.groq.com
- Review logs: `docker-compose logs -f insightforge`

## Next Steps

- Read [README.md](./README.md) for full documentation
- See [DEPLOYMENT.md](./DEPLOYMENT.md) for production deployment
- Explore the code in [src/](./src/)
- Add custom workflows in [src/workflows/](./src/workflows/)

## Need Help?

- Check logs: `npm run dev` or `docker-compose logs -f`
- Review [README.md](./README.md)
- Open an issue on GitHub

Happy building! 🚀
