#!/bin/bash

# Enhanced Dashboard Deployment Script for AllianceWCS
# This script deploys the new enhanced dashboard with automation monitoring

set -e  # Exit on any error

echo "🚀 Deploying Enhanced AllianceWCS Dashboard..."
echo "=============================================="

# Check if we're in the right directory
if [ ! -f "package.json" ] || [ ! -d "api" ]; then
    echo "❌ Error: Please run this script from the AllianceWCS root directory (/home/devadmin/alliancewcs/)"
    exit 1
fi

echo "📂 Current directory: $(pwd)"

# Pull latest code from GitHub
echo "📥 Pulling latest code from GitHub..."
git pull origin main

# Install dependencies
echo "📦 Installing API dependencies..."
cd api
npm install
cd ..

echo "📦 Installing admin dependencies..."
cd admin
npm install
cd ..

# Build admin panel
echo "🔨 Building enhanced admin panel..."
cd admin
npm run build
cd ..

# Update admin password to new format if needed
echo "🔐 Updating admin password..."
node update-admin-password.js

# Restart services
echo "🔄 Restarting all services..."
pm2 restart all

# Wait for services to start
echo "⏳ Waiting for services to start..."
sleep 5

# Test API endpoints
echo "🧪 Testing enhanced dashboard endpoints..."

# Get auth token
TOKEN=$(curl -s -X POST http://localhost:4101/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"username":"admin","password":"Hatty1!"}' | \
    grep -o '"token":"[^"]*"' | cut -d'"' -f4)

if [ -n "$TOKEN" ]; then
    echo "✅ Authentication successful"
    
    # Test dashboard endpoints
    echo "🔍 Testing dashboard alerts endpoint..."
    if curl -s -f -H "Authorization: Bearer $TOKEN" http://localhost:4101/api/dashboard/alerts > /dev/null; then
        echo "✅ Dashboard alerts endpoint working"
    else
        echo "❌ Dashboard alerts endpoint failed"
    fi
    
    echo "🔍 Testing workflow status endpoint..."
    if curl -s -f -H "Authorization: Bearer $TOKEN" http://localhost:4101/api/workflows/status > /dev/null; then
        echo "✅ Workflow status endpoint working"
    else
        echo "❌ Workflow status endpoint failed"
    fi
    
    echo "🔍 Testing referrals detail endpoint..."
    if curl -s -f -H "Authorization: Bearer $TOKEN" http://localhost:4101/api/dashboard/referrals-detail > /dev/null; then
        echo "✅ Referrals detail endpoint working"
    else
        echo "❌ Referrals detail endpoint failed"
    fi
    
else
    echo "❌ Authentication failed"
fi

# Check service status
echo ""
echo "📊 Service Status:"
echo "=================="
pm2 list | grep -E "(api|admin)"

# Show configuration status
echo ""
echo "🔧 Enhanced Dashboard Features:"
echo "==============================="
echo "✅ Clickable metric cards with detailed views"
echo "✅ Real-time alerts and gap analysis"
echo "✅ Scheduler performance monitoring"
echo "✅ Automation workflow status tracking"
echo "✅ Action items for manual tasks"
echo "✅ ROI and efficiency metrics"
echo "✅ Pipeline status visualization"
echo "✅ Patient outreach tracking"
echo ""

echo "🌐 Access the Enhanced Dashboard:"
echo "================================"
echo "URL: https://alliancewcs.hattysites.com/dashboard"
echo ""
echo "🔑 Login Credentials:"
echo "Email: admin@alliancewcs.com"
echo "Password: Hatty1!"
echo ""

echo "📋 New Dashboard Features:"
echo "========================="
echo ""
echo "🎯 CLICKABLE CARDS:"
echo "   • Click any metric card to see detailed breakdowns"
echo "   • View individual patient records and statuses"
echo "   • Drill down into appointment and outreach data"
echo ""
echo "⚠️  ALERTS & GAPS:"
echo "   • Real-time alerts for critical issues"
echo "   • Gap analysis showing what schedulers should be doing"
echo "   • Priority-based action items"
echo ""
echo "🤖 AUTOMATION MONITORING:"
echo "   • Live workflow status and performance"
echo "   • Success rates and processing volumes"
echo "   • Last run times and activity tracking"
echo ""
echo "📊 PERFORMANCE METRICS:"
echo "   • ROI calculations and waste elimination"
echo "   • Time savings and efficiency gains"
echo "   • Monthly savings and payback analysis"
echo ""

echo "🔄 API Endpoints Added:"
echo "======================="
echo "   GET /api/dashboard/alerts - Critical alerts and gaps"
echo "   GET /api/dashboard/referrals-detail - Detailed referral info"
echo "   GET /api/dashboard/appointments-detail - Appointment details"
echo "   GET /api/dashboard/pipeline-detail - Pipeline breakdown" 
echo "   GET /api/dashboard/outreach-detail - Outreach attempts"
echo "   GET /api/workflows/status - Automation workflow status"
echo ""

echo "🎉 Enhanced Dashboard Deployment Complete!"
echo "=========================================="
echo ""
echo "💡 What's New:"
echo "   • Dashboard cards are now fully interactive"
echo "   • Click any metric to see detailed breakdowns"
echo "   • Alerts show critical issues requiring attention"
echo "   • Gaps show what schedulers should be doing but aren't"
echo "   • Real-time automation monitoring"
echo "   • Performance tracking with actionable insights"
echo ""
echo "🚨 Monitor these key areas:"
echo "   • Overdue referrals (>3 days old)"
echo "   • Missing insurance verifications" 
echo "   • Patients ready to schedule but not contacted"
echo "   • Failed contact attempts needing follow-up"
echo "   • Appointments without reminders sent"
echo "   • GAP submissions needing status updates"
echo ""
echo "Ready to revolutionize your healthcare automation monitoring! 🎯"