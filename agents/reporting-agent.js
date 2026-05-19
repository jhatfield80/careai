#!/usr/bin/env node
// AllianceWCS Reporting Agent - Generates KPIs and performance metrics
require('/home/devadmin/alliancewcs/api/node_modules/dotenv').config({ path: '/home/devadmin/alliancewcs/.env' });

const { Pool } = require('/home/devadmin/alliancewcs/api/node_modules/pg');
const { handleException, logAudit: ehLogAudit, setupGracefulShutdown } = require('./lib/exception-handler');

const AGENT_NAME = 'reporting-agent';
let dbFailCount = 0;
let intervalHandle = null;

const pool = new Pool({
  host: 'localhost',
  port: 5433,
  user: 'alliancewcs',
  password: process.env.POSTGRES_PASSWORD,
  database: 'alliancewcs'
});

async function initDailyReportsTable() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS daily_reports (
        id SERIAL PRIMARY KEY,
        report_date DATE UNIQUE NOT NULL,
        metrics JSONB NOT NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('Daily reports table ready');
  } catch (error) {
    console.error('Failed to create daily_reports table:', error.message);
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

async function generateReports() {
  console.log('Reporting Agent running:', new Date().toISOString());
  
  try {
    const today = new Date().toISOString().split('T')[0];
    const metrics = await calculateKPIs();
    
    // Store metrics in daily_reports table
    await pool.query(
      `INSERT INTO daily_reports (report_date, metrics, created_at, updated_at)
       VALUES ($1, $2, NOW(), NOW())
       ON CONFLICT (report_date) 
       DO UPDATE SET metrics = $2, updated_at = NOW()`,
      [today, JSON.stringify(metrics)]
    );
    
    console.log('Daily report generated:', {
      date: today,
      new_referrals_today: metrics.referrals.new_today,
      conversion_rate: metrics.referrals.conversion_rate + '%',
      active_wounds: metrics.wounds.active_count,
      appointments_today: metrics.appointments.today_count
    });
    
    await logAudit('daily_report_generated', 'system', null, {
      report_date: today,
      total_metrics: Object.keys(metrics).length
    });
    
  } catch (error) {
    console.error('Report generation failed:', error.message);
    await logAudit('report_generation_error', 'system', null, { error: error.message });
  }
}

async function calculateKPIs() {
  const metrics = {};
  
  try {
    // Referral metrics
    metrics.referrals = await calculateReferralMetrics();
    
    // Wound metrics  
    metrics.wounds = await calculateWoundMetrics();
    
    // Email metrics
    metrics.emails = await calculateEmailMetrics();
    
    // Contact attempt metrics
    metrics.contact_attempts = await calculateContactAttemptMetrics();
    
    // Appointment metrics
    metrics.appointments = await calculateAppointmentMetrics();
    
    // Performance metrics
    metrics.performance = await calculatePerformanceMetrics();
    
    console.log('KPI calculation complete');
    return metrics;
    
  } catch (error) {
    console.error('Failed to calculate KPIs:', error.message);
    throw error;
  }
}

async function calculateReferralMetrics() {
  try {
    const today = new Date().toISOString().split('T')[0];
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekAgoStr = weekAgo.toISOString().split('T')[0];
    
    // New referrals today and this week
    const newReferralsQuery = `
      SELECT 
        COUNT(CASE WHEN DATE(created_at) = $1 THEN 1 END) as new_today,
        COUNT(CASE WHEN DATE(created_at) >= $2 THEN 1 END) as new_this_week,
        COUNT(*) as total_all_time
      FROM referrals
    `;
    
    const newReferralsResult = await pool.query(newReferralsQuery, [today, weekAgoStr]);
    const newReferrals = newReferralsResult.rows[0];
    
    // Referral conversion rate (scheduled+completed / total)
    const conversionQuery = `
      SELECT 
        COUNT(*) as total_referrals,
        COUNT(CASE WHEN status IN ('SCHEDULED', 'APPOINTMENT_COMPLETED') THEN 1 END) as converted_referrals
      FROM referrals
      WHERE created_at >= NOW() - INTERVAL '30 days'
    `;
    
    const conversionResult = await pool.query(conversionQuery);
    const conversion = conversionResult.rows[0];
    const conversionRate = conversion.total_referrals > 0 
      ? ((conversion.converted_referrals / conversion.total_referrals) * 100).toFixed(1)
      : 0;
    
    // Average time from referral to scheduled
    const avgTimeQuery = `
      SELECT AVG(EXTRACT(EPOCH FROM (a.created_at - r.created_at))/86400) as avg_days_to_schedule
      FROM referrals r
      JOIN appointments a ON r.id = a.referral_id
      WHERE r.created_at >= NOW() - INTERVAL '30 days'
      AND a.created_at >= r.created_at
    `;
    
    const avgTimeResult = await pool.query(avgTimeQuery);
    const avgDaysToSchedule = avgTimeResult.rows[0].avg_days_to_schedule 
      ? parseFloat(avgTimeResult.rows[0].avg_days_to_schedule).toFixed(1)
      : null;
    
    // Referrals by status breakdown
    const statusQuery = `
      SELECT status, COUNT(*) as count
      FROM referrals
      WHERE status != 'ARCHIVED'
      GROUP BY status
      ORDER BY count DESC
    `;
    
    const statusResult = await pool.query(statusQuery);
    const statusBreakdown = statusResult.rows.reduce((acc, row) => {
      acc[row.status] = parseInt(row.count);
      return acc;
    }, {});
    
    return {
      new_today: parseInt(newReferrals.new_today),
      new_this_week: parseInt(newReferrals.new_this_week),
      total_all_time: parseInt(newReferrals.total_all_time),
      conversion_rate: parseFloat(conversionRate),
      avg_days_to_schedule: avgDaysToSchedule ? parseFloat(avgDaysToSchedule) : null,
      status_breakdown: statusBreakdown
    };
    
  } catch (error) {
    console.error('Failed to calculate referral metrics:', error.message);
    return {};
  }
}

async function calculateWoundMetrics() {
  try {
    // Wound counts and healing rates
    const woundStatsQuery = `
      SELECT 
        COUNT(*) as total_wounds,
        COUNT(CASE WHEN status = 'Active' THEN 1 END) as active_count,
        COUNT(CASE WHEN status = 'Stalled' THEN 1 END) as stalled_count,
        COUNT(CASE WHEN status = 'Healed' THEN 1 END) as healed_count,
        AVG(healing_rate) as avg_healing_rate,
        AVG(CASE WHEN status = 'Healed' THEN 
          EXTRACT(EPOCH FROM (updated_at - created_at))/86400 
        END) as avg_days_to_closure
      FROM wounds
      WHERE created_at >= NOW() - INTERVAL '90 days'
    `;
    
    const woundStatsResult = await pool.query(woundStatsQuery);
    const stats = woundStatsResult.rows[0];
    
    // Recent wound alerts
    const alertsQuery = `
      SELECT 
        COUNT(*) as total_alerts,
        COUNT(CASE WHEN alert_type = 'stalled' THEN 1 END) as stalled_alerts,
        COUNT(CASE WHEN alert_type = 'deteriorating' THEN 1 END) as deteriorating_alerts,
        COUNT(CASE WHEN acknowledged = false THEN 1 END) as unacknowledged_alerts
      FROM wound_alerts
      WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'
    `;
    
    const alertsResult = await pool.query(alertsQuery);
    const alerts = alertsResult.rows[0];
    
    return {
      total_wounds: parseInt(stats.total_wounds),
      active_count: parseInt(stats.active_count),
      stalled_count: parseInt(stats.stalled_count),
      healed_count: parseInt(stats.healed_count),
      avg_healing_rate: stats.avg_healing_rate ? parseFloat(stats.avg_healing_rate).toFixed(1) : null,
      avg_days_to_closure: stats.avg_days_to_closure ? parseFloat(stats.avg_days_to_closure).toFixed(1) : null,
      recent_alerts: {
        total: parseInt(alerts.total_alerts),
        stalled: parseInt(alerts.stalled_alerts),
        deteriorating: parseInt(alerts.deteriorating_alerts),
        unacknowledged: parseInt(alerts.unacknowledged_alerts)
      }
    };
    
  } catch (error) {
    console.error('Failed to calculate wound metrics:', error.message);
    return {};
  }
}

async function calculateEmailMetrics() {
  try {
    const today = new Date().toISOString().split('T')[0];
    
    const emailQuery = `
      SELECT 
        COUNT(CASE WHEN DATE(processed_at) = $1 THEN 1 END) as processed_today,
        COUNT(CASE WHEN DATE(received_at) >= CURRENT_DATE - INTERVAL '7 days' THEN 1 END) as received_this_week,
        COUNT(CASE WHEN classified_as = 'new_referral' AND DATE(processed_at) = $1 THEN 1 END) as new_referrals_today,
        COUNT(CASE WHEN classified_as = 'voicemail' AND DATE(processed_at) = $1 THEN 1 END) as voicemails_today
      FROM intake_emails
      WHERE processed_at IS NOT NULL
    `;
    
    const emailResult = await pool.query(emailQuery, [today]);
    const emails = emailResult.rows[0];
    
    return {
      processed_today: parseInt(emails.processed_today),
      received_this_week: parseInt(emails.received_this_week),
      new_referrals_today: parseInt(emails.new_referrals_today),
      voicemails_today: parseInt(emails.voicemails_today)
    };
    
  } catch (error) {
    console.error('Failed to calculate email metrics:', error.message);
    return {};
  }
}

async function calculateContactAttemptMetrics() {
  try {
    const today = new Date().toISOString().split('T')[0];
    
    const contactQuery = `
      SELECT 
        COUNT(CASE WHEN DATE(attempted_at) = $1 THEN 1 END) as attempts_today,
        COUNT(CASE WHEN DATE(attempted_at) >= CURRENT_DATE - INTERVAL '7 days' THEN 1 END) as attempts_this_week,
        COUNT(CASE WHEN method = 'email' AND DATE(attempted_at) = $1 THEN 1 END) as email_attempts_today,
        COUNT(CASE WHEN method = 'phone' AND DATE(attempted_at) = $1 THEN 1 END) as phone_attempts_today,
        COUNT(CASE WHEN result LIKE '%success%' AND DATE(attempted_at) = $1 THEN 1 END) as successful_today
      FROM contact_attempts
    `;
    
    const contactResult = await pool.query(contactQuery, [today]);
    const contacts = contactResult.rows[0];
    
    return {
      attempts_today: parseInt(contacts.attempts_today),
      attempts_this_week: parseInt(contacts.attempts_this_week),
      email_attempts_today: parseInt(contacts.email_attempts_today),
      phone_attempts_today: parseInt(contacts.phone_attempts_today),
      successful_today: parseInt(contacts.successful_today)
    };
    
  } catch (error) {
    console.error('Failed to calculate contact attempt metrics:', error.message);
    return {};
  }
}

async function calculateAppointmentMetrics() {
  try {
    const today = new Date().toISOString().split('T')[0];
    const weekFromNow = new Date();
    weekFromNow.setDate(weekFromNow.getDate() + 7);
    const weekFromNowStr = weekFromNow.toISOString().split('T')[0];
    
    const appointmentQuery = `
      SELECT 
        COUNT(CASE WHEN DATE(scheduled_at) = $1 THEN 1 END) as today_count,
        COUNT(CASE WHEN DATE(scheduled_at) >= $1 AND DATE(scheduled_at) <= $2 THEN 1 END) as this_week_count,
        COUNT(CASE WHEN DATE(created_at) = $1 THEN 1 END) as scheduled_today,
        COUNT(CASE WHEN status = 'completed' AND DATE(scheduled_at) >= CURRENT_DATE - INTERVAL '7 days' THEN 1 END) as completed_this_week,
        COUNT(CASE WHEN status = 'no_show' AND DATE(scheduled_at) >= CURRENT_DATE - INTERVAL '7 days' THEN 1 END) as no_shows_this_week,
        COUNT(CASE WHEN status = 'cancelled' AND DATE(scheduled_at) >= CURRENT_DATE - INTERVAL '7 days' THEN 1 END) as cancelled_this_week
      FROM appointments
    `;
    
    const appointmentResult = await pool.query(appointmentQuery, [today, weekFromNowStr]);
    const appointments = appointmentResult.rows[0];
    
    return {
      today_count: parseInt(appointments.today_count),
      this_week_count: parseInt(appointments.this_week_count),
      scheduled_today: parseInt(appointments.scheduled_today),
      completed_this_week: parseInt(appointments.completed_this_week),
      no_shows_this_week: parseInt(appointments.no_shows_this_week),
      cancelled_this_week: parseInt(appointments.cancelled_this_week)
    };
    
  } catch (error) {
    console.error('Failed to calculate appointment metrics:', error.message);
    return {};
  }
}

async function calculatePerformanceMetrics() {
  try {
    // System performance metrics
    const performanceQuery = `
      SELECT 
        COUNT(CASE WHEN action LIKE '%_completed' AND DATE(created_at) = CURRENT_DATE THEN 1 END) as automated_actions_today,
        COUNT(CASE WHEN action LIKE '%_error' AND DATE(created_at) = CURRENT_DATE THEN 1 END) as errors_today,
        COUNT(CASE WHEN entity_type = 'referral' AND action = 'status_updated' AND DATE(created_at) = CURRENT_DATE THEN 1 END) as referral_updates_today,
        COUNT(CASE WHEN entity_type = 'appointment' AND action = 'appointment_scheduled' AND DATE(created_at) = CURRENT_DATE THEN 1 END) as appointments_scheduled_today
      FROM audit_logs
      WHERE created_at >= CURRENT_DATE
    `;
    
    const performanceResult = await pool.query(performanceQuery);
    const performance = performanceResult.rows[0];
    
    // Agent activity
    const agentQuery = `
      SELECT 
        COUNT(CASE WHEN user_id = 0 AND DATE(created_at) = CURRENT_DATE THEN 1 END) as agent_actions_today,
        COUNT(CASE WHEN user_id != 0 AND DATE(created_at) = CURRENT_DATE THEN 1 END) as human_actions_today
      FROM audit_logs
      WHERE created_at >= CURRENT_DATE
    `;
    
    const agentResult = await pool.query(agentQuery);
    const agents = agentResult.rows[0];
    
    return {
      automated_actions_today: parseInt(performance.automated_actions_today),
      errors_today: parseInt(performance.errors_today),
      referral_updates_today: parseInt(performance.referral_updates_today),
      appointments_scheduled_today: parseInt(performance.appointments_scheduled_today),
      agent_actions_today: parseInt(agents.agent_actions_today),
      human_actions_today: parseInt(agents.human_actions_today)
    };
    
  } catch (error) {
    console.error('Failed to calculate performance metrics:', error.message);
    return {};
  }
}

// Initialize and start reporting with health check
setupGracefulShutdown(AGENT_NAME, () => { if (intervalHandle) clearInterval(intervalHandle); });

async function safeGenerate() {
  try {
    await pool.query('SELECT 1');
    dbFailCount = 0;
    await generateReports();
  } catch (e) {
    if (e.message && (e.message.includes('connect') || e.message.includes('ECONNREFUSED'))) {
      dbFailCount++;
      if (dbFailCount >= 3) { await handleException(AGENT_NAME, e, { severity: 'critical' }); if (intervalHandle) clearInterval(intervalHandle); return; }
    }
    await handleException(AGENT_NAME, e, { severity: 'medium' });
  }
}

async function start() {
  await initDailyReportsTable();
  await ehLogAudit(AGENT_NAME, 'startup', 'system', null, { message: 'Reporting Agent started' });
  safeGenerate();
  intervalHandle = setInterval(safeGenerate, 60 * 60 * 1000);
  console.log(`[${AGENT_NAME}] Started - running every 60 minutes`);
}

start();