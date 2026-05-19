#!/usr/bin/env node
// AllianceWCS Intake Agent - polls intake@alliancewcs.com via Microsoft Graph (direct HTTP)
const AGENT_NAME = 'intake-agent';
let failCount = 0;
let intervalHandle = null;

process.on('SIGTERM', () => { console.log(`[${AGENT_NAME}] SIGTERM received, shutting down`); if (intervalHandle) clearInterval(intervalHandle); process.exit(0); });
process.on('SIGINT', () => { console.log(`[${AGENT_NAME}] SIGINT received, shutting down`); if (intervalHandle) clearInterval(intervalHandle); process.exit(0); });

const TENANT_ID = process.env.MS_TENANT_ID || 'DEMO_TENANT_ID';
const CLIENT_ID = process.env.MS_CLIENT_ID || 'DEMO_CLIENT_ID';
const CLIENT_SECRET = process.env.MS_CLIENT_SECRET || 'DEMO_SECRET';
const INTAKE_EMAIL = process.env.INTAKE_EMAIL || 'intake@alliancewcs.com';
const API_BASE = process.env.API_BASE || 'http://localhost:4101';
const API_TOKEN = process.env.AGENT_TOKEN || 'DEMO_TOKEN_REMOVED';

let cachedToken = null;
let tokenExpiry = 0;

async function getAccessToken() {
  if (cachedToken && Date.now() < tokenExpiry - 60000) return cachedToken;
  const params = new URLSearchParams({
    client_id: CLIENT_ID, scope: 'https://graph.microsoft.com/.default',
    client_secret: CLIENT_SECRET, grant_type: 'client_credentials'
  });
  const r = await fetch(`https://login.microsoftonline.com/${TENANT_ID}/oauth2/v2.0/token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: params.toString()
  });
  const data = await r.json();
  if (data.error) throw new Error(`Auth: ${data.error_description || data.error}`);
  cachedToken = data.access_token;
  tokenExpiry = Date.now() + (data.expires_in * 1000);
  return cachedToken;
}

async function graphGet(path) {
  const token = await getAccessToken();
  const r = await fetch(`https://graph.microsoft.com/v1.0${path}`, { headers: { Authorization: `Bearer ${token}` } });
  return r.json();
}

async function graphPost(path, body) {
  const token = await getAccessToken();
  const r = await fetch(`https://graph.microsoft.com/v1.0${path}`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  if (r.status === 204) return {};
  return r.json();
}

async function graphPatch(path, body) {
  const token = await getAccessToken();
  await fetch(`https://graph.microsoft.com/v1.0${path}`, {
    method: 'PATCH', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
}

function classifyEmail(subject, body, sender) {
  const s = (subject + ' ' + body).toLowerCase();
  if (s.includes('voicemail') || s.includes('transcription')) return { type: 'voicemail', confidence: 0.9 };
  if (s.includes('referral') && (s.includes('new') || s.includes('attached') || s.includes('fax'))) return { type: 'new_referral', confidence: 0.85 };
  if (s.includes('records') || s.includes('documentation') || s.includes('attached') || s.includes('chart')) return { type: 'additional_records', confidence: 0.75 };
  if (s.includes('gap') || s.includes('authorization') || s.includes('eligibility') || s.includes('insurance')) return { type: 'insurance_response', confidence: 0.8 };
  if (s.includes('re:') || s.includes('fw:') || s.includes('fwd:')) return { type: 'follow_up', confidence: 0.7 };
  if (sender.includes('@alliancewcs.com')) return { type: 'internal', confidence: 0.95 };
  return { type: 'new_referral', confidence: 0.5 };
}

async function extractPatientData(subject, body, attachments) {
  const text = subject + ' ' + body;
  const patient = {};
  
  const nameMatch = text.match(/patient[:\s]+([A-Z][a-z]+[\s,]+[A-Z][a-z]+)/i) || text.match(/name[:\s]+([A-Z][a-z]+[\s,]+[A-Z][a-z]+)/i);
  if (nameMatch) {
    const parts = nameMatch[1].replace(',', ' ').trim().split(/\s+/);
    patient.first_name = parts[0];
    patient.last_name = parts[parts.length - 1];
  }
  
  const dobMatch = text.match(/(?:dob|date of birth|born)[:\s]+([\d]{1,2}[\/\-][\d]{1,2}[\/\-][\d]{2,4})/i);
  if (dobMatch) patient.dob = dobMatch[1];
  
  const phoneMatch = text.match(/(?:phone|tel|cell|mobile)[:\s]+([\(\d][\d\s\-\.\(\)]{9,})/i) || text.match(/(\(?\d{3}\)?[\s\-\.][\d]{3}[\s\-\.][\d]{4})/);
  if (phoneMatch) patient.phone = phoneMatch[1].trim();
  
  const insuranceMatch = text.match(/(?:insurance|payer|carrier)[:\s]+([^\n,;]{3,50})/i);
  if (insuranceMatch) patient.insurance_provider = insuranceMatch[1].trim();
  
  const memberMatch = text.match(/(?:member id|member#|id#|policy)[:\s]+([A-Z0-9\-]{5,20})/i);
  if (memberMatch) patient.member_id = memberMatch[1].trim();
  
  const refProvMatch = text.match(/(?:referring|from|referred by|provider)[:\s]+(?:dr\.?\s*)?([A-Z][a-z]+\s+[A-Z][a-z]+)/i);
  if (refProvMatch) patient.referring_provider = refProvMatch[1].trim();
  
  const missing = [];
  if (!patient.first_name) missing.push('patient_name');
  if (!patient.dob) missing.push('dob');
  if (!patient.phone) missing.push('phone');
  if (!patient.insurance_provider) missing.push('insurance');
  if (!patient.member_id) missing.push('member_id');
  
  return { ...patient, missing_fields: missing };
}

async function sendReceiptConfirmation(toEmail, patientName, subject) {
  const message = {
    subject: `RE: ${subject} - Referral Received`,
    body: { contentType: 'HTML', content: `<p>Good afternoon,</p><p>Your referral${patientName ? ' for <strong>' + patientName + '</strong>' : ''} has been <strong>received and submitted for insurance verification</strong>. Thank you.</p><p>We will contact the patient to schedule their appointment once insurance is verified. You will receive a confirmation once scheduled.</p><p>Best regards,<br>AllianceWCS Care Team<br>intake@alliancewcs.com</p>` },
    toRecipients: [{ emailAddress: { address: toEmail } }]
  };
  try {
    await graphPost(`/users/${INTAKE_EMAIL}/sendMail`, { message, saveToSentItems: true });
    console.log('Receipt confirmation sent to', toEmail);
  } catch(e) { console.error('Failed to send confirmation:', e.message); }
}

async function moveToFolder(messageId, folderName) {
  try {
    const folders = await graphGet(`/users/${INTAKE_EMAIL}/mailFolders?$filter=displayName eq '${folderName}'`);
    if (folders.value && folders.value.length > 0) {
      await graphPost(`/users/${INTAKE_EMAIL}/messages/${messageId}/move`, { destinationId: folders.value[0].id });
    }
  } catch(e) { console.error('Move to folder failed:', e.message); }
}

async function processEmail(message) {
  const subject = message.subject || '';
  const body = message.body?.content || '';
  const sender = message.from?.emailAddress?.address || '';
  
  const classification = classifyEmail(subject, body, sender);
  console.log(`Processing: ${subject} | Classified: ${classification.type} (${classification.confidence})`);
  
  // Ingest into API
  await fetch(`${API_BASE}/api/intake/ingest`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${API_TOKEN}` },
    body: JSON.stringify({ email_message_id: message.id, subject, sender, received_at: message.receivedDateTime, raw_data: { subject, sender, body: body.substring(0, 2000), classification } })
  }).catch(e => console.error('Ingest error:', e.message));
  
  if (classification.type === 'new_referral' && classification.confidence > 0.6) {
    const extracted = await extractPatientData(subject, body, []);
    
    // Create patient record
    const patientRes = await fetch(`${API_BASE}/api/patients`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${API_TOKEN}` },
      body: JSON.stringify({ first_name: extracted.first_name || 'Unknown', last_name: extracted.last_name || 'Unknown', phone: extracted.phone, insurance_provider: extracted.insurance_provider, member_id: extracted.member_id, dob: extracted.dob })
    }).catch(() => null);
    
    if (patientRes?.ok) {
      const patient = await patientRes.json();
      // Create referral
      await fetch(`${API_BASE}/api/referrals`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${API_TOKEN}` },
        body: JSON.stringify({ patient_id: patient.id, referring_provider: extracted.referring_provider, referring_email: sender, email_thread_id: message.conversationId, missing_fields: extracted.missing_fields, raw_email_data: { subject, sender, extracted } })
      }).catch(e => console.error('Referral create error:', e.message));
      
      // Send receipt confirmation
      if (sender && !sender.includes('@alliancewcs.com')) {
        const patientName = extracted.first_name ? extracted.first_name + ' ' + extracted.last_name : null;
        await sendReceiptConfirmation(sender, patientName, subject);
      }
      // Move to Accepted folder
      await moveToFolder(message.id, 'Accepted');
    }
  } else if (classification.type === 'voicemail') {
    await moveToFolder(message.id, 'VMs');
  } else if (classification.type === 'internal') {
    await moveToFolder(message.id, 'Internal');
  }
  
  // Mark as read
  try { await graphPatch(`/users/${INTAKE_EMAIL}/messages/${message.id}`, { isRead: true }); } catch {}
}

async function pollInbox() {
  console.log('Intake Agent polling:', INTAKE_EMAIL, new Date().toISOString());
  try {
    const messages = await graphGet(`/users/${INTAKE_EMAIL}/mailFolders/inbox/messages?$filter=isRead eq false&$top=20&$select=id,subject,body,from,receivedDateTime,conversationId,hasAttachments&$orderby=receivedDateTime desc`);
    
    console.log(`Found ${messages.value?.length || 0} unread messages`);
    for (const msg of (messages.value || [])) {
      await processEmail(msg);
    }
  } catch(e) { console.error('Poll error:', e.message); }
}

// Run every 3 minutes with error handling
async function safePoll() {
  try {
    await pollInbox();
    failCount = 0;
  } catch (e) {
    failCount++;
    console.error(`[${AGENT_NAME}] Poll error (${failCount}/3):`, e.message);
    if (failCount >= 3) {
      console.error(`[${AGENT_NAME}] *** 3 consecutive failures - stopping ***`);
      if (intervalHandle) clearInterval(intervalHandle);
    }
  }
}

safePoll();
intervalHandle = setInterval(safePoll, 3 * 60 * 1000);
console.log(`[${AGENT_NAME}] Started - polling every 3 minutes`);
