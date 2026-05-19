const axios = require('axios');

class AdvancedMDAPI {
  constructor() {
    this.apiKey = process.env.ADVANCEDMD_API_KEY;
    this.apiSecret = process.env.ADVANCEDMD_API_SECRET;
    this.officeKey = process.env.ADVANCEDMD_OFFICE_KEY;
    this.appId = process.env.ADVANCEDMD_APP_ID;
    this.baseUrl = 'https://ptapi.advancedmd.com/pt-api';
    this.authToken = null;
    this.authenticatedUser = null;
  }

  // Authenticate with AdvancedMD
  async authenticate(username, password) {
    try {
      const response = await axios.post(`${this.baseUrl}/authenticate`, {
        username,
        password,
        officekey: this.officeKey
      }, {
        headers: {
          'apikey': this.apiKey,
          'Content-Type': 'application/json',
          ...(this.appId && { 'X-App-ID': this.appId })
        }
      });

      if (response.data.token) {
        this.authToken = response.data.token;
        this.authenticatedUser = response.data.patientdata;
        console.log('✅ AdvancedMD Authentication successful');
        return {
          success: true,
          token: this.authToken,
          patients: this.authenticatedUser
        };
      } else {
        throw new Error('No token received from AdvancedMD');
      }
    } catch (error) {
      console.error('❌ AdvancedMD Authentication failed:', error.response?.data || error.message);
      throw new Error(`Authentication failed: ${error.response?.data?.detail || error.message}`);
    }
  }

  // Get patient demographics
  async getPatientDemographics(patientId) {
    if (!this.authToken) {
      throw new Error('Must authenticate first');
    }

    try {
      const response = await axios.get(`${this.baseUrl}/demographics/patients/${patientId}`, {
        headers: {
          'apikey': this.apiKey,
          'Authorization': `Bearer ${this.authToken}`,
          'Content-Type': 'application/json'
        }
      });

      return response.data;
    } catch (error) {
      console.error('❌ Failed to get patient demographics:', error.response?.data || error.message);
      throw error;
    }
  }

  // Get patient allergies
  async getPatientAllergies(patientId, startDate, endDate) {
    if (!this.authToken) {
      throw new Error('Must authenticate first');
    }

    try {
      const response = await axios.get(`${this.baseUrl}/clinical/allergies`, {
        headers: {
          'apikey': this.apiKey,
          'Authorization': `Bearer ${this.authToken}`,
          'Content-Type': 'application/json'
        },
        params: {
          patientid: patientId,
          startDate,
          endDate
        }
      });

      return response.data;
    } catch (error) {
      console.error('❌ Failed to get patient allergies:', error.response?.data || error.message);
      throw error;
    }
  }

  // Get patient medications
  async getPatientMedications(patientId, startDate, endDate) {
    if (!this.authToken) {
      throw new Error('Must authenticate first');
    }

    try {
      const response = await axios.get(`${this.baseUrl}/clinical/medications`, {
        headers: {
          'apikey': this.apiKey,
          'Authorization': `Bearer ${this.authToken}`,
          'Content-Type': 'application/json'
        },
        params: {
          patientid: patientId,
          startDate,
          endDate
        }
      });

      return response.data;
    } catch (error) {
      console.error('❌ Failed to get patient medications:', error.response?.data || error.message);
      throw error;
    }
  }

  // Get patient problems/conditions
  async getPatientProblems(patientId, startDate, endDate) {
    if (!this.authToken) {
      throw new Error('Must authenticate first');
    }

    try {
      const response = await axios.get(`${this.baseUrl}/clinical/problems`, {
        headers: {
          'apikey': this.apiKey,
          'Authorization': `Bearer ${this.authToken}`,
          'Content-Type': 'application/json'
        },
        params: {
          patientid: patientId,
          startDate,
          endDate
        }
      });

      return response.data;
    } catch (error) {
      console.error('❌ Failed to get patient problems:', error.response?.data || error.message);
      throw error;
    }
  }

  // Get patient vitals
  async getPatientVitals(patientId, startDate, endDate) {
    if (!this.authToken) {
      throw new Error('Must authenticate first');
    }

    try {
      const response = await axios.get(`${this.baseUrl}/clinical/vitalsigns`, {
        headers: {
          'apikey': this.apiKey,
          'Authorization': `Bearer ${this.authToken}`,
          'Content-Type': 'application/json'
        },
        params: {
          patientid: patientId,
          startDate,
          endDate
        }
      });

      return response.data;
    } catch (error) {
      console.error('❌ Failed to get patient vitals:', error.response?.data || error.message);
      throw error;
    }
  }

  // Get patient providers/care team
  async getPatientProviders(patientId, startDate, endDate) {
    if (!this.authToken) {
      throw new Error('Must authenticate first');
    }

    try {
      const response = await axios.get(`${this.baseUrl}/clinical/providers`, {
        headers: {
          'apikey': this.apiKey,
          'Authorization': `Bearer ${this.authToken}`,
          'Content-Type': 'application/json'
        },
        params: {
          patientid: patientId,
          startDate,
          endDate
        }
      });

      return response.data;
    } catch (error) {
      console.error('❌ Failed to get patient providers:', error.response?.data || error.message);
      throw error;
    }
  }

  // Test API connection
  async testConnection(username, password) {
    try {
      console.log('🔄 Testing AdvancedMD API connection...');
      
      const authResult = await this.authenticate(username, password);
      
      if (authResult.success && authResult.patients.length > 0) {
        const testPatient = authResult.patients[0];
        console.log(`📋 Testing with patient: ${testPatient.name} (ID: ${testPatient.patientid})`);
        
        // Test demographics endpoint
        const demographics = await this.getPatientDemographics(testPatient.patientid);
        console.log('✅ Demographics API working');
        
        // Test clinical endpoints with recent date range
        const endDate = new Date().toLocaleDateString('en-US');
        const startDate = new Date(Date.now() - 30*24*60*60*1000).toLocaleDateString('en-US');
        
        try {
          const allergies = await this.getPatientAllergies(testPatient.patientid, startDate, endDate);
          console.log('✅ Allergies API working');
        } catch (err) {
          console.log('⚠️  Allergies API - no data or access issue');
        }
        
        return {
          success: true,
          message: 'AdvancedMD API connection successful',
          patientCount: authResult.patients.length,
          testPatient: {
            name: testPatient.name,
            id: testPatient.patientid
          },
          demographics: demographics[0] || {}
        };
      } else {
        throw new Error('Authentication succeeded but no patients returned');
      }
    } catch (error) {
      console.error('❌ AdvancedMD API test failed:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Import patient data to AllianceWCS
  async importPatientToAllianceWCS(patientId, pool) {
    if (!this.authToken) {
      throw new Error('Must authenticate first');
    }

    try {
      // Get patient demographics
      const demographics = await this.getPatientDemographics(patientId);
      const patient = demographics[0];
      
      if (!patient) {
        throw new Error('Patient not found');
      }

      // Get clinical data
      const endDate = new Date().toLocaleDateString('en-US');
      const startDate = new Date(Date.now() - 365*24*60*60*1000).toLocaleDateString('en-US'); // Last year
      
      const [allergies, medications, problems, vitals, providers] = await Promise.allSettled([
        this.getPatientAllergies(patientId, startDate, endDate),
        this.getPatientMedications(patientId, startDate, endDate),
        this.getPatientProblems(patientId, startDate, endDate),
        this.getPatientVitals(patientId, startDate, endDate),
        this.getPatientProviders(patientId, startDate, endDate)
      ]);

      // Parse name
      const nameParts = patient.name.split(',');
      const lastName = nameParts[0]?.trim();
      const firstParts = nameParts[1]?.trim().split(' ') || [];
      const firstName = firstParts[0] || '';

      // Create AllianceWCS patient record
      const result = await pool.query(`
        INSERT INTO patients (
          first_name, last_name, email, phone, dob, 
          address, medical_history, allergies, current_medications,
          advancedmd_patient_id, status, source
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        ON CONFLICT (advancedmd_patient_id) DO UPDATE SET
          first_name = EXCLUDED.first_name,
          last_name = EXCLUDED.last_name,
          updated_at = NOW()
        RETURNING *
      `, [
        firstName,
        lastName,
        '', // Email not in demographics
        '', // Phone not in demographics  
        patient.dob,
        JSON.stringify(patient.address || {}),
        problems.status === 'fulfilled' ? JSON.stringify(problems.value) : '[]',
        allergies.status === 'fulfilled' ? JSON.stringify(allergies.value) : '[]',
        medications.status === 'fulfilled' ? JSON.stringify(medications.value) : '[]',
        patient.id,
        'imported_from_advancedmd',
        'advancedmd_api'
      ]);

      return {
        success: true,
        patient: result.rows[0],
        imported_data: {
          allergies: allergies.status === 'fulfilled' ? allergies.value.length : 0,
          medications: medications.status === 'fulfilled' ? medications.value.length : 0,
          problems: problems.status === 'fulfilled' ? problems.value.length : 0,
          vitals: vitals.status === 'fulfilled' ? vitals.value.length : 0,
          providers: providers.status === 'fulfilled' ? providers.value.length : 0
        }
      };
    } catch (error) {
      console.error('❌ Failed to import patient:', error.message);
      throw error;
    }
  }
}

module.exports = AdvancedMDAPI;