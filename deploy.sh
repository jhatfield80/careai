#!/bin/bash
set -e
cd /home/devadmin/alliancewcs

echo "=== Pulling latest code ==="
git pull origin main

echo "=== Installing API dependencies ==="
cd api && npm install --production 2>&1 | tail -5
cd ..

echo "=== Installing agent dependencies ==="
cd agents && npm install --production 2>&1 | tail -5
cd ..

echo "=== Running DB migration ==="
cd api && node migrate.js && cd ..

echo "=== Restarting all PM2 processes ==="
pm2 delete all 2>/dev/null || true
pm2 start ecosystem.config.js
pm2 save

echo "=== PM2 Status ==="
pm2 list

echo "=== Checking API health ==="
sleep 3
curl -s http://localhost:4101/health | head -c 200
echo ""
echo "=== DONE ==="
