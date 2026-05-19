// CareAI Demo Lead Contact Tracker — returns mock data
async function checkLeadContact(pool) {
  try {
    const openRefs = await pool.query(`
      SELECT r.id, p.first_name, p.last_name, p.phone, r.status, r.referring_provider, r.created_at,
        (SELECT COUNT(*) FROM contact_attempts ca WHERE ca.referral_id = r.id) as attempt_count
      FROM referrals r LEFT JOIN patients p ON r.patient_id = p.id
      WHERE r.status NOT IN ('CLOSED','APPOINTMENT_COMPLETED')
      ORDER BY r.created_at DESC
    `);
    
    const leads = openRefs.rows.map(r => ({
      id: r.id,
      name: `${r.first_name || ''} ${r.last_name || ''}`.trim() || 'Unknown',
      phone: r.phone,
      status: r.status,
      referringProvider: r.referring_provider,
      createdAt: r.created_at,
      contacted: parseInt(r.attempt_count) > 0,
      confidence: parseInt(r.attempt_count) > 0 ? 'high' : 'none',
      contactSources: parseInt(r.attempt_count) > 0 ? ['CareAI Database'] : []
    }));
    
    return {
      total: leads.length,
      contacted: leads.filter(l => l.contacted).length,
      uncontacted: leads.filter(l => !l.contacted).length,
      leads
    };
  } catch(e) {
    return { total: 0, contacted: 0, uncontacted: 0, leads: [], error: e.message };
  }
}

module.exports = { checkLeadContact };
