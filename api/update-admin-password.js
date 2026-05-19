#!/usr/bin/env node
// Reset admin password to Hatty1!
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const pool = new Pool(
  process.env.DATABASE_URL
    ? { connectionString: process.env.DATABASE_URL }
    : {
        host: process.env.POSTGRES_HOST || 'localhost',
        port: parseInt(process.env.POSTGRES_PORT || '5433'),
        user: process.env.POSTGRES_USER || 'alliancewcs',
        password: process.env.POSTGRES_PASSWORD,
        database: process.env.POSTGRES_DB || 'alliancewcs'
      }
);

(async () => {
  try {
    const newPassword = process.argv[2] || 'Hatty1!';
    const hash = await bcrypt.hash(newPassword, 10);
    
    // Check if admin exists
    const existing = await pool.query("SELECT id, username FROM users WHERE username='admin' OR email='admin@alliancewcs.com' LIMIT 1");
    
    if (existing.rows.length > 0) {
      await pool.query("UPDATE users SET password=$1 WHERE username='admin' OR email='admin@alliancewcs.com'", [hash]);
      console.log('✅ Password updated for:', existing.rows[0].username || 'admin@alliancewcs.com');
    } else {
      // Create admin user
      await pool.query(
        "INSERT INTO users (username, email, password, role) VALUES ('admin', 'admin@alliancewcs.com', $1, 'admin') ON CONFLICT DO NOTHING",
        [hash]
      );
      console.log('✅ Admin user created with email: admin@alliancewcs.com');
    }
    
    console.log('✅ Password set to:', newPassword);
    console.log('✅ Login at: https://alliancewcs.hattysites.com');
    console.log('   Email: admin@alliancewcs.com');
    console.log('   Password:', newPassword);
  } catch(e) {
    console.error('❌ Error:', e.message);
    console.error('Try: cd /home/devadmin/alliancewcs && source .env && node api/update-admin-password.js');
  } finally {
    await pool.end();
  }
})();
