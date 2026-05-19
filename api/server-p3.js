
// PATIENTS
app.get('/api/patients', auth, async (req,res) => {
  const { q } = req.query;
  let query = 'SELECT * FROM patients', params = [];
  if (q) { query += ' WHERE first_name ILIKE $1 OR last_name ILIKE $1 OR email ILIKE $1 OR phone ILIKE $1'; params.push('%'+q+'%'); }
  query += ' ORDER BY created_at DESC LIMIT 100';
  res.json((await pool.query(query, params)).rows);
});
app.post('/api/patients', auth, async (req,res) => {
  const { first_name,last_name,dob,phone,email,address,insurance_provider,member_id } = req.body;
  const r = await pool.query('INSERT INTO patients (first_name,last_name,dob,phone,email,address,insurance_provider,member_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *',[first_name,last_name,dob,phone,email,address,insurance_provider,member_id]);
  res.json(r.rows[0]);
});
app.get('/api/patients/:id', auth, async (req,res) => {
  const p = await pool.query('SELECT * FROM patients WHERE id=$1',[req.params.id]);
  if (!p.rows[0]) return res.status(404).json({ error:'Not found' });
  const [refs,appts] = await Promise.all([
    pool.query('SELECT * FROM referrals WHERE patient_id=$1 ORDER BY created_at DESC',[req.params.id]),
    pool.query('SELECT a.*,pr.name as provider_name FROM appointments a LEFT JOIN providers pr ON a.provider_id=pr.id WHERE a.patient_id=$1 ORDER BY a.scheduled_at DESC',[req.params.id])
  ]);
  res.json({ ...p.rows[0], referrals:refs.rows, appointments:appts.rows });
});

// PROVIDERS
app.get('/api/providers', auth, async (req,res) => res.json((await pool.query('SELECT * FROM providers ORDER BY name')).rows));
app.post('/api/providers', auth, async (req,res) => {
  const { name,specialty,email,phone,calendar_id } = req.body;
  const r = await pool.query('INSERT INTO providers (name,specialty,email,phone,calendar_id) VALUES ($1,$2,$3,$4,$5) RETURNING *',[name,specialty,email,phone,calendar_id]);
  res.json(r.rows[0]);
});

// APPOINTMENTS
app.get('/api/appointments', auth, async (req,res) => {
  const { date,provider_id } = req.query;
  let q='SELECT a.*,p.first_name,p.last_name,p.phone,pr.name as provider_name FROM appointments a LEFT JOIN patients p ON a.patient_id=p.id LEFT JOIN providers pr ON a.provider_id=pr.id', params=[];
  if (date) { q+=' WHERE DATE(a.scheduled_at)=$1'; params.push(date); }
  if (provider_id) { q+=(params.length?' AND':' WHERE')+' a.provider_id=$'+(params.length+1); params.push(provider_id); }
  q+=' ORDER BY a.scheduled_at';
  res.json((await pool.query(q,params)).rows);
});
app.post('/api/appointments', auth, async (req,res) => {
  const { patient_id,provider_id,referral_id,scheduled_at,duration_min,calendar_event_id } = req.body;
  const r = await pool.query('INSERT INTO appointments (patient_id,provider_id,referral_id,scheduled_at,duration_min,calendar_event_id) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',[patient_id,provider_id,referral_id,scheduled_at,duration_min||60,calendar_event_id]);
  if (referral_id) await pool.query("UPDATE referrals SET status='SCHEDULED',updated_at=NOW() WHERE id=$1",[referral_id]);
  res.json(r.rows[0]);
});
app.put('/api/appointments/:id/status', auth, async (req,res) => {
  const { status } = req.body;
  await pool.query('UPDATE appointments SET status=$1 WHERE id=$2',[status,req.params.id]);
  if (status==='completed') {
    const a = await pool.query('SELECT referral_id FROM appointments WHERE id=$1',[req.params.id]);
    if (a.rows[0]?.referral_id) await pool.query("UPDATE referrals SET status='APPOINTMENT_COMPLETED',updated_at=NOW() WHERE id=$1",[a.rows[0].referral_id]);
  }
  res.json({ success:true });
});

// AVAILABILITY
app.get('/api/schedule/availability', auth, async (req,res) => {
  const { provider_id,date } = req.query;
  const booked = await pool.query("SELECT scheduled_at,duration_min FROM appointments WHERE provider_id=$1 AND DATE(scheduled_at)=$2 AND status!='cancelled' ORDER BY scheduled_at",[provider_id,date]);
  const slots = [];
  for (let h=8;h<17;h++) for (let m=0;m<60;m+=30) {
    const t = new Date(date+'T'+String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+':00');
    const conflict = booked.rows.find(b=>{ const s=new Date(b.scheduled_at),e=new Date(s.getTime()+b.duration_min*60000); return t>=s&&t<e; });
    if (!conflict) slots.push({ time:t.toISOString(), available:true });
  }
  res.json({ provider_id,date,slots });
});

// INTAKE EMAIL QUEUE
app.get('/api/intake/queue', auth, async (req,res) => res.json((await pool.query('SELECT * FROM intake_emails WHERE processed_at IS NULL ORDER BY received_at DESC LIMIT 100')).rows));
app.post('/api/intake/ingest', auth, async (req,res) => {
  const { email_message_id,subject,sender,received_at,raw_data } = req.body;
  const r = await pool.query('INSERT INTO intake_emails (email_message_id,subject,sender,received_at,raw_data) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (email_message_id) DO NOTHING RETURNING *',[email_message_id,subject,sender,received_at,raw_data]);
  res.json(r.rows[0]||{ already_exists:true });
});
app.put('/api/intake/:id/classify', auth, async (req,res) => {
  const { classified_as,confidence,referral_id } = req.body;
  await pool.query('UPDATE intake_emails SET classified_as=$1,confidence=$2,referral_id=$3,processed_at=NOW() WHERE id=$4',[classified_as,confidence,referral_id,req.params.id]);
  res.json({ success:true });
});

// CASES / ORDERS
app.get('/api/cases', auth, async (req,res) => {
  const r = await pool.query('SELECT o.*,r.status as referral_status,p.first_name,p.last_name FROM orders o LEFT JOIN referrals r ON o.referral_id=r.id LEFT JOIN patients p ON r.patient_id=p.id ORDER BY o.created_at DESC');
  res.json(r.rows);
});
app.post('/api/cases', auth, async (req,res) => {
  const { referral_id,appointment_id,order_type,monday_case_id } = req.body;
  const r = await pool.query('INSERT INTO orders (referral_id,appointment_id,order_type,monday_case_id) VALUES ($1,$2,$3,$4) RETURNING *',[referral_id,appointment_id,order_type,monday_case_id]);
  if (referral_id) await pool.query("UPDATE referrals SET status='ORDERS_DETECTED',updated_at=NOW() WHERE id=$1 AND status='REVIEW_PENDING'",[referral_id]);
  res.json(r.rows[0]);
});

// INSURANCE
app.get('/api/insurance', auth, async (req,res) => {
  const r = await pool.query('SELECT iv.*,r.status as referral_status,p.first_name,p.last_name FROM insurance_verifications iv LEFT JOIN referrals r ON iv.referral_id=r.id LEFT JOIN patients p ON r.patient_id=p.id ORDER BY iv.created_at DESC LIMIT 100');
  res.json(r.rows);
});
app.post('/api/insurance/verify', auth, async (req,res) => {
  const { referral_id,status,payer,member_id,group_id,notes } = req.body;
  const r = await pool.query('INSERT INTO insurance_verifications (referral_id,status,payer,member_id,group_id,notes,verified_at) VALUES ($1,$2,$3,$4,$5,$6,NOW()) RETURNING *',[referral_id,status,payer,member_id,group_id,notes]);
  const ns = status==='verified'?'READY_TO_SCHEDULE':status==='needs_gap'?'NEEDS_GAP':'NEEDS_RECORDS';
  await pool.query('UPDATE referrals SET status=$1,insurance_status=$2,updated_at=NOW() WHERE id=$3',[ns,status,referral_id]);
  res.json(r.rows[0]);
});

// ANALYTICS
app.get('/api/performance/dashboard', auth, async (req,res) => {
  const [refs,appts,cases,emails] = await Promise.all([
    pool.query('SELECT status,COUNT(*) as count FROM referrals GROUP BY status'),
    pool.query("SELECT COUNT(*) as total, COUNT(*) FILTER (WHERE status='completed') as completed, COUNT(*) FILTER (WHERE status='no_show') as no_shows FROM appointments"),
    pool.query('SELECT order_type,COUNT(*) as count FROM orders GROUP BY order_type'),
    pool.query('SELECT classified_as,COUNT(*) as count FROM intake_emails GROUP BY classified_as')
  ]);
  res.json({ referrals_by_status:refs.rows, appointments:appts.rows[0], orders_by_type:cases.rows, emails_by_type:emails.rows, metrics:{ monthly_savings:42695, waste_identified:31432, payback_months:2.1, roi_5yr:2470000 } });
});
app.get('/api/performance/overview', auth, async (req,res) => {
  const r = await pool.query("SELECT (SELECT COUNT(*) FROM referrals WHERE created_at>NOW()-INTERVAL '30 days') as referrals_30d, (SELECT COUNT(*) FROM referrals WHERE status='CLOSED' AND created_at>NOW()-INTERVAL '30 days') as closed_30d, (SELECT COUNT(*) FROM appointments WHERE status='completed' AND created_at>NOW()-INTERVAL '30 days') as completed_30d, (SELECT COUNT(*) FROM contact_attempts WHERE attempted_at>NOW()-INTERVAL '30 days') as outreach_30d");
  res.json(r.rows[0]);
});

// USERS / KEYS / LOGS / WORKFLOWS
app.get('/api/users', auth, async (req,res) => res.json((await pool.query('SELECT id,username,role,created_at FROM users ORDER BY created_at')).rows));
app.post('/api/users', auth, async (req,res) => {
  const { username,password,role } = req.body;
  const hash = await bcrypt.hash(password,10);
  const r = await pool.query('INSERT INTO users (username,password,role) VALUES ($1,$2,$3) RETURNING id,username,role',[username,hash,role||'user']);
  res.json(r.rows[0]);
});
app.get('/api/keys', auth, async (req,res) => res.json((await pool.query('SELECT id,name,service,is_active,created_at FROM api_keys WHERE is_active=TRUE ORDER BY service')).rows));
app.post('/api/keys', auth, async (req,res) => {
  const { name,service,key_value,metadata } = req.body;
  const r = await pool.query('INSERT INTO api_keys (name,service,key_value,metadata) VALUES ($1,$2,$3,$4) RETURNING id,name,service,is_active',[name,service,key_value,metadata||{}]);
  res.json(r.rows[0]);
});
app.delete('/api/keys/:id', auth, async (req,res) => { await pool.query('UPDATE api_keys SET is_active=FALSE WHERE id=$1',[req.params.id]); res.json({ success:true }); });
app.get('/api/logs', auth, async (req,res) => {
  const r = await pool.query('SELECT al.*,u.username FROM audit_logs al LEFT JOIN users u ON al.user_id=u.id ORDER BY al.created_at DESC LIMIT 200');
  res.json(r.rows);
});
app.get('/api/workflows', auth, async (req,res) => {
  try { const r = await fetch('http://localhost:5678/api/v1/workflows',{headers:{'X-N8N-API-KEY':process.env.N8N_API_KEY||''}}); if(r.ok) return res.json(await r.json()); } catch {}
  res.json({ workflows:[], message:'n8n unavailable' });
});

const PORT = process.env.PORT || 4101;
initDB().then(() => app.listen(PORT, () => console.log('AllianceWCS API on port', PORT)));
