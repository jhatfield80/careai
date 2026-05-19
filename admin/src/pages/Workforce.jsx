import { useState, useEffect } from 'react';

const STATUS_CONFIG = {
  'fully-automated': { label: 'Fully Automated', color: 'green', icon: '🟢', bg: 'from-green-900/40 to-gray-900', border: 'border-green-600/50' },
  'ai-assisted': { label: 'AI-Assisted', color: 'yellow', icon: '🟡', bg: 'from-yellow-900/30 to-gray-900', border: 'border-yellow-600/40' },
  'pending-setup': { label: 'Pending Setup', color: 'orange', icon: '🟠', bg: 'from-orange-900/30 to-gray-900', border: 'border-orange-600/40' },
  'ready-to-deploy': { label: 'Ready to Deploy', color: 'blue', icon: '🔵', bg: 'from-blue-900/30 to-gray-900', border: 'border-purple-600/40' },
  'human-only': { label: 'Human Only', color: 'red', icon: '🔴', bg: 'from-red-900/30 to-gray-900', border: 'border-red-600/40' },
};

const PM2_BADGE = {
  online: { label: 'Online', cls: 'bg-green-500/20 text-green-400 border-green-500/30' },
  stopped: { label: 'Stopped', cls: 'bg-red-500/20 text-red-400 border-red-500/30' },
  errored: { label: 'Error', cls: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' },
  not_found: { label: 'Not Found', cls: 'bg-gray-500/20 text-gray-400 border-gray-500/30' },
};

function formatUptime(ts) {
  if (!ts) return '—';
  const mins = Math.floor((Date.now() - ts) / 60000);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ${mins % 60}m`;
  return `${Math.floor(hrs / 24)}d ${hrs % 24}h`;
}

export default function Workforce() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState({});
  const token = localStorage.getItem('token');

  const fetchData = () => {
    fetch('/api/workforce', { headers: { Authorization: 'Bearer ' + token } })
      .then(r => r.json())
      .then(d => { if (d.roles) { setData(d); setLoading(false); } })
      .catch(() => setLoading(false));
  };

  useEffect(() => { fetchData(); const i = setInterval(fetchData, 8000); return () => clearInterval(i); }, []);

  const toggleAgent = async (agentName, currentStatus) => {
    setToggling(p => ({ ...p, [agentName]: true }));
    // Find the AGENT_MAP key — try direct match, or with/without suffix
    const action = currentStatus === 'online' ? 'stop' : 'start';
    // The agent toggle endpoint uses AGENT_MAP keys, which may differ from pm2 names
    // Try common mappings
    const keyMap = {
      'intake-agent': 'intake-agent',
      'data-extraction-agent': 'data-extraction',
      'insurance-agent': 'insurance-agent',
      'scheduling-agent-new': 'scheduling-agent-new',
      'followup-agent': 'followup-agent',
      'calling-agent': 'calling-agent',
      'wound-monitor': 'wound-monitor',
      'care-coord-agent': 'care-coord-agent',
      'billing-agent': 'billing-agent',
      'compliance-agent': 'compliance-agent',
      'reporting-agent': 'reporting-agent',
      'fax-agent': 'fax-agent',
      'monday-agent': 'monday-agent',
    };
    const id = keyMap[agentName] || agentName;
    try {
      await fetch(`/api/agents/${id}/${action}`, { method: 'POST', headers: { Authorization: 'Bearer ' + token } });
      setTimeout(fetchData, 1500);
    } catch (e) { console.error(e); }
    setTimeout(() => setToggling(p => ({ ...p, [agentName]: false })), 2000);
  };

  if (loading) return (
    <div className="p-6 flex items-center justify-center h-96">
      <div className="text-gray-400 text-lg animate-pulse">Loading workforce data...</div>
    </div>
  );

  if (!data) return <div className="p-6 text-red-400">Failed to load workforce data</div>;

  const { roles, summary } = data;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">⚡ Workforce Dashboard</h1>
        <p className="text-gray-400 mt-1">AI agents and human staff working together — unified view</p>
      </div>

      {/* Summary Banner */}
      <div className="bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 border border-gray-700 rounded-2xl p-6 mb-8">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6 mb-5">
          <SummaryCard label="Roles Automated" value={`${summary.fullyAutomated}/${summary.totalRoles}`} color="text-green-400" />
          <SummaryCard label="Agents Online" value={`${summary.onlineAgents}/${summary.totalAgents}`} color="text-purple-400" />
          <SummaryCard label="Human Staff" value={summary.totalHumans} color="text-purple-400" />
          <SummaryCard label="Actions (24h)" value={summary.agentActions24h} color="text-cyan-400" />
          <SummaryCard label="Est. Savings" value={summary.estimatedCostSavings} color="text-emerald-400" />
        </div>
        {/* Overall automation bar */}
        <div>
          <div className="flex justify-between text-sm mb-2">
            <span className="text-gray-400">Overall Automation</span>
            <span className="text-white font-semibold">{summary.overallAutomation}%</span>
          </div>
          <div className="w-full bg-gray-700 rounded-full h-3">
            <div
              className="h-3 rounded-full bg-gradient-to-r from-green-500 via-emerald-500 to-cyan-500 transition-all duration-700"
              style={{ width: `${summary.overallAutomation}%` }}
            />
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 mb-6 text-sm">
        {Object.entries(STATUS_CONFIG).map(([k, v]) => (
          <span key={k} className="text-gray-300">{v.icon} {v.label}</span>
        ))}
      </div>

      {/* Role Cards */}
      <div className="space-y-4">
        {roles.map(role => {
          const cfg = STATUS_CONFIG[role.automationStatus] || STATUS_CONFIG['human-only'];
          return (
            <div key={role.name} className={`bg-gradient-to-br ${cfg.bg} border ${cfg.border} rounded-xl overflow-hidden`}>
              {/* Card Header */}
              <div className="p-5 pb-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-xl">{cfg.icon}</span>
                  <div>
                    <h3 className="text-lg font-semibold text-white">{role.name}</h3>
                    <p className="text-gray-400 text-sm">{role.description}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium border ${
                    cfg.color === 'green' ? 'bg-green-500/20 text-green-400 border-green-500/30' :
                    cfg.color === 'yellow' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' :
                    cfg.color === 'orange' ? 'bg-orange-500/20 text-orange-400 border-orange-500/30' :
                    cfg.color === 'blue' ? 'bg-purple-500/20 text-purple-400 border-purple-500/30' :
                    'bg-red-500/20 text-red-400 border-red-500/30'
                  }`}>
                    {cfg.label}
                  </span>
                  <div className="mt-2">
                    <div className="w-24 bg-gray-700 rounded-full h-2">
                      <div className={`h-2 rounded-full transition-all duration-500 ${
                        role.automationLevel >= 75 ? 'bg-green-500' : role.automationLevel >= 50 ? 'bg-yellow-500' : role.automationLevel >= 25 ? 'bg-purple-500' : 'bg-red-500'
                      }`} style={{ width: `${role.automationLevel}%` }} />
                    </div>
                    <span className="text-gray-500 text-xs">{role.automationLevel}%</span>
                  </div>
                </div>
              </div>

              {/* Card Body — Two columns */}
              <div className="px-5 pb-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* AI Agents */}
                <div className="bg-gray-900/60 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-gray-300 mb-3 flex items-center gap-2">🤖 AI Agents</h4>
                  {role.agents.length === 0 ? (
                    <p className="text-gray-500 text-sm italic">No agents assigned</p>
                  ) : role.agents.map(agent => {
                    const badge = PM2_BADGE[agent.pm2Status] || PM2_BADGE.not_found;
                    return (
                      <div key={agent.name} className="mb-3 last:mb-0">
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${agent.pm2Status === 'online' ? 'bg-green-400 animate-pulse' : 'bg-gray-500'}`} />
                            <span className="text-white text-sm font-medium">{agent.name}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-0.5 rounded text-xs border ${badge.cls}`}>{badge.label}</span>
                            <button
                              onClick={() => toggleAgent(agent.name, agent.pm2Status)}
                              disabled={toggling[agent.name]}
                              className={`relative w-10 h-5 rounded-full transition-colors duration-200 ${
                                agent.pm2Status === 'online' ? 'bg-green-600' : 'bg-gray-600'
                              } ${toggling[agent.name] ? 'opacity-50' : 'cursor-pointer'}`}
                            >
                              <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform duration-200 ${
                                agent.pm2Status === 'online' ? 'translate-x-5' : 'translate-x-0.5'
                              }`} />
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-4 gap-2 text-xs text-gray-400 mt-2">
                          <div><span className="text-gray-500">24h:</span> <span className="text-white">{agent.actions24h}</span></div>
                          <div><span className="text-gray-500">7d:</span> <span className="text-white">{agent.actions7d}</span></div>
                          <div><span className="text-gray-500">Err:</span> <span className={agent.errors24h > 0 ? 'text-red-400' : 'text-white'}>{agent.errors24h}</span></div>
                          <div><span className="text-gray-500">Up:</span> <span className="text-white">{formatUptime(agent.uptime)}</span></div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Human Staff */}
                <div className="bg-gray-900/60 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-gray-300 mb-3 flex items-center gap-2">👥 Human Staff</h4>
                  {role.humans.length === 0 ? (
                    <p className="text-gray-500 text-sm italic">No human staff assigned — {role.agents.length > 0 ? 'fully AI-managed' : 'unassigned'}</p>
                  ) : role.humans.map(human => (
                    <div key={human.id} className="flex items-center justify-between mb-2 last:mb-0">
                      <div>
                        <span className="text-white text-sm">{human.name}</span>
                        <p className="text-gray-500 text-xs truncate max-w-[200px]">{human.teams}</p>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-xs ${human.status === 'Active' ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'}`}>
                        {human.status || 'Active'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Pending creds notice */}
              {role.pendingCreds && (
                <div className="px-5 pb-4">
                  <div className="bg-orange-500/10 border border-orange-500/20 rounded-lg px-4 py-2 text-orange-400 text-sm">
                    ⚠️ Waiting for external credentials (Twilio, SRFax, or Availity) to reach full automation
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SummaryCard({ label, value, color }) {
  return (
    <div className="text-center">
      <div className={`text-2xl md:text-3xl font-bold ${color}`}>{value}</div>
      <div className="text-gray-400 text-xs mt-1">{label}</div>
    </div>
  );
}
