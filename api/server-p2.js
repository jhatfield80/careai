
app.get('/health', async (req,res) => {
  try { await pool.query('SELECT 1'); res.json({ status:'healthy', db:'connected', ts: new Date() }); }
  catch(e) { res.status(500).json({ status:'unhealthy', error: e.message }); }
});

// AUTH
app.post('/api/auth/login', async (req,res) => {
  try {
    const { username, password } = req.body;
    const r = await pool.query('SELECT * FROM users WHERE username=$1', [username]);
    if (!r.rows[0] || !await bcrypt.compare(password, r.rows[0].password)) return res.status(401).json({ error:'Invalid credentials' });
    const token = jwt.sign({ id: r.rows[0].id, username, role: r.rows[0].role }, JWT_SECRET, { expiresIn:'7d' });
    await pool.query("INSERT INTO audit_logs (user_id,action,entity_type) VALUES ($1,'login','user')", [r.rows[0].id]);
    res.json({ token, user: { id: r.rows[0].id, username, role: r.rows[0].role } });
  } catch(e) { res.status(500).json({ error: e.message }); }
});
app.get('/api/auth/me', auth, async (req,res) => {
  const r = await pool.query('SELECT id,username,role,created_at FROM users WHERE id=$1', [req.user.id]);
  res.json(r.rows[0]);
});

// INTEGRATIONS
app.get('/api/integrations', auth, async (req,res) => {
  const r = await pool.query('SELECT service, is_active, updated_at FROM integration_configs ORDER BY service');
  res.json(r.rows);
});
app.post('/api/integrations/:service', auth, async (req,res) => {
  const { service } = req.params;
  const config = req.body;
  await pool.query('INSERT INTO integration_configs (service,config,is_active,updated_at) VALUES ($1,$2,TRUE,NOW()) ON CONFLICT (service) DO UPDATE SET config=$2,is_active=TRUE,updated_at=NOW()', [service, config]);
  res.json({ success:true, service });
});
app.get('/api/integrations/:service', auth, async (req,res) => {
  const r = await pool.query('SELECT * FROM integration_configs WHERE service=$1', [req.params.service]);
  if (!r.rows[0]) return res.json(null);
  const safe = { ...r.rows[0].config };
  ['secret','password','auth_token','client_secret','api_key','key_value'].forEach(k => { if (safe[k]) safe[k] = '***'; });
  res.json({ service: r.rows[0].service, is_active: r.rows[0].is_active, config: safe });
});

// PIPELINE
app.get('/api/pipeline', auth, async (req,res) => {
  const r = await pool.query(`SELECT r.*,p.first_name,p.last_name,p.phone,p.insurance_provider,pr.name as provider_name,
    (SELECT COUNT(*) FROM contact_attempts ca WHERE ca.referral_id=r.id)::int as attempt_count
    FROM referrals r LEFT JOIN patients p ON r.patient_id=p.id LEFT JOIN providers pr ON r.assigned_provider_id=pr.id
    ORDER BY r.created_at DESC`);
  const statuses = ['NEW_REFERRAL','INTAKE_COMPLETE','INSURANCE_PENDING','NEEDS_RECORDS','NEEDS_GAP','READY_TO_SCHEDULE','CONTACT_ATTEMPTED','SCHEDULED','REMINDER_SENT','APPOINTMENT_COMPLETED','REVIEW_PENDING','ORDERS_DETECTED','CASE_MANAGEMENT','FOLLOW_UP_SCHEDULED','CLOSED'];
  const grouped = {};
  statuses.forEach(s => grouped[s] = []);
  r.rows.forEach(row => { (grouped[row.status] || grouped['NEW_REFERRAL']).push(row); });
  res.json({ pipeline: grouped, total: r.rows.length, statuses });
});

// REFERRALS
app.get('/api/referrals', auth, async (req,res) => {
  const { status, limit=50, offset=0 } = req.query;
  let q = 'SELECT r.*,p.first_name,p.last_name,p.phone,p.insurance_provider,pr.name as provider_name FROM referrals r LEFT JOIN patients p ON r.patient_id=p.id LEFT JOIN providers pr ON r.assigned_provider_id=pr.id';
  const params = [];
  if (status) { q += ' WHERE r.status=$1'; params.push(status); }
  q += ' ORDER BY r.created_at DESC LIMIT $'+(params.length+1)+' OFFSET $'+(params.length+2);
  params.push(limit, offset);
  const r = await pool.query(q, params);
  res.json(r.rows);
});
app.post('/api/referrals', auth, async (req,res) => {
  try {
    const { patient_id,referring_provider,referring_email,email_thread_id,insurance_status,diagnosis,requested_service,priority,raw_email_data } = req.body;
    const r = await pool.query('INSERT INTO referrals (patient_id,referring_provider,referring_email,email_thread_id,insurance_status,diagnosis,requested_service,priority,raw_email_data) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *',[patient_id,referring_provider,referring_email,email_thread_id,insurance_status,diagnosis,requested_service,priority||'normal',raw_email_data]);
    await pool.query("INSERT INTO audit_logs (user_id,action,entity_type,entity_id) VALUES ($1,'create_referral','referral',$2)",[req.user.id,r.rows[0].id]);
    res.json(r.rows[0]);
  } catch(e) { res.status(500).json({ error: e.message }); }
});
app.get('/api/referrals/:id', auth, async (req,res) => {
  const r = await pool.query('SELECT r.*,p.first_name,p.last_name,p.dob,p.phone,p.email,p.address,p.insurance_provider,p.member_id,pr.name as provider_name FROM referrals r LEFT JOIN patients p ON r.patient_id=p.id LEFT JOIN providers pr ON r.assigned_provider_id=pr.id WHERE r.id=$1',[req.params.id]);
  if (!r.rows[0]) return res.status(404).json({ error:'Not found' });
  const [attempts,orders,emails] = await Promise.all([
    pool.query('SELECT * FROM contact_attempts WHERE referral_id=$1 ORDER BY attempted_at DESC',[req.params.id]),
    pool.query('SELECT * FROM orders WHERE referral_id=$1 ORDER BY created_at DESC',[req.params.id]),
    pool.query('SELECT * FROM intake_emails WHERE referral_id=$1 ORDER BY received_at DESC',[req.params.id])
  ]);
  res.json({ ...r.rows[0], contact_attempts:attempts.rows, orders:orders.rows, intake_emails:emails.rows });
});
app.put('/api/referrals/:id/status', auth, async (req,res) => {
  const valid=['NEW_REFERRAL','INTAKE_COMPLETE','INSURANCE_PENDING','NEEDS_RECORDS','NEEDS_GAP','READY_TO_SCHEDULE','CONTACT_ATTEMPTED','SCHEDULED','REMINDER_SENT','APPOINTMENT_COMPLETED','REVIEW_PENDING','ORDERS_DETECTED','CASE_MANAGEMENT','FOLLOW_UP_SCHEDULED','CLOSED'];
  const { status, notes } = req.body;
  if (!valid.includes(status)) return res.status(400).json({ error:'Invalid status' });
  await pool.query('UPDATE referrals SET status=$1,updated_at=NOW() WHERE id=$2',[status,req.params.id]);
  await pool.query("INSERT INTO audit_logs (user_id,action,entity_type,entity_id,details) VALUES ($1,'status_change','referral',$2,$3)",[req.user.id,req.params.id,{status,notes}]);
  res.json({ success:true, id:req.params.id, status });
});
app.post('/api/referrals/:id/contact', auth, async (req,res) => {
  const { method, result, notes } = req.body;
  const r = await pool.query('INSERT INTO contact_attempts (referral_id,method,result,notes) VALUES ($1,$2,$3,$4) RETURNING *',[req.params.id,method,result,notes]);
  await pool.query("UPDATE referrals SET status='CONTACT_ATTEMPTED',updated_at=NOW() WHERE id=$1 AND status='READY_TO_SCHEDULE'",[req.params.id]);
  res.json(r.rows[0]);
});