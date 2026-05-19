// AllianceWCS Data Extraction Agent
// Parses unstructured email content to fill in missing patient data on referrals
const { handleException, escalate, logAudit, createHealthCheckedInterval, setupGracefulShutdown, pool } = require('/home/devadmin/alliancewcs/agents/lib/exception-handler.js');

const AGENT_NAME = 'data-extraction-agent';
const INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

// ============ TEXT HELPERS ============

function stripHtml(html) {
  return (html || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&#\d+;/g, ' ').replace(/&\w+;/g, ' ').replace(/\s+/g, ' ').trim();
}

function buildSearchText(rawData) {
  if (!rawData) return '';
  const parts = [];
  if (rawData.subject) parts.push(rawData.subject);
  if (rawData.sender) parts.push(rawData.sender);
  if (rawData.from) parts.push(typeof rawData.from === 'string' ? rawData.from : JSON.stringify(rawData.from));
  if (rawData.body) parts.push(stripHtml(rawData.body));
  if (rawData.bodyPreview) parts.push(rawData.bodyPreview);
  return parts.join(' \n ');
}

// ============ EXTRACTION FUNCTIONS ============

function extractPatientName(text) {
  // Pattern 1: Explicit labels
  const labelPatterns = [
    /(?:patient|pt|patient name|name)[:\s]+([A-Z][a-z]+(?:\s[A-Z]\.?)?)\s+([A-Z][a-z]+)/i,
    /(?:referral for|referring|referral patient|new referral)[:\s]+([A-Z][a-z]+(?:\s[A-Z]\.?)?)\s+([A-Z][a-z]+)/i,
    /(?:re|subject|regarding)[:\s]+(?:referral\s+(?:for\s+)?)?([A-Z][a-z]+)\s+([A-Z][a-z]+)/i,
  ];
  for (const p of labelPatterns) {
    const m = text.match(p);
    if (m) {
      const first = m[1].trim().replace(/\.$/, '');
      const last = m[2].trim();
      if (first.length >= 2 && last.length >= 2 && !isCommonWord(first) && !isCommonWord(last)) {
        return { first, last, confidence: 80 };
      }
    }
  }
  return null;
}

function extractNameFromSender(sender) {
  if (!sender) return null;
  // "John Smith <john@example.com>"
  const m = sender.match(/^([A-Z][a-z]+)\s+([A-Z][a-z]+)\s*</i);
  if (m && !isCommonWord(m[1]) && !isCommonWord(m[2])) {
    return { first: m[1], last: m[2], confidence: 40 };
  }
  return null;
}

function extractNameFromSubject(subject) {
  if (!subject) return null;
  const m = subject.match(/(?:referral\s+(?:for\s+)?|re:\s*|fwd:\s*)([A-Z][a-z]+)\s+([A-Z][a-z]+)/i);
  if (m && !isCommonWord(m[1]) && !isCommonWord(m[2])) {
    return { first: m[1], last: m[2], confidence: 60 };
  }
  return null;
}

const COMMON_WORDS = new Set(['the','and','for','are','but','not','you','all','can','had','her','was','one','our','new','now','old','see','way','may','day','too','any','who','boy','did','get','has','him','his','how','its','let','say','she','use','per','from','have','this','that','with','will','each','make','like','long','look','many','some','them','then','what','when','your','into','just','than','very','been','come','much','well','back','also','here','most','only','over','such','take','than','they','last','first','would','could','about','after','being','other','which','their','there','these','those','where','while','should','before','being','every','great','might','still','since','under','never','right','small','found','those','house','could','place','would','where','again','start','below','above','often','until','large','state','wound','refer','email','phone','hello','thank','please','dear','fax','regards','sincerely','attached','patient','insurance','medical','clinical','office','care','health','provider','doctor','nurse']);

function isCommonWord(w) {
  return COMMON_WORDS.has(w.toLowerCase());
}

function extractPhone(text) {
  const m = text.match(/(?:phone|ph|tel|cell|mobile|contact|callback|call\s*back)[:\s#]*\(?\d{3}\)?[\s.\-]?\d{3}[\s.\-]?\d{4}/i);
  if (m) {
    const digits = m[0].replace(/\D/g, '').slice(-10);
    if (digits.length === 10) return digits;
  }
  // Generic phone pattern (less confident)
  const m2 = text.match(/\(?\d{3}\)?[\s.\-]\d{3}[\s.\-]\d{4}/);
  if (m2) {
    const digits = m2[0].replace(/\D/g, '');
    if (digits.length === 10) return digits;
  }
  return null;
}

function extractEmail(text) {
  const m = text.match(/(?:email|e-mail)[:\s]*([a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,})/i);
  if (m) return m[1].toLowerCase();
  // Generic email (skip common system emails)
  const m2 = text.match(/\b([a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,})\b/);
  if (m2) {
    const email = m2[1].toLowerCase();
    if (!email.includes('noreply') && !email.includes('no-reply') && !email.includes('intake@') && !email.includes('info@') && !email.includes('support@')) return email;
  }
  return null;
}

function extractDOB(text) {
  const m = text.match(/(?:dob|date of birth|d\.o\.b|born|birthday|birth date)[:\s]*(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/i);
  if (m) {
    const month = m[1].padStart(2, '0');
    const day = m[2].padStart(2, '0');
    let year = m[3];
    if (year.length === 2) year = parseInt(year) > 30 ? '19' + year : '20' + year;
    return `${year}-${month}-${day}`;
  }
  return null;
}

function extractInsurance(text) {
  const labelMatch = text.match(/(?:insurance|ins|payer|carrier|plan)[:\s]*([^\n,;]{3,50})/i);
  if (labelMatch) {
    const val = labelMatch[1].trim();
    if (val.length > 2) return val;
  }
  const known = ['Medicare', 'Medicaid', 'Blue Cross', 'Blue Shield', 'BCBS', 'Aetna', 'UnitedHealthcare', 'United Healthcare', 'United Health', 'Cigna', 'Humana', 'Anthem', 'Kaiser', 'Molina', 'Centene', 'Tricare', 'Ambetter', 'WellCare', 'Caresource'];
  for (const ins of known) {
    if (text.toLowerCase().includes(ins.toLowerCase())) return ins;
  }
  return null;
}

function extractMemberId(text) {
  const m = text.match(/(?:member\s*id|id\s*#|policy\s*#|subscriber\s*id|member\s*#|group\s*#|plan\s*id)[:\s#]*([A-Za-z0-9\-]{4,20})/i);
  return m ? m[1].trim() : null;
}

function extractReferringProvider(text) {
  const patterns = [
    /(?:referred by|referring physician|referring provider|ordering physician|provider|physician|doctor)[:\s]*(?:dr\.?\s*)?([A-Z][a-z]+(?:\s[A-Z]\.?)?\s+[A-Z][a-z]+)/i,
    /(?:dr\.)\s*([A-Z][a-z]+(?:\s[A-Z]\.?)?\s+[A-Z][a-z]+)/i,
    /([A-Z][a-z]+\s+[A-Z][a-z]+)\s*,?\s*(?:MD|DO|NP|PA|DPM|DPT)/i,
  ];
  for (const p of patterns) {
    const m = text.match(p);
    if (m) return m[1].trim();
  }
  return null;
}

function extractWoundInfo(text) {
  const lower = text.toLowerCase();
  const types = {
    'pressure ulcer': /pressure\s*(?:ulcer|injury|sore|wound)/i,
    'diabetic ulcer': /diabetic\s*(?:ulcer|wound|foot)/i,
    'venous ulcer': /venous\s*(?:ulcer|stasis|wound)/i,
    'arterial ulcer': /arterial\s*(?:ulcer|wound)/i,
    'surgical wound': /surgical\s*(?:wound|site|incision)/i,
    'laceration': /laceration/i,
    'burn': /burn\s*(?:wound)?/i,
    'skin tear': /skin\s*tear/i,
    'dehiscence': /dehiscence/i,
  };
  const locations = {
    'leg': /\b(?:lower\s+)?(?:leg|shin|calf|tibial)\b/i,
    'foot': /\bfoot\b/i,
    'toe': /\btoe\b/i,
    'heel': /\bheel\b/i,
    'ankle': /\bankle\b/i,
    'sacrum': /\bsacr(?:um|al)\b/i,
    'arm': /\b(?:arm|forearm|upper\s+arm)\b/i,
    'back': /\b(?:lower\s+)?back\b/i,
    'abdomen': /\babdom(?:en|inal)\b/i,
    'hip': /\bhip\b/i,
    'hand': /\bhand\b/i,
    'buttock': /\bbuttock\b/i,
    'thigh': /\bthigh\b/i,
  };

  let woundType = null, woundLocation = null;
  for (const [name, rx] of Object.entries(types)) {
    if (rx.test(text)) { woundType = name; break; }
  }
  for (const [name, rx] of Object.entries(locations)) {
    if (rx.test(text)) { woundLocation = name; break; }
  }
  return { woundType, woundLocation };
}

function extractFax(text) {
  const m = text.match(/(?:fax)[:\s#]*\(?\d{3}\)?[\s.\-]?\d{3}[\s.\-]?\d{4}/i);
  if (m) return m[0].replace(/\D/g, '').slice(-10);
  return null;
}

function extractAddress(text) {
  const m = text.match(/\d{1,5}\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\s+(?:St|Street|Ave|Avenue|Blvd|Boulevard|Dr|Drive|Rd|Road|Ln|Lane|Ct|Court|Way|Pl|Place)\.?(?:\s*(?:#|Apt|Suite|Ste|Unit)\s*[A-Za-z0-9]+)?(?:\s*,?\s*[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\s*,?\s*[A-Z]{2}\s+\d{5}(?:-\d{4})?)?/i);
  return m ? m[0].trim() : null;
}

// ============ MAIN PROCESSING ============

async function processIncompleteReferrals() {
  console.log(`[${AGENT_NAME}] Starting extraction cycle...`);

  const { rows: referrals } = await pool.query(`
    SELECT r.id as referral_id, r.patient_id, r.referring_provider, r.diagnosis, r.requested_service,
           p.id as pid, p.first_name, p.last_name, p.phone, p.email, p.dob,
           p.insurance_provider, p.member_id, p.source
    FROM referrals r
    JOIN patients p ON r.patient_id = p.id
    WHERE (p.first_name IS NULL OR p.first_name = '' OR p.first_name = 'Unknown')
      AND r.created_at > NOW() - INTERVAL '7 days'
    ORDER BY r.created_at DESC
    LIMIT 50
  `);

  if (referrals.length === 0) {
    console.log(`[${AGENT_NAME}] No incomplete referrals found.`);
    await logAudit(AGENT_NAME, 'cycle_complete', 'system', null, { incomplete_count: 0 });
    return;
  }

  console.log(`[${AGENT_NAME}] Found ${referrals.length} incomplete referrals to process.`);
  let processed = 0, extracted = 0, escalated = 0;

  for (const ref of referrals) {
    try {
      // Find linked intake email
      const { rows: emails } = await pool.query(
        'SELECT raw_data, subject, sender FROM intake_emails WHERE referral_id = $1 ORDER BY received_at DESC LIMIT 1',
        [ref.referral_id]
      );

      if (emails.length === 0) {
        // Also check raw_email_data on the referral itself
        const { rows: refData } = await pool.query('SELECT raw_email_data FROM referrals WHERE id = $1', [ref.referral_id]);
        if (!refData[0]?.raw_email_data) continue;
        emails.push({ raw_data: refData[0].raw_email_data, subject: refData[0].raw_email_data?.subject, sender: refData[0].raw_email_data?.sender });
      }

      const rawData = emails[0].raw_data || {};
      const searchText = buildSearchText(rawData);
      if (!searchText || searchText.length < 10) continue;

      const before = { first_name: ref.first_name, last_name: ref.last_name, phone: ref.phone, email: ref.email, dob: ref.dob, insurance_provider: ref.insurance_provider, member_id: ref.member_id, referring_provider: ref.referring_provider };

      // Extract all fields
      let nameResult = extractPatientName(searchText);
      if (!nameResult) nameResult = extractNameFromSubject(rawData.subject);
      if (!nameResult) nameResult = extractNameFromSender(rawData.sender || rawData.from);

      const phone = extractPhone(searchText);
      const email = extractEmail(searchText);
      const dob = extractDOB(searchText);
      const insurance = extractInsurance(searchText);
      const memberId = extractMemberId(searchText);
      const provider = extractReferringProvider(searchText);
      const { woundType, woundLocation } = extractWoundInfo(searchText);
      const fax = extractFax(searchText);
      const address = extractAddress(searchText);

      // Calculate confidence
      let score = 0, maxScore = 100;
      if (nameResult) score += 30;
      if (phone) score += 15;
      if (email) score += 5;
      if (dob) score += 10;
      if (insurance) score += 15;
      if (memberId) score += 10;
      if (provider) score += 10;
      if (woundType) score += 5;

      if (score === 0) {
        // Nothing extracted — escalate
        await escalate(AGENT_NAME, ref.referral_id, `Unable to extract patient data from referral #${ref.referral_id} - manual review needed`, 'medium', { patient_id: ref.pid, search_text_length: searchText.length });
        escalated++;
        continue;
      }

      // Update patients table (only NULL/empty fields)
      const patientUpdates = [];
      const patientValues = [];
      let idx = 1;

      const addPatientUpdate = (col, val) => {
        if (val) { patientUpdates.push(`${col} = COALESCE(NULLIF(${col}, ''), NULLIF(${col}, 'Unknown'), $${idx})`); patientValues.push(val); idx++; }
      };

      if (nameResult) {
        patientUpdates.push(`first_name = CASE WHEN first_name IS NULL OR first_name = '' OR first_name = 'Unknown' THEN $${idx} ELSE first_name END`);
        patientValues.push(nameResult.first); idx++;
        patientUpdates.push(`last_name = CASE WHEN last_name IS NULL OR last_name = '' OR last_name = 'Unknown' THEN $${idx} ELSE last_name END`);
        patientValues.push(nameResult.last); idx++;
      }
      if (phone) { patientUpdates.push(`phone = CASE WHEN phone IS NULL OR phone = '' THEN $${idx} ELSE phone END`); patientValues.push(phone); idx++; }
      if (email) { patientUpdates.push(`email = CASE WHEN email IS NULL OR email = '' THEN $${idx} ELSE email END`); patientValues.push(email); idx++; }
      if (dob) { patientUpdates.push(`dob = CASE WHEN dob IS NULL THEN $${idx}::date ELSE dob END`); patientValues.push(dob); idx++; }
      if (insurance) { patientUpdates.push(`insurance_provider = CASE WHEN insurance_provider IS NULL OR insurance_provider = '' THEN $${idx} ELSE insurance_provider END`); patientValues.push(insurance); idx++; }
      if (memberId) { patientUpdates.push(`member_id = CASE WHEN member_id IS NULL OR member_id = '' THEN $${idx} ELSE member_id END`); patientValues.push(memberId); idx++; }

      if (patientUpdates.length > 0) {
        patientValues.push(ref.pid);
        await pool.query(`UPDATE patients SET ${patientUpdates.join(', ')}, updated_at = NOW() WHERE id = $${idx}`, patientValues);
      }

      // Update referrals table
      const refUpdates = [];
      const refValues = [];
      let ridx = 1;
      if (provider && (!ref.referring_provider || ref.referring_provider === '')) {
        refUpdates.push(`referring_provider = $${ridx}`); refValues.push(provider); ridx++;
      }
      if (woundType) {
        refUpdates.push(`diagnosis = CASE WHEN diagnosis IS NULL OR diagnosis = '' THEN $${ridx} ELSE diagnosis END`); refValues.push(woundType + (woundLocation ? ' - ' + woundLocation : '')); ridx++;
      }

      if (refUpdates.length > 0) {
        refValues.push(ref.referral_id);
        await pool.query(`UPDATE referrals SET ${refUpdates.join(', ')}, updated_at = NOW() WHERE id = $${ridx}`, refValues);
      }

      const after = { first_name: nameResult?.first, last_name: nameResult?.last, phone, email, dob, insurance_provider: insurance, member_id: memberId, referring_provider: provider, wound_type: woundType, wound_location: woundLocation };

      await logAudit(AGENT_NAME, 'data_extracted', 'referral', ref.referral_id, { confidence: score, before, after, patient_id: ref.pid });

      if (score < 30) {
        await escalate(AGENT_NAME, ref.referral_id, `Low confidence extraction (${score}%) for referral #${ref.referral_id} - manual review needed`, 'medium', { confidence: score, extracted: after });
        escalated++;
      }

      extracted++;
      processed++;
      console.log(`[${AGENT_NAME}] Referral #${ref.referral_id}: extracted ${Object.values(after).filter(v => v).length} fields (confidence: ${score}%)`);
    } catch (err) {
      await handleException(AGENT_NAME, err, { severity: 'medium', entityType: 'referral', entityId: ref.referral_id });
    }
  }

  await logAudit(AGENT_NAME, 'cycle_complete', 'system', null, { total: referrals.length, processed, extracted, escalated });
  console.log(`[${AGENT_NAME}] Cycle complete: ${processed} processed, ${extracted} extracted, ${escalated} escalated`);
}

// ============ STARTUP ============

console.log(`[${AGENT_NAME}] Starting... (interval: ${INTERVAL_MS / 1000}s)`);
const interval = createHealthCheckedInterval(AGENT_NAME, processIncompleteReferrals, INTERVAL_MS);
setupGracefulShutdown(AGENT_NAME, () => clearInterval(interval));
