#!/usr/bin/env node
// AllianceWCS Monday.com Sync Agent - All Boards
require('/home/devadmin/alliancewcs/api/node_modules/dotenv').config({ path: '/home/devadmin/alliancewcs/.env' });

const { Pool } = require('/home/devadmin/alliancewcs/api/node_modules/pg');
const { handleException, logAudit: ehLogAudit, setupGracefulShutdown } = require('./lib/exception-handler');

const AGENT_NAME = 'monday-agent';
let dbFailCount = 0;
let intervalHandle = null;

const pool = new Pool({
  host: 'localhost', port: 5433, user: 'alliancewcs',
  password: process.env.POSTGRES_PASSWORD,
  database: 'alliancewcs'
});

// Monday.com Board IDs
const BOARD_IDS = {
  INTAKE_PIPELINE: '18409346834',
  CASE_MANAGEMENT: '18409346842',
  PATIENTS: '18399163980',
  WOUND_TRACKING: '18399163983',
  WOUND_METRICS: '18399164018',
  BUDGET_CONTROL: '18396900153',
  EXPENSES: '18396899926',
  PROJECTS: '18396899919',
  PROJECT_TRACKER: '18391589555',
  RESOURCE_DIRECTORY: '9772947116',
  USERS: '9772947110',
  JOB_ROLES: '9772947109'
};

// Column mappings from monday_board_schema.json
const COLUMNS = {
  // Existing Intake Pipeline columns
  INTAKE: {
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
  },
  
  // Existing Case Management columns
  CASE: {
    patient_name: 'text_mm2kbbs6',
    order_type: 'color_mm2kky4w',
    order_details: 'long_text_mm2kn0vz',
    intake_item_id: 'text_mm2k6hx0',
    date_detected: 'date_mm2kmpk8',
    followup_date: 'date_mm2k6ey0',
    provider: 'text_mm2ke1ag',
    assigned_to: 'text_mm2kgds5',
    notes: 'long_text_mm2k2rpa'
  },
  
  // Patients board
  PATIENTS: {
    name: 'name',
    medical_record_number: 'text_mm0cajh3',
    date_of_birth: 'date_mm0cbfks',
    gender: 'dropdown_mm0c2hzg',
    comorbidities: 'dropdown_mm0cd7fn',
    contact_email: 'email_mm0cep3g',
    wounds: 'board_relation_mm0cy7ds'
  },
  
  // Wound Tracking board
  WOUND_TRACKING: {
    name: 'name',
    wound_location: 'text_mm0cxpp8',
    wound_type: 'dropdown_mm0ch29j',
    status: 'color_mm0c4bcf',
    initial_area: 'numeric_mm0cf0w7',
    current_area: 'numeric_mm0ctf3q',
    healing_rate: 'numeric_mm0cjcj1',
    date_onset: 'date_mm0c27xk',
    date_closed: 'date_mm0c97xq',
    time_to_closure: 'numeric_mm0c1qtd',
    patient: 'board_relation_mm0cnd36'
  },
  
  // Wound Metrics board
  WOUND_METRICS: {
    name: 'name',
    person: 'person',
    status: 'status',
    date: 'date4'
  },
  
  // Budget Control board
  BUDGET_CONTROL: {
    name: 'name',
    person: 'person',
    status: 'status',
    date: 'date4'
  },
  
  // Expenses board
  EXPENSES: {
    name: 'name',
    category: 'dropdown_mkzww609',
    amount: 'numeric_mkzwdges',
    date: 'date_mkzw8kbp',
    status: 'color_mkzw647x',
    vendor: 'text_mkzwv6hq',
    invoice: 'link_mkzwy5h8',
    project: 'board_relation_mkzwr86n'
  },
  
  // Projects board
  PROJECTS: {
    name: 'name',
    status: 'color_mkzwcs2p',
    total_budget: 'numeric_mkzw6e5p',
    timeline: 'timerange_mkzwwvfs',
    department: 'dropdown_mkzw4y78',
    priority: 'dropdown_mkzwbtc7',
    description: 'long_text_mkzww368',
    expenses: 'board_relation_mkzwypp5'
  },
  
  // Project Tracker board
  PROJECT_TRACKER: {
    name: 'name',
    notes: 'long_text_mkygs10w',
    timeline: 'timerange_mkygp0rv',
    owner: 'multiple_person_mkygmq38',
    status: 'color_mkygs008',
    priority: 'dropdown_mkygw0sz',
    due_date: 'date_mkygsehn',
    progress: 'numeric_mkygjv35'
  },
  
  // Resource Directory board
  RESOURCE_DIRECTORY: {
    name: 'name',
    person: 'person',
    status: 'status',
    date: 'date4'
  },
  
  // Users board
  USERS: {
    name: 'name',
    status: 'user_status',
    monday_user: 'user_id',
    teams: 'user_teams',
    email: 'user_email',
    job_roles: 'user_jobrole_connect',
    base_role: 'user_base_role',
    location: 'rd_attribute_location',
    skills: 'rd_attribute_skills',
    resource_manager: 'rd_resource_manager'
  },
  
  // Job Roles board
  JOB_ROLES: {
    name: 'name',
    billing_rate: 'role_billing_rate',
    is_active: 'role_status'
  }
};

// Group IDs for status-based boards
const INTAKE_GROUPS = {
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

const CASE_GROUPS = {
  'pending': 'group_mm2kx0ax',
  'scheduled': 'group_mm2kx0qb',
  'completed': 'group_mm2kr4k1'
};

// Database table creation
async function createMondayTables() {
  const tables = [
    // Add monday_item_id to existing patients table
    `ALTER TABLE patients ADD COLUMN IF NOT EXISTS monday_item_id VARCHAR(100)`,
    
    // Add monday_item_id to existing users table 
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS monday_item_id VARCHAR(100)`,
    
    // Wounds table
    `CREATE TABLE IF NOT EXISTS wounds (
      id SERIAL PRIMARY KEY,
      name VARCHAR(200) NOT NULL,
      patient_id INT,
      wound_location VARCHAR(200),
      wound_type VARCHAR(100),
      status VARCHAR(50),
      initial_area_cm2 DECIMAL(10,2),
      current_area_cm2 DECIMAL(10,2),
      healing_rate_percent DECIMAL(5,2),
      date_onset DATE,
      date_closed DATE,
      time_to_closure_days INT,
      monday_item_id VARCHAR(100),
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )`,
    
    // Wound metrics table
    `CREATE TABLE IF NOT EXISTS wound_metrics (
      id SERIAL PRIMARY KEY,
      name VARCHAR(200) NOT NULL,
      assigned_person VARCHAR(200),
      status VARCHAR(50),
      metric_date DATE,
      monday_item_id VARCHAR(100),
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )`,
    
    // Budget items table
    `CREATE TABLE IF NOT EXISTS budget_items (
      id SERIAL PRIMARY KEY,
      name VARCHAR(200) NOT NULL,
      assigned_person VARCHAR(200),
      status VARCHAR(50),
      budget_date DATE,
      monday_item_id VARCHAR(100),
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )`,
    
    // Expenses table
    `CREATE TABLE IF NOT EXISTS expenses (
      id SERIAL PRIMARY KEY,
      name VARCHAR(200) NOT NULL,
      category VARCHAR(100),
      amount DECIMAL(12,2),
      expense_date DATE,
      status VARCHAR(50),
      vendor VARCHAR(200),
      invoice_url VARCHAR(500),
      invoice_text VARCHAR(200),
      project_id INT,
      monday_item_id VARCHAR(100),
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )`,
    
    // Projects table
    `CREATE TABLE IF NOT EXISTS projects (
      id SERIAL PRIMARY KEY,
      name VARCHAR(200) NOT NULL,
      status VARCHAR(50),
      total_budget DECIMAL(12,2),
      timeline_start DATE,
      timeline_end DATE,
      department VARCHAR(100),
      priority VARCHAR(50),
      description TEXT,
      monday_item_id VARCHAR(100),
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )`,
    
    // Project tasks table
    `CREATE TABLE IF NOT EXISTS project_tasks (
      id SERIAL PRIMARY KEY,
      name VARCHAR(200) NOT NULL,
      notes TEXT,
      timeline_start DATE,
      timeline_end DATE,
      assigned_person VARCHAR(200),
      status VARCHAR(50),
      priority VARCHAR(50),
      due_date DATE,
      progress_percent INT DEFAULT 0,
      monday_item_id VARCHAR(100),
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )`,
    
    // Resources table
    `CREATE TABLE IF NOT EXISTS resources (
      id SERIAL PRIMARY KEY,
      name VARCHAR(200) NOT NULL,
      assigned_person VARCHAR(200),
      status VARCHAR(50),
      resource_date DATE,
      monday_item_id VARCHAR(100),
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )`,
    
    // Staff table (separate from users for Monday sync)
    `CREATE TABLE IF NOT EXISTS staff (
      id SERIAL PRIMARY KEY,
      name VARCHAR(200) NOT NULL,
      email VARCHAR(200),
      status VARCHAR(50),
      monday_user_id VARCHAR(100),
      teams TEXT,
      base_role INT,
      location VARCHAR(100),
      skills VARCHAR(500),
      resource_manager VARCHAR(200),
      monday_item_id VARCHAR(100),
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )`,
    
    // Job roles table
    `CREATE TABLE IF NOT EXISTS job_roles (
      id SERIAL PRIMARY KEY,
      name VARCHAR(200) NOT NULL,
      billing_rate DECIMAL(10,2),
      is_active BOOLEAN DEFAULT TRUE,
      monday_item_id VARCHAR(100),
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )`
  ];

  for (const table of tables) {
    try {
      await pool.query(table);
      console.log(`✓ Table created/updated: ${table.substring(0, 50)}...`);
    } catch (error) {
      console.error(`✗ Error creating table: ${error.message}`);
    }
  }
}

async function getMondayToken() {
  try {
    const r = await pool.query("SELECT config FROM integration_configs WHERE service='monday' AND is_active=true");
    if (!r.rows[0]) return null;
    return r.rows[0].config.api_token || null;
  } catch(e) { 
    console.error('Token fetch error:', e.message); 
    return null; 
  }
}

async function mondayQuery(token, query, variables = {}) {
  const r = await fetch('https://api.monday.com/v2', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': token },
    body: JSON.stringify({ query, variables })
  });
  const data = await r.json();
  if (data.errors) console.error('Monday API errors:', JSON.stringify(data.errors, null, 2));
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

// Fetch items from Monday board
async function fetchMondayBoardItems(token, boardId, limit = 100) {
  const query = `
    query ($boardId: ID!, $limit: Int!) {
      boards(ids: [$boardId]) {
        id
        name
        items_page(limit: $limit) {
          cursor
          items {
            id
            name
            group {
              id
              title
            }
            column_values {
              id
              text
              value
            }
          }
        }
      }
    }
  `;
  const result = await mondayQuery(token, query, { boardId, limit });
  return result?.data?.boards?.[0]?.items_page?.items || [];
}

// Sync functions for each board type
async function syncPatientsFromMonday(token) {
  console.log('🏥 Syncing Patients from Monday...');
  const items = await fetchMondayBoardItems(token, BOARD_IDS.PATIENTS);
  let synced = 0;
  
  for (const item of items) {
    try {
      const columns = {};
      item.column_values.forEach(col => {
        columns[col.id] = col;
      });
      
      const patientData = {
        name: item.name,
        medical_record_number: columns[COLUMNS.PATIENTS.medical_record_number]?.text || null,
        date_of_birth: columns[COLUMNS.PATIENTS.date_of_birth]?.text || null,
        gender: columns[COLUMNS.PATIENTS.gender]?.text || null,
        comorbidities: columns[COLUMNS.PATIENTS.comorbidities]?.text || null,
        contact_email: columns[COLUMNS.PATIENTS.contact_email]?.text || null
      };
      
      // Parse name into first/last
      const nameParts = item.name.split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';
      
      // Parse email
      let email = null;
      if (patientData.contact_email) {
        try {
          const emailData = JSON.parse(columns[COLUMNS.PATIENTS.contact_email].value || '{}');
          email = emailData.email;
        } catch(e) {
          email = patientData.contact_email;
        }
      }
      
      // Parse date of birth
      let dob = null;
      if (patientData.date_of_birth) {
        try {
          const dobData = JSON.parse(columns[COLUMNS.PATIENTS.date_of_birth].value || '{}');
          dob = dobData.date;
        } catch(e) {
          dob = patientData.date_of_birth;
        }
      }
      
      // Check if patient exists by Monday ID
      const existing = await pool.query('SELECT id FROM patients WHERE monday_item_id = $1', [item.id]);
      
      if (existing.rows.length > 0) {
        // Update existing patient
        await pool.query(`
          UPDATE patients SET 
            first_name = $1, last_name = $2, email = $3, dob = $4,
            updated_at = NOW()
          WHERE monday_item_id = $5
        `, [firstName, lastName, email, dob, item.id]);
      } else {
        // Create new patient
        await pool.query(`
          INSERT INTO patients (first_name, last_name, email, dob, monday_item_id, created_at, updated_at)
          VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
        `, [firstName, lastName, email, dob, item.id]);
      }
      
      synced++;
    } catch (error) {
      console.error(`Error syncing patient ${item.name}:`, error.message);
    }
    
    await new Promise(res => setTimeout(res, 300)); // Rate limit
  }
  
  console.log(`✓ Patients synced: ${synced}/${items.length}`);
}

async function syncWoundTrackingFromMonday(token) {
  console.log('🩹 Syncing Wound Tracking from Monday...');
  const items = await fetchMondayBoardItems(token, BOARD_IDS.WOUND_TRACKING);
  let synced = 0;
  
  for (const item of items) {
    try {
      const columns = {};
      item.column_values.forEach(col => {
        columns[col.id] = col;
      });
      
      // Parse numeric values
      const parseNumeric = (colId) => {
        const text = columns[colId]?.text;
        return text && !isNaN(text) ? parseFloat(text) : null;
      };
      
      // Parse date values
      const parseDate = (colId) => {
        const value = columns[colId]?.value;
        if (!value) return null;
        try {
          const dateData = JSON.parse(value);
          return dateData.date || null;
        } catch(e) {
          return columns[colId]?.text || null;
        }
      };
      
      const woundData = {
        name: item.name,
        wound_location: columns[COLUMNS.WOUND_TRACKING.wound_location]?.text || null,
        wound_type: columns[COLUMNS.WOUND_TRACKING.wound_type]?.text || null,
        status: columns[COLUMNS.WOUND_TRACKING.status]?.text || null,
        initial_area_cm2: parseNumeric(COLUMNS.WOUND_TRACKING.initial_area),
        current_area_cm2: parseNumeric(COLUMNS.WOUND_TRACKING.current_area),
        healing_rate_percent: parseNumeric(COLUMNS.WOUND_TRACKING.healing_rate),
        date_onset: parseDate(COLUMNS.WOUND_TRACKING.date_onset),
        date_closed: parseDate(COLUMNS.WOUND_TRACKING.date_closed),
        time_to_closure_days: parseNumeric(COLUMNS.WOUND_TRACKING.time_to_closure)
      };
      
      // Check if wound exists
      const existing = await pool.query('SELECT id FROM wounds WHERE monday_item_id = $1', [item.id]);
      
      if (existing.rows.length > 0) {
        // Update existing wound
        await pool.query(`
          UPDATE wounds SET 
            name = $1, wound_location = $2, wound_type = $3, status = $4,
            initial_area_cm2 = $5, current_area_cm2 = $6, healing_rate_percent = $7,
            date_onset = $8, date_closed = $9, time_to_closure_days = $10,
            updated_at = NOW()
          WHERE monday_item_id = $11
        `, [
          woundData.name, woundData.wound_location, woundData.wound_type, woundData.status,
          woundData.initial_area_cm2, woundData.current_area_cm2, woundData.healing_rate_percent,
          woundData.date_onset, woundData.date_closed, woundData.time_to_closure_days,
          item.id
        ]);
      } else {
        // Create new wound
        await pool.query(`
          INSERT INTO wounds (
            name, wound_location, wound_type, status,
            initial_area_cm2, current_area_cm2, healing_rate_percent,
            date_onset, date_closed, time_to_closure_days, monday_item_id,
            created_at, updated_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW(), NOW())
        `, [
          woundData.name, woundData.wound_location, woundData.wound_type, woundData.status,
          woundData.initial_area_cm2, woundData.current_area_cm2, woundData.healing_rate_percent,
          woundData.date_onset, woundData.date_closed, woundData.time_to_closure_days,
          item.id
        ]);
      }
      
      synced++;
    } catch (error) {
      console.error(`Error syncing wound ${item.name}:`, error.message);
    }
    
    await new Promise(res => setTimeout(res, 300)); // Rate limit
  }
  
  console.log(`✓ Wounds synced: ${synced}/${items.length}`);
}

async function syncExpensesFromMonday(token) {
  console.log('💰 Syncing Expenses from Monday...');
  const items = await fetchMondayBoardItems(token, BOARD_IDS.EXPENSES);
  let synced = 0;
  
  for (const item of items) {
    try {
      const columns = {};
      item.column_values.forEach(col => {
        columns[col.id] = col;
      });
      
      // Parse amount
      const amount = columns[COLUMNS.EXPENSES.amount]?.text;
      const parsedAmount = amount && !isNaN(amount) ? parseFloat(amount) : null;
      
      // Parse date
      let expenseDate = null;
      if (columns[COLUMNS.EXPENSES.date]?.value) {
        try {
          const dateData = JSON.parse(columns[COLUMNS.EXPENSES.date].value);
          expenseDate = dateData.date;
        } catch(e) {
          expenseDate = columns[COLUMNS.EXPENSES.date]?.text;
        }
      }
      
      // Parse invoice link
      let invoiceUrl = null, invoiceText = null;
      if (columns[COLUMNS.EXPENSES.invoice]?.value) {
        try {
          const linkData = JSON.parse(columns[COLUMNS.EXPENSES.invoice].value);
          invoiceUrl = linkData.url;
          invoiceText = linkData.text;
        } catch(e) {
          invoiceText = columns[COLUMNS.EXPENSES.invoice]?.text;
        }
      }
      
      const expenseData = {
        name: item.name,
        category: columns[COLUMNS.EXPENSES.category]?.text || null,
        amount: parsedAmount,
        expense_date: expenseDate,
        status: columns[COLUMNS.EXPENSES.status]?.text || null,
        vendor: columns[COLUMNS.EXPENSES.vendor]?.text || null,
        invoice_url: invoiceUrl,
        invoice_text: invoiceText
      };
      
      // Check if expense exists
      const existing = await pool.query('SELECT id FROM expenses WHERE monday_item_id = $1', [item.id]);
      
      if (existing.rows.length > 0) {
        // Update existing expense
        await pool.query(`
          UPDATE expenses SET 
            name = $1, category = $2, amount = $3, expense_date = $4,
            status = $5, vendor = $6, invoice_url = $7, invoice_text = $8,
            updated_at = NOW()
          WHERE monday_item_id = $9
        `, [
          expenseData.name, expenseData.category, expenseData.amount, expenseData.expense_date,
          expenseData.status, expenseData.vendor, expenseData.invoice_url, expenseData.invoice_text,
          item.id
        ]);
      } else {
        // Create new expense
        await pool.query(`
          INSERT INTO expenses (
            name, category, amount, expense_date, status, vendor, 
            invoice_url, invoice_text, monday_item_id, created_at, updated_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())
        `, [
          expenseData.name, expenseData.category, expenseData.amount, expenseData.expense_date,
          expenseData.status, expenseData.vendor, expenseData.invoice_url, expenseData.invoice_text,
          item.id
        ]);
      }
      
      synced++;
    } catch (error) {
      console.error(`Error syncing expense ${item.name}:`, error.message);
    }
    
    await new Promise(res => setTimeout(res, 300)); // Rate limit
  }
  
  console.log(`✓ Expenses synced: ${synced}/${items.length}`);
}

async function syncProjectsFromMonday(token) {
  console.log('📋 Syncing Projects from Monday...');
  const items = await fetchMondayBoardItems(token, BOARD_IDS.PROJECTS);
  let synced = 0;
  
  for (const item of items) {
    try {
      const columns = {};
      item.column_values.forEach(col => {
        columns[col.id] = col;
      });
      
      // Parse budget
      const budget = columns[COLUMNS.PROJECTS.total_budget]?.text;
      const parsedBudget = budget && !isNaN(budget) ? parseFloat(budget) : null;
      
      // Parse timeline
      let timelineStart = null, timelineEnd = null;
      if (columns[COLUMNS.PROJECTS.timeline]?.value) {
        try {
          const timelineData = JSON.parse(columns[COLUMNS.PROJECTS.timeline].value);
          timelineStart = timelineData.from;
          timelineEnd = timelineData.to;
        } catch(e) {
          // Try parsing the text format "YYYY-MM-DD - YYYY-MM-DD"
          const timelineText = columns[COLUMNS.PROJECTS.timeline]?.text;
          if (timelineText && timelineText.includes(' - ')) {
            const parts = timelineText.split(' - ');
            timelineStart = parts[0];
            timelineEnd = parts[1];
          }
        }
      }
      
      // Parse description
      let description = null;
      if (columns[COLUMNS.PROJECTS.description]?.value) {
        try {
          const descData = JSON.parse(columns[COLUMNS.PROJECTS.description].value);
          description = descData.text;
        } catch(e) {
          description = columns[COLUMNS.PROJECTS.description]?.text;
        }
      }
      
      const projectData = {
        name: item.name,
        status: columns[COLUMNS.PROJECTS.status]?.text || null,
        total_budget: parsedBudget,
        timeline_start: timelineStart,
        timeline_end: timelineEnd,
        department: columns[COLUMNS.PROJECTS.department]?.text || null,
        priority: columns[COLUMNS.PROJECTS.priority]?.text || null,
        description: description
      };
      
      // Check if project exists
      const existing = await pool.query('SELECT id FROM projects WHERE monday_item_id = $1', [item.id]);
      
      if (existing.rows.length > 0) {
        // Update existing project
        await pool.query(`
          UPDATE projects SET 
            name = $1, status = $2, total_budget = $3, timeline_start = $4,
            timeline_end = $5, department = $6, priority = $7, description = $8,
            updated_at = NOW()
          WHERE monday_item_id = $9
        `, [
          projectData.name, projectData.status, projectData.total_budget, projectData.timeline_start,
          projectData.timeline_end, projectData.department, projectData.priority, projectData.description,
          item.id
        ]);
      } else {
        // Create new project
        await pool.query(`
          INSERT INTO projects (
            name, status, total_budget, timeline_start, timeline_end,
            department, priority, description, monday_item_id, created_at, updated_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())
        `, [
          projectData.name, projectData.status, projectData.total_budget, projectData.timeline_start,
          projectData.timeline_end, projectData.department, projectData.priority, projectData.description,
          item.id
        ]);
      }
      
      synced++;
    } catch (error) {
      console.error(`Error syncing project ${item.name}:`, error.message);
    }
    
    await new Promise(res => setTimeout(res, 300)); // Rate limit
  }
  
  console.log(`✓ Projects synced: ${synced}/${items.length}`);
}

async function syncProjectTasksFromMonday(token) {
  console.log('📝 Syncing Project Tasks from Monday...');
  const items = await fetchMondayBoardItems(token, BOARD_IDS.PROJECT_TRACKER);
  let synced = 0;
  
  for (const item of items) {
    try {
      const columns = {};
      item.column_values.forEach(col => {
        columns[col.id] = col;
      });
      
      // Parse notes
      let notes = null;
      if (columns[COLUMNS.PROJECT_TRACKER.notes]?.value) {
        try {
          const notesData = JSON.parse(columns[COLUMNS.PROJECT_TRACKER.notes].value);
          notes = notesData.text;
        } catch(e) {
          notes = columns[COLUMNS.PROJECT_TRACKER.notes]?.text;
        }
      }
      
      // Parse timeline
      let timelineStart = null, timelineEnd = null;
      if (columns[COLUMNS.PROJECT_TRACKER.timeline]?.value) {
        try {
          const timelineData = JSON.parse(columns[COLUMNS.PROJECT_TRACKER.timeline].value);
          timelineStart = timelineData.from;
          timelineEnd = timelineData.to;
        } catch(e) {
          // Try parsing text format
          const timelineText = columns[COLUMNS.PROJECT_TRACKER.timeline]?.text;
          if (timelineText && timelineText.includes(' - ')) {
            const parts = timelineText.split(' - ');
            timelineStart = parts[0];
            timelineEnd = parts[1];
          }
        }
      }
      
      // Parse due date
      let dueDate = null;
      if (columns[COLUMNS.PROJECT_TRACKER.due_date]?.value) {
        try {
          const dueDateData = JSON.parse(columns[COLUMNS.PROJECT_TRACKER.due_date].value);
          dueDate = dueDateData.date;
        } catch(e) {
          dueDate = columns[COLUMNS.PROJECT_TRACKER.due_date]?.text;
        }
      }
      
      // Parse progress
      const progress = columns[COLUMNS.PROJECT_TRACKER.progress]?.text;
      const parsedProgress = progress && !isNaN(progress) ? parseInt(progress) : 0;
      
      const taskData = {
        name: item.name,
        notes: notes,
        timeline_start: timelineStart,
        timeline_end: timelineEnd,
        assigned_person: columns[COLUMNS.PROJECT_TRACKER.owner]?.text || null,
        status: columns[COLUMNS.PROJECT_TRACKER.status]?.text || null,
        priority: columns[COLUMNS.PROJECT_TRACKER.priority]?.text || null,
        due_date: dueDate,
        progress_percent: parsedProgress
      };
      
      // Check if task exists
      const existing = await pool.query('SELECT id FROM project_tasks WHERE monday_item_id = $1', [item.id]);
      
      if (existing.rows.length > 0) {
        // Update existing task
        await pool.query(`
          UPDATE project_tasks SET 
            name = $1, notes = $2, timeline_start = $3, timeline_end = $4,
            assigned_person = $5, status = $6, priority = $7, due_date = $8,
            progress_percent = $9, updated_at = NOW()
          WHERE monday_item_id = $10
        `, [
          taskData.name, taskData.notes, taskData.timeline_start, taskData.timeline_end,
          taskData.assigned_person, taskData.status, taskData.priority, taskData.due_date,
          taskData.progress_percent, item.id
        ]);
      } else {
        // Create new task
        await pool.query(`
          INSERT INTO project_tasks (
            name, notes, timeline_start, timeline_end, assigned_person,
            status, priority, due_date, progress_percent, monday_item_id,
            created_at, updated_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
        `, [
          taskData.name, taskData.notes, taskData.timeline_start, taskData.timeline_end,
          taskData.assigned_person, taskData.status, taskData.priority, taskData.due_date,
          taskData.progress_percent, item.id
        ]);
      }
      
      synced++;
    } catch (error) {
      console.error(`Error syncing project task ${item.name}:`, error.message);
    }
    
    await new Promise(res => setTimeout(res, 300)); // Rate limit
  }
  
  console.log(`✓ Project tasks synced: ${synced}/${items.length}`);
}

async function syncStaffFromMonday(token) {
  console.log('👥 Syncing Staff from Monday...');
  const items = await fetchMondayBoardItems(token, BOARD_IDS.USERS);
  let synced = 0;
  
  for (const item of items) {
    try {
      const columns = {};
      item.column_values.forEach(col => {
        columns[col.id] = col;
      });
      
      // Parse email
      let email = null;
      if (columns[COLUMNS.USERS.email]?.value) {
        try {
          const emailData = JSON.parse(columns[COLUMNS.USERS.email].value);
          email = emailData.email;
        } catch(e) {
          email = columns[COLUMNS.USERS.email]?.text;
        }
      }
      
      // Parse Monday user ID
      let mondayUserId = null;
      if (columns[COLUMNS.USERS.monday_user]?.value) {
        try {
          const userData = JSON.parse(columns[COLUMNS.USERS.monday_user].value);
          if (userData.personsAndTeams && userData.personsAndTeams.length > 0) {
            mondayUserId = userData.personsAndTeams[0].id;
          }
        } catch(e) {}
      }
      
      // Parse base role
      const baseRole = columns[COLUMNS.USERS.base_role]?.text;
      const parsedBaseRole = baseRole && !isNaN(baseRole) ? parseInt(baseRole) : null;
      
      const staffData = {
        name: item.name,
        email: email,
        status: columns[COLUMNS.USERS.status]?.text || null,
        monday_user_id: mondayUserId ? String(mondayUserId) : null,
        teams: columns[COLUMNS.USERS.teams]?.text || null,
        base_role: parsedBaseRole,
        location: columns[COLUMNS.USERS.location]?.text || null,
        skills: columns[COLUMNS.USERS.skills]?.text || null,
        resource_manager: columns[COLUMNS.USERS.resource_manager]?.text || null
      };
      
      // Check if staff exists
      const existing = await pool.query('SELECT id FROM staff WHERE monday_item_id = $1', [item.id]);
      
      if (existing.rows.length > 0) {
        // Update existing staff
        await pool.query(`
          UPDATE staff SET 
            name = $1, email = $2, status = $3, monday_user_id = $4,
            teams = $5, base_role = $6, location = $7, skills = $8,
            resource_manager = $9, updated_at = NOW()
          WHERE monday_item_id = $10
        `, [
          staffData.name, staffData.email, staffData.status, staffData.monday_user_id,
          staffData.teams, staffData.base_role, staffData.location, staffData.skills,
          staffData.resource_manager, item.id
        ]);
      } else {
        // Create new staff
        await pool.query(`
          INSERT INTO staff (
            name, email, status, monday_user_id, teams, base_role,
            location, skills, resource_manager, monday_item_id,
            created_at, updated_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
        `, [
          staffData.name, staffData.email, staffData.status, staffData.monday_user_id,
          staffData.teams, staffData.base_role, staffData.location, staffData.skills,
          staffData.resource_manager, item.id
        ]);
      }
      
      synced++;
    } catch (error) {
      console.error(`Error syncing staff ${item.name}:`, error.message);
    }
    
    await new Promise(res => setTimeout(res, 300)); // Rate limit
  }
  
  console.log(`✓ Staff synced: ${synced}/${items.length}`);
}

async function syncJobRolesFromMonday(token) {
  console.log('💼 Syncing Job Roles from Monday...');
  const items = await fetchMondayBoardItems(token, BOARD_IDS.JOB_ROLES);
  let synced = 0;
  
  for (const item of items) {
    try {
      const columns = {};
      item.column_values.forEach(col => {
        columns[col.id] = col;
      });
      
      // Parse billing rate
      const rate = columns[COLUMNS.JOB_ROLES.billing_rate]?.text;
      const parsedRate = rate && !isNaN(rate) ? parseFloat(rate) : null;
      
      // Parse active status
      const status = columns[COLUMNS.JOB_ROLES.is_active]?.text;
      const isActive = status ? status.toLowerCase() === 'active' : true;
      
      const roleData = {
        name: item.name,
        billing_rate: parsedRate,
        is_active: isActive
      };
      
      // Check if job role exists
      const existing = await pool.query('SELECT id FROM job_roles WHERE monday_item_id = $1', [item.id]);
      
      if (existing.rows.length > 0) {
        // Update existing role
        await pool.query(`
          UPDATE job_roles SET 
            name = $1, billing_rate = $2, is_active = $3, updated_at = NOW()
          WHERE monday_item_id = $4
        `, [roleData.name, roleData.billing_rate, roleData.is_active, item.id]);
      } else {
        // Create new role
        await pool.query(`
          INSERT INTO job_roles (name, billing_rate, is_active, monday_item_id, created_at, updated_at)
          VALUES ($1, $2, $3, $4, NOW(), NOW())
        `, [roleData.name, roleData.billing_rate, roleData.is_active, item.id]);
      }
      
      synced++;
    } catch (error) {
      console.error(`Error syncing job role ${item.name}:`, error.message);
    }
    
    await new Promise(res => setTimeout(res, 300)); // Rate limit
  }
  
  console.log(`✓ Job roles synced: ${synced}/${items.length}`);
}

// Original functions for referrals and case management (keep existing functionality)
function buildIntakeColumnValues(ref, patient) {
  const cols = {};
  if (patient?.first_name || patient?.last_name) {
    cols[COLUMNS.INTAKE.patient_name] = [patient.first_name, patient.last_name].filter(Boolean).join(' ');
  }
  if (patient?.phone) cols[COLUMNS.INTAKE.phone] = { phone: patient.phone, countryShortName: 'US' };
  if (patient?.insurance_provider) cols[COLUMNS.INTAKE.insurance_provider] = patient.insurance_provider;
  if (ref.referring_provider) cols[COLUMNS.INTAKE.referring_provider] = ref.referring_provider;
  if (ref.referring_email) cols[COLUMNS.INTAKE.referral_email] = { email: ref.referring_email, text: ref.referring_email };
  if (ref.diagnosis) cols[COLUMNS.INTAKE.diagnosis] = ref.diagnosis;
  if (ref.created_at) cols[COLUMNS.INTAKE.referral_date] = { date: new Date(ref.created_at).toISOString().split('T')[0] };
  if (ref.status) {
    cols[COLUMNS.INTAKE.ai_status] = { label: ref.status.replace(/_/g, ' ') };
    cols[COLUMNS.INTAKE.last_action] = ref.status.replace(/_/g, ' ');
    cols[COLUMNS.INTAKE.last_action_ts] = { date: new Date().toISOString().split('T')[0] };
  }
  if (ref.missing_fields && ref.missing_fields.length) {
    cols[COLUMNS.INTAKE.missing_flags] = JSON.stringify(ref.missing_fields);
  }
  return cols;
}

async function syncReferralsAndCases(token) {
  console.log('📋 Syncing Referrals and Cases...');
  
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
      const groupId = INTAKE_GROUPS[ref.status] || INTAKE_GROUPS['NEW_REFERRAL'];
      const patientName = [ref.first_name, ref.last_name].filter(Boolean).join(' ') || `Referral #${ref.id}`;
      const columnValues = buildIntakeColumnValues(ref, ref);

      if (!ref.monday_item_id) {
        const itemId = await createMondayItem(token, BOARD_IDS.INTAKE_PIPELINE, groupId, patientName, columnValues);
        if (itemId) {
          await pool.query('UPDATE referrals SET monday_item_id=$1, updated_at=NOW() WHERE id=$2', [itemId, ref.id]);
          console.log(`Created Monday item ${itemId} for referral ${ref.id} (${patientName})`);
          created++;
        }
      } else {
        await updateMondayItem(token, BOARD_IDS.INTAKE_PIPELINE, ref.monday_item_id, columnValues);
        await moveMondayItemToGroup(token, BOARD_IDS.INTAKE_PIPELINE, ref.monday_item_id, groupId);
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
      const groupId = CASE_GROUPS[order.status] || 'group_mm2kx0ax';
      const patientName = [order.first_name, order.last_name].filter(Boolean).join(' ') || `Order #${order.id}`;
      const cols = {};
      cols[COLUMNS.CASE.patient_name] = patientName;
      if (order.order_type) cols[COLUMNS.CASE.order_type] = { label: order.order_type };
      if (order.referral_monday_id) cols[COLUMNS.CASE.intake_item_id] = String(order.referral_monday_id);
      cols[COLUMNS.CASE.date_detected] = { date: new Date(order.created_at).toISOString().split('T')[0] };
      if (order.provider_name) cols[COLUMNS.CASE.provider] = order.provider_name;

      const itemId = await createMondayItem(token, BOARD_IDS.CASE_MANAGEMENT, groupId, patientName, cols);
      if (itemId) {
        await pool.query('UPDATE orders SET monday_case_id=$1 WHERE id=$2', [itemId, order.id]);
        console.log(`Created Case Management item ${itemId} for order ${order.id}`);
      }
      await new Promise(res => setTimeout(res, 300));
    } catch(e) { console.error(`Error syncing order ${order.id}:`, e.message); }
  }

  console.log(`✓ Referrals: ${created} created, ${updated} updated. Orders: ${orders.rows.length} processed`);
}

// Main sync function
async function runFullSync() {
  const token = await getMondayToken();
  if (!token) { 
    console.log('❌ No Monday token configured'); 
    return; 
  }

  console.log('🚀 Starting full Monday.com sync...');
  
  try {
    // Create all database tables first
    await createMondayTables();
    
    // Sync all boards FROM Monday → DB (primary direction)
    await syncPatientsFromMonday(token);
    await syncWoundTrackingFromMonday(token);
    await syncExpensesFromMonday(token);
    await syncProjectsFromMonday(token);
    await syncProjectTasksFromMonday(token);
    await syncStaffFromMonday(token);
    await syncJobRolesFromMonday(token);
    
    // Sync existing referrals and cases (DB → Monday)
    await syncReferralsAndCases(token);
    
    console.log('✅ Full sync complete!');
    
  } catch (error) {
    console.error('❌ Sync error:', error.message);
  }
}

async function run() {
  console.log(`[${AGENT_NAME}] Started at`, new Date().toISOString());
  await ehLogAudit(AGENT_NAME, 'startup', 'system', null, { message: 'Monday Sync Agent started' });
  
  // Run initial sync
  await safeRunFullSync();
  
  // Schedule regular syncs every 5 minutes
  intervalHandle = setInterval(safeRunFullSync, 5 * 60 * 1000);
}

async function safeRunFullSync() {
  try {
    await pool.query('SELECT 1');
    dbFailCount = 0;
    await runFullSync();
  } catch (e) {
    if (e.message && (e.message.includes('connect') || e.message.includes('ECONNREFUSED'))) {
      dbFailCount++;
      if (dbFailCount >= 3) { await handleException(AGENT_NAME, e, { severity: 'critical' }); if (intervalHandle) clearInterval(intervalHandle); return; }
    }
    await handleException(AGENT_NAME, e, { severity: 'medium' });
  }
}

setupGracefulShutdown(AGENT_NAME, async () => { if (intervalHandle) clearInterval(intervalHandle); await pool.end(); });

run().catch(e => {
  console.error(`[${AGENT_NAME}] Fatal error:`, e.message);
  process.exit(1);
});