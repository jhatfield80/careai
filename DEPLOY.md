# AllianceWCS Deploy

## Quick Deploy
SSH to server and run:
```bash
cd /home/devadmin/alliancewcs
git pull origin main
cat api/server-p1.js api/server-p2.js api/server-p3.js > api/server.js
cd api && npm install
cd ..
# Run DB migration
psql $DATABASE_URL -c "$(cat << 'EOF'
CREATE TABLE IF NOT EXISTS referrals (id SERIAL PRIMARY KEY, patient_id INT, status VARCHAR(50) DEFAULT 'NEW_REFERRAL', monday_item_id VARCHAR(100), referring_provider VARCHAR(200), referring_email VARCHAR(200), email_thread_id VARCHAR(200), insurance_status VARCHAR(50), missing_fields JSONB DEFAULT '[]', raw_email_data JSONB, diagnosis TEXT, requested_service TEXT, priority VARCHAR(20) DEFAULT 'normal', assigned_provider_id INT, created_at TIMESTAMP DEFAULT NOW(), updated_at TIMESTAMP DEFAULT NOW());
CREATE TABLE IF NOT EXISTS contact_attempts (id SERIAL PRIMARY KEY, referral_id INT, method VARCHAR(20), result VARCHAR(50), notes TEXT, attempted_at TIMESTAMP DEFAULT NOW());
CREATE TABLE IF NOT EXISTS orders (id SERIAL PRIMARY KEY, referral_id INT, appointment_id INT, order_type VARCHAR(50), status VARCHAR(50) DEFAULT 'pending', monday_case_id VARCHAR(100), created_at TIMESTAMP DEFAULT NOW());
CREATE TABLE IF NOT EXISTS intake_emails (id SERIAL PRIMARY KEY, email_message_id VARCHAR(300) UNIQUE, classified_as VARCHAR(50), confidence DECIMAL(4,2), subject TEXT, sender VARCHAR(200), received_at TIMESTAMP, processed_at TIMESTAMP, referral_id INT, raw_data JSONB);
CREATE TABLE IF NOT EXISTS insurance_verifications (id SERIAL PRIMARY KEY, referral_id INT, status VARCHAR(50), payer VARCHAR(200), member_id VARCHAR(100), group_id VARCHAR(100), verified_at TIMESTAMP, notes TEXT, created_at TIMESTAMP DEFAULT NOW());
CREATE TABLE IF NOT EXISTS integration_configs (id SERIAL PRIMARY KEY, service VARCHAR(50) UNIQUE, config JSONB, is_active BOOLEAN DEFAULT FALSE, updated_at TIMESTAMP DEFAULT NOW());
EOF
)"
pm2 delete all || true
pm2 start ecosystem.config.js
pm2 save
```

## What's Built
- **API** (port 4101): Full REST API with 30+ endpoints
- **Admin** (port 4100): React dashboard with Pipeline, Intake Queue, Cases, Integrations
- **Intake Agent**: Polls intake@alliancewcs.com every 3 min via Microsoft Graph
- **Monday Agent**: Syncs all referrals to Monday.com boards
- **Scheduling Agent**: Contacts patients for READY_TO_SCHEDULE referrals
- **Reminder Agent**: T-1 day appointment reminders via SMS
- **Chart Review Agent**: T+1 post-visit order detection
