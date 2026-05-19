import { useState, useEffect } from 'react';

export default function AIAgents() {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState({});
  const token = localStorage.getItem('token');

  const fetchAgents = () => {
    fetch('/api/agents', { headers: { Authorization: 'Bearer ' + token } })
      .then(r => r.json()).then(d => setAgents(Array.isArray(d) ? d : [])).catch(() => {});
  };

  useEffect(() => { fetchAgents(); const i = setInterval(fetchAgents, 5000); return () => clearInterval(i); }, []);

  const toggle = async (id, currentStatus) => {
    setLoading(prev => ({ ...prev, [id]: true }));
    const action = currentStatus === 'online' ? 'stop' : 'start';
    try {
      await fetch(`/api/agents/${id}/${action}`, {
        method: 'POST', headers: { Authorization: 'Bearer ' + token }
      });
      // Wait a moment for PM2 to update
      setTimeout(fetchAgents, 1500);
    } catch (e) { console.error(e); }
    setTimeout(() => setLoading(prev => ({ ...prev, [id]: false })), 2000);
  };

  const statusColor = (s) => {
    if (s === 'online') return 'bg-green-400';
    if (s === 'stopped') return 'bg-red-400';
    if (s === 'errored') return 'bg-yellow-400';
    return 'bg-gray-500';
  };

  const statusText = (s) => {
    if (s === 'online') return 'Running';
    if (s === 'stopped') return 'Stopped';
    if (s === 'errored') return 'Error';
    return 'Unknown';
  };

  const formatUptime = (ts) => {
    if (!ts) return '—';
    const mins = Math.floor((Date.now() - ts) / 60000);
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ${mins % 60}m`;
    return `${Math.floor(hrs / 24)}d ${hrs % 24}h`;
  };

  const formatMem = (bytes) => {
    if (!bytes) return '—';
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">🤖 AI Agents</h1>
        <p className="text-gray-400 mt-1">Control your AI workforce. Toggle agents on/off individually.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <div className="bg-gradient-to-br from-green-900/30 to-gray-900 border border-green-700/40 rounded-xl p-5">
          <div className="text-3xl font-bold text-green-400">{agents.filter(a => a.status === 'online').length}</div>
          <div className="text-gray-400 text-sm mt-1">Active Agents</div>
        </div>
        <div className="bg-gradient-to-br from-red-900/30 to-gray-900 border border-red-700/40 rounded-xl p-5">
          <div className="text-3xl font-bold text-red-400">{agents.filter(a => a.status !== 'online').length}</div>
          <div className="text-gray-400 text-sm mt-1">Stopped</div>
        </div>
      </div>

      <div className="space-y-4">
        {agents.map(agent => (
          <div key={agent.id} className={`bg-gray-900 border rounded-xl p-6 transition-all ${agent.status === 'online' ? 'border-green-700/60' : 'border-gray-700'}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4 flex-1">
                <div className={`w-3 h-3 rounded-full ${statusColor(agent.status)} ${agent.status === 'online' ? 'animate-pulse' : ''}`}></div>
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="text-white font-semibold text-lg">{agent.name}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${agent.status === 'online' ? 'bg-green-900 text-green-400' : 'bg-gray-800 text-gray-400'}`}>
                      {statusText(agent.status)}
                    </span>
                  </div>
                  <p className="text-gray-400 text-sm mt-1">{agent.description}</p>
                  {agent.status === 'online' && (
                    <div className="flex gap-6 mt-2 text-xs text-gray-500">
                      <span>⏱ Uptime: {formatUptime(agent.uptime)}</span>
                      <span>💾 Memory: {formatMem(agent.memory)}</span>
                      <span>🔄 Restarts: {agent.restarts}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Toggle Switch */}
              <button
                onClick={() => toggle(agent.id, agent.status)}
                disabled={loading[agent.id]}
                className={`relative w-16 h-8 rounded-full transition-colors duration-300 focus:outline-none ${
                  loading[agent.id] ? 'opacity-50 cursor-wait' :
                  agent.status === 'online' ? 'bg-green-600 hover:bg-green-700' : 'bg-gray-700 hover:bg-gray-600'
                }`}
              >
                <span className={`absolute top-1 w-6 h-6 bg-white rounded-full shadow transition-transform duration-300 ${
                  agent.status === 'online' ? 'translate-x-9' : 'translate-x-1'
                }`}></span>
              </button>
            </div>
          </div>
        ))}

        {agents.length === 0 && (
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-12 text-center">
            <p className="text-gray-500">Loading agents...</p>
          </div>
        )}
      </div>

      <div className="mt-8 bg-gray-900/50 border border-gray-800 rounded-xl p-5">
        <h3 className="text-white font-medium mb-2">⚠️ Safety Notice</h3>
        <p className="text-gray-400 text-sm">Agents are paused by default. Enable them one at a time and monitor their behavior. Each agent will log its actions to the Oversight page. The human overseer maintains full control.</p>
      </div>
    </div>
  );
}
