#!/usr/bin/env node
// AllianceWCS Follow-Up Agent - Manages patient follow-ups and appointment reminders
require('/home/devadmin/alliancewcs/api/node_modules/dotenv').config({ path: '/home/devadmin/alliancewcs/.env' });

const { Pool } = require('/home/devadmin/alliancewcs/api/node_modules/pg');
const { handleException, escalate, logAudit: ehLogAudit, setupGracefulShutdown } = require('./lib/exception-handler');

const AGENT_NAME = 'followup-agent';

const pool = new Pool({
  host: 'localhost',
  port: 5433,
  user: 'alliancewcs',
  password: process.env.POSTGRES_PASSWORD,
  database: 'alliancewcs'
});

// MS Graph configuration
const TENANT_ID = process.env.MS_TENANT_ID || 'DEMO_TENANT_ID';
const CLIENT_ID = process.env.MS_CLIENT_ID || 'DEMO_CLIENT_ID';
const CLIENT_SECRET = process.env.MS_CLIENT_SECRET || 'DEMO_SECRET';
const INTAKE_EMAIL = process.env.INTAKE_EMAIL || 'intake@alliancewcs.com';

let cachedToken = null;
let tokenExpiry = 0;
let dbFailCount = 0;
let intervalHandle = null;

async function getAccessToken() {
  if (cachedToken && Date.now() < tokenExpiry - 60000) return cachedToken;
  
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    scope: 'https://graph.microsoft.com/.default',
    client_secret: CLIENT_SECRET,
    grant_type: 'client_credentials'
  });
  
  const response = await fetch(`https://login.microsoftonline.com/${TENANT_ID}/oauth2/v2.0/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString()
  });
  
  const data = await response.json();
  if (data.error) throw new Error(`Auth: ${data.error_description || data.error}`);
  
  cachedToken = data.access_token;
  tokenExpiry = Date.now() + (data.expires_in * 1000);
  return cachedToken;
}

async function sendEmail(to, subject, htmlBody) {
  try {
    const token = await getAccessToken();
    const message = {
      subject,
      body: { contentType: 'HTML', content: htmlBody },
      toRecipients: [{ emailAddress: { address: to } }]
    };
    
    const resp = await fetch(`https://graph.microsoft.com/v1.0/users/${INTAKE_EMAIL}/sendMail`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ message, saveToSentItems: true })
    });
    
    if (!resp.ok && resp.status !== 202) {
      const errText = await resp.text().catch(() => '');
      throw new Error(`HTTP ${resp.status}: ${errText.substring(0, 200)}`);
    }
    
    console.log(`[${AGENT_NAME}] Email sent to ${to}: ${subject}`);
    return true;
  } catch (error) {
    console.error(`[${AGENT_NAME}] Failed to send email to ${to}:`, error.message);
    return false;
  }
}

async function logAudit(action, entityType, entityId, details) {
  try {
    await pool.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, created_at)
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      [0, `[${AGENT_NAME}] ${action}`, entityType, entityId, typeof details === 'string' ? details : JSON.stringify(details)]
    );
  } catch (error) {
    console.error('Failed to log audit:', error.message);
  }
}

// Queue a call
async function queueCall(referralId, patientId, phone, callType) {
  try {
    await pool.query(
      `INSERT INTO call_queue (referral_id, patient_id, phone_number, call_type, status, created_at)
       VALUES ($1, $2, $3, $4, 'queued', NOW())`,
      [referralId, patientId, phone, callType]
    );
  } catch (e) { console.error(`[${AGENT_NAME}] Failed to queue call:`, e.message); }
}

// Email templates by attempt number
function getFollowUpEmailTemplate(attemptNumber, referral) {
  const name = `${referral.first_name} ${referral.last_name}`;
  if (attemptNumber <= 1) {
    return {
      subject: `Follow-up: AllianceWCS Wound Care Referral`,
      body: `<p>Dear ${name},</p><p>We are following up regarding your wound care referral with AllianceWCS.</p><p>We attempted to contact you previously and would like to schedule your appointment. Please contact us at your earliest convenience:</p><ul><li>Email: intake@alliancewcs.com</li><li>Reply to this email</li></ul><p>If you no longer need our services, please let us know so we can update your referral status.</p><p>Best regards,<br>AllianceWCS Care Team</p>`
    };
  } else if (attemptNumber === 2) {
    return {
      subject: `Second Follow-up: AllianceWCS Wound Care - Action Needed`,
      body: `<p>Dear ${name},</p><p>This is our second attempt to reach you regarding your wound care referral with AllianceWCS.</p><p>Timely wound care is important for your health outcomes. We have availability and would like to get you scheduled as soon as possible.</p><p><strong>Please respond to this email or call us to schedule your appointment.</strong></p><p>If we don't hear from you, we will make one final attempt before notifying your referring provider.</p><p>Best regards,<br>AllianceWCS Care Team<br>intake@alliancewcs.com</p>`
    };
  } else {
    return {
      subject: `Final Notice: AllianceWCS Wound Care Referral`,
      body: `<p>Dear ${name},</p><p>This is our final attempt to contact you regarding your wound care referral.</p><p>We have made multiple attempts to reach you to schedule your wound care appointment. Without a response, we will be notifying your referring provider that we were unable to establish contact.</p><p><strong>If you still wish to receive wound care services, please contact us immediately:</strong></p><ul><li>Email: intake@alliancewcs.com</li><li>Reply to this email</li></ul><p>We want to ensure you receive the care you need.</p><p>Best regards,<br>AllianceWCS Care Team</p>`
    };
  }
}

setupGracefulShutdown(AGENT_NAME, () => { if (intervalHandle) clearInterval(intervalHandle); });

async function processFollowUps() {
  console.log('Follow-Up Agent running:', new Date().toISOString());
  
  try {
    await processContactAttemptFollowUps();
    await processAppointmentReminders();
    await processNoShowFollowUps();
    
  } catch (error) {
    console.error('Follow-up process failed:', error.message);
    await logAudit('followup_process_error', 'system', null, { error: error.message });
  }
}

async function processContactAttemptFollowUps() {
  try {
    // Find referrals with status 'CONTACT_ATTEMPTED' where last contact was > 24 hours ago
    const query = `
      SELECT r.id, r.patient_id, r.status,
             p.first_name, p.last_name, p.phone, p.email,
             ca.attempted_at as last_contact,
             (SELECT COUNT(*) FROM contact_attempts WHERE referral_id = r.id) as attempt_count
      FROM referrals r
      JOIN patients p ON r.patient_id = p.id
      LEFT JOIN contact_attempts ca ON r.id = ca.referral_id
      WHERE r.status = 'CONTACT_ATTEMPTED'
      AND ca.attempted_at IS NOT NULL
      AND ca.attempted_at < NOW() - INTERVAL '24 hours'
      AND (SELECT COUNT(*) FROM contact_attempts WHERE referral_id = r.id) < 3
      ORDER BY ca.attempted_at ASC
    `;
    
    const result = await pool.query(query);
    console.log(`Found ${result.rows.length} referrals needing follow-up contact attempts`);
    
    for (const referral of result.rows) {
      await attemptContact(referral);
    }
    
  } catch (error) {
    console.error('Failed to process contact attempt follow-ups:', error.message);
  }
}

async function processAppointmentReminders() {
  try {
    // Find scheduled appointments for tomorrow that haven't received reminders
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    const tomorrowEnd = new Date(tomorrow);
    tomorrowEnd.setHours(23, 59, 59, 999);
    
    const query = `
      SELECT a.id as appointment_id, a.scheduled_at, a.duration_min,
             p.first_name, p.last_name, p.email, p.phone,
             pr.name as provider_name,
             r.id as referral_id
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN providers pr ON a.provider_id = pr.id
      JOIN referrals r ON a.referral_id = r.id
      WHERE a.scheduled_at >= $1 AND a.scheduled_at <= $2
      AND a.status = 'scheduled'
      AND a.reminder_sent = FALSE
    `;
    
    const result = await pool.query(query, [tomorrow, tomorrowEnd]);
    console.log(`Found ${result.rows.length} appointments needing reminders`);
    
    for (const appointment of result.rows) {
      await sendAppointmentReminder(appointment);
    }
    
  } catch (error) {
    console.error('Failed to process appointment reminders:', error.message);
  }
}

async function processNoShowFollowUps() {
  try {
    // Find appointments with status 'no_show' or past appointments not marked completed
    const query = `
      SELECT a.id as appointment_id, a.scheduled_at, a.status,
             p.first_name, p.last_name, p.email, p.phone,
             r.id as referral_id
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN referrals r ON a.referral_id = r.id
      WHERE (a.status = 'no_show' OR (a.scheduled_at < NOW() - INTERVAL '2 hours' AND a.status = 'scheduled'))
      AND NOT EXISTS (
        SELECT 1 FROM contact_attempts ca 
        WHERE ca.referral_id = r.id 
        AND ca.method = 'email_followup' 
        AND ca.attempted_at > a.scheduled_at
      )
      ORDER BY a.scheduled_at DESC
    `;
    
    const result = await pool.query(query);
    console.log(`Found ${result.rows.length} appointments needing no-show follow-up`);
    
    for (const appointment of result.rows) {
      await processNoShowFollowUp(appointment);
    }
    
  } catch (error) {
    console.error('Failed to process no-show follow-ups:', error.message);
  }
}

async function attemptContact(referral) {
  try {
    const attemptNum = (referral.attempt_count || 0) + 1;
    console.log(`[${AGENT_NAME}] Attempting follow-up contact for referral ${referral.id}, attempt #${attemptNum}`);
    
    if (referral.attempt_count >= 3) {
      // Escalate: create escalation record + notify
      await escalate(AGENT_NAME, referral.id,
        `Max contact attempts (3) reached for ${referral.first_name} ${referral.last_name}. No response received.`,
        'high', { patient_name: `${referral.first_name} ${referral.last_name}`, total_attempts: referral.attempt_count });
      await escalateToHuman(referral);
      return;
    }
    
    let contactSuccess = false;
    const template = getFollowUpEmailTemplate(attemptNum, referral);
    
    // Try email if available
    if (referral.email) {
      contactSuccess = await sendEmail(referral.email, template.subject, template.body);
    }
    
    // Queue phone call if email failed or on 2nd+ attempt
    if ((!contactSuccess || attemptNum >= 2) && referral.phone) {
      await queueCall(referral.id, referral.patient_id, referral.phone, 'follow_up');
    }
    
    // Record contact attempt
    await pool.query(
      `INSERT INTO contact_attempts (referral_id, method, result, notes, attempted_at)
       VALUES ($1, $2, $3, $4, NOW())`,
      [
        referral.id,
        'email_followup',
        contactSuccess ? 'email_sent' : 'email_failed',
        `Follow-up attempt #${attemptNum} (${attemptNum === 3 ? 'FINAL' : 'standard'})`
      ]
    );
    
    await logAudit('contact_attempt_followup', 'referral', referral.id, {
      patient_name: `${referral.first_name} ${referral.last_name}`,
      attempt_number: attemptNum,
      method: 'email_followup',
      template: attemptNum <= 1 ? 'initial' : attemptNum === 2 ? 'second_attempt' : 'final_attempt',
      success: contactSuccess
    });
    
  } catch (error) {
    await handleException(AGENT_NAME, error, { severity: 'medium', referralId: referral.id, entityType: 'referral', entityId: referral.id });
  }
}

async function sendAppointmentReminder(appointment) {
  try {
    if (!appointment.email) {
      console.log(`No email for appointment reminder: ${appointment.first_name} ${appointment.last_name}`);
      return;
    }
    
    const appointmentDate = new Date(appointment.scheduled_at).toLocaleDateString();
    const appointmentTime = new Date(appointment.scheduled_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    
    const subject = `Reminder: AllianceWCS Appointment Tomorrow - ${appointmentDate}`;
    const htmlBody = `
      <p>Dear ${appointment.first_name} ${appointment.last_name},</p>
      
      <p>This is a friendly reminder of your wound care appointment scheduled for <strong>tomorrow</strong>:</p>
      
      <p><strong>Date:</strong> ${appointmentDate}<br>
      <strong>Time:</strong> ${appointmentTime}<br>
      <strong>Provider:</strong> ${appointment.provider_name}<br>
      <strong>Duration:</strong> ${appointment.duration_min} minutes</p>
      
      <p><strong>Please remember to:</strong></p>
      <ul>
        <li>Arrive 15 minutes early for check-in</li>
        <li>Bring your insurance card and ID</li>
        <li>Bring a list of current medications</li>
        <li>Wear comfortable, loose-fitting clothing</li>
      </ul>
      
      <p>If you need to reschedule or cancel, please contact us as soon as possible at intake@alliancewcs.com</p>
      
      <p>We look forward to seeing you tomorrow!</p>
      
      <p>Best regards,<br>
      AllianceWCS Care Team</p>
    `;
    
    const emailSent = await sendEmail(appointment.email, subject, htmlBody);
    
    if (emailSent) {
      // Mark reminder as sent
      await pool.query(
        `UPDATE appointments SET reminder_sent = TRUE WHERE id = $1`,
        [appointment.appointment_id]
      );
      
      // Record in appointment_reminders table
      await pool.query(
        `INSERT INTO appointment_reminders (appointment_id, reminder_type, sent_at, method, status, created_at)
         VALUES ($1, 'day_before', NOW(), 'email', 'sent', NOW())`,
        [appointment.appointment_id]
      );
    }
    
    await logAudit('appointment_reminder_sent', 'appointment', appointment.appointment_id, {
      patient_name: `${appointment.first_name} ${appointment.last_name}`,
      appointment_date: appointmentDate,
      reminder_type: 'day_before',
      success: emailSent
    });
    
  } catch (error) {
    console.error(`Failed to send appointment reminder for appointment ${appointment.appointment_id}:`, error.message);
  }
}

async function processNoShowFollowUp(appointment) {
  try {
    console.log(`Processing no-show follow-up for appointment ${appointment.appointment_id}`);
    
    if (!appointment.email) {
      console.log(`No email for no-show follow-up: ${appointment.first_name} ${appointment.last_name}`);
      return;
    }
    
    const appointmentDate = new Date(appointment.scheduled_at).toLocaleDateString();
    const subject = `Missed Appointment Follow-up - AllianceWCS`;
    const htmlBody = `
      <p>Dear ${appointment.first_name} ${appointment.last_name},</p>
      
      <p>We noticed that you missed your wound care appointment scheduled for ${appointmentDate}.</p>
      
      <p>We understand that sometimes unexpected circumstances arise. If you would still like to receive wound care services, we would be happy to reschedule your appointment.</p>
      
      <p>Please contact us at intake@alliancewcs.com or reply to this email to:</p>
      <ul>
        <li>Schedule a new appointment</li>
        <li>Discuss any concerns or questions you may have</li>
        <li>Let us know if you no longer need our services</li>
      </ul>
      
      <p>Your health and well-being are important to us, and we're here to help when you're ready.</p>
      
      <p>Best regards,<br>
      AllianceWCS Care Team</p>
    `;
    
    const emailSent = await sendEmail(appointment.email, subject, htmlBody);
    
    // Record follow-up attempt
    await pool.query(
      `INSERT INTO contact_attempts (referral_id, method, result, notes, attempted_at)
       VALUES ($1, 'email_followup', $2, 'No-show follow-up email', NOW())`,
      [appointment.referral_id, emailSent ? 'email_sent' : 'email_failed']
    );
    
    await logAudit('no_show_followup', 'appointment', appointment.appointment_id, {
      patient_name: `${appointment.first_name} ${appointment.last_name}`,
      appointment_date: appointmentDate,
      success: emailSent
    });
    
  } catch (error) {
    console.error(`Failed to process no-show follow-up for appointment ${appointment.appointment_id}:`, error.message);
  }
}

async function escalateToHuman(referral) {
  try {
    console.log(`Escalating referral ${referral.id} to human oversight after 3 contact attempts`);
    
    // Update referral status
    await pool.query(
      `UPDATE referrals SET status = 'NEEDS_HUMAN_REVIEW', updated_at = NOW() WHERE id = $1`,
      [referral.id]
    );
    
    // Record final contact attempt
    await pool.query(
      `INSERT INTO contact_attempts (referral_id, method, result, notes, attempted_at)
       VALUES ($1, 'escalation', 'escalated_to_human', 'Max contact attempts reached - escalated to human review', NOW())`,
      [referral.id]
    );
    
    await logAudit('referral_escalated', 'referral', referral.id, {
      patient_name: `${referral.first_name} ${referral.last_name}`,
      reason: 'max_contact_attempts_reached',
      total_attempts: referral.attempt_count + 1
    });
    
  } catch (error) {
    console.error(`Failed to escalate referral ${referral.id}:`, error.message);
  }
}

// Run every 15 minutes with health check
async function safeProcessFollowUps() {
  try {
    await pool.query('SELECT 1');
    dbFailCount = 0;
    await processFollowUps();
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

ehLogAudit(AGENT_NAME, 'startup', 'system', null, { message: 'Follow-Up Agent started' });
safeProcessFollowUps();
intervalHandle = setInterval(safeProcessFollowUps, 15 * 60 * 1000);
console.log(`[${AGENT_NAME}] Started - running every 15 minutes`);