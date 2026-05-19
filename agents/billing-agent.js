// AllianceWCS Billing & Revenue Cycle Agent
const { handleException, escalate, logAudit, createHealthCheckedInterval, setupGracefulShutdown, pool } = require('/home/devadmin/alliancewcs/agents/lib/exception-handler.js');

const AGENT_NAME = 'billing-agent';
const INTERVAL_MS = 15 * 60 * 1000;

// ============ CPT / ICD CODE MAPS ============

const CPT_MAP = {
  'debridement': ['97597', '97598'],
  'wound assessment': ['97610'],
  'wound care': ['97610'],
  'negative pressure': ['97605', '97606'],
  'npwt': ['97605', '97606'],
  'skin substitute': ['15271', '15272', '15273', '15274', '15275', '15276', '15277', '15278'],
  'evaluation': ['99211', '99212', '99213', '99214', '99215'],
  'default': ['99213', '97610'],
};

const ICD_MAP = {
  'pressure ulcer': 'L89.90',
  'pressure injury': 'L89.90',
  'pressure sore': 'L89.90',
  'diabetic ulcer': 'E11.621',
  'diabetic foot': 'E11.621',
  'diabetic wound': 'E11.621',
  'venous ulcer': 'I87.2',
  'venous stasis': 'I87.2',
  'arterial ulcer': 'I70.25',
  'surgical wound': 'T81.31XA',
  'dehiscence': 'T81.31XA',
  'laceration': 'T14.1',
  'burn': 'T30.0',
  'skin tear': 'L76.82',
};

// Timely filing deadlines by insurance type (days)
const FILING_DEADLINES = {
  'medicare': 365,
  'medicaid': 365,
  'tricare': 365,
  'default': 90, // commercial
  'blue cross': 180,
  'bcbs': 180,
  'aetna': 90,
  'cigna': 90,
  'unitedhealthcare': 90,
  'united healthcare': 90,
  'humana': 120,
  'anthem': 120,
  'kaiser': 90,
};

function getFilingDeadlineDays(insuranceProvider) {
  if (!insuranceProvider) return FILING_DEADLINES.default;
  const lower = insuranceProvider.toLowerCase();
  for (const [key, days] of Object.entries(FILING_DEADLINES)) {
    if (lower.includes(key)) return days;
  }
  return FILING_DEADLINES.default;
}

function assignCptCodes(woundType, appointmentType) {
  if (!woundType && !appointmentType) return CPT_MAP.default;
  const search = ((woundType || '') + ' ' + (appointmentType || '')).toLowerCase();
  for (const [key, codes] of Object.entries(CPT_MAP)) {
    if (key !== 'default' && search.includes(key)) return codes;
  }
  return CPT_MAP.default;
}

function assignIcdCodes(woundType) {
  if (!woundType) return ['L97.909']; // Unspecified ulcer
  const lower = woundType.toLowerCase();
  for (const [key, code] of Object.entries(ICD_MAP)) {
    if (lower.includes(key)) return [code];
  }
  return ['L97.909'];
}

// ============ TABLE INIT ============

async function initTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS billing_claims (
      id SERIAL PRIMARY KEY,
      referral_id INT,
      patient_id INT,
      appointment_id INT UNIQUE,
      insurance_provider VARCHAR(100),
      member_id VARCHAR(50),
      service_date DATE,
      cpt_codes JSONB DEFAULT '[]',
      icd_codes JSONB DEFAULT '[]',
      charge_amount DECIMAL(10,2) DEFAULT 0,
      status VARCHAR(30) DEFAULT 'pending_documentation',
      submitted_at TIMESTAMP,
      paid_at TIMESTAMP,
      paid_amount DECIMAL(10,2),
      denial_reason TEXT,
      timely_filing_deadline DATE,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS revenue_summary (
      id SERIAL PRIMARY KEY,
      report_date DATE UNIQUE,
      total_claims INT DEFAULT 0,
      pending_documentation INT DEFAULT 0,
      ready_to_submit INT DEFAULT 0,
      submitted INT DEFAULT 0,
      paid INT DEFAULT 0,
      denied INT DEFAULT 0,
      total_charged DECIMAL(12,2) DEFAULT 0,
      total_paid DECIMAL(12,2) DEFAULT 0,
      total_outstanding DECIMAL(12,2) DEFAULT 0,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `);
  console.log(`[${AGENT_NAME}] Tables initialized.`);
}

// ============ WORKFLOW ============

async function runBillingCycle() {
  console.log(`[${AGENT_NAME}] Starting billing cycle...`);
  let claimsCreated = 0, docsChecked = 0, urgentFlagged = 0, denialEscalated = 0;

  // 1. Auto-generate claims for completed appointments without one
  const { rows: completedAppts } = await pool.query(`
    SELECT a.id as appointment_id, a.patient_id, a.appointment_type, a.appointment_date as service_date, a.notes,
           p.insurance_provider, p.member_id,
           r.id as referral_id
    FROM appointments a
    JOIN patients p ON a.patient_id = p.id
    LEFT JOIN referrals r ON r.patient_id = a.patient_id
    LEFT JOIN billing_claims bc ON bc.appointment_id = a.id
    WHERE a.status = 'completed' AND bc.id IS NULL
    ORDER BY a.appointment_date DESC
    LIMIT 100
  `);

  for (const appt of completedAppts) {
    try {
      // Get wound info for code assignment
      const { rows: wounds } = await pool.query(
        'SELECT wound_type FROM wounds WHERE patient_id = $1 ORDER BY updated_at DESC LIMIT 1',
        [appt.patient_id]
      );
      const woundType = wounds[0]?.wound_type || null;
      const cptCodes = assignCptCodes(woundType, appt.appointment_type);
      const icdCodes = assignIcdCodes(woundType);
      const deadlineDays = getFilingDeadlineDays(appt.insurance_provider);
      const chargeAmount = cptCodes.length * 75; // Simplified charge estimate

      await pool.query(`
        INSERT INTO billing_claims (referral_id, patient_id, appointment_id, insurance_provider, member_id, service_date, cpt_codes, icd_codes, charge_amount, status, timely_filing_deadline)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending_documentation', $6::date + $10::int)
      `, [appt.referral_id, appt.patient_id, appt.appointment_id, appt.insurance_provider, appt.member_id, appt.service_date, JSON.stringify(cptCodes), JSON.stringify(icdCodes), chargeAmount, deadlineDays]);
      claimsCreated++;
    } catch (err) {
      if (!err.message.includes('duplicate key')) {
        await handleException(AGENT_NAME, err, { severity: 'low', entityType: 'appointment', entityId: appt.appointment_id });
      }
    }
  }

  // 2. Check documentation status — move pending → ready_to_submit
  const { rows: pendingClaims } = await pool.query(`
    SELECT bc.id, bc.patient_id, bc.appointment_id
    FROM billing_claims bc WHERE bc.status = 'pending_documentation'
    LIMIT 100
  `);

  for (const claim of pendingClaims) {
    try {
      const { rows: wounds } = await pool.query('SELECT id FROM wounds WHERE patient_id = $1 LIMIT 1', [claim.patient_id]);
      const { rows: apptNotes } = await pool.query("SELECT id FROM appointments WHERE id = $1 AND notes IS NOT NULL AND notes != ''", [claim.appointment_id]);
      if (wounds.length > 0 || apptNotes.length > 0) {
        await pool.query("UPDATE billing_claims SET status = 'ready_to_submit' WHERE id = $1", [claim.id]);
        docsChecked++;
      }
    } catch (err) {
      await handleException(AGENT_NAME, err, { severity: 'low', entityType: 'billing_claim', entityId: claim.id });
    }
  }

  // 3. Timely filing monitoring
  const { rows: urgentClaims } = await pool.query(`
    SELECT bc.id, bc.referral_id, bc.insurance_provider, bc.timely_filing_deadline, bc.status,
           p.first_name, p.last_name
    FROM billing_claims bc
    JOIN patients p ON bc.patient_id = p.id
    WHERE bc.status NOT IN ('paid', 'denied', 'submitted')
      AND bc.timely_filing_deadline IS NOT NULL
      AND bc.timely_filing_deadline <= CURRENT_DATE + INTERVAL '30 days'
    ORDER BY bc.timely_filing_deadline ASC
  `);

  for (const claim of urgentClaims) {
    const daysLeft = Math.ceil((new Date(claim.timely_filing_deadline) - new Date()) / (1000 * 60 * 60 * 24));
    if (daysLeft <= 14) {
      await escalate(AGENT_NAME, claim.referral_id, `CRITICAL: Claim #${claim.id} for ${claim.first_name || ''} ${claim.last_name || ''} — timely filing deadline in ${daysLeft} days (${claim.insurance_provider || 'Unknown'})`, 'critical', { claim_id: claim.id, days_left: daysLeft });
    } else if (daysLeft <= 30) {
      await escalate(AGENT_NAME, claim.referral_id, `Urgent: Claim #${claim.id} timely filing deadline in ${daysLeft} days`, 'high', { claim_id: claim.id, days_left: daysLeft });
    }
    urgentFlagged++;
  }

  // 4. Monitor denials
  const { rows: deniedClaims } = await pool.query(`
    SELECT bc.id, bc.referral_id, bc.denial_reason, p.first_name, p.last_name
    FROM billing_claims bc
    JOIN patients p ON bc.patient_id = p.id
    WHERE bc.status = 'denied'
      AND bc.id NOT IN (SELECT COALESCE((context->>'claim_id')::int, 0) FROM escalations WHERE agent_name = $1 AND reason LIKE 'Denied claim%' AND created_at > NOW() - INTERVAL '7 days')
    LIMIT 20
  `, [AGENT_NAME]);

  for (const claim of deniedClaims) {
    await escalate(AGENT_NAME, claim.referral_id, `Denied claim #${claim.id} for ${claim.first_name || ''} ${claim.last_name || ''} — needs appeal review. Reason: ${claim.denial_reason || 'Not specified'}`, 'high', { claim_id: claim.id });
    denialEscalated++;
  }

  // 5. Revenue summary
  const { rows: summary } = await pool.query(`
    SELECT
      COUNT(*) as total_claims,
      COUNT(*) FILTER (WHERE status = 'pending_documentation') as pending_documentation,
      COUNT(*) FILTER (WHERE status = 'ready_to_submit') as ready_to_submit,
      COUNT(*) FILTER (WHERE status = 'submitted') as submitted,
      COUNT(*) FILTER (WHERE status = 'paid') as paid,
      COUNT(*) FILTER (WHERE status = 'denied') as denied,
      COALESCE(SUM(charge_amount), 0) as total_charged,
      COALESCE(SUM(paid_amount), 0) as total_paid,
      COALESCE(SUM(CASE WHEN status NOT IN ('paid','denied') THEN charge_amount ELSE 0 END), 0) as total_outstanding
    FROM billing_claims
  `);

  const s = summary[0];
  await pool.query(`
    INSERT INTO revenue_summary (report_date, total_claims, pending_documentation, ready_to_submit, submitted, paid, denied, total_charged, total_paid, total_outstanding)
    VALUES (CURRENT_DATE, $1, $2, $3, $4, $5, $6, $7, $8, $9)
    ON CONFLICT (report_date) DO UPDATE SET
      total_claims = $1, pending_documentation = $2, ready_to_submit = $3, submitted = $4, paid = $5, denied = $6,
      total_charged = $7, total_paid = $8, total_outstanding = $9
  `, [s.total_claims, s.pending_documentation, s.ready_to_submit, s.submitted, s.paid, s.denied, s.total_charged, s.total_paid, s.total_outstanding]);

  await logAudit(AGENT_NAME, 'cycle_complete', 'system', null, { claims_created: claimsCreated, docs_checked: docsChecked, urgent_flagged: urgentFlagged, denial_escalated: denialEscalated, summary: s });
  console.log(`[${AGENT_NAME}] Cycle complete: ${claimsCreated} claims created, ${docsChecked} docs checked, ${urgentFlagged} urgent, ${denialEscalated} denials escalated`);
}

// ============ STARTUP ============

console.log(`[${AGENT_NAME}] Starting... (interval: ${INTERVAL_MS / 1000}s)`);
initTables().then(() => {
  const interval = createHealthCheckedInterval(AGENT_NAME, runBillingCycle, INTERVAL_MS);
  setupGracefulShutdown(AGENT_NAME, () => clearInterval(interval));
}).catch(err => {
  console.error(`[${AGENT_NAME}] Fatal: failed to init tables:`, err.message);
  process.exit(1);
});
