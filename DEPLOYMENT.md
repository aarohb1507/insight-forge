# Deployment Guide for InsightForge

## Prerequisites

- Node.js 18+ (for local development)
- Docker & Docker Compose (for containerized deployment)
- PostgreSQL 15+
- Redis 7+
- API Keys:
  - Groq API Key (primary LLM)
  - OpenAI API Key (fallback LLM)

## Local Development

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in your configuration:

```bash
cp .env.example .env
```

Edit `.env` with your values:
- Database credentials
- API keys for LLM providers
- Other configuration

### 3. Start Services

Start PostgreSQL and Redis locally or using Docker:

```bash
# Using Docker for dependencies only
docker-compose up -d postgres redis
```

### 4. Run Development Server

```bash
npm run dev
```

The server will start at `http://localhost:3000`

### 5. Test API

```bash
# Health check
curl http://localhost:3000/health

# List workflows
curl http://localhost:3000/workflows

# Run a workflow
curl -X POST http://localhost:3000/workflow/run \
  -H "Content-Type: application/json" \
  -d '{
    "type": "website-report",
    "input": {
      "url": "https://example.com",
      "format": "markdown"
    }
  }'
```

## Docker Deployment

### 1. Build and Run

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f insightforge

# Check status
docker-compose ps
```

### 2. Environment Variables

Set required environment variables in docker-compose.yml or create a `.env` file:

```env
POSTGRES_PASSWORD=your_secure_password
GROQ_API_KEY=your_groq_api_key
OPENAI_API_KEY=your_openai_api_key
```

### 3. Access API

The API will be available at `http://localhost:3000`

## Production Deployment

### Option 1: Render (Recommended for PoC)

1. **Create a Render account** at https://render.com

2. **Create PostgreSQL database**:
   - Go to "New +" → "PostgreSQL"
   - Choose free tier
   - Note connection details

3. **Create Redis instance**:
   - Go to "New +" → "Redis"  
   - Choose free tier

4. **Create Web Service**:
   - Go to "New +" → "Web Service"
   - Connect your GitHub repo
   - Configuration:
     - Build Command: `npm install && npm run build`
     - Start Command: `node dist/api/index.js`
     - Environment variables: Add all from `.env.example`

5. **Set Environment Variables**:
   - Add PostgreSQL connection string
   - Add Redis connection string
   - Add API keys

### Option 2: Railway

1. **Create Railway account** at https://railway.app

2. **New Project**:
   - Click "New Project"
   - Choose "Deploy from GitHub repo"
   - Select your repo

3. **Add Services**:
   - Add PostgreSQL database
   - Add Redis
   - Railway will auto-configure connections

4. **Set Variables**:
   - Add LLM API keys
   - Adjust any configuration

5. **Deploy**: Railway auto-deploys on push

### Option 3: Self-Hosted VPS

1. **Provision Server** (Ubuntu 22.04+)

2. **Install Dependencies**:
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install Docker
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER

# Install Docker Compose
sudo apt install docker-compose
```

3. **Clone Repository**:
```bash
git clone <your-repo-url>
cd insight-forge
```

4. **Configure**:
```bash
cp .env.example .env
nano .env  # Edit configuration
```

5. **Deploy**:
```bash
docker-compose up -d
```

6. **Setup Nginx** (optional):
```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

7. **Setup SSL** with Let's Encrypt:
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

## Database Setup

The database schema is automatically initialized on first startup. Tables created:

- `workflows` - Workflow execution history
- `workflow_steps` - Individual step records
- `rag_embeddings` - RAG knowledge storage

To manually initialize:

```bash
# Connect to PostgreSQL
psql -U postgres -d insightforge

# Schema is auto-created by application
# Check tables
\dt
```

## Monitoring

### Health Check

```bash
curl http://localhost:3000/health
```

### Logs

```bash
# Docker logs
docker-compose logs -f insightforge

# Local logs
tail -f logs/app.log
```

### Database Access

```bash
# PostgreSQL
docker-compose exec postgres psql -U postgres -d insightforge

# Redis
docker-compose exec redis redis-cli
```

## Scaling

### Horizontal Scaling

Run multiple API instances behind a load balancer:

```yaml
# docker-compose.yml
services:
  insightforge:
    # ... configuration
    deploy:
      replicas: 3
```

### Vertical Scaling

Adjust resource limits:

```yaml
services:
  insightforge:
    # ... configuration
    deploy:
      resources:
        limits:
          cpus: '2'
          memory: 4G
```

## Troubleshooting

### Cannot connect to database

- Check PostgreSQL is running: `docker-compose ps`
- Verify credentials in `.env`
- Check network connectivity

### LLM API errors

- Verify API keys are correct
- Check API quota/limits
- Review logs for specific errors

### Out of memory

- Increase Docker memory limit
- Reduce `MAX_FILE_SIZE_MB` in `.env`
- Enable swap memory

## Cost Estimation (Monthly)

**Free Tier (PoC)**:
- Render: Free web service + PostgreSQL + Redis
- Groq: Free tier (100 req/day)
- **Total: ₹0-150/month**

**Production**:
- Render Pro: ~₹1500/month
- Database: ~₹500/month
- Redis: ~₹300/month
- LLM API: ~₹500-2000/month
- **Total: ₹2800-4300/month**

## Security Recommendations

1. **Use environment variables** for all secrets
2. **Enable HTTPS** in production
3. **Set up firewall rules**
4. **Regular backups** of PostgreSQL
5. **Rate limiting** on API endpoints
6. **API authentication** (add JWT/API keys)
7. **Monitor logs** for suspicious activity

## Backup & Recovery

### Backup PostgreSQL

```bash
# Backup
docker-compose exec postgres pg_dump -U postgres insightforge > backup.sql

# Restore
docker-compose exec -T postgres psql -U postgres insightforge < backup.sql
```

### Backup Redis

```bash
# Redis saves to disk automatically
docker-compose exec redis redis-cli SAVE
```
