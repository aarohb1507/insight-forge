#!/bin/bash

# InsightForge - First Run Setup Script
# This script automates the initial setup process

set -e  # Exit on any error

echo "🔥 InsightForge - First Run Setup"
echo "=================================="
echo ""

# Check Node.js
echo "✓ Checking Node.js..."
if ! command -v node &> /dev/null; then
    echo "❌ Node.js not found. Please install Node.js 18+ first."
    exit 1
fi
NODE_VERSION=$(node -v)
echo "  Found Node.js $NODE_VERSION"

# Check Docker
echo "✓ Checking Docker..."
if ! command -v docker &> /dev/null; then
    echo "❌ Docker not found. Please install Docker first."
    exit 1
fi
echo "  Found Docker $(docker --version)"

# Check Docker Compose
echo "✓ Checking Docker Compose..."
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose not found. Please install Docker Compose first."
    exit 1
fi
echo "  Found $(docker-compose --version)"

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
npm install

# Setup environment
echo ""
echo "⚙️  Setting up environment..."
if [ ! -f .env ]; then
    cp .env.example .env
    echo "  Created .env file"
    echo ""
    echo "⚠️  IMPORTANT: Edit .env and add your API keys:"
    echo "  - GROQ_API_KEY (get from https://console.groq.com)"
    echo "  - POSTGRES_PASSWORD (set a secure password)"
    echo ""
    read -p "Press Enter after you've edited .env..."
else
    echo "  .env already exists, skipping..."
fi

# Start services
echo ""
echo "🚀 Starting PostgreSQL and Redis..."
docker-compose up -d postgres redis

echo "  Waiting for services to start (10 seconds)..."
sleep 10

# Check services
echo ""
echo "✓ Checking services..."
docker-compose ps

# Test PostgreSQL
if docker-compose exec -T postgres pg_isready > /dev/null 2>&1; then
    echo "  ✓ PostgreSQL is ready"
else
    echo "  ⚠️  PostgreSQL not ready, waiting 5 more seconds..."
    sleep 5
fi

# Test Redis
if docker-compose exec -T redis redis-cli ping > /dev/null 2>&1; then
    echo "  ✓ Redis is ready"
else
    echo "  ⚠️  Redis not ready, waiting 5 more seconds..."
    sleep 5
fi

echo ""
echo "✅ Setup complete!"
echo ""
echo "📝 Next steps:"
echo "  1. Start the dev server: npm run dev"
echo "  2. Test the API: curl http://localhost:3000/health"
echo "  3. Run a workflow: see examples.json"
echo ""
echo "📚 Documentation:"
echo "  - QUICKSTART.md - Quick start guide"
echo "  - README.md - Full documentation"
echo "  - CHECKLIST.md - Setup checklist"
echo ""
echo "🎉 Happy building!"
