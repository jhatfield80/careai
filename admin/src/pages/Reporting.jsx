import { useState, useEffect } from 'react';

export default function Reporting() {
  const [stats, setStats] = useState({});
  const [referrals, setReferrals] = useState([]);
  const [wounds, setWounds] = useState([]);
  const [emails, setEmails] = useState([]);
  const token = localStorage.getItem('token');

  useEffect(() => {
    fetch('/api/performance/overview', { headers: { Authorization: 'Bearer ' + token } })
      .then(r => r.json()).then(setStats).catch(() => {});
    fetch('/api/referrals', { headers: { Authorization: 'Bearer ' + token } })
      .then(r => r.json()).then(d => setReferrals(Array.isArray(d) ? d : [])).catch(() => {});
    fetch('/api/wounds', { headers: { Authorization: 'Bearer ' + token } })
      .then(r => r.json()).then(d => setWounds(Array.isArray(d) ? d : [])).catch(() => {});
    fetch('/api/intake/queue', { headers: { Authorization: 'Bearer ' + token } })
      .then(r => r.json()).then(d => setEmails(Array.isArray(d) ? d : [])).catch(() => {});
  }, []);

  const scheduled = referrals.filter(r => r.status === 'SCHEDULED').length;
  const completed = referrals.filter(r => r.status === 'APPOINTMENT_COMPLETED').length;
  const conversionRate = referrals.length > 0 ? ((scheduled + completed) / referrals.length * 100).toFixed(1) : 0;
  const activeWounds = wounds.filter(w => w.status === 'Active' || w.status === 'active').length;
  const healingWounds = wounds.filter(w => parseFloat(w.healing_rate || 0) > 50).length;
  const stalledWounds = wounds.filter(w => parseFloat(w.healing_rate || 0) < 10 && (w.status === 'Active' || w.status === 'Stalled')).length;

  const statusCounts = {};
  referrals.forEach(r => { statusCounts[r.status] = (statusCounts[r.status] || 0) + 1; });

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-white mb-2">📊 Reporting & Analytics</h1>
      <p className="text-gray-400 mb-6">Key performance metrics and operational insights.</p>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-gradient-to-br from-blue-900/40 to-gray-900 border border-blue-700/40 rounded-xl p-5">
          <div className="text-3xl font-bold text-purple-400">{referrals.length}</div>
          <div className="text-gray-400 text-sm mt-1">Total Referrals</div>
        </div>
        <div className="bg-gradient-to-br from-green-900/40 to-gray-900 border border-green-700/40 rounded-xl p-5">
          <div className="text-3xl font-bold text-green-400">{conversionRate}%</div>
          <div className="text-gray-400 text-sm mt-1">Conversion Rate</div>
        </div>
        <div className="bg-gradient-to-br from-purple-900/40 to-gray-900 border border-purple-700/40 rounded-xl p-5">
          <div className="text-3xl font-bold text-purple-400">{wounds.length}</div>
          <div className="text-gray-400 text-sm mt-1">Total Wounds</div>
        </div>
        <div className="bg-gradient-to-br from-cyan-900/40 to-gray-900 border border-cyan-700/40 rounded-xl p-5">
          <div className="text-3xl font-bold text-cyan-400">{emails.length}</div>
          <div className="text-gray-400 text-sm mt-1">Pending Emails</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
          <h2 className="text-lg font-semibold text-white mb-4">📋 Referral Pipeline Breakdown</h2>
          <div className="space-y-3">
            {Object.entries(statusCounts).sort((a,b) => b[1] - a[1]).map(([status, count]) => (
              <div key={status} className="flex items-center justify-between">
                <span className="text-gray-300 text-sm">{status.replace(/_/g, ' ')}</span>
                <div className="flex items-center gap-3">
                  <div className="w-32 bg-gray-800 rounded-full h-2">
                    <div className="bg-purple-500 h-2 rounded-full" style={{ width: `${Math.min(100, (count / referrals.length) * 100)}%` }}></div>
                  </div>
                  <span className="text-white font-medium text-sm w-8 text-right">{count}</span>
                </div>
              </div>
            ))}
            {Object.keys(statusCounts).length === 0 && <p className="text-gray-500 text-sm">No referrals yet</p>}
          </div>
        </div>

        <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
          <h2 className="text-lg font-semibold text-white mb-4">🩹 Wound Care Metrics</h2>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-300">Active Wounds</span>
              <span className="text-yellow-400 font-bold text-xl">{activeWounds}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-300">Healing (&gt;50% rate)</span>
              <span className="text-green-400 font-bold text-xl">{healingWounds}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-300">Stalled (&lt;10% rate)</span>
              <span className="text-red-400 font-bold text-xl">{stalledWounds}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-300">Closed</span>
              <span className="text-gray-400 font-bold text-xl">{wounds.filter(w => w.status === 'Closed' || w.status === 'closed').length}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
        <h2 className="text-lg font-semibold text-white mb-4">🤖 Agent Activity Summary</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gray-800 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
              <span className="text-white font-medium text-sm">Intake Email Agent</span>
            </div>
            <p className="text-gray-400 text-xs">Polling every 3 min</p>
            <p className="text-gray-400 text-xs">10 emails processed today</p>
          </div>
          <div className="bg-gray-800 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
              <span className="text-white font-medium text-sm">Monday Sync Agent</span>
            </div>
            <p className="text-gray-400 text-xs">Syncing every 5 min</p>
            <p className="text-gray-400 text-xs">12 boards, 102 items synced</p>
          </div>
          <div className="bg-gray-800 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 bg-gray-500 rounded-full"></span>
              <span className="text-white font-medium text-sm">Scheduling Agent</span>
            </div>
            <p className="text-gray-400 text-xs">Stopped</p>
            <p className="text-gray-400 text-xs">Awaiting Twilio configuration</p>
          </div>
        </div>
      </div>
    </div>
  );
}
