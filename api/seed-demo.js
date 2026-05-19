const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: '../.env' });

const pool = new Pool({
  host: process.env.POSTGRES_HOST || 'localhost',
  port: parseInt(process.env.POSTGRES_PORT || '5433'),
  user: process.env.POSTGRES_USER || 'careai',
  password: process.env.POSTGRES_PASSWORD,
  database: process.env.POSTGRES_DB || 'careai'
});

async function seed() {
  console.log('Creating tables...');
  
  const tables = [
    `CREATE TABLE IF NOT EXISTS users (id SERIAL PRIMARY KEY, username VARCHAR(100) UNIQUE NOT NULL, password VARCHAR(200) NOT NULL, role VARCHAR(20) DEFAULT 'admin', created_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS patients (id SERIAL PRIMARY KEY, first_name VARCHAR(100), last_name VARCHAR(100), dob DATE, phone VARCHAR(20), email VARCHAR(200), address TEXT, insurance_provider VARCHAR(200), member_id VARCHAR(100), medical_history TEXT, allergies JSONB, current_medications JSONB, advancedmd_patient_id VARCHAR(100) UNIQUE, carestitch_patient_id VARCHAR(100), status VARCHAR(50) DEFAULT 'active', source VARCHAR(50) DEFAULT 'manual', created_at TIMESTAMP DEFAULT NOW(), updated_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS providers (id SERIAL PRIMARY KEY, name VARCHAR(200), specialty VARCHAR(100), email VARCHAR(200), phone VARCHAR(20), calendar_id VARCHAR(200), created_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS referrals (id SERIAL PRIMARY KEY, patient_id INT, status VARCHAR(50) DEFAULT 'NEW_REFERRAL', monday_item_id VARCHAR(100), referring_provider VARCHAR(200), referring_email VARCHAR(200), email_thread_id VARCHAR(200), insurance_status VARCHAR(50), missing_fields JSONB DEFAULT '[]', raw_email_data JSONB, diagnosis TEXT, requested_service TEXT, priority VARCHAR(20) DEFAULT 'normal', assigned_provider_id INT, created_at TIMESTAMP DEFAULT NOW(), updated_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS appointments (id SERIAL PRIMARY KEY, patient_id INT, provider_id INT, referral_id INT, scheduled_at TIMESTAMP, duration_min INT DEFAULT 60, status VARCHAR(30) DEFAULT 'scheduled', calendar_event_id VARCHAR(200), reminder_sent BOOLEAN DEFAULT FALSE, created_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS contact_attempts (id SERIAL PRIMARY KEY, referral_id INT, method VARCHAR(20), result VARCHAR(50), notes TEXT, attempted_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS orders (id SERIAL PRIMARY KEY, referral_id INT, appointment_id INT, order_type VARCHAR(50), status VARCHAR(50) DEFAULT 'pending', monday_case_id VARCHAR(100), created_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS intake_emails (id SERIAL PRIMARY KEY, email_message_id VARCHAR(300) UNIQUE, classified_as VARCHAR(50), confidence DECIMAL(4,2), subject TEXT, sender VARCHAR(200), received_at TIMESTAMP, processed_at TIMESTAMP, referral_id INT, raw_data JSONB)`,
    `CREATE TABLE IF NOT EXISTS insurance_verifications (id SERIAL PRIMARY KEY, referral_id INT, status VARCHAR(50), payer VARCHAR(200), member_id VARCHAR(100), group_id VARCHAR(100), verified_at TIMESTAMP, notes TEXT, created_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS appointment_reminders (id SERIAL PRIMARY KEY, appointment_id INT, reminder_type VARCHAR(20), sent_at TIMESTAMP, method VARCHAR(20), status VARCHAR(20), created_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS audit_logs (id SERIAL PRIMARY KEY, user_id INT, action VARCHAR(100), entity_type VARCHAR(50), entity_id INT, details JSONB, created_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS api_keys (id SERIAL PRIMARY KEY, name VARCHAR(100), service VARCHAR(50), key_value TEXT, metadata JSONB, is_active BOOLEAN DEFAULT TRUE, created_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS integration_configs (id SERIAL PRIMARY KEY, service VARCHAR(50) UNIQUE, config JSONB, is_active BOOLEAN DEFAULT FALSE, updated_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS oauth_states (id SERIAL PRIMARY KEY, state VARCHAR(64) UNIQUE NOT NULL, service VARCHAR(50) NOT NULL, user_id INT NOT NULL, created_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS carestitch_cases (id SERIAL PRIMARY KEY, referral_id INT, appointment_id INT, carestitch_case_id VARCHAR(100) NOT NULL, status VARCHAR(50) DEFAULT 'pending', created_at TIMESTAMP DEFAULT NOW(), updated_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS wounds (id SERIAL PRIMARY KEY, name VARCHAR(200), patient_id INT, wound_location VARCHAR(200), wound_type VARCHAR(100), status VARCHAR(50) DEFAULT 'Active', initial_area_cm2 DECIMAL(8,2), current_area_cm2 DECIMAL(8,2), healing_rate_percent DECIMAL(5,2), healing_rate VARCHAR(20), date_onset DATE, date_closed DATE, time_to_closure_days INT, monday_item_id VARCHAR(100), created_at TIMESTAMP DEFAULT NOW(), updated_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS expenses (id SERIAL PRIMARY KEY, name VARCHAR(200), category VARCHAR(100), amount DECIMAL(12,2), expense_date DATE, status VARCHAR(50), vendor VARCHAR(200), invoice_url TEXT, invoice_text TEXT, project_id INT, monday_item_id VARCHAR(100), created_at TIMESTAMP DEFAULT NOW(), updated_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS projects (id SERIAL PRIMARY KEY, name VARCHAR(200), status VARCHAR(50), total_budget DECIMAL(12,2), timeline_start DATE, timeline_end DATE, department VARCHAR(100), priority VARCHAR(20), description TEXT, monday_item_id VARCHAR(100), created_at TIMESTAMP DEFAULT NOW(), updated_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS project_tasks (id SERIAL PRIMARY KEY, name VARCHAR(200), notes TEXT, timeline_start DATE, timeline_end DATE, assigned_person VARCHAR(200), status VARCHAR(50), priority VARCHAR(20), due_date DATE, progress_percent INT DEFAULT 0, monday_item_id VARCHAR(100), created_at TIMESTAMP DEFAULT NOW(), updated_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS staff (id SERIAL PRIMARY KEY, name VARCHAR(200), email VARCHAR(200), status VARCHAR(50) DEFAULT 'Active', monday_user_id VARCHAR(100), teams TEXT, base_role VARCHAR(100), location VARCHAR(200), skills TEXT, resource_manager VARCHAR(200), created_at TIMESTAMP DEFAULT NOW(), updated_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS job_roles (id SERIAL PRIMARY KEY, name VARCHAR(200), billing_rate DECIMAL(8,2), is_active BOOLEAN DEFAULT TRUE, created_at TIMESTAMP DEFAULT NOW(), updated_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS resources (id SERIAL PRIMARY KEY, name VARCHAR(200), assigned_person VARCHAR(200), status VARCHAR(50), resource_date DATE, created_at TIMESTAMP DEFAULT NOW(), updated_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS budget_items (id SERIAL PRIMARY KEY, name VARCHAR(200), assigned_person VARCHAR(200), status VARCHAR(50), budget_date DATE, created_at TIMESTAMP DEFAULT NOW(), updated_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS wound_metrics (id SERIAL PRIMARY KEY, name VARCHAR(200), assigned_person VARCHAR(200), status VARCHAR(50), metric_date DATE, created_at TIMESTAMP DEFAULT NOW(), updated_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS escalations (id SERIAL PRIMARY KEY, referral_id INT, agent_name VARCHAR(100), reason TEXT, severity VARCHAR(20) DEFAULT 'medium', status VARCHAR(20) DEFAULT 'open', assigned_to VARCHAR(200), resolved_at TIMESTAMP, created_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS fax_queue (id SERIAL PRIMARY KEY, document_type VARCHAR(100), recipient_fax VARCHAR(50), status VARCHAR(50) DEFAULT 'pending', referral_id INT, created_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS call_queue (id SERIAL PRIMARY KEY, call_type VARCHAR(100), phone_number VARCHAR(50), status VARCHAR(50) DEFAULT 'pending', attempts INT DEFAULT 0, max_attempts INT DEFAULT 3, referral_id INT, created_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS billing_claims (id SERIAL PRIMARY KEY, patient_id INT, appointment_id INT, service_date DATE, cpt_code VARCHAR(20), icd_codes JSONB, charged_amount DECIMAL(10,2), paid_amount DECIMAL(10,2), status VARCHAR(50) DEFAULT 'pending_documentation', denial_reason TEXT, payer VARCHAR(200), timely_filing_deadline DATE, submitted_at TIMESTAMP, paid_at TIMESTAMP, created_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS revenue_summary (id SERIAL PRIMARY KEY, report_date DATE, total_claims INT, pending_documentation INT, ready_to_submit INT, submitted INT, paid INT, denied INT, total_charged DECIMAL(12,2), total_paid DECIMAL(12,2), total_outstanding DECIMAL(12,2), created_at TIMESTAMP DEFAULT NOW())`,
    `CREATE TABLE IF NOT EXISTS compliance_checks (id SERIAL PRIMARY KEY, check_type VARCHAR(100), entity_type VARCHAR(50), entity_id INT, status VARCHAR(20), severity VARCHAR(20) DEFAULT 'medium', details JSONB, checked_at TIMESTAMP DEFAULT NOW(), resolved_at TIMESTAMP)`
  ];
  
  for (const t of tables) {
    await pool.query(t);
  }
  console.log('Tables created.');

  // Create admin user
  const hash = await bcrypt.hash('CareAI2026!', 10);
  await pool.query("INSERT INTO users (username, password, role) VALUES ('admin@careai.com', $1, 'admin') ON CONFLICT (username) DO UPDATE SET password = $1", [hash]);
  console.log('Admin user created: admin@careai.com / CareAI2026!');

  // Providers
  const providers = [
    ['Dr. Sarah Chen', 'Wound Care', 'sarah.chen@careai-demo.com', '555-0101'],
    ['Dr. Michael Torres', 'General Surgery', 'michael.torres@careai-demo.com', '555-0102'],
    ['Dr. Priya Patel', 'Internal Medicine', 'priya.patel@careai-demo.com', '555-0103'],
    ['Dr. James Williams', 'Podiatry', 'james.williams@careai-demo.com', '555-0104'],
    ['Dr. Emily Rodriguez', 'Vascular Surgery', 'emily.rodriguez@careai-demo.com', '555-0105'],
    ['NP Lisa Chang', 'Wound Care', 'lisa.chang@careai-demo.com', '555-0106'],
  ];
  for (const [name, specialty, email, phone] of providers) {
    await pool.query('INSERT INTO providers (name, specialty, email, phone) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING', [name, specialty, email, phone]);
  }
  console.log('Providers seeded.');

  // Patients
  const patients = [
    ['Maria', 'Gonzalez', '1958-03-15', '555-1001', 'maria.gonzalez@email.com', '1234 Oak Street, Houston TX 77001', 'Aetna', 'AET-887742'],
    ['Robert', 'Johnson', '1945-07-22', '555-1002', 'robert.j@email.com', '567 Pine Ave, Houston TX 77002', 'Medicare', 'MCR-445521'],
    ['Linda', 'Martinez', '1962-11-08', '555-1003', 'linda.m@email.com', '890 Elm Blvd, Houston TX 77003', 'Blue Cross', 'BCB-991145'],
    ['James', 'Wilson', '1950-01-30', '555-1004', 'james.w@email.com', '234 Maple Dr, Houston TX 77004', 'United Healthcare', 'UHC-667788'],
    ['Patricia', 'Anderson', '1970-06-12', '555-1005', 'p.anderson@email.com', '456 Cedar Ln, Houston TX 77005', 'Cigna', 'CGN-334455'],
    ['Thomas', 'Brown', '1955-09-18', '555-1006', 'thomas.b@email.com', '789 Birch Rd, Houston TX 77006', 'Humana', 'HUM-112233'],
    ['Dorothy', 'Davis', '1948-12-25', '555-1007', 'd.davis@email.com', '321 Walnut St, Houston TX 77007', 'Medicare', 'MCR-889900'],
    ['Charles', 'Miller', '1960-04-03', '555-1008', 'charles.m@email.com', '654 Spruce Way, Houston TX 77008', 'Aetna', 'AET-556677'],
    ['Susan', 'Garcia', '1967-08-14', '555-1009', 's.garcia@email.com', '987 Ash Ct, Houston TX 77009', 'Blue Cross', 'BCB-223344'],
    ['Richard', 'Lee', '1952-02-28', '555-1010', 'richard.l@email.com', '111 Poplar Ln, Houston TX 77010', 'United Healthcare', 'UHC-990011'],
    ['Betty', 'White', '1943-05-20', '555-1011', 'betty.w@email.com', '222 Hickory Ave, Houston TX 77011', 'Medicare', 'MCR-667722'],
    ['Daniel', 'Harris', '1975-10-05', '555-1012', 'd.harris@email.com', '333 Cypress Blvd, Houston TX 77012', 'Cigna', 'CGN-448899'],
    ['Nancy', 'Clark', '1968-07-17', '555-1013', 'nancy.c@email.com', '444 Magnolia Dr, Houston TX 77013', 'Humana', 'HUM-556611'],
    ['Karen', 'Lewis', '1959-03-09', '555-1014', 'karen.l@email.com', '555 Pecan St, Houston TX 77014', 'Aetna', 'AET-778899'],
    ['Steven', 'Robinson', '1972-11-22', '555-1015', 'steven.r@email.com', '666 Willow Rd, Houston TX 77015', 'Blue Cross', 'BCB-112200'],
  ];
  
  for (const [fn, ln, dob, phone, email, addr, ins, mid] of patients) {
    await pool.query(`INSERT INTO patients (first_name, last_name, dob, phone, email, address, insurance_provider, member_id, status, source, allergies, current_medications) 
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'active','referral',$9,$10) ON CONFLICT DO NOTHING`,
      [fn, ln, dob, phone, email, addr, ins, mid,
       JSON.stringify(['Penicillin', 'Latex'].slice(0, Math.floor(Math.random()*3))),
       JSON.stringify(['Metformin 500mg', 'Lisinopril 10mg', 'Aspirin 81mg'].slice(0, Math.floor(Math.random()*4)))
      ]);
  }
  console.log('Patients seeded.');

  // Referrals in various pipeline stages
  const statuses = ['NEW_REFERRAL','INTAKE_COMPLETE','INSURANCE_PENDING','READY_TO_SCHEDULE','CONTACT_ATTEMPTED','SCHEDULED','APPOINTMENT_COMPLETED','CASE_MANAGEMENT','CLOSED'];
  const referringProviders = ['Dr. Amanda Foster', 'Dr. Kevin Park', 'Dr. Rachel Green', 'Dr. David Kim', 'Houston Family Medicine', 'Bayview Primary Care'];
  const diagnoses = ['Diabetic foot ulcer - L97.519', 'Venous leg ulcer - I83.029', 'Pressure ulcer stage 3 - L89.153', 'Surgical wound dehiscence - T81.31', 'Chronic wound NOS - L98.9', 'Post-surgical wound infection - T81.49'];
  const services = ['Wound Care Evaluation', 'Debridement', 'Wound VAC Therapy', 'Skin Graft Consultation', 'Compression Therapy', 'Hyperbaric Oxygen Therapy'];
  
  for (let i = 1; i <= 15; i++) {
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    const daysAgo = Math.floor(Math.random() * 45);
    await pool.query(`INSERT INTO referrals (patient_id, status, referring_provider, referring_email, diagnosis, requested_service, priority, insurance_status, created_at, updated_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8, NOW() - INTERVAL '${daysAgo} days', NOW() - INTERVAL '${Math.max(0,daysAgo-2)} days')`,
      [i, status, referringProviders[i % referringProviders.length], 
       `referrals@${referringProviders[i % referringProviders.length].toLowerCase().replace(/[^a-z]/g,'')}.com`,
       diagnoses[i % diagnoses.length], services[i % services.length],
       ['normal','normal','normal','high','urgent'][Math.floor(Math.random()*5)],
       ['pending','verified','needs_gap','verified','verified'][Math.floor(Math.random()*5)]
      ]);
  }
  console.log('Referrals seeded.');

  // Appointments
  for (let i = 1; i <= 10; i++) {
    const daysOffset = Math.floor(Math.random() * 30) - 15;
    const hour = 8 + Math.floor(Math.random() * 8);
    const status = daysOffset < 0 ? (Math.random() > 0.15 ? 'completed' : 'no_show') : 'scheduled';
    await pool.query(`INSERT INTO appointments (patient_id, provider_id, referral_id, scheduled_at, duration_min, status, reminder_sent)
      VALUES ($1,$2,$3, NOW() + INTERVAL '${daysOffset} days' + INTERVAL '${hour} hours', $4, $5, $6)`,
      [i, (i % 6) + 1, i, [30,45,60][Math.floor(Math.random()*3)], status, daysOffset < 0]);
  }
  console.log('Appointments seeded.');

  // Contact attempts
  for (let i = 1; i <= 8; i++) {
    const methods = ['phone','email','sms'];
    const results = ['reached','voicemail','no_answer','email_sent'];
    await pool.query(`INSERT INTO contact_attempts (referral_id, method, result, notes, attempted_at) VALUES ($1,$2,$3,$4, NOW() - INTERVAL '${Math.floor(Math.random()*10)} days')`,
      [i, methods[Math.floor(Math.random()*3)], results[Math.floor(Math.random()*4)], 'Automated outreach by CareAI scheduling agent']);
  }

  // Wounds
  const woundLocations = ['Left lower leg', 'Right foot plantar', 'Left heel', 'Right ankle medial', 'Left great toe', 'Sacral area', 'Right lower leg anterior'];
  const woundTypes = ['Diabetic Ulcer', 'Venous Ulcer', 'Pressure Ulcer', 'Surgical Wound', 'Arterial Ulcer'];
  const woundStatuses = ['Active', 'Active', 'Active', 'Healing', 'Stalled', 'Closed'];
  
  for (let i = 0; i < 12; i++) {
    const status = woundStatuses[Math.floor(Math.random() * woundStatuses.length)];
    const initialArea = (Math.random() * 15 + 2).toFixed(2);
    const healingRate = status === 'Stalled' ? (Math.random() * 5).toFixed(1) : status === 'Closed' ? '100' : (Math.random() * 40 + 10).toFixed(1);
    const currentArea = status === 'Closed' ? '0' : (initialArea * (1 - parseFloat(healingRate)/100)).toFixed(2);
    
    await pool.query(`INSERT INTO wounds (name, patient_id, wound_location, wound_type, status, initial_area_cm2, current_area_cm2, healing_rate_percent, date_onset, date_closed, time_to_closure_days)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [`${woundTypes[i % woundTypes.length]} - ${patients[i % patients.length][0]} ${patients[i % patients.length][1]}`,
       (i % 15) + 1, woundLocations[i % woundLocations.length], woundTypes[i % woundTypes.length], status,
       initialArea, currentArea, healingRate,
       new Date(Date.now() - (Math.random() * 90 + 30) * 86400000).toISOString().split('T')[0],
       status === 'Closed' ? new Date(Date.now() - Math.random() * 15 * 86400000).toISOString().split('T')[0] : null,
       status === 'Closed' ? Math.floor(Math.random() * 60 + 20) : null
      ]);
  }
  console.log('Wounds seeded.');

  // Intake emails
  const emailSubjects = [
    'Referral - Maria Gonzalez, DOB 03/15/1958',
    'New Patient Referral - Wound Care Eval',
    'FW: Prior Auth Needed - Robert Johnson',
    'Urgent: Diabetic Wound Referral - James Wilson',
    'RE: Insurance Verification Request',
    'New Referral from Houston Family Medicine',
    'Patient Records - Patricia Anderson',
    'Wound Care Consult Request - Thomas Brown',
    'FW: Lab Results - Dorothy Davis',
    'Referral Update - Charles Miller'
  ];
  const senders = ['referrals@houstonfamilymed.com', 'dr.park@bayviewprimary.com', 'admin@greenmedical.com', 'referrals@kimclinic.com', 'intake@careai-demo.com'];
  const classifications = ['referral', 'referral', 'insurance', 'records_request', 'follow_up', 'referral'];
  
  for (let i = 0; i < 10; i++) {
    await pool.query(`INSERT INTO intake_emails (email_message_id, classified_as, confidence, subject, sender, received_at, processed_at, referral_id)
      VALUES ($1,$2,$3,$4,$5, NOW() - INTERVAL '${Math.floor(Math.random()*14)} days', $6, $7)`,
      [`MSG-DEMO-${1000+i}`, classifications[i % classifications.length], (0.85 + Math.random()*0.14).toFixed(2),
       emailSubjects[i], senders[i % senders.length],
       i < 7 ? new Date() : null, i < 7 ? (i % 15) + 1 : null
      ]);
  }
  console.log('Intake emails seeded.');

  // Insurance verifications
  for (let i = 1; i <= 8; i++) {
    await pool.query(`INSERT INTO insurance_verifications (referral_id, status, payer, member_id, group_id, verified_at, notes)
      VALUES ($1,$2,$3,$4,$5,NOW() - INTERVAL '${Math.floor(Math.random()*10)} days',$6)`,
      [i, ['verified','verified','verified','needs_gap','pending'][Math.floor(Math.random()*5)],
       patients[(i-1) % patients.length][6], patients[(i-1) % patients.length][7],
       'GRP-' + Math.floor(Math.random()*9000+1000),
       'Verified via CareAI automated check - Demo Mode']);
  }

  // Staff
  const staffMembers = [
    ['Dr. Sarah Chen', 'sarah.chen@careai-demo.com', 'Active', 'Clinical', 'Wound Care Specialist'],
    ['Jessica Martinez', 'jessica.m@careai-demo.com', 'Active', 'Intake and Prior Authorizations', 'Intake Coordinator'],
    ['Amanda Foster', 'amanda.f@careai-demo.com', 'Active', 'Scheduling', 'Scheduling Manager'],
    ['David Kim', 'david.k@careai-demo.com', 'Active', 'Case Management', 'Case Manager'],
    ['Lisa Wong', 'lisa.w@careai-demo.com', 'Active', 'Records and Data Management', 'Records Specialist'],
    ['Mark Johnson', 'mark.j@careai-demo.com', 'Active', 'Clinical', 'Wound Care Nurse'],
    ['Rachel Green', 'rachel.g@careai-demo.com', 'Active', 'Intake and Prior Authorizations', 'Prior Auth Specialist'],
  ];
  for (const [name, email, status, teams, role] of staffMembers) {
    await pool.query(`INSERT INTO staff (name, email, status, teams, base_role) VALUES ($1,$2,$3,$4,$5)`,
      [name, email, status, teams, role]);
  }
  console.log('Staff seeded.');

  // Expenses
  const expenseCategories = ['Medical Supplies', 'Equipment', 'Software', 'Facilities', 'Training'];
  const vendors = ['Medline Industries', 'Smith & Nephew', 'KCI Medical', 'McKesson', 'Henry Schein'];
  for (let i = 0; i < 8; i++) {
    await pool.query(`INSERT INTO expenses (name, category, amount, expense_date, status, vendor)
      VALUES ($1,$2,$3,$4,$5,$6)`,
      [`${expenseCategories[i % expenseCategories.length]} - Q2 2026`,
       expenseCategories[i % expenseCategories.length],
       (Math.random() * 5000 + 500).toFixed(2),
       new Date(Date.now() - Math.random() * 30 * 86400000).toISOString().split('T')[0],
       ['approved','pending','approved','paid'][Math.floor(Math.random()*4)],
       vendors[i % vendors.length]
      ]);
  }

  // Projects
  await pool.query(`INSERT INTO projects (name, status, total_budget, timeline_start, timeline_end, department, priority, description) VALUES 
    ('CareAI Platform Launch', 'In Progress', 150000, '2026-01-15', '2026-06-30', 'IT', 'high', 'Deploy AI-powered clinic management platform'),
    ('Wound Care Quality Initiative', 'In Progress', 45000, '2026-03-01', '2026-09-30', 'Clinical', 'high', 'Improve wound healing outcomes by 20%'),
    ('Patient Portal Upgrade', 'Planning', 30000, '2026-07-01', '2026-12-31', 'IT', 'medium', 'New patient-facing portal with scheduling')
  `);

  // Audit logs (simulating AI agent activity)
  const agentActions = [
    ['[intake-agent] Classified email MSG-DEMO-1001 as referral (confidence: 0.94)', 'email_classification'],
    ['[intake-agent] Auto-created referral #3 from email', 'create_referral'],
    ['[scheduling-agent-new] Scheduled appointment for Maria Gonzalez with Dr. Chen', 'schedule_appointment'],
    ['[insurance-agent] Verified insurance for Robert Johnson - Medicare MCR-445521', 'insurance_verification'],
    ['[wound-monitor] Flagged stalled wound for patient Linda Martinez - healing rate 3%', 'wound_alert'],
    ['[followup-agent] Sent SMS reminder to James Wilson for appointment tomorrow', 'send_reminder'],
    ['[billing-agent] Generated claim CLM-2026-0042 for completed appointment', 'create_claim'],
    ['[compliance-agent] HIPAA audit passed - all consent forms current', 'compliance_check'],
    ['[care-coord-agent] Created CareStitch case for post-appointment follow-up', 'create_case'],
    ['[data-extraction] Extracted missing DOB and insurance from referral email', 'data_extraction'],
  ];
  
  for (let i = 0; i < 50; i++) {
    const [action, type] = agentActions[i % agentActions.length];
    await pool.query(`INSERT INTO audit_logs (user_id, action, entity_type, created_at) VALUES (1, $1, $2, NOW() - INTERVAL '${Math.floor(Math.random()*168)} hours')`,
      [action, type]);
  }
  console.log('Audit logs seeded.');

  // Escalations
  await pool.query(`INSERT INTO escalations (referral_id, agent_name, reason, severity, status) VALUES 
    (4, 'insurance-agent', 'Insurance verification failed - member ID not found in payer system', 'high', 'open'),
    (7, 'wound-monitor', 'Wound healing stalled for 14+ days - clinical review needed', 'medium', 'open'),
    (2, 'scheduling-agent-new', 'No available slots within 7 days for requested provider', 'medium', 'resolved')
  `);

  // Billing claims
  for (let i = 1; i <= 6; i++) {
    const statuses = ['pending_documentation','ready_to_submit','submitted','paid','paid','denied'];
    const cptCodes = ['97597','97598','97602','97605','97606','99213'];
    await pool.query(`INSERT INTO billing_claims (patient_id, appointment_id, service_date, cpt_code, icd_codes, charged_amount, paid_amount, status, payer, timely_filing_deadline)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [i, i, new Date(Date.now() - i * 5 * 86400000).toISOString().split('T')[0],
       cptCodes[i-1], JSON.stringify(['L97.519','E11.621']),
       (Math.random()*500+100).toFixed(2),
       statuses[i-1] === 'paid' ? (Math.random()*400+80).toFixed(2) : null,
       statuses[i-1], patients[(i-1)%patients.length][6],
       new Date(Date.now() + 90*86400000).toISOString().split('T')[0]
      ]);
  }

  // Revenue summary
  await pool.query(`INSERT INTO revenue_summary (report_date, total_claims, pending_documentation, ready_to_submit, submitted, paid, denied, total_charged, total_paid, total_outstanding)
    VALUES (CURRENT_DATE, 42, 3, 5, 12, 18, 4, 87500.00, 62340.00, 25160.00)`);

  // Integration configs (demo mode)
  await pool.query(`INSERT INTO integration_configs (service, config, is_active) VALUES 
    ('carestitch', '{"mode":"demo","oauth_connected":false}', false),
    ('advancedmd', '{"mode":"demo"}', false),
    ('monday', '{"mode":"demo"}', false),
    ('msgraph', '{"mode":"demo"}', false)
    ON CONFLICT (service) DO NOTHING`);

  // Compliance checks
  const checkTypes = ['hipaa_consent', 'timely_filing', 'contact_compliance', 'data_completeness', 'agent_activity'];
  for (let i = 0; i < 20; i++) {
    await pool.query(`INSERT INTO compliance_checks (check_type, entity_type, entity_id, status, severity, checked_at)
      VALUES ($1, $2, $3, $4, $5, NOW() - INTERVAL '${Math.floor(Math.random()*24)} hours')`,
      [checkTypes[i % checkTypes.length], 'referral', (i%15)+1,
       Math.random() > 0.1 ? 'pass' : 'fail',
       ['low','medium','medium','high'][Math.floor(Math.random()*4)]
      ]);
  }

  console.log('\n✅ CareAI demo database seeded successfully!');
  console.log('Login: admin@careai.com / CareAI2026!');
  
  await pool.end();
}

seed().catch(e => { console.error(e); process.exit(1); });
