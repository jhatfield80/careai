#!/usr/bin/env node
// AllianceWCS Monday.com Sync Agent
require('/home/devadmin/alliancewcs/api/node_modules/dotenv').config({ path: '/home/devadmin/alliancewcs/.env' });

const { Pool } = require('/home/devadmin/alliancewcs/api/node_modules/pg');
const pool = new Pool({
  host: 'localhost', port: 5433, user: 'alliancewcs',
  password: process.env.POSTGRES_PASSWORD,
  database: 'alliancewcs'
});

const INTAKE_BOARD_ID = '18409346834';
const CASE_MGMT_BOARD_ID = '18409346842';

// Column IDs from actual Monday.com boards
const INTAKE_COLUMNS = {
  patient_name: 'text_mm2k3cwp',
  dob: 'date_mm2kxqrg',
  phone: 'phone_mm2kd413',
  insurance_provider: 'text_mm2kjvhk',
  insurance_member_id: 'text_mm2khga2',
  referring_provider: 'text_mm2kddzs',
  referring_fax: 'phone_mm2k5bgq',
  diagnosis: 'text_mm2kabn9',
  referral_date: 'date_mm2k5qfr',
  appointment_date: 'date_mm2kqvza',
  provider: 'text_mm2k1m6q',
  contact_log: 'long_text_mm2k8fpv',
  ai_status: 'color_mm2kwjwd',
  last_action: 'text_mm2knc5b',
  last_action_ts: 'date_mm2ks9gx',
  ehr_id: 'text_mm2ktb5h',
  carestitch_id: 'text_mm2kt2ej',
  referral_email: 'email_mm2k82ga',
  missing_flags: 'text_mm2kvtpg',
  notes: 'long_text_mm2kqn96'
};

const CASE_COLUMNS = {
  patient_name: 'text_mm2kbbs6',
  order_type: 'color_mm2kky4w',
  order_details: 'long_text_mm2kn0vz',
  intake_item_id: 'text_mm2k6hx0',
  date_detected: 'date_mm2kmpk8',
  followup_date: 'date_mm2k6ey0',
  provider: 'text_mm2ke1ag',
  assigned_to: 'text_mm2kgds5',
  notes: 'long_text_mm2k2rpa'
};

// Intake Pipeline group IDs
const STATUS_TO_GROUP = {
  'NEW_REFERRAL': 'group_mm2k971s',
  'PENDING_RECORDS': 'group_mm2k2z8n',
  'NEEDS_GAP': 'group_mm2kz0gm',
  'INSURANCE_PENDING': 'group_mm2kzp4h',
  'READY_TO_SCHEDULE': 'group_mm2kb91n',
  'CONTACT_ATTEMPTED': 'group_mm2kpakn',
  'SCHEDULED': 'group_mm2k73j5',
  'REMINDER_SENT': 'group_mm2kxtdk',
  'APPOINTMENT_COMPLETED': 'group_mm2kyxa8',
  'REVIEW_PENDING': 'group_mm2kas0d',
  'CLOSED': 'group_mm2k7nxm'
};

// Case Management group IDs
const CASE_STATUS_TO_GROUP = {
  'pending': 'group_mm2kx0ax',
  'scheduled': 'group_mm2kx0qb',
  'completed': 'group_mm2kr4k1'
};

async function getMondayToken() {
  try {
    const r = await pool.query("SELECT config FROM integration_configs WHERE service='monday' AND is_active=true");
    if (!r.rows[0]) return null;
    return r.rows[0].config.api_token || null;
  } catch(e) { console.error('Token fetch error:', e.message); return null; }
}

async function mondayQuery(token, query, variables = {}) {
  const r = await fetch('https://api.monday.com/v2', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': token },
    body: JSON.stringify({ query, variables })
  });
  const data = await r.json();
  if (data.errors) console.error('Monday API errors:', JSON.stringify(data.errors));
  return data;
}

async function createMondayItem(token, boardId, groupId, itemName, columnValues) {
  const query = `mutation ($boardId: ID!, $groupId: String!, $itemName: String!, $columnValues: JSON!) {
    create_item(board_id: $boardId, group_id: $groupId, item_name: $itemName, column_values: $columnValues) { id }
  }`;
  const result = await mondayQuery(token, query, { boardId, groupId, itemName, columnValues: JSON.stringify(columnValues) });
  return result?.data?.create_item?.id;
}

async function updateMondayItem(token, boardId, itemId, columnValues) {
  const query = `mutation ($boardId: ID!, $itemId: ID!, $columnValues: JSON!) {
    change_multiple_column_values(board_id: $boardId, item_id: $itemId, column_values: $columnValues) { id }
  }`;
  return mondayQuery(token, query, { boardId, itemId: String(itemId), columnValues: JSON.stringify(columnValues) });
}

async function moveMondayItemToGroup(token, boardId, itemId, groupId) {
  const query = `mutation ($itemId: ID!, $groupId: String!) {
    move_item_to_group(item_id: $itemId, group_id: $groupId) { id }
  }`;
  return mondayQuery(token, query, { itemId: String(itemId), groupId });
}

function buildIntakeColumnValues(ref, patient) {
  const cols = {};
  if (patient?.first_name || patient?.last_name) {
    cols[INTAKE_COLUMNS.patient_name] = [patient.first_name, patient.last_name].filter(Boolean).join(' ');
  }
  if (patient?.phone) cols[INTAKE_COLUMNS.phone] = { phone: patient.phone, countryShortName: 'US' };
  if (patient?.insurance_provider) cols[INTAKE_COLUMNS.insurance_provider] = patient.insurance_provider;
  if (ref.referring_provider) cols[INTAKE_COLUMNS.referring_provider] = ref.referring_provider;
  if (ref.referring_email) cols[INTAKE_COLUMNS.referral_email] = { email: ref.referring_email, text: ref.referring_email };
  if (ref.diagnosis) cols[INTAKE_COLUMNS.diagnosis] = ref.diagnosis;
  if (ref.created_at) cols[INTAKE_COLUMNS.referral_date] = { date: new Date(ref.created_at).toISOString().split('T')[0] };
  if (ref.status) {
    cols[INTAKE_COLUMNS.ai_status] = { label: ref.status.replace(/_/g, ' ') };
    cols[INTAKE_COLUMNS.last_action] = ref.status.replace(/_/g, ' ');
    cols[INTAKE_COLUMNS.last_action_ts] = { date: new Date().toISOString().split('T')[0] };
  }
  if (ref.missing_fields && ref.missing_fields.length) {
    cols[INTAKE_COLUMNS.missing_flags] = JSON.stringify(ref.missing_fields);
  }
  return cols;
}

async function syncReferrals() {
  const token = await getMondayToken();
  if (!token) { console.log('No Monday token configured'); return; }

  // Get all referrals with patient data
  const result = await pool.query(`
    SELECT r.*, p.first_name, p.last_name, p.phone, p.insurance_provider,
           pr.name as provider_name
    FROM referrals r
    LEFT JOIN patients p ON r.patient_id = p.id
    LEFT JOIN providers pr ON r.assigned_provider_id = pr.id
    ORDER BY r.updated_at DESC
    LIMIT 100
  `);

  let created = 0, updated = 0;
  for (const ref of result.rows) {
    try {
      const groupId = STATUS_TO_GROUP[ref.status] || STATUS_TO_GROUP['NEW_REFERRAL'];
      const patientName = [ref.first_name, ref.last_name].filter(Boolean).join(' ') || `Referral #${ref.id}`;
      const columnValues = buildIntakeColumnValues(ref, ref);

      if (!ref.monday_item_id) {
        const itemId = await createMondayItem(token, INTAKE_BOARD_ID, groupId, patientName, columnValues);
        if (itemId) {
          await pool.query('UPDATE referrals SET monday_item_id=$1, updated_at=NOW() WHERE id=$2', [itemId, ref.id]);
          console.log(`Created Monday item ${itemId} for referral ${ref.id} (${patientName})`);
          created++;
        }
      } else {
        await updateMondayItem(token, INTAKE_BOARD_ID, ref.monday_item_id, columnValues);
        await moveMondayItemToGroup(token, INTAKE_BOARD_ID, ref.monday_item_id, groupId);
        console.log(`Updated Monday item ${ref.monday_item_id} for referral ${ref.id}`);
        updated++;
      }
      await new Promise(res => setTimeout(res, 300)); // rate limit
    } catch(e) { console.error(`Error syncing referral ${ref.id}:`, e.message); }
  }

  // Sync orders to Case Management board
  const orders = await pool.query(`
    SELECT o.*, r.monday_item_id as referral_monday_id,
           p.first_name, p.last_name, pr.name as provider_name
    FROM orders o
    LEFT JOIN referrals r ON o.referral_id = r.id
    LEFT JOIN patients p ON r.patient_id = p.id
    LEFT JOIN providers pr ON r.assigned_provider_id = pr.id
    ORDER BY o.created_at DESC LIMIT 50
  `);

  for (const order of orders.rows) {
    try {
      if (order.monday_case_id) continue; // already synced
      const groupId = CASE_STATUS_TO_GROUP[order.status] || 'group_mm2kx0ax';
      const patientName = [order.first_name, order.last_name].filter(Boolean).join(' ') || `Order #${order.id}`;
      const cols = {};
      cols[CASE_COLUMNS.patient_name] = patientName;
      if (order.order_type) cols[CASE_COLUMNS.order_type] = { label: order.order_type };
      if (order.referral_monday_id) cols[CASE_COLUMNS.intake_item_id] = String(order.referral_monday_id);
      cols[CASE_COLUMNS.date_detected] = { date: new Date(order.created_at).toISOString().split('T')[0] };
      if (order.provider_name) cols[CASE_COLUMNS.provider] = order.provider_name;

      const itemId = await createMondayItem(token, CASE_MGMT_BOARD_ID, groupId, patientName, cols);
      if (itemId) {
        await pool.query('UPDATE orders SET monday_case_id=$1 WHERE id=$2', [itemId, order.id]);
        console.log(`Created Case Management item ${itemId} for order ${order.id}`);
      }
      await new Promise(res => setTimeout(res, 300));
    } catch(e) { console.error(`Error syncing order ${order.id}:`, e.message); }
  }

  console.log(`Sync complete: ${created} created, ${updated} updated, ${result.rows.length} referrals, ${orders.rows.length} orders`);
}

async function run() {
  console.log('Monday Sync Agent started at', new Date().toISOString());
  await syncReferrals();
  setInterval(syncReferrals, 5 * 60 * 1000); // every 5 minutes
}

run().catch(e => console.error('Fatal:', e.message));
