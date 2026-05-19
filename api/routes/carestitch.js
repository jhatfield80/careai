/**
 * CareStitch EHR Integration Routes
 * 
 * CareStitch is now the PRIMARY EHR system for CareAI, replacing AdvancedMD.
 * This integration handles:
 * 
 * - OAuth 2.0 authentication with CareStitch platform
 * - Patient synchronization (CareAI ↔ CareStitch)  
 * - Electronic Health Records (patient charts, medical history)
 * - Case/visit management and scheduling
 * - Encounter documentation and clinical notes
 * - Clinician availability and assignment
 * - Real-time status synchronization
 * - Automated workflow integration (referral → schedule → EHR)
 * 
 * Key endpoints:
 * - GET /status - Connection status and health check
 * - POST /sync-patients - Sync patient records
 * - POST /submit-case - Create case/visit requests  
 * - POST /patients/:id/create-chart - Create patient chart
 * - POST /encounters - Document clinical encounters
 * - GET /dashboard - EHR statistics and metrics
 * 
 * This replaces the previous AdvancedMD integration and serves as the
 * central EHR system for all patient management workflows.
 */

const express = require('express');
const { Pool } = require('pg');

const router = express.Router();

// CareStitch API base URL
const CARESTITCH_API_BASE = 'https://platform.carestitch.com/api';

// Helper function to get CareStitch access token
async function getCareStitchToken(pool) {
  const result = await pool.query('SELECT config FROM integration_configs WHERE service = $1', ['carestitch']);
  
  if (!result.rows[0] || !result.rows[0].config.access_token) {
    throw new Error('CareStitch not connected. Please connect via OAuth first.');
  }

  const config = result.rows[0].config;
  
  // Check if token is expired
  if (config.expires_at && new Date() >= new Date(config.expires_at)) {
    throw new Error('CareStitch token expired. Please reconnect.');
  }

  return config.access_token;
}

// Helper function to make authenticated CareStitch API calls
async function careStitchAPI(pool, endpoint, options = {}) {
  const token = await getCareStitchToken(pool);
  
  const response = await fetch(`${CARESTITCH_API_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...options.headers
    }
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`CareStitch API error: ${response.status} ${error}`);
  }

  return response.json();
}

// Get connection status
router.get('/status', async (req, res) => {
  try {
    const pool = req.app.get('pool');
    const result = await pool.query('SELECT config, is_active, updated_at FROM integration_configs WHERE service = $1', ['carestitch']);
    
    if (!result.rows[0]) {
      return res.json({ connected: false, message: 'CareStitch not configured' });
    }

    const config = result.rows[0].config;
    const isConnected = config.oauth_connected && config.access_token;
    const isExpired = config.expires_at && new Date() >= new Date(config.expires_at);

    res.json({
      connected: isConnected && !isExpired,
      configured: !!config.client_id,
      expires_at: config.expires_at,
      connected_at: config.oauth_connected_at,
      last_sync: config.last_sync,
      is_active: result.rows[0].is_active
    });
  } catch (error) {
    console.error('CareStitch status error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Test connection
router.get('/test-connection', async (req, res) => {
  try {
    const pool = req.app.get('pool');
    const userInfo = await careStitchAPI(pool, '/auth/me');
    res.json({ success: true, user: userInfo });
  } catch (error) {
    console.error('CareStitch test connection error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Sync patients from CareAI to CareStitch
router.post('/sync-patients', async (req, res) => {
  try {
    const pool = req.app.get('pool');
    
    // Get patients from CareAI
    const patientsResult = await pool.query('SELECT * FROM patients WHERE status = $1 ORDER BY created_at DESC LIMIT 100', ['active']);
    const patients = patientsResult.rows;

    const syncResults = {
      total: patients.length,
      synced: 0,
      errors: 0,
      details: []
    };

    for (const patient of patients) {
      try {
        // Check if patient already exists in CareStitch
        let careStitchPatient = null;
        
        try {
          const searchResult = await careStitchAPI(pool, `/patients/search?email=${encodeURIComponent(patient.email)}`);
          careStitchPatient = searchResult.data?.[0];
        } catch (searchError) {
          // Patient not found, will create new one
        }

        if (careStitchPatient) {
          // Update existing patient
          await careStitchAPI(pool, `/patients/${careStitchPatient.id}`, {
            method: 'PUT',
            body: JSON.stringify({
              first_name: patient.first_name,
              last_name: patient.last_name,
              phone: patient.phone,
              email: patient.email,
              date_of_birth: patient.dob,
              address: patient.address,
              insurance_provider: patient.insurance_provider,
              insurance_member_id: patient.member_id
            })
          });

          // Store mapping
          await pool.query(
            'UPDATE patients SET carestitch_patient_id = $1 WHERE id = $2',
            [careStitchPatient.id, patient.id]
          );
        } else {
          // Create new patient
          const newPatient = await careStitchAPI(pool, '/patients', {
            method: 'POST',
            body: JSON.stringify({
              first_name: patient.first_name,
              last_name: patient.last_name,
              phone: patient.phone,
              email: patient.email,
              date_of_birth: patient.dob,
              address: patient.address,
              insurance_provider: patient.insurance_provider,
              insurance_member_id: patient.member_id,
              external_id: `careai-${patient.id}`
            })
          });

          // Store mapping
          await pool.query(
            'UPDATE patients SET carestitch_patient_id = $1 WHERE id = $2',
            [newPatient.id, patient.id]
          );
        }

        syncResults.synced++;
        syncResults.details.push({
          patient_id: patient.id,
          name: `${patient.first_name} ${patient.last_name}`,
          status: 'synced'
        });

      } catch (patientError) {
        console.error(`Failed to sync patient ${patient.id}:`, patientError);
        syncResults.errors++;
        syncResults.details.push({
          patient_id: patient.id,
          name: `${patient.first_name} ${patient.last_name}`,
          status: 'error',
          error: patientError.message
        });
      }
    }

    // Update last sync time
    const pool2 = req.app.get('pool');
    const configResult = await pool2.query('SELECT config FROM integration_configs WHERE service = $1', ['carestitch']);
    if (configResult.rows[0]) {
      const updatedConfig = {
        ...configResult.rows[0].config,
        last_sync: new Date().toISOString()
      };
      await pool2.query('UPDATE integration_configs SET config = $1 WHERE service = $2', [updatedConfig, 'carestitch']);
    }

    res.json(syncResults);
  } catch (error) {
    console.error('CareStitch patient sync error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Submit case/visit request to CareStitch
router.post('/submit-case', async (req, res) => {
  try {
    const pool = req.app.get('pool');
    const { referral_id, appointment_id, patient_id, service_type, priority, notes, scheduled_date } = req.body;

    // Get patient info
    const patientResult = await pool.query('SELECT * FROM patients WHERE id = $1', [patient_id]);
    const patient = patientResult.rows[0];

    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    // Ensure patient is synced to CareStitch
    if (!patient.carestitch_patient_id) {
      return res.status(400).json({ error: 'Patient not synced to CareStitch. Please sync patients first.' });
    }

    // Create case request in CareStitch
    const caseRequest = await careStitchAPI(pool, '/cases', {
      method: 'POST',
      body: JSON.stringify({
        patient_id: patient.carestitch_patient_id,
        service_type: service_type || 'home_healthcare',
        priority: priority || 'normal',
        notes: notes,
        requested_date: scheduled_date,
        external_reference: `careai-referral-${referral_id}`,
        appointment_reference: appointment_id ? `careai-appointment-${appointment_id}` : null,
        auto_assign: true // Let CareStitch handle clinician assignment
      })
    });

    // Store the case ID in our database
    if (referral_id) {
      await pool.query(
        'INSERT INTO carestitch_cases (referral_id, appointment_id, carestitch_case_id, status, created_at) VALUES ($1, $2, $3, $4, NOW())',
        [referral_id, appointment_id, caseRequest.id, caseRequest.status || 'pending']
      );
      
      // Update referral status
      await pool.query(
        "UPDATE referrals SET status = 'CASE_MANAGEMENT', updated_at = NOW() WHERE id = $1",
        [referral_id]
      );
    }

    res.json({
      success: true,
      case_id: caseRequest.id,
      carestitch_case: caseRequest
    });

  } catch (error) {
    console.error('CareStitch case submission error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Check clinician availability
router.get('/clinicians/availability', async (req, res) => {
  try {
    const pool = req.app.get('pool');
    const { date, service_type, location } = req.query;

    const params = new URLSearchParams();
    if (date) params.append('date', date);
    if (service_type) params.append('service_type', service_type);
    if (location) params.append('location', location);

    const availability = await careStitchAPI(pool, `/clinicians/availability?${params.toString()}`);
    
    res.json(availability);
  } catch (error) {
    console.error('CareStitch availability check error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get visit status updates
router.get('/visits/status', async (req, res) => {
  try {
    const pool = req.app.get('pool');
    
    // Get all active CareStitch cases
    const casesResult = await pool.query('SELECT * FROM carestitch_cases WHERE status NOT IN ($1, $2)', ['completed', 'cancelled']);
    const cases = casesResult.rows;

    const statusUpdates = [];

    for (const case_ of cases) {
      try {
        const caseStatus = await careStitchAPI(pool, `/cases/${case_.carestitch_case_id}`);
        
        // Update local status if changed
        if (caseStatus.status !== case_.status) {
          await pool.query(
            'UPDATE carestitch_cases SET status = $1, updated_at = NOW() WHERE id = $2',
            [caseStatus.status, case_.id]
          );

          // Update referral status based on case status
          if (case_.referral_id) {
            let newReferralStatus = 'CASE_MANAGEMENT';
            
            switch (caseStatus.status) {
              case 'assigned':
                newReferralStatus = 'SCHEDULED';
                break;
              case 'in_progress':
                newReferralStatus = 'APPOINTMENT_COMPLETED';
                break;
              case 'completed':
                newReferralStatus = 'CLOSED';
                break;
              case 'cancelled':
                newReferralStatus = 'NEW_REFERRAL';
                break;
            }

            await pool.query(
              'UPDATE referrals SET status = $1, updated_at = NOW() WHERE id = $2',
              [newReferralStatus, case_.referral_id]
            );
          }
        }

        statusUpdates.push({
          case_id: case_.id,
          carestitch_case_id: case_.carestitch_case_id,
          referral_id: case_.referral_id,
          old_status: case_.status,
          new_status: caseStatus.status,
          clinician: caseStatus.assigned_clinician,
          scheduled_time: caseStatus.scheduled_time,
          notes: caseStatus.notes
        });

      } catch (caseError) {
        console.error(`Failed to get status for case ${case_.carestitch_case_id}:`, caseError);
      }
    }

    res.json({ updates: statusUpdates });
  } catch (error) {
    console.error('CareStitch status sync error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get CareStitch dashboard data
router.get('/dashboard', async (req, res) => {
  try {
    const pool = req.app.get('pool');
    
    // Get connection status
    const configResult = await pool.query('SELECT config, is_active FROM integration_configs WHERE service = $1', ['carestitch']);
    const config = configResult.rows[0]?.config || {};
    const isConnected = config.oauth_connected && config.access_token;

    // Get statistics
    const [syncedPatientsResult, activeCasesResult, completedCasesResult, totalPatientsResult] = await Promise.all([
      pool.query('SELECT COUNT(*) as count FROM patients WHERE carestitch_patient_id IS NOT NULL'),
      pool.query('SELECT COUNT(*) as count FROM carestitch_cases WHERE status NOT IN ($1, $2)', ['completed', 'cancelled']),
      pool.query('SELECT COUNT(*) as count FROM carestitch_cases WHERE status = $1', ['completed']),
      pool.query('SELECT COUNT(*) as count FROM patients WHERE status = $1', ['active'])
    ]);

    // Get recent cases
    const recentCasesResult = await pool.query(`
      SELECT cc.*, r.diagnosis, r.requested_service, p.first_name, p.last_name 
      FROM carestitch_cases cc 
      LEFT JOIN referrals r ON cc.referral_id = r.id 
      LEFT JOIN patients p ON r.patient_id = p.id 
      ORDER BY cc.created_at DESC 
      LIMIT 10
    `);

    res.json({
      connection_status: {
        connected: isConnected,
        last_sync: config.last_sync,
        connected_at: config.oauth_connected_at
      },
      statistics: {
        total_patients: parseInt(totalPatientsResult.rows[0].count),
        synced_patients: parseInt(syncedPatientsResult.rows[0].count),
        active_cases: parseInt(activeCasesResult.rows[0].count),
        completed_cases: parseInt(completedCasesResult.rows[0].count),
        sync_percentage: totalPatientsResult.rows[0].count > 0 ? 
          Math.round((syncedPatientsResult.rows[0].count / totalPatientsResult.rows[0].count) * 100) : 0
      },
      recent_cases: recentCasesResult.rows
    });

  } catch (error) {
    console.error('CareStitch dashboard error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create patient chart in CareStitch
router.post('/patients/:id/create-chart', async (req, res) => {
  try {
    const pool = req.app.get('pool');
    const { id } = req.params;
    const { medical_history, allergies, medications, insurance_info } = req.body;

    // Get patient info
    const patientResult = await pool.query('SELECT * FROM patients WHERE id = $1', [id]);
    const patient = patientResult.rows[0];

    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    if (!patient.carestitch_patient_id) {
      return res.status(400).json({ error: 'Patient not synced to CareStitch' });
    }

    // Create comprehensive patient chart
    const chartData = await careStitchAPI(pool, `/patients/${patient.carestitch_patient_id}/chart`, {
      method: 'POST',
      body: JSON.stringify({
        medical_history: medical_history || patient.medical_history,
        allergies: allergies || patient.allergies,
        current_medications: medications || patient.current_medications,
        insurance_provider: insurance_info?.provider || patient.insurance_provider,
        insurance_member_id: insurance_info?.member_id || patient.member_id,
        created_from: 'CareAI',
        created_at: new Date().toISOString()
      })
    });

    // Update local patient record
    await pool.query(
      'UPDATE patients SET medical_history = COALESCE($1, medical_history), allergies = COALESCE($2, allergies), current_medications = COALESCE($3, current_medications), updated_at = NOW() WHERE id = $4',
      [medical_history, allergies, medications, id]
    );

    res.json({
      success: true,
      chart_id: chartData.id,
      carestitch_chart: chartData
    });

  } catch (error) {
    console.error('CareStitch chart creation error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create encounter/visit documentation
router.post('/encounters', async (req, res) => {
  try {
    const pool = req.app.get('pool');
    const { patient_id, appointment_id, encounter_type, diagnosis, treatment_plan, notes, vitals } = req.body;

    // Get patient and appointment info
    const patientResult = await pool.query('SELECT carestitch_patient_id FROM patients WHERE id = $1', [patient_id]);
    const patient = patientResult.rows[0];

    if (!patient?.carestitch_patient_id) {
      return res.status(400).json({ error: 'Patient not synced to CareStitch' });
    }

    // Create encounter in CareStitch
    const encounter = await careStitchAPI(pool, '/encounters', {
      method: 'POST',
      body: JSON.stringify({
        patient_id: patient.carestitch_patient_id,
        encounter_type: encounter_type || 'office_visit',
        chief_complaint: diagnosis,
        assessment_plan: treatment_plan,
        clinical_notes: notes,
        vitals: vitals,
        appointment_reference: appointment_id ? `careai-appointment-${appointment_id}` : null,
        encounter_date: new Date().toISOString(),
        provider_notes: `Encounter documented via CareAI integration`
      })
    });

    // Update appointment status if provided
    if (appointment_id) {
      await pool.query(
        'UPDATE appointments SET status = $1 WHERE id = $2',
        ['documented', appointment_id]
      );
    }

    res.json({
      success: true,
      encounter_id: encounter.id,
      carestitch_encounter: encounter
    });

  } catch (error) {
    console.error('CareStitch encounter creation error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get patient chart from CareStitch
router.get('/patients/:id/chart', async (req, res) => {
  try {
    const pool = req.app.get('pool');
    const { id } = req.params;

    // Get patient CareStitch ID
    const patientResult = await pool.query('SELECT carestitch_patient_id FROM patients WHERE id = $1', [id]);
    const patient = patientResult.rows[0];

    if (!patient?.carestitch_patient_id) {
      return res.status(400).json({ error: 'Patient not synced to CareStitch' });
    }

    // Get comprehensive chart data
    const [chartData, encounters, medications] = await Promise.all([
      careStitchAPI(pool, `/patients/${patient.carestitch_patient_id}/chart`),
      careStitchAPI(pool, `/patients/${patient.carestitch_patient_id}/encounters`),
      careStitchAPI(pool, `/patients/${patient.carestitch_patient_id}/medications`)
    ]);

    res.json({
      patient_id: id,
      carestitch_patient_id: patient.carestitch_patient_id,
      chart: chartData,
      encounters: encounters,
      medications: medications
    });

  } catch (error) {
    console.error('CareStitch chart retrieval error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Sync all patient records to CareStitch EHR
router.post('/sync-all-records', async (req, res) => {
  try {
    const pool = req.app.get('pool');
    
    // Get all patients with medical data
    const patientsResult = await pool.query(`
      SELECT p.*, COUNT(r.id) as referral_count, COUNT(a.id) as appointment_count 
      FROM patients p 
      LEFT JOIN referrals r ON p.id = r.patient_id 
      LEFT JOIN appointments a ON p.id = a.patient_id 
      WHERE p.status = 'active' 
      GROUP BY p.id 
      ORDER BY p.created_at DESC
    `);

    const patients = patientsResult.rows;
    const syncResults = {
      total: patients.length,
      charts_created: 0,
      encounters_documented: 0,
      errors: 0,
      details: []
    };

    for (const patient of patients) {
      try {
        // Ensure patient is synced first
        if (!patient.carestitch_patient_id) {
          // Create patient in CareStitch
          const newPatient = await careStitchAPI(pool, '/patients', {
            method: 'POST',
            body: JSON.stringify({
              first_name: patient.first_name,
              last_name: patient.last_name,
              phone: patient.phone,
              email: patient.email,
              date_of_birth: patient.dob,
              address: patient.address,
              insurance_provider: patient.insurance_provider,
              insurance_member_id: patient.member_id,
              external_id: `careai-${patient.id}`
            })
          });

          await pool.query(
            'UPDATE patients SET carestitch_patient_id = $1 WHERE id = $2',
            [newPatient.id, patient.id]
          );
          
          patient.carestitch_patient_id = newPatient.id;
        }

        // Create comprehensive chart if medical data exists
        if (patient.medical_history || patient.allergies || patient.current_medications) {
          try {
            await careStitchAPI(pool, `/patients/${patient.carestitch_patient_id}/chart`, {
              method: 'POST',
              body: JSON.stringify({
                medical_history: patient.medical_history,
                allergies: patient.allergies,
                current_medications: patient.current_medications,
                insurance_provider: patient.insurance_provider,
                insurance_member_id: patient.member_id,
                created_from: 'CareAI-bulk-sync'
              })
            });
            syncResults.charts_created++;
          } catch (chartError) {
            // Chart might already exist, continue
          }
        }

        syncResults.details.push({
          patient_id: patient.id,
          name: `${patient.first_name} ${patient.last_name}`,
          status: 'synced',
          referrals: patient.referral_count,
          appointments: patient.appointment_count
        });

      } catch (patientError) {
        console.error(`Failed to sync patient ${patient.id}:`, patientError);
        syncResults.errors++;
        syncResults.details.push({
          patient_id: patient.id,
          name: `${patient.first_name} ${patient.last_name}`,
          status: 'error',
          error: patientError.message
        });
      }
    }

    // Update last sync time
    const configResult = await pool.query('SELECT config FROM integration_configs WHERE service = $1', ['carestitch']);
    if (configResult.rows[0]) {
      const updatedConfig = {
        ...configResult.rows[0].config,
        last_full_sync: new Date().toISOString()
      };
      await pool.query('UPDATE integration_configs SET config = $1 WHERE service = $2', [updatedConfig, 'carestitch']);
    }

    res.json(syncResults);
  } catch (error) {
    console.error('CareStitch full sync error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;