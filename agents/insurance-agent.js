#!/usr/bin/env node
// AllianceWCS Insurance Verification Agent - Manages insurance verification for referrals
require('/home/devadmin/alliancewcs/api/node_modules/dotenv').config({ path: '/home/devadmin/alliancewcs/.env' });

const { Pool } = require('/home/devadmin/alliancewcs/api/node_modules/pg');
const { handleException, escalate, logAudit: ehLogAudit, setupGracefulShutdown } = require('./lib/exception-handler');

const AGENT_NAME = 'insurance-agent';
let dbFailCount = 0;
let intervalHandle = null;

const pool = new Pool({
  host: 'localhost',
  port: 5433,
  user: 'alliancewcs',
  password: process.env.POSTGRES_PASSWORD,
  database: 'alliancewcs'
});

const API_BASE = process.env.API_BASE || 'http://localhost:4101';
const AGENT_TOKEN = 'DEMO_TOKEN_REMOVED';

async function logAudit(action, entityType, entityId, details) {
  try {
    await pool.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, created_at)
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      [0, action, entityType, entityId, details]
    );
  } catch (error) {
    console.error('Failed to log audit:', error.message);
  }
}

async function processInsuranceVerifications() {
  console.log('Insurance Agent running verification check:', new Date().toISOString());
  
  try {
    // Find referrals that need insurance verification
    const referralsQuery = `
      SELECT r.id, r.patient_id, r.status, p.insurance_provider, p.member_id, p.first_name, p.last_name
      FROM referrals r
      JOIN patients p ON r.patient_id = p.id
      WHERE r.status IN ('NEW_REFERRAL', 'INSURANCE_PENDING')
      AND p.insurance_provider IS NOT NULL
      ORDER BY r.created_at ASC
    `;
    
    const referralsResult = await pool.query(referralsQuery);
    console.log(`Found ${referralsResult.rows.length} referrals needing insurance verification`);
    
    for (const referral of referralsResult.rows) {
      try {
        // Check if we already have a recent verification attempt for this referral
        const existingVerification = await pool.query(
          `SELECT id, status, created_at FROM insurance_verifications 
           WHERE referral_id = $1 AND created_at > NOW() - INTERVAL '24 hours'
           ORDER BY created_at DESC LIMIT 1`,
          [referral.id]
        );
        
        if (existingVerification.rows.length > 0) {
          const verification = existingVerification.rows[0];
          console.log(`Referral ${referral.id} already has recent verification (${verification.status})`);
          
          // Update referral status based on existing verification
          if (verification.status === 'verified') {
            await updateReferralStatus(referral.id, 'READY_TO_SCHEDULE', 'Insurance verified');
          } else if (verification.status === 'needs_info') {
            await updateReferralStatus(referral.id, 'INSURANCE_PENDING', 'Insurance verification needs more info');
          }
          continue;
        }
        
        // Create new verification request
        const verificationResult = await pool.query(
          `INSERT INTO insurance_verifications 
           (referral_id, status, payer, member_id, created_at)
           VALUES ($1, 'pending', $2, $3, NOW()) RETURNING id`,
          [referral.id, referral.insurance_provider, referral.member_id]
        );
        
        const verificationId = verificationResult.rows[0].id;
        console.log(`Created verification request ${verificationId} for referral ${referral.id}`);
        
        // Simulate verification process
        // In future: call Availity API here
        // For now: auto-verify if we have provider AND member_id
        setTimeout(async () => {
          try {
            if (referral.insurance_provider && referral.member_id) {
              // Mark as verified
              await pool.query(
                `UPDATE insurance_verifications 
                 SET status = 'verified', verified_at = NOW(), notes = 'Auto-verified: Has provider and member ID'
                 WHERE id = $1`,
                [verificationId]
              );
              
              await updateReferralStatus(referral.id, 'READY_TO_SCHEDULE', 'Insurance verification completed');
              console.log(`Referral ${referral.id} verified and ready to schedule`);
              
              await logAudit('insurance_verified', 'referral', referral.id, {
                patient_name: `${referral.first_name} ${referral.last_name}`,
                insurance_provider: referral.insurance_provider,
                verification_method: 'auto_verified'
              });
            } else {
              // Mark as needing more info
              await pool.query(
                `UPDATE insurance_verifications 
                 SET status = 'needs_info', notes = 'Missing insurance provider or member ID'
                 WHERE id = $1`,
                [verificationId]
              );
              
              await updateReferralStatus(referral.id, 'INSURANCE_PENDING', 'Insurance verification needs more information');
              console.log(`Referral ${referral.id} needs more insurance info`);
              
              await logAudit('insurance_needs_info', 'referral', referral.id, {
                patient_name: `${referral.first_name} ${referral.last_name}`,
                missing_fields: {
                  insurance_provider: !referral.insurance_provider,
                  member_id: !referral.member_id
                }
              });
            }
          } catch (error) {
            console.error(`Failed to process verification ${verificationId}:`, error.message);
          }
        }, 5000 + Math.random() * 10000); // Random delay 5-15 seconds to simulate processing
        
      } catch (error) {
        console.error(`Failed to process referral ${referral.id}:`, error.message);
        await logAudit('insurance_error', 'referral', referral.id, { error: error.message });
      }
    }
    
  } catch (error) {
    console.error('Insurance verification process failed:', error.message);
    await logAudit('insurance_process_error', 'system', null, { error: error.message });
  }
}

async function updateReferralStatus(referralId, newStatus, notes) {
  try {
    await pool.query(
      `UPDATE referrals SET status = $1, updated_at = NOW() WHERE id = $2`,
      [newStatus, referralId]
    );
    console.log(`Updated referral ${referralId} status to ${newStatus}: ${notes}`);
  } catch (error) {
    console.error(`Failed to update referral ${referralId} status:`, error.message);
  }
}

// Run every 10 minutes with health check
setupGracefulShutdown(AGENT_NAME, () => { if (intervalHandle) clearInterval(intervalHandle); });

async function safeProcess() {
  try {
    await pool.query('SELECT 1');
    dbFailCount = 0;
    await processInsuranceVerifications();
  } catch (e) {
    if (e.message && (e.message.includes('connect') || e.message.includes('ECONNREFUSED'))) {
      dbFailCount++;
      if (dbFailCount >= 3) { await handleException(AGENT_NAME, e, { severity: 'critical' }); if (intervalHandle) clearInterval(intervalHandle); return; }
    }
    await handleException(AGENT_NAME, e, { severity: 'medium' });
  }
}

ehLogAudit(AGENT_NAME, 'startup', 'system', null, { message: 'Insurance Agent started' });
safeProcess();
intervalHandle = setInterval(safeProcess, 10 * 60 * 1000);
console.log(`[${AGENT_NAME}] Started - running every 10 minutes`);