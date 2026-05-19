#!/usr/bin/env node
// AllianceWCS Fax Agent - Manages outbound fax queue
require('/home/devadmin/alliancewcs/api/node_modules/dotenv').config({ path: '/home/devadmin/alliancewcs/.env' });

const { handleException, escalate, logAudit, createHealthCheckedInterval, setupGracefulShutdown, pool } = require('./lib/exception-handler');

const AGENT_NAME = 'fax-agent';

async function initFaxTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS fax_queue (
      id SERIAL PRIMARY KEY,
      referral_id INT,
      recipient_fax VARCHAR(20),
      document_type VARCHAR(50) NOT NULL,
      document_data JSONB,
      status VARCHAR(30) NOT NULL DEFAULT 'queued',
      attempts INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT NOW(),
      sent_at TIMESTAMP,
      error TEXT
    )
  `);
  console.log(`[${AGENT_NAME}] Fax queue table ready`);
}

async function processFaxQueue() {
  console.log(`[${AGENT_NAME}] Processing fax queue:`, new Date().toISOString());
  
  const result = await pool.query(`
    SELECT fq.*, r.referring_provider, p.first_name, p.last_name
    FROM fax_queue fq
    LEFT JOIN referrals r ON fq.referral_id = r.id
    LEFT JOIN patients p ON r.patient_id = p.id
    WHERE fq.status IN ('queued', 'retry')
    AND fq.attempts < 3
    ORDER BY fq.created_at ASC
    LIMIT 10
  `);
  
  console.log(`[${AGENT_NAME}] Found ${result.rows.length} faxes to process`);
  
  for (const fax of result.rows) {
    try {
      // TODO: When SRFax credentials are available, send via SRFax API
      // For now, mark as pending_credentials
      await pool.query(
        `UPDATE fax_queue SET status = 'pending_credentials', attempts = attempts + 1 WHERE id = $1`,
        [fax.id]
      );
      
      await logAudit(AGENT_NAME, 'fax_queued', 'fax', fax.id, {
        document_type: fax.document_type,
        recipient: fax.recipient_fax,
        patient: `${fax.first_name || ''} ${fax.last_name || ''}`.trim(),
        status: 'pending_credentials'
      });
      
      console.log(`[${AGENT_NAME}] Fax #${fax.id} (${fax.document_type}) → pending_credentials`);
    } catch (e) {
      await handleException(AGENT_NAME, e, { severity: 'low', entityType: 'fax', entityId: fax.id });
      await pool.query(`UPDATE fax_queue SET error = $1, attempts = attempts + 1 WHERE id = $2`, [e.message, fax.id]);
    }
  }
}

async function main() {
  await initFaxTable();
  await logAudit(AGENT_NAME, 'startup', 'system', null, { message: 'Fax Agent started' });
  console.log(`[${AGENT_NAME}] Started - running every 10 minutes`);
}

setupGracefulShutdown(AGENT_NAME);
main().then(() => {
  createHealthCheckedInterval(AGENT_NAME, processFaxQueue, 10 * 60 * 1000);
}).catch(e => {
  console.error(`[${AGENT_NAME}] Fatal startup error:`, e.message);
  process.exit(1);
});
