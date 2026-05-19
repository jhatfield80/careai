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

async function checkSyncedData() {
  try {
    console.log('=== Synced Data Counts ===');
    
    const counts = await Promise.all([
      pool.query('SELECT COUNT(*) FROM patients WHERE monday_item_id IS NOT NULL'),
      pool.query('SELECT COUNT(*) FROM wounds'),
      pool.query('SELECT COUNT(*) FROM expenses'),
      pool.query('SELECT COUNT(*) FROM projects'),
      pool.query('SELECT COUNT(*) FROM project_tasks'),
      pool.query('SELECT COUNT(*) FROM staff'),
      pool.query('SELECT COUNT(*) FROM job_roles'),
      pool.query('SELECT COUNT(*) FROM resources'),
      pool.query('SELECT COUNT(*) FROM budget_items'),
      pool.query('SELECT COUNT(*) FROM wound_metrics')
    ]);
    
    console.log(`Patients (with Monday ID): ${counts[0].rows[0].count}`);
    console.log(`Wounds: ${counts[1].rows[0].count}`);
    console.log(`Expenses: ${counts[2].rows[0].count}`);
    console.log(`Projects: ${counts[3].rows[0].count}`);
    console.log(`Project Tasks: ${counts[4].rows[0].count}`);
    console.log(`Staff: ${counts[5].rows[0].count}`);
    console.log(`Job Roles: ${counts[6].rows[0].count}`);
    console.log(`Resources: ${counts[7].rows[0].count}`);
    console.log(`Budget Items: ${counts[8].rows[0].count}`);
    console.log(`Wound Metrics: ${counts[9].rows[0].count}`);
    
    console.log('\n=== Sample Data ===');
    
    // Show sample wounds data
    const wounds = await pool.query('SELECT name, wound_location, status, monday_item_id FROM wounds LIMIT 3');
    console.log('\nSample Wounds:');
    wounds.rows.forEach(w => {
      console.log(`  ${w.name} - ${w.wound_location} (${w.status}) [Monday: ${w.monday_item_id}]`);
    });
    
    // Show sample expenses data
    const expenses = await pool.query('SELECT name, category, amount, status, monday_item_id FROM expenses LIMIT 3');
    console.log('\nSample Expenses:');
    expenses.rows.forEach(e => {
      console.log(`  ${e.name} - ${e.category} $${e.amount} (${e.status}) [Monday: ${e.monday_item_id}]`);
    });
    
    // Show sample projects
    const projects = await pool.query('SELECT name, status, total_budget, monday_item_id FROM projects LIMIT 3');
    console.log('\nSample Projects:');
    projects.rows.forEach(p => {
      console.log(`  ${p.name} - ${p.status} Budget: $${p.total_budget} [Monday: ${p.monday_item_id}]`);
    });
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

checkSyncedData();