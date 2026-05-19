#!/usr/bin/env node
require('/home/devadmin/alliancewcs/api/node_modules/dotenv').config({ path: '/home/devadmin/alliancewcs/.env' });
const { Pool } = require('/home/devadmin/alliancewcs/api/node_modules/pg');

const pool = new Pool({
  host: 'localhost',
  port: 5433,
  user: 'alliancewcs',
  password: process.env.POSTGRES_PASSWORD,
  database: 'alliancewcs'
});

async function checkTables() {
  try {
    const result = await pool.query(`
      SELECT table_name, column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'public'
      ORDER BY table_name, ordinal_position;
    `);
    
    console.log('=== Current Database Tables ===');
    let currentTable = '';
    for (const row of result.rows) {
      if (row.table_name !== currentTable) {
        currentTable = row.table_name;
        console.log(`\n${currentTable.toUpperCase()}:`);
      }
      console.log(`  ${row.column_name} (${row.data_type}${row.is_nullable === 'YES' ? ', nullable' : ''})`);
    }
    
    console.log('\n=== Existing Referrals Count ===');
    const referralsCount = await pool.query('SELECT COUNT(*) FROM referrals');
    console.log(`Referrals: ${referralsCount.rows[0].count}`);
    
    const ordersCount = await pool.query('SELECT COUNT(*) FROM orders');
    console.log(`Orders: ${ordersCount.rows[0].count}`);
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

checkTables();