#!/usr/bin/env node
// AllianceWCS Scheduling Agent (Legacy)
const AGENT_NAME = 'scheduling-agent';
process.on('SIGTERM', () => { console.log(`[${AGENT_NAME}] SIGTERM`); process.exit(0); });
process.on('SIGINT', () => { console.log(`[${AGENT_NAME}] SIGINT`); process.exit(0); });
const API_BASE = process.env.API_BASE || 'http://localhost:4101';
const API_TOKEN = process.env.AGENT_TOKEN || '';

async function apiGet(path) {
  const r = await fetch(`${API_BASE}${path}`, { headers: { 'Authorization': `Bearer ${API_TOKEN}` } });
  return r.ok ? r.json() : null;
}
async function apiPost(path, body) {
  const r = await fetch(`${API_BASE}${path}`, { method:'POST', headers:{'Content-Type':'application/json','Authorization':`Bearer ${API_TOKEN}`}, body: JSON.stringify(body) });
  return r.ok ? r.json() : null;
}
async function apiPut(path, body) {
  const r = await fetch(`${API_BASE}${path}`, { method:'PUT', headers:{'Content-Type':'application/json','Authorization':`Bearer ${API_TOKEN}`}, body: JSON.stringify(body) });
  return r.ok ? r.json() : null;
}

async function getTwilioConfig() {
  const r = await fetch(`${API_BASE}/api/integrations/twilio`, { headers:{'Authorization':`Bearer ${API_TOKEN}`} });
  return r.ok ? (await r.json())?.config : null;
}

async function sendSMS(to, message) {
  const twilio = await getTwilioConfig();
  if (!twilio?.account_sid) { console.log('[SMS MOCK]', to, ':', message); return true; }
  try {
    const url = `https://api.twilio.com/2010-04-01/Accounts/${twilio.account_sid}/Messages.json`;
    const body = new URLSearchParams({ To: to, From: twilio.phone_number, Body: message });
    const r = await fetch(url, { method:'POST', headers:{'Authorization':'Basic '+btoa(twilio.account_sid+':'+twilio.auth_token),'Content-Type':'application/x-www-form-urlencoded'}, body: body.toString() });
    return r.ok;
  } catch(e) { console.error('SMS error:', e.message); return false; }
}

async function sendSchedulingEmail(patient, referral, availableSlots) {
  const slotText = availableSlots.slice(0,3).map(s => {
    const d = new Date(s.time);
    return d.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'}) + ' at ' + d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
  }).join(', ');
  
  console.log(`[EMAIL] Scheduling outreach to ${patient.email || patient.phone}: Available: ${slotText}`);
  // TODO: send via Microsoft Graph when configured
  return true;
}

async function processReadyToSchedule() {
  console.log('Scheduling Agent running:', new Date().toISOString());
  const referrals = await apiGet('/api/referrals?status=READY_TO_SCHEDULE&limit=20');
  if (!referrals || !referrals.length) return console.log('No referrals ready to schedule');

  const providers = await apiGet('/api/providers');
  const today = new Date().toISOString().split('T')[0];

  for (const ref of referrals) {
    console.log(`Processing referral ${ref.id} for patient ${ref.first_name} ${ref.last_name}`);

    // Get contact attempts count
    const full = await apiGet(`/api/referrals/${ref.id}`);
    const attempts = full?.contact_attempts?.length || 0;

    if (attempts >= 5) {
      console.log(`Max attempts reached for referral ${ref.id} - flagging`);
      await apiPut(`/api/referrals/${ref.id}/status`, { status:'CONTACT_ATTEMPTED', notes:'Max contact attempts reached - needs human review' });
      continue;
    }

    // Find provider availability
    const provider = providers?.find(p => p.id === ref.assigned_provider_id) || providers?.[0];
    if (!provider) { console.log('No provider assigned for referral', ref.id); continue; }

    const avail = await apiGet(`/api/schedule/availability?provider_id=${provider.id}&date=${today}`);
    const slots = avail?.slots?.filter(s => s.available) || [];

    // Log outreach attempt
    let method = 'email', result = 'sent';
    if (ref.phone && attempts < 2) {
      method = 'sms';
      const smsText = `Hi ${ref.first_name || 'there'}, Alliance WCS received your referral. We'd like to schedule your appointment. Available times: ${slots.slice(0,2).map(s=>new Date(s.time).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})).join(', ')}. Reply YES to confirm or call us at (555) 000-0000.`;
      result = await sendSMS(ref.phone, smsText) ? 'sent' : 'failed';
    } else if (ref.email) {
      await sendSchedulingEmail({ email: ref.email, first_name: ref.first_name, phone: ref.phone }, ref, slots);
    }

    await apiPost(`/api/referrals/${ref.id}/contact`, { method, result, notes: `Attempt ${attempts+1}: ${method} outreach, ${slots.length} slots offered` });
    await new Promise(r => setTimeout(r, 1000));
  }
}

// Reminder agent
async function processReminders() {
  console.log('Reminder check:', new Date().toISOString());
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate()+1);
  const tDate = tomorrow.toISOString().split('T')[0];
  const appts = await apiGet(`/api/appointments?date=${tDate}`);
  if (!appts?.length) return;
  
  for (const appt of appts.filter(a => !a.reminder_sent && a.status==='scheduled')) {
    const msg = `Reminder: You have an appointment tomorrow at ${new Date(appt.scheduled_at).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})} with ${appt.provider_name||'your provider'} at Alliance WCS. Please call (555) 000-0000 to reschedule if needed.`;
    if (appt.phone) await sendSMS(appt.phone, msg);
    console.log(`Reminder sent for appt ${appt.id}`);
  }
}

// Chart review agent (T+1)
async function processChartReviews() {
  console.log('Chart review check:', new Date().toISOString());
  const yesterday = new Date(); yesterday.setDate(yesterday.getDate()-1);
  const yDate = yesterday.toISOString().split('T')[0];
  const appts = await apiGet(`/api/appointments?date=${yDate}`);
  if (!appts?.length) return;
  
  for (const appt of appts.filter(a => a.status==='scheduled')) {
    // Mark appointment completed and trigger review
    await apiPut(`/api/appointments/${appt.id}/status`, { status:'completed' });
    if (appt.referral_id) {
      await apiPut(`/api/referrals/${appt.referral_id}/status`, { status:'REVIEW_PENDING', notes:'T+1 chart review triggered' });
      console.log(`Chart review triggered for referral ${appt.referral_id}`);
    }
  }
}

processReadyToSchedule();
processReminders();
processChartReviews();

setInterval(processReadyToSchedule, 10 * 60 * 1000);
setInterval(processReminders, 60 * 60 * 1000);
setInterval(processChartReviews, 60 * 60 * 1000);

console.log('Scheduling + Reminder + Chart Review Agents started');
