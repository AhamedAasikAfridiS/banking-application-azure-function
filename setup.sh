#!/bin/bash
# Quick start script for Apex Banking KYC Application

set -e

echo "🏦 Apex Banking KYC Application - Quick Start"
echo "=============================================="
echo ""

# Check Node.js version
echo "📋 Checking Node.js version..."
NODE_VERSION=$(node -v)
echo "✅ Node.js $NODE_VERSION"

# Check if .env exists
if [ ! -f ".env" ]; then
    echo "⚠️  .env file not found. Creating from .env.example..."
    cp .env.example .env
    echo "📝 Please update .env with your Azure credentials"
fi

# Install dependencies
echo ""
echo "📦 Installing backend dependencies..."
npm install

echo ""
echo "📦 Installing frontend dependencies..."
cd client && npm install && cd ..

# Build frontend for production test
echo ""
echo "🔨 Building frontend..."
npm run build:client

echo ""
echo "✅ All setup complete!"
echo ""
echo "🚀 Ready to start:"
echo "   npm run dev       # Development (both frontend & backend)"
echo "   npm start         # Production"
echo ""
echo "📚 Documentation:"
echo "   README.md         # Overview and setup"
echo "   DEPLOYMENT.md     # Azure deployment guide"
echo "   API.md            # API documentation"
echo ""
