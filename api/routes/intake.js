const express = require('express');
const router = express.Router();
const { Pool } = require('pg');
const { auth, audit } = require('../middleware/auth');

const pool = new Pool({
  host: 'localhost',
  port: 5433,
  database: process.env.POSTGRES_DB || 'careai',
  user: process.env.POSTGRES_USER || 'careai',
  password: process.env.POSTGRES_PASSWORD
});

// AI-Powered Patient Intake Engine
router.post('/patient/intake', async (req, res) => {
  try {
    const intake = req.body;
    
    // AI Analysis of intake data
    const aiAnalysis = await analyzePatientIntake(intake);
    
    // Create patient record
    const patient = await createPatientFromIntake(intake, aiAnalysis);
    
    // Trigger automated workflows
    await triggerIntakeWorkflows(patient, aiAnalysis);
    
    res.json({
      success: true,
      patient_id: patient.id,
      ai_analysis: aiAnalysis,
      next_steps: aiAnalysis.recommendations,
      automation_triggered: true
    });
    
  } catch (error) {
    console.error('Intake engine error:', error);
    res.status(500).json({ error: error.message });
  }
});

// AI Analysis Functions
async function analyzePatientIntake(intake) {
  const analysis = {
    urgency_score: 0,
    specialty_needed: 'Family Medicine',
    risk_factors: [],
    insurance_verification_priority: 'normal',
    appointment_type_recommended: 'consultation',
    estimated_duration: 30,
    recommendations: [],
    confidence_score: 0.85
  };
  
  // Analyze chief complaint and symptoms
  const complaint = (intake.chief_complaint || '').toLowerCase();
  const symptoms = (intake.symptoms || []).map(s => s.toLowerCase());
  const medicalHistory = (intake.medical_history || '').toLowerCase();
  
  // Urgency Assessment
  const urgentKeywords = ['chest pain', 'severe pain', 'bleeding', 'shortness of breath', 'emergency'];
  const highPriorityKeywords = ['pain', 'infection', 'fever', 'urgent'];
  
  if (urgentKeywords.some(keyword => complaint.includes(keyword))) {
    analysis.urgency_score = 9;
    analysis.appointment_type_recommended = 'urgent_care';
    analysis.estimated_duration = 45;
    analysis.recommendations.push('URGENT: Schedule within 24 hours');
  } else if (highPriorityKeywords.some(keyword => complaint.includes(keyword))) {
    analysis.urgency_score = 6;
    analysis.recommendations.push('High Priority: Schedule within 3-5 days');
  } else {
    analysis.urgency_score = 3;
    analysis.recommendations.push('Routine: Schedule within 2 weeks');
  }
  
  // Specialty Detection
  if (complaint.includes('heart') || complaint.includes('cardiac') || complaint.includes('chest pain')) {
    analysis.specialty_needed = 'Cardiology';
    analysis.estimated_duration = 45;
  } else if (complaint.includes('skin') || complaint.includes('rash') || complaint.includes('dermatology')) {
    analysis.specialty_needed = 'Dermatology';
  } else if (complaint.includes('mental health') || complaint.includes('depression') || complaint.includes('anxiety')) {
    analysis.specialty_needed = 'Psychiatry';
    analysis.estimated_duration = 60;
  }
  
  // Risk Factor Analysis
  if (intake.age > 65) {
    analysis.risk_factors.push('Advanced age');
    analysis.insurance_verification_priority = 'high';
  }
  
  if (medicalHistory.includes('diabetes') || medicalHistory.includes('hypertension')) {
    analysis.risk_factors.push('Chronic conditions');
    analysis.recommendations.push('Requires care coordination');
  }
  
  // Insurance Priority
  if (intake.insurance_provider) {
    analysis.insurance_verification_priority = 'high';
    analysis.recommendations.push('Verify insurance benefits before appointment');
  } else {
    analysis.recommendations.push('Self-pay patient - verify payment method');
  }
  
  return analysis;
}

async function createPatientFromIntake(intake, analysis) {
  const patientData = {
    first_name: intake.first_name,
    last_name: intake.last_name,
    email: intake.email,
    phone: intake.phone?.replace(/\D/g, ''),
    dob: intake.date_of_birth,
    address: {
      street: intake.address || '',
      city: intake.city || '',
      state: intake.state || '',
      zip: intake.zip || ''
    },
    insurance_info: {
      provider: intake.insurance_provider || '',
      policy_number: intake.policy_number || '',
      group_number: intake.group_number || '',
      subscriber_name: intake.subscriber_name || ''
    },
    medical_history: intake.medical_history || '',
    current_medications: intake.current_medications || [],
    allergies: intake.allergies || [],
    chief_complaint: intake.chief_complaint || '',
    symptoms: intake.symptoms || [],
    intake_source: 'ai_intake_engine',
    ai_analysis: analysis,
    status: 'intake_completed'
  };
  
  const result = await pool.query(`
    INSERT INTO patients (
      first_name, last_name, email, phone, dob, address, insurance_info,
      medical_history, intake_data, ai_analysis, status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
    RETURNING *
  `, [
    patientData.first_name,
    patientData.last_name,
    patientData.email,
    patientData.phone,
    patientData.dob,
    JSON.stringify(patientData.address),
    JSON.stringify(patientData.insurance_info),
    patientData.medical_history,
    JSON.stringify(intake),
    JSON.stringify(analysis),
    patientData.status
  ]);
  
  return result.rows[0];
}

async function triggerIntakeWorkflows(patient, analysis) {
  const workflows = [];
  
  // Always trigger insurance verification if insurance info provided
  if (patient.insurance_info && JSON.parse(patient.insurance_info).provider) {
    workflows.push('insurance_verification');
  }
  
  // Trigger urgent scheduling for high urgency
  if (analysis.urgency_score >= 8) {
    workflows.push('urgent_appointment_scheduling');
  } else {
    workflows.push('standard_appointment_scheduling');
  }
  
  // Trigger specialist referral workflow if needed
  if (analysis.specialty_needed !== 'Family Medicine') {
    workflows.push('specialist_referral');
  }
  
  // Log workflow triggers
  await pool.query(`
    INSERT INTO workflow_runs (workflow_id, patient_id, status, trigger_data)
    VALUES ($1, $2, 'triggered', $3)
  `, ['intake_automation', patient.id, JSON.stringify({
    workflows_triggered: workflows,
    ai_analysis: analysis,
    trigger_timestamp: new Date().toISOString()
  })]);
  
  return workflows;
}

// Get intake form template
router.get('/form/template', (req, res) => {
  const template = {
    sections: [
      {
        id: 'personal_info',
        title: 'Personal Information',
        fields: [
          { id: 'first_name', type: 'text', label: 'First Name', required: true },
          { id: 'last_name', type: 'text', label: 'Last Name', required: true },
          { id: 'email', type: 'email', label: 'Email Address', required: true },
          { id: 'phone', type: 'tel', label: 'Phone Number', required: true },
          { id: 'date_of_birth', type: 'date', label: 'Date of Birth', required: true },
          { id: 'gender', type: 'select', label: 'Gender', options: ['Male', 'Female', 'Other', 'Prefer not to say'] },
          { id: 'address', type: 'text', label: 'Street Address' },
          { id: 'city', type: 'text', label: 'City' },
          { id: 'state', type: 'text', label: 'State' },
          { id: 'zip', type: 'text', label: 'ZIP Code' }
        ]
      },
      {
        id: 'insurance_info',
        title: 'Insurance Information',
        fields: [
          { id: 'insurance_provider', type: 'text', label: 'Insurance Provider' },
          { id: 'policy_number', type: 'text', label: 'Policy Number' },
          { id: 'group_number', type: 'text', label: 'Group Number' },
          { id: 'subscriber_name', type: 'text', label: 'Subscriber Name' }
        ]
      },
      {
        id: 'medical_info',
        title: 'Medical Information',
        fields: [
          { id: 'chief_complaint', type: 'textarea', label: 'What brings you in today?', required: true },
          { id: 'symptoms', type: 'multi-select', label: 'Current Symptoms', 
            options: ['Pain', 'Fever', 'Headache', 'Nausea', 'Dizziness', 'Fatigue', 'Cough', 'Shortness of breath', 'Other'] },
          { id: 'medical_history', type: 'textarea', label: 'Past Medical History' },
          { id: 'current_medications', type: 'multi-text', label: 'Current Medications' },
          { id: 'allergies', type: 'multi-text', label: 'Known Allergies' },
          { id: 'emergency_contact_name', type: 'text', label: 'Emergency Contact Name' },
          { id: 'emergency_contact_phone', type: 'tel', label: 'Emergency Contact Phone' }
        ]
      }
    ],
    ai_features: {
      smart_suggestions: true,
      auto_complete: true,
      symptom_checker: true,
      urgency_assessment: true
    }
  };
  
  res.json(template);
});

// Smart suggestions for symptoms/conditions
router.post('/form/suggestions', async (req, res) => {
  const { field, partial_input, context } = req.body;
  
  let suggestions = [];
  
  if (field === 'chief_complaint' && partial_input) {
    const input = partial_input.toLowerCase();
    const commonComplaints = [
      'Annual checkup', 'Chest pain', 'Headache', 'Back pain', 'Cold/flu symptoms',
      'Stomach pain', 'Skin rash', 'Anxiety/depression', 'Blood pressure check',
      'Medication refill', 'Physical therapy consultation', 'Diabetes management'
    ];
    
    suggestions = commonComplaints.filter(complaint => 
      complaint.toLowerCase().includes(input)
    ).slice(0, 5);
  }
  
  if (field === 'symptoms' && partial_input) {
    const input = partial_input.toLowerCase();
    const commonSymptoms = [
      'Fever', 'Headache', 'Nausea', 'Fatigue', 'Dizziness', 'Cough',
      'Shortness of breath', 'Chest pain', 'Back pain', 'Joint pain',
      'Skin changes', 'Vision changes', 'Sleep problems'
    ];
    
    suggestions = commonSymptoms.filter(symptom => 
      symptom.toLowerCase().includes(input)
    ).slice(0, 5);
  }
  
  res.json({ suggestions });
});

// Real-time intake validation
router.post('/form/validate', async (req, res) => {
  const data = req.body;
  const errors = [];
  const warnings = [];
  
  // Required field validation
  if (!data.first_name) errors.push({ field: 'first_name', message: 'First name is required' });
  if (!data.last_name) errors.push({ field: 'last_name', message: 'Last name is required' });
  if (!data.phone) errors.push({ field: 'phone', message: 'Phone number is required' });
  
  // Phone number validation
  if (data.phone && !/^\d{10}$/.test(data.phone.replace(/\D/g, ''))) {
    errors.push({ field: 'phone', message: 'Please enter a valid 10-digit phone number' });
  }
  
  // Email validation
  if (data.email && !/\S+@\S+\.\S+/.test(data.email)) {
    errors.push({ field: 'email', message: 'Please enter a valid email address' });
  }
  
  // Age validation
  if (data.date_of_birth) {
    const age = Math.floor((new Date() - new Date(data.date_of_birth)) / (365.25 * 24 * 60 * 60 * 1000));
    if (age < 0) {
      errors.push({ field: 'date_of_birth', message: 'Date of birth cannot be in the future' });
    } else if (age > 150) {
      errors.push({ field: 'date_of_birth', message: 'Please verify the date of birth' });
    }
  }
  
  // Insurance warnings
  if (data.insurance_provider && !data.policy_number) {
    warnings.push({ field: 'policy_number', message: 'Policy number recommended for insurance verification' });
  }
  
  // Chief complaint analysis for urgency
  if (data.chief_complaint) {
    const urgentKeywords = ['chest pain', 'severe pain', 'bleeding', 'shortness of breath'];
    const hasUrgentSymptoms = urgentKeywords.some(keyword => 
      data.chief_complaint.toLowerCase().includes(keyword)
    );
    
    if (hasUrgentSymptoms) {
      warnings.push({ 
        field: 'chief_complaint', 
        message: 'This may require urgent attention. Consider calling our urgent care line.',
        severity: 'high'
      });
    }
  }
  
  res.json({
    valid: errors.length === 0,
    errors,
    warnings
  });
});

module.exports = router;