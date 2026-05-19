// AllianceWCS Exception Handler - Shared module for all agents
const { Pool } = require('/home/devadmin/alliancewcs/api/node_modules/pg');
require('/home/devadmin/alliancewcs/api/node_modules/dotenv').config({ path: '/home/devadmin/alliancewcs/.env' });

const pool = new Pool({
  host: 'localhost', port: 5433, user: 'alliancewcs',
  password: process.env.POSTGRES_PASSWORD, database: 'alliancewcs'
});

// Ensure escalations table exists
async function initEscalationsTable() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS escalations (
        id SERIAL PRIMARY KEY,
        referral_id INT,
        agent_name VARCHAR(100) NOT NULL,
        reason TEXT NOT NULL,
        severity VARCHAR(20) NOT NULL DEFAULT 'medium',
        assigned_to VARCHAR(100),
        status VARCHAR(30) NOT NULL DEFAULT 'open',
        context JSONB,
        created_at TIMESTAMP DEFAULT NOW(),
        resolved_at TIMESTAMP
      )
    `);
  } catch (e) {
    console.error('[exception-handler] Failed to init escalations table:', e.message);
  }
}

initEscalationsTable();

async function logAudit(agentName, action, entityType, entityId, details) {
  try {
    await pool.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, created_at)
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      [0, `[${agentName}] ${action}`, entityType, entityId, typeof details === 'string' ? details : JSON.stringify(details)]
    );
  } catch (e) {
    console.error(`[${agentName}] Failed to log audit:`, e.message);
  }
}

async function escalate(agentName, referralId, reason, severity, context = {}) {
  try {
    const result = await pool.query(
      `INSERT INTO escalations (referral_id, agent_name, reason, severity, status, context, created_at)
       VALUES ($1, $2, $3, $4, 'open', $5, NOW()) RETURNING id`,
      [referralId, agentName, reason, severity, JSON.stringify(context)]
    );
    await logAudit(agentName, 'escalation_created', 'escalation', result.rows[0].id, { referral_id: referralId, reason, severity });
    console.log(`[${agentName}] Escalation #${result.rows[0].id} created: ${reason} (${severity})`);
    return result.rows[0].id;
  } catch (e) {
    console.error(`[${agentName}] Failed to create escalation:`, e.message);
    return null;
  }
}

async function handleException(agentName, error, context = {}) {
  const errorMsg = error?.message || String(error);
  const severity = context.severity || 'medium';
  
  console.error(`[${agentName}] EXCEPTION (${severity}):`, errorMsg);
  
  // Always log
  await logAudit(agentName, 'exception', context.entityType || 'system', context.entityId || null, {
    error: errorMsg, stack: error?.stack?.substring(0, 500), ...context
  });
  
  // Create escalation for medium+
  if (['medium', 'high', 'critical'].includes(severity)) {
    await escalate(agentName, context.referralId || null, `Exception: ${errorMsg}`, severity, context);
  }
  
  // Critical: flag for immediate review
  if (severity === 'critical') {
    console.error(`[${agentName}] *** CRITICAL EXCEPTION - IMMEDIATE REVIEW REQUIRED ***`);
  }
}

// Health check utility - returns a function that wraps setInterval with DB health monitoring
function createHealthCheckedInterval(agentName, fn, intervalMs) {
  let failCount = 0;
  let intervalHandle = null;
  
  const wrappedFn = async () => {
    try {
      await pool.query('SELECT 1');
      failCount = 0;
      await fn();
    } catch (e) {
      if (e.message && (e.message.includes('connect') || e.message.includes('ECONNREFUSED') || e.message.includes('timeout'))) {
        failCount++;
        console.error(`[${agentName}] DB connection failed (${failCount}/3):`, e.message);
        if (failCount >= 3) {
          console.error(`[${agentName}] *** DB connection failed 3x - stopping agent ***`);
          await handleException(agentName, e, { severity: 'critical', reason: 'DB connection lost' });
          if (intervalHandle) clearInterval(intervalHandle);
          return;
        }
      } else {
        await handleException(agentName, e, { severity: 'medium' });
      }
    }
  };
  
  wrappedFn(); // Run immediately
  intervalHandle = setInterval(wrappedFn, intervalMs);
  return intervalHandle;
}

// Graceful shutdown helper
function setupGracefulShutdown(agentName, cleanupFn) {
  const shutdown = async (signal) => {
    console.log(`[${agentName}] Received ${signal}, shutting down gracefully...`);
    await logAudit(agentName, 'shutdown', 'system', null, { signal });
    if (cleanupFn) await cleanupFn();
    process.exit(0);
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

module.exports = { handleException, escalate, logAudit, createHealthCheckedInterval, setupGracefulShutdown, pool };
