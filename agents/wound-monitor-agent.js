#!/usr/bin/env node
// AllianceWCS Wound Monitoring Agent - Monitors wound healing and flags issues
require('/home/devadmin/alliancewcs/api/node_modules/dotenv').config({ path: '/home/devadmin/alliancewcs/.env' });

const { Pool } = require('/home/devadmin/alliancewcs/api/node_modules/pg');
const { handleException, escalate, logAudit: ehLogAudit, setupGracefulShutdown } = require('./lib/exception-handler');
const { checkWoundEscalation, checkPatientRisk } = require('./lib/clinical-rules');

const AGENT_NAME = 'wound-monitor';
let dbFailCount = 0;
let intervalHandle = null;

const pool = new Pool({
  host: 'localhost',
  port: 5433,
  user: 'alliancewcs',
  password: process.env.POSTGRES_PASSWORD,
  database: 'alliancewcs'
});

async function initWoundAlertsTable() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS wound_alerts (
        id SERIAL PRIMARY KEY,
        wound_id INT REFERENCES wounds(id),
        alert_type VARCHAR(50) NOT NULL,
        message TEXT NOT NULL,
        severity VARCHAR(20) NOT NULL,
        acknowledged BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('Wound alerts table ready');
  } catch (error) {
    console.error('Failed to create wound_alerts table:', error.message);
  }
}

async function logAudit(action, entityType, entityId, details) {
  try {
    await pool.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, created_at)
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      [0, action, entityType, entityId, details]
    );
  } catch (error) {
    console.error('Failed to log audit:', error.message);
  }
}

async function monitorWounds() {
  console.log('Wound Monitor Agent running check:', new Date().toISOString());
  
  try {
    // Get all active wounds with patient info
    const woundsQuery = `
      SELECT w.id, w.patient_id, w.wound_type, w.location, w.status, 
             w.initial_area, w.current_area, w.healing_rate, w.updated_at,
             p.first_name, p.last_name
      FROM wounds w
      JOIN patients p ON w.patient_id = p.id
      WHERE w.status = 'Active'
      ORDER BY w.updated_at ASC
    `;
    
    const woundsResult = await pool.query(woundsQuery);
    console.log(`Monitoring ${woundsResult.rows.length} active wounds`);
    
    let stalledCount = 0;
    let deterioratingCount = 0;
    
    for (const wound of woundsResult.rows) {
      try {
        const lastUpdated = new Date(wound.updated_at);
        const daysSinceUpdate = (Date.now() - lastUpdated.getTime()) / (1000 * 60 * 60 * 24);
        
        // Check for stalled wounds: healing_rate < 10% AND status = 'Active' AND last updated > 7 days ago
        if (wound.healing_rate < 10 && daysSinceUpdate > 7) {
          await flagStalledWound(wound);
          stalledCount++;
        }
        
        // Check for deteriorating wounds: current_area > initial_area
        if (wound.current_area > wound.initial_area) {
          await flagDeterioratingWound(wound);
          deterioratingCount++;
        }
        
        // Clinical rules check
        const clinicalEscalations = checkWoundEscalation({
          ...wound, previous_area: wound.initial_area, notes: wound.notes || '', description: wound.description || ''
        });
        for (const ce of clinicalEscalations) {
          await escalate(AGENT_NAME, null, ce.reason, ce.severity, { wound_id: wound.id, type: ce.type });
        }
        
      } catch (error) {
        console.error(`Failed to process wound ${wound.id}:`, error.message);
        await logAudit('wound_monitor_error', 'wound', wound.id, { error: error.message });
      }
    }
    
    // Calculate and update wound metrics
    await updateWoundMetrics();
    
    console.log(`Wound monitoring complete: ${stalledCount} stalled, ${deterioratingCount} deteriorating`);
    await logAudit('wound_monitor_completed', 'system', null, {
      total_wounds: woundsResult.rows.length,
      stalled_wounds: stalledCount,
      deteriorating_wounds: deterioratingCount
    });
    
  } catch (error) {
    console.error('Wound monitoring process failed:', error.message);
    await logAudit('wound_monitor_process_error', 'system', null, { error: error.message });
  }
}

async function flagStalledWound(wound) {
  try {
    // Check if we already have an alert for this wound
    const existingAlert = await pool.query(
      `SELECT id FROM wound_alerts 
       WHERE wound_id = $1 AND alert_type = 'stalled' AND acknowledged = FALSE`,
      [wound.id]
    );
    
    if (existingAlert.rows.length > 0) {
      console.log(`Wound ${wound.id} already has stalled alert`);
      return;
    }
    
    // Update wound status to 'Stalled'
    await pool.query(
      `UPDATE wounds SET status = 'Stalled', updated_at = NOW() WHERE id = $1`,
      [wound.id]
    );
    
    // Create alert
    await pool.query(
      `INSERT INTO wound_alerts (wound_id, alert_type, message, severity, created_at)
       VALUES ($1, 'stalled', $2, 'high', NOW())`,
      [wound.id, `Wound healing has stalled. Healing rate: ${wound.healing_rate}%, Last update: ${wound.updated_at}`]
    );
    
    console.log(`Flagged wound ${wound.id} as stalled for patient ${wound.first_name} ${wound.last_name}`);
    
    await logAudit('wound_stalled', 'wound', wound.id, {
      patient_name: `${wound.first_name} ${wound.last_name}`,
      wound_location: wound.location,
      healing_rate: wound.healing_rate,
      days_since_update: Math.round((Date.now() - new Date(wound.updated_at).getTime()) / (1000 * 60 * 60 * 24))
    });
    
  } catch (error) {
    console.error(`Failed to flag stalled wound ${wound.id}:`, error.message);
  }
}

async function flagDeterioratingWound(wound) {
  try {
    // Check if we already have an alert for this wound
    const existingAlert = await pool.query(
      `SELECT id FROM wound_alerts 
       WHERE wound_id = $1 AND alert_type = 'deteriorating' AND acknowledged = FALSE`,
      [wound.id]
    );
    
    if (existingAlert.rows.length > 0) {
      console.log(`Wound ${wound.id} already has deteriorating alert`);
      return;
    }
    
    // Create alert
    const areaIncrease = wound.current_area - wound.initial_area;
    const percentIncrease = ((areaIncrease / wound.initial_area) * 100).toFixed(1);
    
    await pool.query(
      `INSERT INTO wound_alerts (wound_id, alert_type, message, severity, created_at)
       VALUES ($1, 'deteriorating', $2, 'critical', NOW())`,
      [wound.id, `Wound is deteriorating. Initial: ${wound.initial_area}cm², Current: ${wound.current_area}cm² (+${percentIncrease}%)`]
    );
    
    console.log(`Flagged wound ${wound.id} as deteriorating for patient ${wound.first_name} ${wound.last_name}`);
    
    await logAudit('wound_deteriorating', 'wound', wound.id, {
      patient_name: `${wound.first_name} ${wound.last_name}`,
      wound_location: wound.location,
      initial_area: wound.initial_area,
      current_area: wound.current_area,
      area_increase: areaIncrease,
      percent_increase: percentIncrease
    });
    
  } catch (error) {
    console.error(`Failed to flag deteriorating wound ${wound.id}:`, error.message);
  }
}

async function updateWoundMetrics() {
  try {
    console.log('Updating wound metrics...');
    
    // Calculate overall wound metrics
    const metricsQuery = `
      SELECT 
        COUNT(*) as total_wounds,
        COUNT(CASE WHEN status = 'Active' THEN 1 END) as active_wounds,
        COUNT(CASE WHEN status = 'Stalled' THEN 1 END) as stalled_wounds,
        AVG(healing_rate) as avg_healing_rate,
        AVG(CASE WHEN status = 'Healed' THEN 
          EXTRACT(EPOCH FROM (updated_at - created_at))/86400 
        END) as avg_days_to_closure
      FROM wounds
      WHERE created_at > NOW() - INTERVAL '90 days'
    `;
    
    const metricsResult = await pool.query(metricsQuery);
    const metrics = metricsResult.rows[0];
    
    // Update wound_metrics table
    await pool.query(
      `INSERT INTO wound_metrics (
        metric_date, total_wounds, active_wounds, stalled_wounds, 
        avg_healing_rate, avg_days_to_closure, created_at
      ) VALUES (CURRENT_DATE, $1, $2, $3, $4, $5, NOW())
       ON CONFLICT (metric_date) 
       DO UPDATE SET 
         total_wounds = $1, active_wounds = $2, stalled_wounds = $3,
         avg_healing_rate = $4, avg_days_to_closure = $5, updated_at = NOW()`,
      [
        metrics.total_wounds,
        metrics.active_wounds,
        metrics.stalled_wounds,
        metrics.avg_healing_rate,
        metrics.avg_days_to_closure
      ]
    );
    
    console.log('Wound metrics updated:', {
      total: metrics.total_wounds,
      active: metrics.active_wounds,
      stalled: metrics.stalled_wounds,
      avg_healing_rate: metrics.avg_healing_rate?.toFixed(1) + '%',
      avg_days_to_closure: metrics.avg_days_to_closure?.toFixed(1)
    });
    
  } catch (error) {
    console.error('Failed to update wound metrics:', error.message);
  }
}

// Initialize and start monitoring with health check
setupGracefulShutdown(AGENT_NAME, () => { if (intervalHandle) clearInterval(intervalHandle); });

async function safeMonitorWounds() {
  try {
    await pool.query('SELECT 1');
    dbFailCount = 0;
    await monitorWounds();
  } catch (e) {
    if (e.message && (e.message.includes('connect') || e.message.includes('ECONNREFUSED'))) {
      dbFailCount++;
      if (dbFailCount >= 3) {
        await handleException(AGENT_NAME, e, { severity: 'critical', reason: 'DB connection lost' });
        if (intervalHandle) clearInterval(intervalHandle);
        return;
      }
    }
    await handleException(AGENT_NAME, e, { severity: 'medium' });
  }
}

async function start() {
  await initWoundAlertsTable();
  await ehLogAudit(AGENT_NAME, 'startup', 'system', null, { message: 'Wound Monitor Agent started' });
  safeMonitorWounds();
  intervalHandle = setInterval(safeMonitorWounds, 30 * 60 * 1000);
  console.log(`[${AGENT_NAME}] Started - running every 30 minutes`);
}

start();