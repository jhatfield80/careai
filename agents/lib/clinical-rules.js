// AllianceWCS Clinical Escalation Rules
// Used by wound-monitor-agent and other clinical agents

const INFECTION_KEYWORDS = ['infection', 'sepsis', 'necrotic', 'gangrene', 'odor', 'cellulitis', 'purulent', 'abscess', 'erythema', 'fever'];

function checkWoundEscalation(wound) {
  const escalations = [];
  
  // Wound area increasing >20% between measurements
  if (wound.previous_area && wound.current_area) {
    const prev = parseFloat(wound.previous_area);
    const curr = parseFloat(wound.current_area);
    if (prev > 0 && curr > prev * 1.2) {
      escalations.push({
        type: 'wound_deteriorating',
        severity: 'high',
        reason: `Wound #${wound.id} area increased ${((curr/prev - 1) * 100).toFixed(0)}% (${prev} → ${curr} cm²)`,
        wound_id: wound.id
      });
    }
  }
  
  // Wound age >90 days with <25% healing
  if (wound.created_at) {
    const ageDays = (Date.now() - new Date(wound.created_at).getTime()) / (1000 * 60 * 60 * 24);
    const healingRate = parseFloat(wound.healing_rate || 0);
    if (ageDays > 90 && healingRate < 25) {
      escalations.push({
        type: 'chronic_non_healing',
        severity: 'high',
        reason: `Wound #${wound.id} is ${Math.floor(ageDays)} days old with only ${healingRate}% healing`,
        wound_id: wound.id
      });
    }
  }
  
  // Infection indicators in notes
  const notes = ((wound.notes || '') + ' ' + (wound.description || '') + ' ' + (wound.wound_type || '')).toLowerCase();
  const foundKeywords = INFECTION_KEYWORDS.filter(kw => notes.includes(kw));
  if (foundKeywords.length > 0) {
    escalations.push({
      type: 'infection_indicator',
      severity: foundKeywords.some(k => ['sepsis', 'gangrene', 'necrotic'].includes(k)) ? 'critical' : 'high',
      reason: `Wound #${wound.id} has infection indicators: ${foundKeywords.join(', ')}`,
      wound_id: wound.id
    });
  }
  
  return escalations;
}

function checkSchedulingUrgency(referral) {
  const boosts = [];
  
  // Referral age >48 hours and still NEW_REFERRAL
  if (referral.status === 'NEW_REFERRAL' && referral.created_at) {
    const ageHours = (Date.now() - new Date(referral.created_at).getTime()) / (1000 * 60 * 60);
    if (ageHours > 48) {
      boosts.push({
        type: 'stale_new_referral',
        severity: ageHours > 96 ? 'high' : 'medium',
        reason: `Referral #${referral.id} has been NEW_REFERRAL for ${Math.floor(ageHours)}h`,
        referral_id: referral.id
      });
    }
  }
  
  // Insurance expiring soon
  if (referral.insurance_expiry) {
    const daysUntilExpiry = (new Date(referral.insurance_expiry).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    if (daysUntilExpiry < 14 && daysUntilExpiry > 0) {
      boosts.push({
        type: 'insurance_expiring',
        severity: daysUntilExpiry < 7 ? 'high' : 'medium',
        reason: `Referral #${referral.id} insurance expires in ${Math.floor(daysUntilExpiry)} days`,
        referral_id: referral.id
      });
    }
  }
  
  // Wound type is surgical/acute
  const woundType = ((referral.wound_type || '') + ' ' + (referral.notes || '')).toLowerCase();
  if (['surgical', 'acute', 'post-op', 'postop', 'post-surgical'].some(t => woundType.includes(t))) {
    boosts.push({
      type: 'urgent_wound_type',
      severity: 'high',
      reason: `Referral #${referral.id} has urgent wound type: ${referral.wound_type || 'surgical/acute'}`,
      referral_id: referral.id
    });
  }
  
  return boosts;
}

function checkPatientRisk(patient, wounds = [], appointments = []) {
  const risks = [];
  
  // Multiple active wounds
  const activeWounds = wounds.filter(w => ['active', 'Active', 'stalled', 'Stalled'].includes(w.status));
  if (activeWounds.length > 1) {
    risks.push({
      type: 'multiple_active_wounds',
      severity: activeWounds.length > 3 ? 'high' : 'medium',
      reason: `Patient #${patient.id} (${patient.first_name} ${patient.last_name}) has ${activeWounds.length} active wounds`,
      patient_id: patient.id
    });
  }
  
  // Missed appointments
  const missed = appointments.filter(a => ['no_show', 'missed', 'cancelled'].includes((a.status || '').toLowerCase()));
  if (missed.length >= 2) {
    risks.push({
      type: 'missed_appointments',
      severity: missed.length >= 3 ? 'high' : 'medium',
      reason: `Patient #${patient.id} has missed ${missed.length} appointments`,
      patient_id: patient.id
    });
  }
  
  // No contact in >7 days
  if (patient.last_contact_at) {
    const daysSinceContact = (Date.now() - new Date(patient.last_contact_at).getTime()) / (1000 * 60 * 60 * 24);
    if (daysSinceContact > 7) {
      risks.push({
        type: 'no_recent_contact',
        severity: daysSinceContact > 14 ? 'high' : 'medium',
        reason: `Patient #${patient.id} has not been contacted in ${Math.floor(daysSinceContact)} days`,
        patient_id: patient.id
      });
    }
  }
  
  return risks;
}

module.exports = { checkWoundEscalation, checkSchedulingUrgency, checkPatientRisk, INFECTION_KEYWORDS };
