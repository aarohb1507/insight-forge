# 🚀 Getting Started Checklist

Use this checklist to get InsightForge up and running.

## ✅ Initial Setup

- [ ] **Read PROJECT_SUMMARY.md** - Understand what's been built
- [ ] **Read README.md** - Full project documentation
- [ ] **Read QUICKSTART.md** - 5-minute setup guide

## ✅ Prerequisites

- [ ] Node.js 18+ installed (`node --version`)
- [ ] Docker installed (`docker --version`)
- [ ] Docker Compose installed (`docker-compose --version`)
- [ ] Git initialized (optional)

## ✅ Get API Keys

- [ ] **Groq API Key** (Primary - Free tier available)
  - Sign up at: https://console.groq.com
  - Create API key
  - Free: 100 requests/day with Llama3-70B

- [ ] **OpenAI API Key** (Fallback - Optional)
  - Sign up at: https://platform.openai.com
  - Create API key
  - Pay-as-you-go pricing

## ✅ Installation

- [ ] Clone/navigate to project: `cd insight-forge`
- [ ] Install dependencies: `npm install`
- [ ] Copy environment template: `cp .env.example .env`
- [ ] Edit `.env` file with your API keys and settings

## ✅ Start Services

- [ ] Start PostgreSQL: `docker-compose up -d postgres`
- [ ] Start Redis: `docker-compose up -d redis`
- [ ] Wait 10 seconds for services to initialize
- [ ] Check services: `docker-compose ps` (should show "Up")

## ✅ Run Application

- [ ] Start dev server: `npm run dev`
- [ ] Wait for "Server running" message
- [ ] Server should be at: http://localhost:3000

## ✅ Test Application

- [ ] Health check: `curl http://localhost:3000/health`
  - Should return: `{"status":"ok"}`

- [ ] List workflows: `curl http://localhost:3000/workflows`
  - Should return list of workflow types

- [ ] Run test workflow:
```bash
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
  - Should return workflow result with workflowId

## ✅ Verify Setup

- [ ] Check logs: `docker-compose logs -f`
- [ ] No error messages
- [ ] PostgreSQL schema initialized
- [ ] Redis connected
- [ ] Tools registered (5 tools)
- [ ] LLM client initialized

## ✅ Development Setup (Optional)

- [ ] Install VS Code extensions:
  - [ ] ESLint
  - [ ] Prettier
  - [ ] TypeScript
  - [ ] Docker

- [ ] Configure VS Code settings
- [ ] Set up Git hooks (optional)
- [ ] Run linter: `npm run lint`
- [ ] Format code: `npm run format`

## ✅ Next Steps

- [ ] **Try all 3 workflows**:
  - [ ] website-report
  - [ ] document-metrics
  - [ ] text-improve

- [ ] **Read the code**:
  - [ ] Start with `src/api/index.ts`
  - [ ] Understand state machine: `src/state-machine/machine.ts`
  - [ ] Review tools: `src/tools/`
  - [ ] Check workflows: `src/workflows/`

- [ ] **Customize**:
  - [ ] Add your own workflow
  - [ ] Create custom tool
  - [ ] Modify prompts in `src/llm/prompts.ts`

## 🛑 Troubleshooting

### Port already in use
```bash
# Change port in .env
PORT=3001
```

### Docker services not starting
```bash
# Check Docker daemon
docker ps

# Restart services
docker-compose restart

# View logs
docker-compose logs
```

### LLM API errors
- Verify API keys in `.env`
- Check API quotas/limits
- Review application logs

### Database connection failed
```bash
# Check PostgreSQL
docker-compose exec postgres pg_isready

# Check environment variables
cat .env | grep POSTGRES
```

### Module not found
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

## 📚 Resources

- **Documentation**: See README.md, QUICKSTART.md, DEPLOYMENT.md
- **Examples**: See examples.json for API requests
- **Code**: Browse src/ directory with inline comments
- **Logs**: Check logs/app.log for detailed info

## 🎯 Success!

When all checkboxes are complete:
- ✅ Application is running
- ✅ All services are healthy
- ✅ Test workflow completed successfully
- ✅ You understand the architecture

**You're ready to build! 🚀**

## 🆘 Need Help?

1. Check troubleshooting section above
2. Review logs: `docker-compose logs -f`
3. Read documentation files
4. Check environment variables
5. Verify API keys are valid

---

**Happy building!** 🎉
