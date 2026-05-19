const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: 'localhost',
  port: 5433,
  database: 'alliancewcs',
  user: 'alliancewcs',
  password: process.env.POSTGRES_PASSWORD
});

async function migrateAdvancedMD() {
  try {
    console.log('🔄 Starting AdvancedMD database migration...');

    // Add missing columns to patients table
    const alterQueries = [
      `ALTER TABLE patients ADD COLUMN IF NOT EXISTS medical_history TEXT`,
      `ALTER TABLE patients ADD COLUMN IF NOT EXISTS allergies JSONB`,
      `ALTER TABLE patients ADD COLUMN IF NOT EXISTS current_medications JSONB`,
      `ALTER TABLE patients ADD COLUMN IF NOT EXISTS advancedmd_patient_id VARCHAR(100) UNIQUE`,
      `ALTER TABLE patients ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active'`,
      `ALTER TABLE patients ADD COLUMN IF NOT EXISTS source VARCHAR(50) DEFAULT 'manual'`,
      `ALTER TABLE patients ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`
    ];

    for (const query of alterQueries) {
      try {
        await pool.query(query);
        console.log('✅ Executed:', query.split('ADD COLUMN IF NOT EXISTS')[1]?.split(' ')[0] || 'migration');
      } catch (error) {
        if (error.message.includes('already exists')) {
          console.log('⏭️  Column already exists, skipping...');
        } else {
          console.error('❌ Error:', error.message);
        }
      }
    }

    // Create indexes for better performance
    const indexQueries = [
      `CREATE INDEX IF NOT EXISTS idx_patients_advancedmd_id ON patients(advancedmd_patient_id)`,
      `CREATE INDEX IF NOT EXISTS idx_patients_status ON patients(status)`,
      `CREATE INDEX IF NOT EXISTS idx_patients_source ON patients(source)`
    ];

    for (const query of indexQueries) {
      try {
        await pool.query(query);
        console.log('✅ Created index:', query.split('idx_')[1]?.split(' ')[0] || 'index');
      } catch (error) {
        if (error.message.includes('already exists')) {
          console.log('⏭️  Index already exists, skipping...');
        } else {
          console.error('❌ Index error:', error.message);
        }
      }
    }

    // Create AdvancedMD integration logs table
    const logTableQuery = `
      CREATE TABLE IF NOT EXISTS advancedmd_sync_logs (
        id SERIAL PRIMARY KEY,
        sync_type VARCHAR(50),
        status VARCHAR(20),
        records_processed INT DEFAULT 0,
        records_successful INT DEFAULT 0,
        records_failed INT DEFAULT 0,
        error_details JSONB,
        started_at TIMESTAMP DEFAULT NOW(),
        completed_at TIMESTAMP,
        created_by VARCHAR(100)
      )
    `;

    await pool.query(logTableQuery);
    console.log('✅ Created AdvancedMD sync logs table');

    console.log('🎉 AdvancedMD database migration completed successfully!');

    // Test database connection
    const testQuery = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'patients' 
      ORDER BY ordinal_position
    `);
    
    console.log('\n📋 Current patients table structure:');
    testQuery.rows.forEach(row => {
      console.log(`  - ${row.column_name}: ${row.data_type}`);
    });

  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Run migration if this file is executed directly
if (require.main === module) {
  migrateAdvancedMD();
}

module.exports = { migrateAdvancedMD };