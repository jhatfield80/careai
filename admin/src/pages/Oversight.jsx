import { useState, useEffect } from 'react';

const SEVERITY_COLORS = {
  critical: { bg: 'from-red-900/40 to-red-950', border: 'border-red-600', badge: 'bg-red-600 text-white', text: 'text-red-400' },
  high: { bg: 'from-orange-900/30 to-orange-950', border: 'border-orange-600', badge: 'bg-orange-600 text-white', text: 'text-orange-400' },
  medium: { bg: 'from-yellow-900/30 to-yellow-950', border: 'border-yellow-600', badge: 'bg-yellow-700 text-white', text: 'text-yellow-400' },
  low: { bg: 'from-blue-900/30 to-blue-950', border: 'border-purple-600', badge: 'bg-purple-700 text-white', text: 'text-purple-400' }
};

export default function Oversight() {
  const [actions, setActions] = useState([]);
  const [queue, setQueue] = useState([]);
  const [escalations, setEscalations] = useState([]);
  const [escStats, setEscStats] = useState(null);
  const [faxQueue, setFaxQueue] = useState([]);
  const [callQueue, setCallQueue] = useState([]);
  const token = localStorage.getItem('token');
  const headers = { Authorization: 'Bearer ' + token };

  const fetchAll = () => {
    fetch('/api/logs?limit=50', { headers }).then(r => r.json()).then(d => setActions(Array.isArray(d) ? d : [])).catch(() => {});
    fetch('/api/referrals', { headers }).then(r => r.json()).then(d => {
      const items = (Array.isArray(d) ? d : []).filter(r => r.missing_fields && JSON.parse(r.missing_fields || '[]').length > 0);
      setQueue(items);
    }).catch(() => {});
    fetch('/api/escalations?status=open', { headers }).then(r => r.json()).then(d => setEscalations(Array.isArray(d) ? d : [])).catch(() => {});
    fetch('/api/escalations/stats', { headers }).then(r => r.json()).then(d => setEscStats(d)).catch(() => {});
    fetch('/api/fax-queue', { headers }).then(r => r.json()).then(d => setFaxQueue(Array.isArray(d) ? d : [])).catch(() => {});
    fetch('/api/call-queue', { headers }).then(r => r.json()).then(d => setCallQueue(Array.isArray(d) ? d : [])).catch(() => {});
  };

  useEffect(fetchAll, []);

  const resolveEscalation = async (id) => {
    await fetch(`/api/escalations/${id}`, { method: 'PUT', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'resolved' }) });
    fetchAll();
  };

  const assignEscalation = async (id) => {
    const name = prompt('Assign to (name):');
    if (!name) return;
    await fetch(`/api/escalations/${id}`, { method: 'PUT', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ assigned_to: name }) });
    fetchAll();
  };

  const openEscCount = escalations.length;
  const criticalCount = escalations.filter(e => e.severity === 'critical').length;
  const highCount = escalations.filter(e => e.severity === 'high').length;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-white mb-2">👁️ Human Oversight</h1>
      <p className="text-gray-400 mb-6">Review AI decisions, approve flagged items, monitor escalations, and agent activity.</p>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <div className="bg-gradient-to-br from-red-900/30 to-gray-900 border border-red-700/50 rounded-xl p-5">
          <div className="text-3xl font-bold text-red-400">{openEscCount}</div>
          <div className="text-gray-400 text-sm mt-1">Open Escalations</div>
          {criticalCount > 0 && <div className="text-red-500 text-xs mt-1">⚠️ {criticalCount} critical</div>}
        </div>
        <div className="bg-gradient-to-br from-yellow-900/30 to-gray-900 border border-yellow-700/50 rounded-xl p-5">
          <div className="text-3xl font-bold text-yellow-400">{queue.length}</div>
          <div className="text-gray-400 text-sm mt-1">Items Needing Review</div>
        </div>
        <div className="bg-gradient-to-br from-green-900/30 to-gray-900 border border-green-700/50 rounded-xl p-5">
          <div className="text-3xl font-bold text-green-400">{actions.length}</div>
          <div className="text-gray-400 text-sm mt-1">Recent AI Actions</div>
        </div>
        <div className="bg-gradient-to-br from-purple-900/30 to-gray-900 border border-purple-700/50 rounded-xl p-5">
          <div className="text-3xl font-bold text-purple-400">{faxQueue.length}</div>
          <div className="text-gray-400 text-sm mt-1">Faxes in Queue</div>
        </div>
        <div className="bg-gradient-to-br from-blue-900/30 to-gray-900 border border-blue-700/50 rounded-xl p-5">
          <div className="text-3xl font-bold text-purple-400">{callQueue.length}</div>
          <div className="text-gray-400 text-sm mt-1">Calls in Queue</div>
        </div>
      </div>

      {/* Escalations Section */}
      <div className="mb-8">
        <h2 className="text-lg font-semibold text-white mb-3">🚨 Open Escalations</h2>
        <div className="bg-gray-900 border border-gray-700 rounded-xl overflow-hidden">
          {escalations.length === 0 ? (
            <div className="p-8 text-center text-gray-500">✅ No open escalations</div>
          ) : escalations.map(esc => {
            const colors = SEVERITY_COLORS[esc.severity] || SEVERITY_COLORS.low;
            return (
              <div key={esc.id} className={`p-4 border-b border-gray-800 bg-gradient-to-r ${colors.bg}`}>
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${colors.badge}`}>{esc.severity.toUpperCase()}</span>
                      <span className="text-gray-400 text-xs">Agent: {esc.agent_name}</span>
                      {esc.assigned_to && <span className="text-purple-400 text-xs">→ {esc.assigned_to}</span>}
                    </div>
                    <p className="text-white text-sm">{esc.reason}</p>
                    <div className="flex gap-4 mt-1 text-xs text-gray-500">
                      {esc.first_name && <span>Patient: {esc.first_name} {esc.last_name}</span>}
                      {esc.referral_id && <span>Referral #{esc.referral_id}</span>}
                      <span>{new Date(esc.created_at).toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="flex gap-2 ml-4">
                    <button onClick={() => assignEscalation(esc.id)} className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white text-xs rounded">Assign</button>
                    <button onClick={() => resolveEscalation(esc.id)} className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white text-xs rounded">Resolve</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Approval Queue */}
        <div>
          <h2 className="text-lg font-semibold text-white mb-3">⚠️ Approval Queue</h2>
          <div className="bg-gray-900 border border-gray-700 rounded-xl overflow-hidden">
            {queue.length === 0 ? (
              <div className="p-8 text-center text-gray-500">No items pending review</div>
            ) : queue.map(item => (
              <div key={item.id} className="p-4 border-b border-gray-800 hover:bg-gray-800/50">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-white font-medium">Referral #{item.id}</span>
                    <span className="ml-2 text-xs bg-yellow-900 text-yellow-400 px-2 py-0.5 rounded-full">Missing Data</span>
                    <p className="text-gray-400 text-sm mt-1">Status: {item.status?.replace(/_/g, ' ')}</p>
                    <p className="text-gray-500 text-xs mt-1">Missing: {item.missing_fields}</p>
                  </div>
                  <div className="flex gap-2">
                    <button className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white text-xs rounded">Approve</button>
                    <button className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 text-xs rounded">Review</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent AI Actions */}
        <div>
          <h2 className="text-lg font-semibold text-white mb-3">📋 Recent AI Actions</h2>
          <div className="bg-gray-900 border border-gray-700 rounded-xl overflow-hidden max-h-96 overflow-y-auto">
            {actions.length === 0 ? (
              <div className="p-8 text-center text-gray-500">No recent actions</div>
            ) : actions.slice(0, 20).map((a, i) => (
              <div key={i} className="p-3 border-b border-gray-800 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-300">{a.action || a.message || JSON.stringify(a).substring(0, 80)}</span>
                  <span className="text-gray-600 text-xs">{a.created_at ? new Date(a.created_at).toLocaleString() : ''}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Fax & Call Queue Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <h2 className="text-lg font-semibold text-white mb-3">📠 Fax Queue</h2>
          <div className="bg-gray-900 border border-gray-700 rounded-xl overflow-hidden max-h-64 overflow-y-auto">
            {faxQueue.length === 0 ? (
              <div className="p-6 text-center text-gray-500">No faxes in queue</div>
            ) : faxQueue.slice(0, 10).map(f => (
              <div key={f.id} className="p-3 border-b border-gray-800 text-sm">
                <div className="flex justify-between items-center">
                  <div>
                    <span className="text-white">#{f.id} {f.document_type}</span>
                    <span className="text-gray-500 ml-2">→ {f.recipient_fax || 'N/A'}</span>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${f.status === 'sent' ? 'bg-green-900 text-green-400' : f.status === 'queued' ? 'bg-yellow-900 text-yellow-400' : 'bg-gray-800 text-gray-400'}`}>{f.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-white mb-3">📞 Call Queue</h2>
          <div className="bg-gray-900 border border-gray-700 rounded-xl overflow-hidden max-h-64 overflow-y-auto">
            {callQueue.length === 0 ? (
              <div className="p-6 text-center text-gray-500">No calls in queue</div>
            ) : callQueue.slice(0, 10).map(c => (
              <div key={c.id} className="p-3 border-b border-gray-800 text-sm">
                <div className="flex justify-between items-center">
                  <div>
                    <span className="text-white">#{c.id} {c.call_type}</span>
                    <span className="text-gray-500 ml-2">→ {c.phone_number || 'N/A'}</span>
                    <span className="text-gray-600 ml-2 text-xs">({c.attempts}/{c.max_attempts})</span>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${c.status === 'completed' ? 'bg-green-900 text-green-400' : c.status === 'queued' ? 'bg-yellow-900 text-yellow-400' : 'bg-gray-800 text-gray-400'}`}>{c.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
