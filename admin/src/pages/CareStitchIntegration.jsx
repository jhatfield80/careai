import { useState, useEffect } from 'react';

export default function CareStitchIntegration() {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);
  const [syncResult, setSyncResult] = useState(null);
  const [error, setError] = useState('');
  const token = localStorage.getItem('token');

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/carestitch/dashboard', {
        headers: { Authorization: 'Bearer ' + token }
      });
      
      if (response.ok) {
        const data = await response.json();
        setDashboardData(data);
      } else {
        const error = await response.json();
        setError(error.error || 'Failed to load dashboard');
      }
    } catch (err) {
      setError('Network error loading dashboard');
    } finally {
      setLoading(false);
    }
  };

  const testConnection = async () => {
    setTestingConnection(true);
    try {
      const response = await fetch('/api/carestitch/test-connection', {
        headers: { Authorization: 'Bearer ' + token }
      });
      
      if (response.ok) {
        setError('');
        alert('✅ CareStitch connection successful!');
      } else {
        const error = await response.json();
        setError(error.error || 'Connection test failed');
      }
    } catch (err) {
      setError('Connection test failed');
    } finally {
      setTestingConnection(false);
    }
  };

  const syncPatients = async () => {
    setSyncing(true);
    setSyncResult(null);
    try {
      const response = await fetch('/api/carestitch/sync-patients', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token }
      });
      
      if (response.ok) {
        const result = await response.json();
        setSyncResult(result);
        // Refresh dashboard after sync
        setTimeout(() => {
          loadDashboard();
        }, 2000);
      } else {
        const error = await response.json();
        setError(error.error || 'Patient sync failed');
      }
    } catch (err) {
      setError('Patient sync failed');
    } finally {
      setSyncing(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-700 rounded w-64 mb-4"></div>
          <div className="h-4 bg-gray-700 rounded w-48 mb-8"></div>
          <div className="grid grid-cols-3 gap-4 mb-6">
            {[1,2,3].map(i => (
              <div key={i} className="bg-gray-800 rounded-xl p-4">
                <div className="h-4 bg-gray-700 rounded mb-2"></div>
                <div className="h-8 bg-gray-700 rounded"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const { connection_status, statistics, recent_cases } = dashboardData || {};
  const isConnected = connection_status?.connected;

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
          <span className="text-3xl">🏥</span>
          CareStitch EHR
        </h1>
        <p className="text-gray-400 mt-1">Primary EHR system for patient management, scheduling & care coordination</p>
      </div>

      {error && (
        <div className="mb-6 bg-red-900 border border-red-600 text-red-300 px-4 py-3 rounded-lg">
          ❌ {error}
        </div>
      )}

      {syncResult && (
        <div className="mb-6 bg-green-900 border border-green-600 text-green-300 px-4 py-3 rounded-lg">
          ✅ Patient sync completed: {syncResult.synced}/{syncResult.total} patients synced
          {syncResult.errors > 0 && ` (${syncResult.errors} errors)`}
        </div>
      )}

      {/* Connection Status */}
      <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-white">Connection Status</h2>
          <div className={`px-3 py-1 rounded-full text-sm font-medium ${
            isConnected ? 'bg-green-900 text-green-400' : 'bg-red-900 text-red-400'
          }`}>
            {isConnected ? '✓ Connected' : '✗ Not Connected'}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <p className="text-gray-400 text-sm">Connected At</p>
            <p className="text-white">{connection_status?.connected_at ? new Date(connection_status.connected_at).toLocaleString() : 'Never'}</p>
          </div>
          <div>
            <p className="text-gray-400 text-sm">Last Sync</p>
            <p className="text-white">{connection_status?.last_sync ? new Date(connection_status.last_sync).toLocaleString() : 'Never'}</p>
          </div>
          <div>
            <p className="text-gray-400 text-sm">Status</p>
            <p className="text-white">{isConnected ? 'Active' : 'Inactive'}</p>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={testConnection}
            disabled={testingConnection || !isConnected}
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded text-sm font-medium disabled:opacity-50"
          >
            {testingConnection ? 'Testing...' : 'Test Connection'}
          </button>
          
          {!isConnected && (
            <div className="text-gray-400 text-sm flex items-center">
              Please connect CareStitch via OAuth in the <a href="/integrations" className="text-purple-400 hover:underline">Integrations</a> page
            </div>
          )}
        </div>
      </div>

      {/* Statistics */}
      {isConnected && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Total Patients</p>
                <p className="text-2xl font-bold text-white">{statistics?.total_patients || 0}</p>
                <p className="text-xs text-gray-500">in CareAI</p>
              </div>
              <span className="text-3xl">👥</span>
            </div>
          </div>

          <div className="bg-gray-800 border border-gray-700 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Synced to EHR</p>
                <p className="text-2xl font-bold text-white">{statistics?.synced_patients || 0}</p>
                <p className="text-xs text-green-400">{statistics?.sync_percentage || 0}% synced</p>
              </div>
              <span className="text-3xl">🔄</span>
            </div>
          </div>

          <div className="bg-gray-800 border border-gray-700 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Active Cases</p>
                <p className="text-2xl font-bold text-white">{statistics?.active_cases || 0}</p>
                <p className="text-xs text-purple-400">in progress</p>
              </div>
              <span className="text-3xl">📋</span>
            </div>
          </div>

          <div className="bg-gray-800 border border-gray-700 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Completed</p>
                <p className="text-2xl font-bold text-white">{statistics?.completed_cases || 0}</p>
                <p className="text-xs text-green-400">cases closed</p>
              </div>
              <span className="text-3xl">✅</span>
            </div>
          </div>
        </div>
      )}

      {/* EHR Management Actions */}
      {isConnected && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-6">
            <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
              <span>👥</span> Patient Management
            </h2>
            <div className="space-y-3">
              <button
                onClick={syncPatients}
                disabled={syncing}
                className="w-full bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded text-sm font-medium disabled:opacity-50"
              >
                {syncing ? 'Syncing...' : 'Sync New Patients'}
              </button>
              
              <button
                onClick={() => {
                  if (confirm('This will sync all patient records, charts, and medical history. Continue?')) {
                    fetch('/api/carestitch/sync-all-records', {
                      method: 'POST',
                      headers: { Authorization: 'Bearer ' + token }
                    }).then(() => {
                      alert('Full sync started. This may take a few minutes.');
                      loadDashboard();
                    });
                  }
                }}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded text-sm font-medium"
              >
                📊 Full EHR Sync
              </button>

              <button
                onClick={() => window.open('/api/carestitch/visits/status', '_blank')}
                className="w-full bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded text-sm font-medium"
              >
                🔄 Refresh Case Status
              </button>
            </div>
          </div>

          <div className="bg-gray-800 border border-gray-700 rounded-xl p-6">
            <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
              <span>📋</span> Clinical Tools
            </h2>
            <div className="space-y-3">
              <button
                onClick={() => alert('Chart creation wizard coming soon!')}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded text-sm font-medium"
              >
                📝 Create Patient Chart
              </button>

              <button
                onClick={() => alert('Encounter documentation coming soon!')}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded text-sm font-medium"
              >
                🩺 Document Encounter
              </button>

              <button
                onClick={() => alert('Care plan management coming soon!')}
                className="w-full bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded text-sm font-medium"
              >
                📋 Care Plans
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Recent Cases */}
      {isConnected && recent_cases && recent_cases.length > 0 && (
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-6">
          <h2 className="text-xl font-semibold text-white mb-4">Recent Cases</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-600">
                  <th className="text-left py-2 px-3 text-gray-400">Patient</th>
                  <th className="text-left py-2 px-3 text-gray-400">Service</th>
                  <th className="text-left py-2 px-3 text-gray-400">Status</th>
                  <th className="text-left py-2 px-3 text-gray-400">Created</th>
                  <th className="text-left py-2 px-3 text-gray-400">CareStitch ID</th>
                </tr>
              </thead>
              <tbody>
                {recent_cases.map((case_) => (
                  <tr key={case_.id} className="border-b border-gray-700">
                    <td className="py-2 px-3 text-white">
                      {case_.first_name} {case_.last_name}
                    </td>
                    <td className="py-2 px-3 text-gray-300">
                      {case_.requested_service || 'Home Healthcare'}
                    </td>
                    <td className="py-2 px-3">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        case_.status === 'completed' ? 'bg-green-900 text-green-400' :
                        case_.status === 'assigned' ? 'bg-purple-900 text-purple-400' :
                        case_.status === 'cancelled' ? 'bg-red-900 text-red-400' :
                        'bg-yellow-900 text-yellow-400'
                      }`}>
                        {case_.status}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-gray-300">
                      {new Date(case_.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-2 px-3 text-gray-400 font-mono text-xs">
                      {case_.carestitch_case_id}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* No Connection State */}
      {!isConnected && (
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-8 text-center">
          <div className="text-6xl mb-4">🔗</div>
          <h3 className="text-xl font-semibold text-white mb-2">Connect to CareStitch</h3>
          <p className="text-gray-400 mb-6">
            Connect your CareStitch account to enable automated case management and clinician scheduling.
          </p>
          <a
            href="/integrations"
            className="inline-block bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg font-medium"
          >
            Go to Integrations
          </a>
        </div>
      )}
    </div>
  );
}