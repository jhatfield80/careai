const express = require('express');
const router = express.Router();
const { Pool } = require('pg');
const { auth } = require('../middleware/auth');
const AdvancedMDAPI = require('../../services/advancedmd-api');

const pool = new Pool({
  host: 'localhost',
  port: 5433,
  database: process.env.POSTGRES_DB || 'careai',
  user: process.env.POSTGRES_USER || 'careai',
  password: process.env.POSTGRES_PASSWORD
});

// Test AdvancedMD API connection
router.post('/test-connection', auth, async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ 
        error: 'Username and password required for AdvancedMD authentication' 
      });
    }

    const api = new AdvancedMDAPI();
    const result = await api.testConnection(username, password);
    
    res.json(result);
  } catch (error) {
    console.error('AdvancedMD test connection error:', error);
    res.status(500).json({ 
      error: 'Connection test failed', 
      details: error.message 
    });
  }
});

// Authenticate with AdvancedMD
router.post('/authenticate', auth, async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ 
        error: 'Username and password required' 
      });
    }

    const api = new AdvancedMDAPI();
    const result = await api.authenticate(username, password);
    
    res.json(result);
  } catch (error) {
    console.error('AdvancedMD authentication error:', error);
    res.status(500).json({ 
      error: 'Authentication failed', 
      details: error.message 
    });
  }
});

// Get patient demographics
router.get('/patient/:patientId/demographics', auth, async (req, res) => {
  try {
    const { patientId } = req.params;
    const { username, password } = req.query;
    
    if (!username || !password) {
      return res.status(400).json({ 
        error: 'Username and password required for API access' 
      });
    }

    const api = new AdvancedMDAPI();
    await api.authenticate(username, password);
    
    const demographics = await api.getPatientDemographics(patientId);
    
    res.json(demographics);
  } catch (error) {
    console.error('Get patient demographics error:', error);
    res.status(500).json({ 
      error: 'Failed to get patient demographics', 
      details: error.message 
    });
  }
});

// Get patient clinical data
router.get('/patient/:patientId/clinical', auth, async (req, res) => {
  try {
    const { patientId } = req.params;
    const { username, password, startDate, endDate } = req.query;
    
    if (!username || !password) {
      return res.status(400).json({ 
        error: 'Username and password required for API access' 
      });
    }

    // Default to last 30 days if dates not provided
    const defaultEndDate = new Date().toLocaleDateString('en-US');
    const defaultStartDate = new Date(Date.now() - 30*24*60*60*1000).toLocaleDateString('en-US');

    const api = new AdvancedMDAPI();
    await api.authenticate(username, password);
    
    // Get all clinical data
    const [allergies, medications, problems, vitals, providers] = await Promise.allSettled([
      api.getPatientAllergies(patientId, startDate || defaultStartDate, endDate || defaultEndDate),
      api.getPatientMedications(patientId, startDate || defaultStartDate, endDate || defaultEndDate),
      api.getPatientProblems(patientId, startDate || defaultStartDate, endDate || defaultEndDate),
      api.getPatientVitals(patientId, startDate || defaultStartDate, endDate || defaultEndDate),
      api.getPatientProviders(patientId, startDate || defaultStartDate, endDate || defaultEndDate)
    ]);
    
    res.json({
      patientId,
      dateRange: {
        start: startDate || defaultStartDate,
        end: endDate || defaultEndDate
      },
      data: {
        allergies: allergies.status === 'fulfilled' ? allergies.value : { error: allergies.reason?.message },
        medications: medications.status === 'fulfilled' ? medications.value : { error: medications.reason?.message },
        problems: problems.status === 'fulfilled' ? problems.value : { error: problems.reason?.message },
        vitals: vitals.status === 'fulfilled' ? vitals.value : { error: vitals.reason?.message },
        providers: providers.status === 'fulfilled' ? providers.value : { error: providers.reason?.message }
      }
    });
  } catch (error) {
    console.error('Get patient clinical data error:', error);
    res.status(500).json({ 
      error: 'Failed to get patient clinical data', 
      details: error.message 
    });
  }
});

// Import patient from AdvancedMD to CareAI
router.post('/import-patient/:patientId', auth, async (req, res) => {
  try {
    const { patientId } = req.params;
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ 
        error: 'Username and password required for API access' 
      });
    }

    const api = new AdvancedMDAPI();
    await api.authenticate(username, password);
    
    const result = await api.importPatientToCareAI(patientId, pool);
    
    res.json({
      message: 'Patient imported successfully',
      ...result
    });
  } catch (error) {
    console.error('Import patient error:', error);
    res.status(500).json({ 
      error: 'Failed to import patient', 
      details: error.message 
    });
  }
});

// Get API status and configuration
router.get('/status', auth, async (req, res) => {
  try {
    const config = {
      apiKey: process.env.ADVANCEDMD_API_KEY ? 'Configured' : 'Missing',
      apiSecret: process.env.ADVANCEDMD_API_SECRET ? 'Configured' : 'Missing',
      officeKey: process.env.ADVANCEDMD_OFFICE_KEY || 'Missing',
      appId: process.env.ADVANCEDMD_APP_ID || 'Missing',
      baseUrl: 'https://ptapi.advancedmd.com/pt-api'
    };
    
    res.json({
      status: 'AdvancedMD API service ready',
      configuration: config,
      endpoints: [
        'POST /api/advancedmd/test-connection',
        'POST /api/advancedmd/authenticate', 
        'GET /api/advancedmd/patient/:id/demographics',
        'GET /api/advancedmd/patient/:id/clinical',
        'POST /api/advancedmd/import-patient/:id'
      ]
    });
  } catch (error) {
    console.error('Status check error:', error);
    res.status(500).json({ 
      error: 'Status check failed', 
      details: error.message 
    });
  }
});

// Sync all patients from AdvancedMD 
router.post('/sync-all-patients', auth, async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ 
        error: 'Username and password required for API access' 
      });
    }

    const api = new AdvancedMDAPI();
    const authResult = await api.authenticate(username, password);
    
    if (!authResult.success || !authResult.patients) {
      return res.status(400).json({ 
        error: 'Authentication failed or no patients found' 
      });
    }

    const syncResults = [];
    let successCount = 0;
    let errorCount = 0;

    for (const patient of authResult.patients) {
      try {
        const result = await api.importPatientToCareAI(patient.patientid, pool);
        syncResults.push({
          patientId: patient.patientid,
          name: patient.name,
          status: 'success',
          result
        });
        successCount++;
      } catch (error) {
        syncResults.push({
          patientId: patient.patientid,
          name: patient.name,
          status: 'error',
          error: error.message
        });
        errorCount++;
      }
    }
    
    res.json({
      message: 'Patient sync completed',
      summary: {
        total: authResult.patients.length,
        successful: successCount,
        errors: errorCount
      },
      results: syncResults
    });
  } catch (error) {
    console.error('Sync all patients error:', error);
    res.status(500).json({ 
      error: 'Failed to sync patients', 
      details: error.message 
    });
  }
});

module.exports = router;