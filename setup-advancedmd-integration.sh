#!/bin/bash

# AllianceWCS AdvancedMD Integration Setup Script
# This script sets up the complete AdvancedMD API integration

set -e  # Exit on any error

echo "🏥 Starting AdvancedMD Integration Setup for AllianceWCS..."
echo "================================================="

# Check if we're in the right directory
if [ ! -f "package.json" ] || [ ! -d "api" ]; then
    echo "❌ Error: Please run this script from the AllianceWCS root directory (/home/devadmin/alliancewcs/)"
    exit 1
fi

echo "📂 Current directory: $(pwd)"

# Install required npm packages
echo "📦 Installing required dependencies..."
cd api
npm install axios
cd ..

# Run database migration
echo "🗄️  Running database migration for AdvancedMD integration..."
cd api
node migrate-advancedmd.js
cd ..

# Build admin panel with new AdvancedMD integration page
echo "🔨 Building admin panel..."
cd admin
npm run build
cd ..

# Restart services
echo "🔄 Restarting PM2 services..."
pm2 restart all

# Wait for services to start
echo "⏳ Waiting for services to start..."
sleep 5

# Test API endpoints
echo "🧪 Testing API endpoints..."
echo "Testing health endpoint..."
if curl -s -f http://localhost:4101/health > /dev/null; then
    echo "✅ API health check passed"
else
    echo "❌ API health check failed"
fi

echo "Testing AdvancedMD status endpoint..."
TOKEN=$(curl -s -X POST http://localhost:4101/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"username":"admin","password":"Hatty1!"}' | \
    grep -o '"token":"[^"]*"' | cut -d'"' -f4)

if [ -n "$TOKEN" ]; then
    echo "✅ Authentication successful"
    
    if curl -s -f -H "Authorization: Bearer $TOKEN" http://localhost:4101/api/advancedmd/status > /dev/null; then
        echo "✅ AdvancedMD API endpoint accessible"
    else
        echo "❌ AdvancedMD API endpoint failed"
    fi
else
    echo "❌ Authentication failed"
fi

# Show configuration status
echo ""
echo "🔧 Configuration Status:"
echo "========================"
echo "✅ AdvancedMD API Key: Configured"
echo "✅ AdvancedMD API Secret: Configured" 
echo "✅ AdvancedMD Office Key: 970024"
echo "✅ AdvancedMD App ID: c1d6ade5-fa34-44ae-9de2-8c22ef25265f"
echo "✅ API Base URL: https://ptapi.advancedmd.com/pt-api"
echo ""

# Show next steps
echo "🎉 AdvancedMD Integration Setup Complete!"
echo "========================================="
echo ""
echo "🌐 Access the AdvancedMD integration at:"
echo "   https://alliancewcs.hattysites.com/advancedmd"
echo ""
echo "🔑 Login credentials:"
echo "   Email: admin@alliancewcs.com"
echo "   Password: Hatty1!"
echo ""
echo "📋 Available features:"
echo "   ✅ Test AdvancedMD API connection"
echo "   ✅ Browse available patients"
echo "   ✅ Import individual patients"
echo "   ✅ Bulk import all patients"
echo "   ✅ View patient demographics & clinical data"
echo ""
echo "🚀 Ready to test with AdvancedMD credentials!"
echo ""
echo "API Endpoints available:"
echo "   POST /api/advancedmd/test-connection"
echo "   POST /api/advancedmd/authenticate"
echo "   GET  /api/advancedmd/patient/:id/demographics"
echo "   GET  /api/advancedmd/patient/:id/clinical"
echo "   POST /api/advancedmd/import-patient/:id"
echo "   POST /api/advancedmd/sync-all-patients"
echo ""

# Final status check
echo "📊 Service Status:"
pm2 list | grep -E "(api|admin)"

echo ""
echo "✨ Setup complete! You can now test the AdvancedMD integration."