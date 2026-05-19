const bcrypt = require('bcrypt');
const { Pool } = require('pg');

async function updateAdminPassword() {
  const pool = new Pool({
    host: 'localhost',
    port: 5433,
    database: 'alliancewcs',
    user: 'alliancewcs',
    password: process.env.POSTGRES_PASSWORD
  });

  try {
    // New password: Hatty1!
    const newPassword = 'Hatty1!';
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

    // Update the admin user password
    const result = await pool.query(`
      UPDATE users 
      SET password = $1, updated_at = NOW()
      WHERE email = 'admin@alliancewcs.com'
    `, [hashedPassword]);

    if (result.rowCount > 0) {
      console.log('✅ Successfully updated admin@alliancewcs.com password to: Hatty1!');
      console.log('🔐 Password hash updated in database');
    } else {
      console.log('❌ No user found with email admin@alliancewcs.com');
      
      // Try to create the admin user if it doesn't exist
      console.log('🔄 Creating admin user...');
      const insertResult = await pool.query(`
        INSERT INTO users (email, password, role, created_at, updated_at)
        VALUES ($1, $2, 'admin', NOW(), NOW())
        ON CONFLICT (email) DO UPDATE SET 
          password = EXCLUDED.password,
          updated_at = NOW()
        RETURNING id, email, role
      `, ['admin@alliancewcs.com', hashedPassword]);
      
      console.log('✅ Admin user created/updated:', insertResult.rows[0]);
    }

    // Verify the update
    const verification = await pool.query(`
      SELECT id, email, role, created_at, updated_at 
      FROM users 
      WHERE email = 'admin@alliancewcs.com'
    `);
    
    if (verification.rows.length > 0) {
      console.log('🔍 Verification - Admin user details:');
      console.log(verification.rows[0]);
    }

  } catch (error) {
    console.error('❌ Error updating password:', error.message);
    
    // If users table doesn't exist, create it
    if (error.message.includes('does not exist')) {
      console.log('🔄 Creating users table...');
      await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          email VARCHAR(255) UNIQUE NOT NULL,
          password VARCHAR(255) NOT NULL,
          role VARCHAR(50) DEFAULT 'user',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      
      const hashedPassword = await bcrypt.hash('Hatty1!', 10);
      await pool.query(`
        INSERT INTO users (email, password, role)
        VALUES ('admin@alliancewcs.com', $1, 'admin')
      `, [hashedPassword]);
      
      console.log('✅ Users table created and admin user added');
    }
  } finally {
    await pool.end();
  }
}

updateAdminPassword();