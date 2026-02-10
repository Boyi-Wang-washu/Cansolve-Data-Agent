#!/bin/bash
# ═══════════════════════════════════════════════════════
# Cansolve Data Agent - One-Click Deployment Script
# Run on: Alibaba Cloud ECS (Ubuntu 22.04 / CentOS 8+)
# ═══════════════════════════════════════════════════════
set -e

echo "=========================================="
echo "  Cansolve Data Agent - Deploy"
echo "=========================================="

# 1. Install Docker if not present
if ! command -v docker &> /dev/null; then
    echo "[1/5] Installing Docker..."
    curl -fsSL https://get.docker.com | sh
    systemctl enable docker
    systemctl start docker
    echo "  Docker installed."
else
    echo "[1/5] Docker already installed."
fi

# 2. Install Docker Compose plugin if not present
if ! docker compose version &> /dev/null; then
    echo "[2/5] Installing Docker Compose..."
    apt-get update && apt-get install -y docker-compose-plugin 2>/dev/null || \
    yum install -y docker-compose-plugin 2>/dev/null || true
    echo "  Docker Compose installed."
else
    echo "[2/5] Docker Compose already installed."
fi

# 3. Check .env file
if [ ! -f backend/.env ]; then
    echo ""
    echo "=========================================="
    echo "  ERROR: backend/.env not found!"
    echo "  Please create it first:"
    echo ""
    echo "    cp backend/.env.example backend/.env"
    echo "    nano backend/.env"
    echo ""
    echo "  Then add your DeepSeek API key."
    echo "=========================================="
    exit 1
fi
echo "[3/5] .env file found."

# 4. Build and start all containers
echo "[4/5] Building Docker images (this may take 5-10 minutes)..."
docker compose build

echo "[5/5] Starting services..."
docker compose up -d

echo ""
echo "=========================================="
echo "  Deployment complete!"
echo ""
echo "  Access your app at:"
echo "    http://$(curl -s ifconfig.me 2>/dev/null || echo '<your-public-ip>')"
echo ""
echo "  Credentials:"
echo "    Admin: admin@cansolve.ai / cansolve2026"
echo "    User:  user@cansolve.ai  / cansolve2026"
echo ""
echo "  Useful commands:"
echo "    docker compose logs -f     # View logs"
echo "    docker compose restart     # Restart"
echo "    docker compose down        # Stop"
echo "    docker compose up -d       # Start"
echo "=========================================="
