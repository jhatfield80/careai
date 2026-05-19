#!/bin/bash

echo "Testing AllianceWCS session persistence..."

# Test login
echo "1. Testing login..."
TOKEN=$(curl -s -X POST http://localhost:4101/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@alliancewcs.com","password":"Alliance2026!"}' | \
  grep -o '"token":"[^"]*"' | cut -d'"' -f4)

if [ -n "$TOKEN" ]; then
  echo "✅ Login successful, token received: ${TOKEN:0:20}..."
else
  echo "❌ Login failed"
  exit 1
fi

# Test auth/me endpoint
echo "2. Testing session validation..."
USER_DATA=$(curl -s -H "Authorization: Bearer $TOKEN" http://localhost:4101/api/auth/me)
echo "User data: $USER_DATA"

# Test performance dashboard
echo "3. Testing performance API..."
PERF_DATA=$(curl -s -H "Authorization: Bearer $TOKEN" http://localhost:4101/api/performance/dashboard)
echo "Performance data: $PERF_DATA"

# Test health endpoint
echo "4. Testing health endpoint..."
HEALTH_DATA=$(curl -s http://localhost:4101/health)
echo "Health data: $HEALTH_DATA"

echo "✅ All tests completed!"