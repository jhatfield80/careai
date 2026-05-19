import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

const AdvancedMDIntegration = () => {
  const { apiFetch } = useAuth();
  const [apiStatus, setApiStatus] = useState(null);
  const [connectionTest, setConnectionTest] = useState(null);
  const [credentials, setCredentials] = useState({
    username: '',
    password: ''
  });
  const [loading, setLoading] = useState({
    status: false,
    test: false,
    import: false,
    sync: false
  });
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patientData, setPatientData] = useState(null);

  useEffect(() => {
    loadApiStatus();
  }, []);

  const loadApiStatus = async () => {
    setLoading(prev => ({ ...prev, status: true }));
    try {
      const status = await apiFetch('/advancedmd/status');
      setApiStatus(status);
    } catch (error) {
      console.error('Error loading API status:', error);
    } finally {
      setLoading(prev => ({ ...prev, status: false }));
    }
  };

  const testConnection = async () => {
    setLoading(prev => ({ ...prev, test: true }));
    setConnectionTest(null);
    
    try {
      const result = await apiFetch('/advancedmd/test-connection', {
        method: 'POST',
        body: JSON.stringify(credentials)
      });
      
      setConnectionTest(result);
      
      if (result.success) {
        // Authenticate and get patient list
        const authResult = await apiFetch('/advancedmd/authenticate', {
          method: 'POST',
          body: JSON.stringify(credentials)
        });
        
        if (authResult.patients) {
          setPatients(authResult.patients);
        }
      }
    } catch (error) {
      setConnectionTest({
        success: false,
        error: error.message
      });
    } finally {
      setLoading(prev => ({ ...prev, test: false }));
    }
  };

  const loadPatientData = async (patientId) => {
    setLoading(prev => ({ ...prev, import: true }));
    setPatientData(null);
    
    try {
      // Get demographics
      const demographics = await apiFetch(`/advancedmd/patient/${patientId}/demographics?${new URLSearchParams(credentials)}`);
      
      // Get clinical data
      const clinical = await apiFetch(`/advancedmd/patient/${patientId}/clinical?${new URLSearchParams(credentials)}`);
      
      setPatientData({
        demographics: demographics[0] || {},
        clinical: clinical.data || {}
      });
      
      setSelectedPatient(patientId);
    } catch (error) {
      console.error('Error loading patient data:', error);
      setPatientData({ error: error.message });
    } finally {
      setLoading(prev => ({ ...prev, import: false }));
    }
  };

  const importPatient = async (patientId) => {
    setLoading(prev => ({ ...prev, import: true }));
    
    try {
      const result = await apiFetch(`/advancedmd/import-patient/${patientId}`, {
        method: 'POST',
        body: JSON.stringify(credentials)
      });
      
      alert(`Patient imported successfully! CareAI Patient ID: ${result.patient.id}`);
    } catch (error) {
      alert(`Import failed: ${error.message}`);
    } finally {
      setLoading(prev => ({ ...prev, import: false }));
    }
  };

  const syncAllPatients = async () => {
    if (!confirm(`This will import ALL ${patients.length} patients from AdvancedMD. Continue?`)) {
      return;
    }
    
    setLoading(prev => ({ ...prev, sync: true }));
    
    try {
      const result = await apiFetch('/advancedmd/sync-all-patients', {
        method: 'POST',
        body: JSON.stringify(credentials)
      });
      
      alert(`Sync completed!\nTotal: ${result.summary.total}\nSuccessful: ${result.summary.successful}\nErrors: ${result.summary.errors}`);
    } catch (error) {
      alert(`Sync failed: ${error.message}`);
    } finally {
      setLoading(prev => ({ ...prev, sync: false }));
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">AdvancedMD Integration</h1>
        <p className="text-gray-600">Connect and sync patient data from AdvancedMD EHR</p>
      </div>

      {/* API Status */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">API Configuration</h2>
        
        {loading.status ? (
          <div className="animate-pulse">Loading status...</div>
        ) : apiStatus ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-medium">Status:</span>
              <span className="text-green-600">✅ Ready</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-medium">API Key:</span>
              <span className={apiStatus.configuration.apiKey === 'Configured' ? 'text-green-600' : 'text-red-600'}>
                {apiStatus.configuration.apiKey}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-medium">Office Key:</span>
              <span className="text-gray-600">{apiStatus.configuration.officeKey}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-medium">App ID:</span>
              <span className={apiStatus.configuration.appId !== 'Missing' ? 'text-green-600' : 'text-red-600'}>
                {apiStatus.configuration.appId !== 'Missing' ? 'Configured' : 'Missing'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-medium">Base URL:</span>
              <span className="text-blue-600 text-sm">{apiStatus.configuration.baseUrl}</span>
            </div>
          </div>
        ) : (
          <div className="text-red-600">Failed to load API status</div>
        )}
      </div>

      {/* Connection Test */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Connection Test</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Username (Email)
            </label>
            <input
              type="email"
              value={credentials.username}
              onChange={(e) => setCredentials(prev => ({ ...prev, username: e.target.value }))}
              placeholder="user@advancedmd.com"
              className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-purple-500 focus:border-purple-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Password
            </label>
            <input
              type="password"
              value={credentials.password}
              onChange={(e) => setCredentials(prev => ({ ...prev, password: e.target.value }))}
              placeholder="Password"
              className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-purple-500 focus:border-purple-500"
            />
          </div>
        </div>

        <button
          onClick={testConnection}
          disabled={loading.test || !credentials.username || !credentials.password}
          className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading.test ? 'Testing...' : 'Test Connection'}
        </button>

        {connectionTest && (
          <div className={`mt-4 p-4 rounded ${connectionTest.success ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
            {connectionTest.success ? (
              <div>
                <div className="text-green-800 font-medium">✅ Connection Successful!</div>
                <div className="text-sm text-green-600 mt-2">
                  <p>Patients accessible: {connectionTest.patientCount}</p>
                  <p>Test patient: {connectionTest.testPatient?.name} (ID: {connectionTest.testPatient?.id})</p>
                </div>
              </div>
            ) : (
              <div>
                <div className="text-red-800 font-medium">❌ Connection Failed</div>
                <div className="text-sm text-red-600 mt-1">{connectionTest.error}</div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Patient List */}
      {patients.length > 0 && (
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Available Patients ({patients.length})</h2>
            <button
              onClick={syncAllPatients}
              disabled={loading.sync}
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
            >
              {loading.sync ? 'Syncing...' : 'Import All Patients'}
            </button>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Patient ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">DOB</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {patients.slice(0, 10).map((patient) => (
                  <tr key={patient.patientid}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {patient.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {patient.patientid}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {patient.dateofbirth ? new Date(patient.dateofbirth).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                      <button
                        onClick={() => loadPatientData(patient.patientid)}
                        disabled={loading.import}
                        className="text-blue-600 hover:text-blue-800 disabled:opacity-50"
                      >
                        View Details
                      </button>
                      <button
                        onClick={() => importPatient(patient.patientid)}
                        disabled={loading.import}
                        className="text-green-600 hover:text-green-800 disabled:opacity-50"
                      >
                        Import
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            {patients.length > 10 && (
              <p className="text-center text-gray-500 mt-4">
                Showing first 10 patients. Use "Import All Patients" to sync all {patients.length} records.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Patient Details */}
      {patientData && selectedPatient && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">Patient Details - ID: {selectedPatient}</h2>
          
          {patientData.error ? (
            <div className="text-red-600">Error: {patientData.error}</div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Demographics */}
              <div>
                <h3 className="text-lg font-medium mb-3">Demographics</h3>
                <div className="space-y-2 text-sm">
                  <p><strong>Name:</strong> {patientData.demographics.name}</p>
                  <p><strong>DOB:</strong> {patientData.demographics.dob}</p>
                  <p><strong>Gender:</strong> {patientData.demographics.sex}</p>
                  <p><strong>Language:</strong> {patientData.demographics.language}</p>
                  {patientData.demographics.address && (
                    <div>
                      <strong>Address:</strong>
                      <div className="ml-4">
                        <p>{patientData.demographics.address.address1}</p>
                        {patientData.demographics.address.address2 && <p>{patientData.demographics.address.address2}</p>}
                        <p>{patientData.demographics.address.city}, {patientData.demographics.address.state} {patientData.demographics.address.zip}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Clinical Data */}
              <div>
                <h3 className="text-lg font-medium mb-3">Clinical Data</h3>
                <div className="space-y-3 text-sm">
                  <div>
                    <strong>Allergies:</strong> {Array.isArray(patientData.clinical.allergies) ? patientData.clinical.allergies.length : 'No data'}
                  </div>
                  <div>
                    <strong>Medications:</strong> {Array.isArray(patientData.clinical.medications) ? patientData.clinical.medications.length : 'No data'}
                  </div>
                  <div>
                    <strong>Problems:</strong> {Array.isArray(patientData.clinical.problems) ? patientData.clinical.problems.length : 'No data'}
                  </div>
                  <div>
                    <strong>Vitals:</strong> {Array.isArray(patientData.clinical.vitals) ? patientData.clinical.vitals.length : 'No data'}
                  </div>
                  <div>
                    <strong>Providers:</strong> {Array.isArray(patientData.clinical.providers) ? patientData.clinical.providers.length : 'No data'}
                  </div>
                </div>

                <button
                  onClick={() => importPatient(selectedPatient)}
                  disabled={loading.import}
                  className="mt-4 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
                >
                  {loading.import ? 'Importing...' : 'Import This Patient'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdvancedMDIntegration;