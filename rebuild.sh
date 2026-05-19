#!/bin/bash
# Assemble server.js from parts
cat api/server-p1.js api/server-p2.js api/server-p3.js > api/server.js
echo "server.js assembled"
cd api && pm2 restart alliancewcs-api || pm2 start server.js --name alliancewcs-api
echo "API restarted"
