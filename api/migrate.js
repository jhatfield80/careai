#!/usr/bin/env node
const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const sqls = [
  "CREATE TABLE IF NOT EXISTS referrals (id SERIAL PRIMARY KEY, patient_id INT, status VARCHAR(50) DEFAULT 'NEW_REFERRAL', monday_item_id VARCHAR(100), referring_provider VARCHAR(200), referring_email VARCHAR(200), email_thread_id VARCHAR(200), insurance_status VARCHAR(50), missing_fields JSONB DEFAULT '[]', raw_email_data JSONB, diagnosis TEXT, requested_service TEXT, priority VARCHAR(20) DEFAULT 'normal', assigned_provider_id INT, created_at TIMESTAMP DEFAULT NOW(), updated_at TIMESTAMP DEFAULT NOW())",
  "CREATE TABLE IF NOT EXISTS contact_attempts (id SERIAL PRIMARY KEY, referral_id INT, method VARCHAR(20), result VARCHAR(50), notes TEXT, attempted_at TIMESTAMP DEFAULT NOW())",
  "CREATE TABLE IF NOT EXISTS orders (id SERIAL PRIMARY KEY, referral_id INT, appointment_id INT, order_type VARCHAR(50), status VARCHAR(50) DEFAULT 'pending', monday_case_id VARCHAR(100), created_at TIMESTAMP DEFAULT NOW())",
  "CREATE TABLE IF NOT EXISTS intake_emails (id SERIAL PRIMARY KEY, email_message_id VARCHAR(300) UNIQUE, classified_as VARCHAR(50), confidence DECIMAL(4,2), subject TEXT, sender VARCHAR(200), received_at TIMESTAMP, processed_at TIMESTAMP, referral_id INT, raw_data JSONB)",
  "CREATE TABLE IF NOT EXISTS insurance_verifications (id SERIAL PRIMARY KEY, referral_id INT, status VARCHAR(50), payer VARCHAR(200), member_id VARCHAR(100), group_id VARCHAR(100), verified_at TIMESTAMP, notes TEXT, created_at TIMESTAMP DEFAULT NOW())"
];
(async()=>{ for(const s of sqls){try{await pool.query(s);console.log('OK:',s.slice(0,60));}catch(e){console.log('SKIP:',e.message.slice(0,80));}} await pool.end(); console.log('Done'); })();
