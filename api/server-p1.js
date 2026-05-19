const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));

const pool = new Pool({ connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/alliancewcs' });
const JWT_SECRET = process.env.JWT_SECRET || 'alliancewcs-secret-2026';

const auth = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  try { req.user = jwt.verify(token, JWT_SECRET); next(); }
  catch { res.status(401).json({ error: 'Invalid token' }); }
};

async function initDB() {
  const tables = [
    `CREATE TABLE IF NOT EXISTS users (id SERIAL PRIMARY KEY, username VARCHAR(100) UNIQUE NOT NULL, password VARCHAR(200) NOT NULL, role VARCHAR(20) DEFAULT 'admin', created_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS patients (id SERIAL PRIMARY KEY, first_name VARCHAR(100), last_name VARCHAR(100), dob DATE, phone VARCHAR(20), email VARCHAR(200), address TEXT, insurance_provider VARCHAR(200), member_id VARCHAR(100), created_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS providers (id SERIAL PRIMARY KEY, name VARCHAR(200), specialty VARCHAR(100), email VARCHAR(200), phone VARCHAR(20), calendar_id VARCHAR(200), created_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS referrals (id SERIAL PRIMARY KEY, patient_id INT, status VARCHAR(50) DEFAULT 'NEW_REFERRAL', monday_item_id VARCHAR(100), referring_provider VARCHAR(200), referring_email VARCHAR(200), email_thread_id VARCHAR(200), insurance_status VARCHAR(50), missing_fields JSONB DEFAULT '[]', raw_email_data JSONB, diagnosis TEXT, requested_service TEXT, priority VARCHAR(20) DEFAULT 'normal', assigned_provider_id INT, created_at TIMESTAMP DEFAULT NOW(), updated_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS appointments (id SERIAL PRIMARY KEY, patient_id INT, provider_id INT, referral_id INT, scheduled_at TIMESTAMP, duration_min INT DEFAULT 60, status VARCHAR(30) DEFAULT 'scheduled', calendar_event_id VARCHAR(200), reminder_sent BOOLEAN DEFAULT FALSE, created_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS contact_attempts (id SERIAL PRIMARY KEY, referral_id INT, method VARCHAR(20), result VARCHAR(50), notes TEXT, attempted_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS orders (id SERIAL PRIMARY KEY, referral_id INT, appointment_id INT, order_type VARCHAR(50), status VARCHAR(50) DEFAULT 'pending', monday_case_id VARCHAR(100), created_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS intake_emails (id SERIAL PRIMARY KEY, email_message_id VARCHAR(300) UNIQUE, classified_as VARCHAR(50), confidence DECIMAL(4,2), subject TEXT, sender VARCHAR(200), received_at TIMESTAMP, processed_at TIMESTAMP, referral_id INT, raw_data JSONB)`,
    `CREATE TABLE IF NOT EXISTS insurance_verifications (id SERIAL PRIMARY KEY, referral_id INT, status VARCHAR(50), payer VARCHAR(200), member_id VARCHAR(100), group_id VARCHAR(100), verified_at TIMESTAMP, notes TEXT, created_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS appointment_reminders (id SERIAL PRIMARY KEY, appointment_id INT, reminder_type VARCHAR(20), sent_at TIMESTAMP, method VARCHAR(20), status VARCHAR(20), created_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS audit_logs (id SERIAL PRIMARY KEY, user_id INT, action VARCHAR(100), entity_type VARCHAR(50), entity_id INT, details JSONB, created_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS api_keys (id SERIAL PRIMARY KEY, name VARCHAR(100), service VARCHAR(50), key_value TEXT, metadata JSONB, is_active BOOLEAN DEFAULT TRUE, created_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS integration_configs (id SERIAL PRIMARY KEY, service VARCHAR(50) UNIQUE, config JSONB, is_active BOOLEAN DEFAULT FALSE, updated_at TIMESTAMP DEFAULT NOW())`
  ];
  for (const t of tables) await pool.query(t);
  const existing = await pool.query("SELECT id FROM users WHERE username='admin'");
  if (existing.rows.length === 0) {
    const hash = await bcrypt.hash('admin123', 10);
    await pool.query("INSERT INTO users (username,password,role) VALUES ('admin',$1,'admin')", [hash]);
  }
  console.log('DB ready');
}