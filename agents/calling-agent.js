#!/usr/bin/env node
// AllianceWCS Outbound Calling Agent - Manages call queue
require('/home/devadmin/alliancewcs/api/node_modules/dotenv').config({ path: '/home/devadmin/alliancewcs/.env' });

const { handleException, escalate, logAudit, createHealthCheckedInterval, setupGracefulShutdown, pool } = require('./lib/exception-handler');

const AGENT_NAME = 'calling-agent';

const CALL_SCRIPTS = {
  appointment_scheduling: (data) => `Hello, this is AllianceWCS calling for ${data.patient_name}. We have received a referral for wound care services and would like to schedule your appointment. Please call us back at your earliest convenience or press 1 to be connected to our scheduling team.`,
  appointment_reminder: (data) => `Hello ${data.patient_name}, this is a reminder from AllianceWCS that you have a wound care appointment scheduled for ${data.appointment_date} at ${data.appointment_time} with ${data.provider_name}. Please arrive 15 minutes early. If you need to reschedule, please call us back.`,
  follow_up: (data) => `Hello ${data.patient_name}, this is AllianceWCS following up on your wound care referral. We have been trying to reach you to schedule your appointment. Please call us back at your earliest convenience.`,
  insurance_verification: (data) => `Hello ${data.patient_name}, this is AllianceWCS calling regarding your insurance verification for wound care services. We need some additional information. Please call us back at your earliest convenience.`
};

async function initCallTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS call_queue (
      id SERIAL PRIMARY KEY,
      referral_id INT,
      patient_id INT,
      phone_number VARCHAR(20),
      call_type VARCHAR(50) NOT NULL,
      script TEXT,
      status VARCHAR(30) NOT NULL DEFAULT 'queued',
      attempts INT DEFAULT 0,
      max_attempts INT DEFAULT 3,
      created_at TIMESTAMP DEFAULT NOW(),
      scheduled_for TIMESTAMP,
      completed_at TIMESTAMP,
      result VARCHAR(50),
      notes TEXT,
      recording_url TEXT
    )
  `);
  console.log(`[${AGENT_NAME}] Call queue table ready`);
}

async function processCallQueue() {
  console.log(`[${AGENT_NAME}] Processing call queue:`, new Date().toISOString());
  
  const result = await pool.query(`
    SELECT cq.*, p.first_name, p.last_name
    FROM call_queue cq
    LEFT JOIN patients p ON cq.patient_id = p.id
    WHERE cq.status IN ('queued', 'retry')
    AND cq.attempts < cq.max_attempts
    AND (cq.scheduled_for IS NULL OR cq.scheduled_for <= NOW())
    ORDER BY cq.created_at ASC
    LIMIT 10
  `);
  
  console.log(`[${AGENT_NAME}] Found ${result.rows.length} calls to process`);
  
  for (const call of result.rows) {
    try {
      // Generate script if not already set
      if (!call.script && CALL_SCRIPTS[call.call_type]) {
        const script = CALL_SCRIPTS[call.call_type]({
          patient_name: `${call.first_name || ''} ${call.last_name || ''}`.trim() || 'Patient'
        });
        await pool.query(`UPDATE call_queue SET script = $1 WHERE id = $2`, [script, call.id]);
      }
      
      // TODO: When Twilio + ElevenLabs creds are available, make real calls
      await pool.query(
        `UPDATE call_queue SET status = 'pending_credentials', attempts = attempts + 1 WHERE id = $1`,
        [call.id]
      );
      
      await logAudit(AGENT_NAME, 'call_queued', 'call', call.id, {
        call_type: call.call_type,
        phone: call.phone_number,
        patient: `${call.first_name || ''} ${call.last_name || ''}`.trim(),
        status: 'pending_credentials'
      });
      
      console.log(`[${AGENT_NAME}] Call #${call.id} (${call.call_type}) → pending_credentials`);
      
      // If max attempts reached, escalate
      if (call.attempts + 1 >= call.max_attempts) {
        await escalate(AGENT_NAME, call.referral_id, `Max call attempts reached for ${call.call_type} call to ${call.phone_number}`, 'medium', { call_id: call.id });
      }
    } catch (e) {
      await handleException(AGENT_NAME, e, { severity: 'low', entityType: 'call', entityId: call.id });
      await pool.query(`UPDATE call_queue SET notes = $1, attempts = attempts + 1 WHERE id = $2`, [e.message, call.id]);
    }
  }
}

async function main() {
  await initCallTable();
  await logAudit(AGENT_NAME, 'startup', 'system', null, { message: 'Calling Agent started' });
  console.log(`[${AGENT_NAME}] Started - running every 5 minutes`);
}

setupGracefulShutdown(AGENT_NAME);
main().then(() => {
  createHealthCheckedInterval(AGENT_NAME, processCallQueue, 5 * 60 * 1000);
}).catch(e => {
  console.error(`[${AGENT_NAME}] Fatal startup error:`, e.message);
  process.exit(1);
});
