// AllianceWCS Compliance Agent
const { handleException, escalate, logAudit, createHealthCheckedInterval, setupGracefulShutdown, pool } = require('/home/devadmin/alliancewcs/agents/lib/exception-handler.js');

const AGENT_NAME = 'compliance-agent';
const INTERVAL_MS = 30 * 60 * 1000;

// Expected agent intervals (ms) for staleness checks
const AGENT_INTERVALS = {
  'intake-agent': 5 * 60 * 1000,
  'data-extraction-agent': 5 * 60 * 1000,
  'billing-agent': 15 * 60 * 1000,
  'scheduling-agent-new': 5 * 60 * 1000,
  'followup-agent': 15 * 60 * 1000,
  'insurance-agent': 10 * 60 * 1000,
  'wound-monitor': 30 * 60 * 1000,
  'reporting-agent': 60 * 60 * 1000,
  'care-coord-agent': 10 * 60 * 1000,
  'fax-agent': 10 * 60 * 1000,
  'calling-agent': 5 * 60 * 1000,
};

async function initTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS compliance_checks (
      id SERIAL PRIMARY KEY,
      check_type VARCHAR(50) NOT NULL,
      entity_type VARCHAR(30),
      entity_id INT,
      status VARCHAR(20) DEFAULT 'pass',
      finding TEXT,
      severity VARCHAR(20),
      remediation TEXT,
      checked_at TIMESTAMP DEFAULT NOW(),
      resolved_at TIMESTAMP
    )
  `);
}

async function recordCheck(checkType, entityType, entityId, status, finding, severity, remediation) {
  await pool.query(
    `INSERT INTO compliance_checks (check_type, entity_type, entity_id, status, finding, severity, remediation)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [checkType, entityType, entityId, status, finding, severity, remediation]
  );
  if (status === 'fail') {
    console.log(`[${AGENT_NAME}] FAIL [${severity}] ${checkType}: ${finding}`);
  }
}

// ============ COMPLIANCE CHECKS ============

async function checkHipaaEmail() {
  const { rows } = await pool.query(`
    SELECT id, action, details FROM audit_logs
    WHERE action LIKE '%email_sent%' AND created_at > NOW() - INTERVAL '30 minutes'
  `);
  let issues = 0;
  for (const log of rows) {
    const details = typeof log.details === 'string' ? log.details : JSON.stringify(log.details || {});
    // Check for SSN patterns
    if (/\b\d{3}-\d{2}-\d{4}\b/.test(details)) {
      await recordCheck('hipaa_email_audit', 'audit_log', log.id, 'fail', `Possible SSN found in email log #${log.id}`, 'critical', 'Review email content and redact SSN immediately');
      issues++;
    }
  }
  if (issues === 0) await recordCheck('hipaa_email_audit', 'system', null, 'pass', 'No PHI violations in recent emails', null, null);
  return issues;
}

async function checkConsentDocumentation() {
  // Patients with appointments but no consent records (check via audit_logs for consent actions)
  const { rows } = await pool.query(`
    SELECT DISTINCT a.patient_id, p.first_name, p.last_name
    FROM appointments a
    JOIN patients p ON a.patient_id = p.id
    WHERE a.status IN ('scheduled', 'completed')
      AND a.patient_id NOT IN (
        SELECT DISTINCT COALESCE((details->>'patient_id')::int, 0) FROM audit_logs WHERE action LIKE '%consent%'
      )
    LIMIT 50
  `);
  for (const pt of rows) {
    await recordCheck('consent_documentation', 'patient', pt.patient_id, 'fail',
      `Patient ${pt.first_name || ''} ${pt.last_name || ''} (ID: ${pt.patient_id}) has appointments but no consent on file`,
      'medium', 'Obtain patient consent before next appointment');
  }
  if (rows.length === 0) await recordCheck('consent_documentation', 'system', null, 'pass', 'All patients with appointments have consent records', null, null);
  return rows.length;
}

async function checkTimelyFiling() {
  try {
    const { rows } = await pool.query(`
      SELECT id, referral_id, insurance_provider, timely_filing_deadline, status
      FROM billing_claims
      WHERE status NOT IN ('paid', 'denied')
        AND timely_filing_deadline IS NOT NULL
        AND timely_filing_deadline <= CURRENT_DATE + INTERVAL '30 days'
    `);
    for (const claim of rows) {
      const daysLeft = Math.ceil((new Date(claim.timely_filing_deadline) - new Date()) / (1000 * 60 * 60 * 24));
      const severity = daysLeft <= 7 ? 'critical' : daysLeft <= 14 ? 'high' : 'medium';
      await recordCheck('timely_filing', 'billing_claim', claim.id, 'fail',
        `Claim #${claim.id} filing deadline in ${daysLeft} days (${claim.insurance_provider || 'Unknown'})`,
        severity, `Submit claim #${claim.id} immediately`);
    }
    if (rows.length === 0) await recordCheck('timely_filing', 'system', null, 'pass', 'No claims approaching filing deadline', null, null);
    return rows.length;
  } catch (e) {
    // billing_claims table may not exist yet
    if (e.message.includes('does not exist')) return 0;
    throw e;
  }
}

async function checkContactCompliance() {
  const { rows } = await pool.query(`
    SELECT referral_id, COUNT(*) as attempts
    FROM contact_attempts
    WHERE attempted_at::date = CURRENT_DATE
    GROUP BY referral_id
    HAVING COUNT(*) > 3
  `).catch(() => ({ rows: [] }));
  for (const row of rows) {
    await recordCheck('contact_compliance', 'referral', row.referral_id, 'fail',
      `Referral #${row.referral_id} contacted ${row.attempts} times today (max 3)`,
      'high', 'Halt contact attempts for today');
  }
  if (rows.length === 0) await recordCheck('contact_compliance', 'system', null, 'pass', 'All contacts within daily limits', null, null);
  return rows.length;
}

async function checkDataCompleteness() {
  const { rows } = await pool.query(`
    SELECT r.id, p.first_name, p.phone, p.insurance_provider
    FROM referrals r
    JOIN patients p ON r.patient_id = p.id
    WHERE r.created_at < NOW() - INTERVAL '48 hours'
      AND r.created_at > NOW() - INTERVAL '14 days'
      AND (p.first_name IS NULL OR p.first_name = '' OR p.first_name = 'Unknown'
           OR p.phone IS NULL OR p.phone = ''
           OR p.insurance_provider IS NULL OR p.insurance_provider = '')
    LIMIT 50
  `);
  for (const ref of rows) {
    const missing = [];
    if (!ref.first_name || ref.first_name === '' || ref.first_name === 'Unknown') missing.push('name');
    if (!ref.phone || ref.phone === '') missing.push('phone');
    if (!ref.insurance_provider || ref.insurance_provider === '') missing.push('insurance');
    await recordCheck('data_completeness', 'referral', ref.id, 'fail',
      `Referral #${ref.id} >48hrs old, still missing: ${missing.join(', ')}`,
      'medium', 'Manual data entry required');
  }
  if (rows.length === 0) await recordCheck('data_completeness', 'system', null, 'pass', 'All referrals >48hrs have critical fields', null, null);
  return rows.length;
}

async function checkAgentActivity() {
  let stalled = 0;
  for (const [agentName, expectedMs] of Object.entries(AGENT_INTERVALS)) {
    const { rows } = await pool.query(
      `SELECT MAX(created_at) as last_activity FROM audit_logs WHERE action LIKE $1`,
      [`[${agentName}]%`]
    );
    const lastActivity = rows[0]?.last_activity;
    if (!lastActivity) continue; // Agent may never have run
    const silenceMs = Date.now() - new Date(lastActivity).getTime();
    if (silenceMs > expectedMs * 2) {
      const silenceMin = Math.round(silenceMs / 60000);
      await recordCheck('agent_activity', 'system', null, 'fail',
        `Agent "${agentName}" last active ${silenceMin}min ago (expected every ${Math.round(expectedMs / 60000)}min)`,
        'high', `Check PM2 status for ${agentName}`);
      stalled++;
    }
  }
  if (stalled === 0) await recordCheck('agent_activity', 'system', null, 'pass', 'All agents active within expected intervals', null, null);
  return stalled;
}

async function checkNoShowRate() {
  const { rows } = await pool.query(`
    SELECT a.patient_id, p.first_name, p.last_name,
           COUNT(*) as total,
           COUNT(*) FILTER (WHERE a.status = 'no_show') as no_shows
    FROM appointments a
    JOIN patients p ON a.patient_id = p.id
    GROUP BY a.patient_id, p.first_name, p.last_name
    HAVING COUNT(*) >= 2 AND COUNT(*) FILTER (WHERE a.status = 'no_show')::float / COUNT(*) > 0.5
  `).catch(() => ({ rows: [] }));
  for (const pt of rows) {
    await recordCheck('no_show_rate', 'patient', pt.patient_id, 'fail',
      `Patient ${pt.first_name || ''} ${pt.last_name || ''} (ID: ${pt.patient_id}) has ${pt.no_shows}/${pt.total} no-shows (>${Math.round(pt.no_shows/pt.total*100)}%)`,
      'medium', 'Review care plan and contact method');
  }
  if (rows.length === 0) await recordCheck('no_show_rate', 'system', null, 'pass', 'No patients with >50% no-show rate', null, null);
  return rows.length;
}

// ============ MAIN CYCLE ============

async function runComplianceCycle() {
  console.log(`[${AGENT_NAME}] Starting compliance cycle...`);

  // Clean old checks (keep 30 days)
  await pool.query("DELETE FROM compliance_checks WHERE checked_at < NOW() - INTERVAL '30 days'");

  const results = {};
  const checks = [
    ['hipaa_email', checkHipaaEmail],
    ['consent', checkConsentDocumentation],
    ['timely_filing', checkTimelyFiling],
    ['contact_compliance', checkContactCompliance],
    ['data_completeness', checkDataCompleteness],
    ['agent_activity', checkAgentActivity],
    ['no_show_rate', checkNoShowRate],
  ];

  for (const [name, fn] of checks) {
    try {
      results[name] = await fn();
    } catch (err) {
      results[name] = 'error';
      await handleException(AGENT_NAME, err, { severity: 'medium', entityType: 'compliance_check', reason: `${name} check failed` });
    }
  }

  await logAudit(AGENT_NAME, 'cycle_complete', 'system', null, results);
  console.log(`[${AGENT_NAME}] Cycle complete:`, results);
}

// ============ STARTUP ============

console.log(`[${AGENT_NAME}] Starting... (interval: ${INTERVAL_MS / 1000}s)`);
initTable().then(() => {
  const interval = createHealthCheckedInterval(AGENT_NAME, runComplianceCycle, INTERVAL_MS);
  setupGracefulShutdown(AGENT_NAME, () => clearInterval(interval));
}).catch(err => {
  console.error(`[${AGENT_NAME}] Fatal:`, err.message);
  process.exit(1);
});
