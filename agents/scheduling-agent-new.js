#!/usr/bin/env node
// AllianceWCS Scheduling Agent - Automatically schedules ready referrals
require('/home/devadmin/alliancewcs/api/node_modules/dotenv').config({ path: '/home/devadmin/alliancewcs/.env' });

const { Pool } = require('/home/devadmin/alliancewcs/api/node_modules/pg');
const { handleException, escalate, logAudit: ehLogAudit, setupGracefulShutdown } = require('./lib/exception-handler');

const AGENT_NAME = 'scheduling-agent-new';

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

// Queue a fax for sending
async function queueFax(referralId, recipientFax, documentType, documentData) {
  try {
    await pool.query(
      `INSERT INTO fax_queue (referral_id, recipient_fax, document_type, document_data, status, created_at)
       VALUES ($1, $2, $3, $4, 'queued', NOW())`,
      [referralId, recipientFax, documentType, JSON.stringify(documentData)]
    );
  } catch (e) { console.error(`[${AGENT_NAME}] Failed to queue fax:`, e.message); }
}

// Queue a call for making
async function queueCall(referralId, patientId, phone, callType) {
  try {
    await pool.query(
      `INSERT INTO call_queue (referral_id, patient_id, phone_number, call_type, status, created_at)
       VALUES ($1, $2, $3, $4, 'queued', NOW())`,
      [referralId, patientId, phone, callType]
    );
  } catch (e) { console.error(`[${AGENT_NAME}] Failed to queue call:`, e.message); }
}

setupGracefulShutdown(AGENT_NAME, () => { if (intervalHandle) clearInterval(intervalHandle); });

async function processScheduling() {
  console.log('Scheduling Agent running:', new Date().toISOString());
  
  try {
    // Find referrals ready to schedule that don't have appointments
    const readyReferralsQuery = `
      SELECT r.id, r.patient_id, r.referring_provider, r.referring_email,
             p.first_name, p.last_name, p.phone, p.email
      FROM referrals r
      JOIN patients p ON r.patient_id = p.id
      LEFT JOIN appointments a ON r.id = a.referral_id
      WHERE r.status = 'READY_TO_SCHEDULE' 
      AND a.id IS NULL
      ORDER BY r.created_at ASC
    `;
    
    const referralsResult = await pool.query(readyReferralsQuery);
    console.log(`Found ${referralsResult.rows.length} referrals ready to schedule`);
    
    for (const referral of referralsResult.rows) {
      try {
        const appointment = await findNextAvailableSlot(referral);
        if (appointment) {
          await createAppointment(referral, appointment);
          await sendPatientNotification(referral, appointment);
          await sendProviderNotification(referral, appointment);
        }
      } catch (error) {
        console.error(`Failed to schedule referral ${referral.id}:`, error.message);
        await logAudit('scheduling_error', 'referral', referral.id, { error: error.message });
      }
    }
    
  } catch (error) {
    console.error('Scheduling process failed:', error.message);
    await logAudit('scheduling_process_error', 'system', null, { error: error.message });
  }
}

async function findNextAvailableSlot(referral) {
  try {
    console.log(`Finding appointment slot for referral ${referral.id}`);
    
    // Get available providers
    const providersQuery = `
      SELECT id, name, specialty FROM providers 
      WHERE id IN (SELECT DISTINCT provider_id FROM schedule_blocks)
      ORDER BY id
    `;
    
    const providersResult = await pool.query(providersQuery);
    
    if (providersResult.rows.length === 0) {
      console.log('No providers with schedule blocks found');
      return null;
    }
    
    // Look for next available slot starting tomorrow
    const startDate = new Date();
    startDate.setDate(startDate.getDate() + 1);
    startDate.setHours(8, 0, 0, 0); // Start at 8 AM
    
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 14); // Look 2 weeks ahead
    
    for (const provider of providersResult.rows) {
      const slot = await findProviderSlot(provider.id, startDate, endDate);
      if (slot) {
        return {
          provider_id: provider.id,
          provider_name: provider.name,
          scheduled_at: slot,
          duration_min: 60
        };
      }
    }
    
    console.log(`No available slots found for referral ${referral.id}`);
    return null;
    
  } catch (error) {
    console.error('Failed to find available slot:', error.message);
    return null;
  }
}

async function findProviderSlot(providerId, startDate, endDate) {
  try {
    // Get provider's schedule blocks
    const blocksQuery = `
      SELECT day_of_week, start_time, end_time
      FROM schedule_blocks 
      WHERE provider_id = $1 AND is_available = true
    `;
    
    const blocksResult = await pool.query(blocksQuery, [providerId]);
    
    if (blocksResult.rows.length === 0) {
      return null;
    }
    
    // Check each day for availability
    const currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
      const dayOfWeek = currentDate.getDay(); // 0 = Sunday, 1 = Monday, etc.
      
      // Find schedule block for this day
      const block = blocksResult.rows.find(b => b.day_of_week === dayOfWeek);
      
      if (block) {
        // Check if this time slot is available
        const slotDateTime = new Date(currentDate);
        const [hours, minutes] = block.start_time.split(':');
        slotDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
        
        // Check for existing appointments at this time
        const conflictQuery = `
          SELECT id FROM appointments 
          WHERE provider_id = $1 
          AND scheduled_at = $2 
          AND status != 'cancelled'
        `;
        
        const conflictResult = await pool.query(conflictQuery, [providerId, slotDateTime]);
        
        if (conflictResult.rows.length === 0) {
          return slotDateTime;
        }
      }
      
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return null;
  } catch (error) {
    console.error(`Failed to find provider slot for ${providerId}:`, error.message);
    return null;
  }
}

async function createAppointment(referral, appointmentData) {
  try {
    // Create appointment record
    const appointmentResult = await pool.query(
      `INSERT INTO appointments 
       (patient_id, provider_id, referral_id, scheduled_at, duration_min, status, created_at)
       VALUES ($1, $2, $3, $4, $5, 'scheduled', NOW()) RETURNING id`,
      [
        referral.patient_id,
        appointmentData.provider_id,
        referral.id,
        appointmentData.scheduled_at,
        appointmentData.duration_min
      ]
    );
    
    const appointmentId = appointmentResult.rows[0].id;
    
    // Update referral status to SCHEDULED
    await pool.query(
      `UPDATE referrals SET status = 'SCHEDULED', updated_at = NOW() WHERE id = $1`,
      [referral.id]
    );
    
    console.log(`Created appointment ${appointmentId} for referral ${referral.id} with ${appointmentData.provider_name} at ${appointmentData.scheduled_at}`);
    
    await logAudit('appointment_scheduled', 'appointment', appointmentId, {
      patient_name: `${referral.first_name} ${referral.last_name}`,
      provider_name: appointmentData.provider_name,
      scheduled_at: appointmentData.scheduled_at,
      referral_id: referral.id
    });
    
    return appointmentId;
    
  } catch (error) {
    console.error('Failed to create appointment:', error.message);
    throw error;
  }
}

async function sendPatientNotification(referral, appointment) {
  const appointmentDate = new Date(appointment.scheduled_at).toLocaleDateString();
  const appointmentTime = new Date(appointment.scheduled_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
  
  let emailSent = false;
  
  if (referral.email) {
    try {
      const subject = `AllianceWCS Appointment Scheduled - ${appointmentDate}`;
      const htmlBody = `
        <p>Dear ${referral.first_name} ${referral.last_name},</p>
        
        <p>Your wound care appointment has been scheduled:</p>
        
        <p><strong>Date:</strong> ${appointmentDate}<br>
        <strong>Time:</strong> ${appointmentTime}<br>
        <strong>Provider:</strong> ${appointment.provider_name}<br>
        <strong>Duration:</strong> ${appointment.duration_min} minutes</p>
        
        <p>Please arrive 15 minutes early for check-in. If you need to reschedule, please call us as soon as possible.</p>
        
        <p>If you have any questions, please contact us at intake@alliancewcs.com</p>
        
        <p>Best regards,<br>
        AllianceWCS Care Team</p>
      `;
      
      emailSent = await sendEmail(referral.email, subject, htmlBody);
    } catch (error) {
      console.error(`[${AGENT_NAME}] Failed to send patient notification:`, error.message);
    }
  }
  
  if (!emailSent) {
    // Flag for manual follow-up
    await logAudit('patient_notification_failed', 'referral', referral.id, {
      patient_name: `${referral.first_name} ${referral.last_name}`,
      reason: referral.email ? 'email_send_failed' : 'no_email_on_file',
      needs_manual_followup: true
    });
    // Queue a phone call if we have a phone number
    if (referral.phone) {
      await queueCall(referral.id, referral.patient_id, referral.phone, 'appointment_scheduling');
    }
    // Create escalation for manual follow-up
    await escalate(AGENT_NAME, referral.id, 
      `Patient notification failed for ${referral.first_name} ${referral.last_name} (${referral.email ? 'email failed' : 'no email'})`, 
      'medium', { appointment_date: appointmentDate });
  }
  
  // Queue fax to referring provider if we have their fax
  if (referral.referring_fax) {
    await queueFax(referral.id, referral.referring_fax, 'appointment_notification', {
      patient_name: `${referral.first_name} ${referral.last_name}`,
      appointment_date: appointmentDate,
      appointment_time: appointmentTime,
      provider_name: appointment.provider_name
    });
  }
}

async function sendProviderNotification(referral, appointment) {
  const appointmentDate = new Date(appointment.scheduled_at).toLocaleDateString();
  const appointmentTime = new Date(appointment.scheduled_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
  
  if (referral.referring_email) {
    try {
      const subject = `Patient Appointment Scheduled - ${referral.first_name} ${referral.last_name}`;
      const htmlBody = `
        <p>Dear ${referral.referring_provider || 'Provider'},</p>
        
        <p>Your patient <strong>${referral.first_name} ${referral.last_name}</strong> has been scheduled for their wound care appointment:</p>
        
        <p><strong>Date:</strong> ${appointmentDate}<br>
        <strong>Time:</strong> ${appointmentTime}<br>
        <strong>Provider:</strong> ${appointment.provider_name}</p>
        
        <p>We will provide updates following their appointment.</p>
        
        <p>Thank you for your referral.</p>
        
        <p>Best regards,<br>
        AllianceWCS Care Team<br>
        intake@alliancewcs.com</p>
      `;
      
      const sent = await sendEmail(referral.referring_email, subject, htmlBody);
      if (!sent) {
        await logAudit('provider_notification_failed', 'referral', referral.id, {
          provider: referral.referring_provider, email: referral.referring_email, needs_manual_followup: true
        });
      }
    } catch (error) {
      console.error(`[${AGENT_NAME}] Failed to send provider notification:`, error.message);
    }
  } else {
    console.log(`[${AGENT_NAME}] No email for referring provider: ${referral.referring_provider}`);
  }
}

// Run every 5 minutes with health check
async function safeProcessScheduling() {
  try {
    await pool.query('SELECT 1');
    dbFailCount = 0;
    await processScheduling();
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

ehLogAudit(AGENT_NAME, 'startup', 'system', null, { message: 'Scheduling Agent started' });
safeProcessScheduling();
intervalHandle = setInterval(safeProcessScheduling, 5 * 60 * 1000);
console.log(`[${AGENT_NAME}] Started - running every 5 minutes`);