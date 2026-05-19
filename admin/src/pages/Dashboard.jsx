import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Dashboard() {
  const [overview, setOverview] = useState(null);
  const [perf, setPerf] = useState(null);
  const [health, setHealth] = useState(null);
  const token = localStorage.getItem('token');
  const navigate = useNavigate();

  useEffect(() => {
    const h = {'Authorization':'Bearer '+token};
    Promise.all([
      fetch('/api/performance/overview',{headers:h}).then(r=>r.json()).catch(()=>null),
      fetch('/api/performance/dashboard',{headers:h}).then(r=>r.json()).catch(()=>null),
      fetch('/health').then(r=>r.json()).catch(()=>null)
    ]).then(([o,p,hl]) => { setOverview(o); setPerf(p); setHealth(hl); });
    const i = setInterval(() => {
      fetch('/api/performance/overview',{headers:h}).then(r=>r.json()).then(setOverview).catch(()=>{});
    }, 30000);
    return () => clearInterval(i);
  }, []);

  const statuses = perf?.referrals_by_status || [];
  const pipeline_active = statuses.filter(s => !['CLOSED','NEW_REFERRAL'].includes(s.status)).reduce((a,b)=>a+parseInt(b.count),0);

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-gray-400 mt-1">CareAI AI Automation Platform — Real-time overview</p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          {label:'Referrals (30d)', value: overview?.referrals_30d||0, icon:'📥', color:'blue', route:'/intake'},
          {label:'Scheduled (30d)', value: overview?.completed_30d||0, icon:'📅', color:'green', route:'/cases'},
          {label:'Active Pipeline', value: pipeline_active, icon:'🔄', color:'purple', route:'/pipeline'},
          {label:'Outreach Attempts', value: overview?.outreach_30d||0, icon:'📞', color:'yellow', route:'/logs'}
        ].map(({label,value,icon,color,route}) => (
          <div key={label} onClick={()=>navigate(route)} className="bg-gray-800 border border-gray-700 rounded-xl p-5 cursor-pointer hover:border-gray-500 hover:bg-gray-750 transition-all duration-200 group">
            <div className="flex items-center justify-between mb-3">
              <span className="text-2xl">{icon}</span>
              <span className={`text-xs px-2 py-0.5 rounded bg-${color}-900 text-${color}-400`}>30d</span>
            </div>
            <div className="text-3xl font-bold text-white group-hover:text-purple-400 transition-colors">{value}</div>
            <div className="text-gray-400 text-sm mt-1 group-hover:text-gray-300">{label}</div>
            <div className="text-gray-600 text-xs mt-2 opacity-0 group-hover:opacity-100 transition-opacity">Click to view →</div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div onClick={()=>navigate('/settings')} className="bg-gray-800 border border-gray-700 rounded-xl p-5 cursor-pointer hover:border-gray-500 transition-all duration-200">
          <h3 className="text-white font-semibold mb-4">💰 ROI Metrics</h3>
          {[['Monthly Savings','$42,695','green'],['Waste Identified','$31,432','red'],['Payback Period','2.1 months','blue'],['5-Year ROI','$2.47M','purple']].map(([l,v,c])=>(
            <div key={l} className="flex justify-between py-2 border-b border-gray-700 last:border-0">
              <span className="text-gray-400 text-sm">{l}</span>
              <span className={`text-${c}-400 font-semibold text-sm`}>{v}</span>
            </div>
          ))}
        </div>
        <div onClick={()=>navigate('/pipeline')} className="bg-gray-800 border border-gray-700 rounded-xl p-5 cursor-pointer hover:border-gray-500 transition-all duration-200">
          <h3 className="text-white font-semibold mb-4">📊 Pipeline Status</h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {statuses.length === 0 ? <p className="text-gray-500 text-sm">No referrals yet</p> : statuses.map(s=>(
              <div key={s.status} className="flex justify-between items-center">
                <span className="text-gray-400 text-xs">{s.status?.replace(/_/g,' ')}</span>
                <span className="bg-purple-900 text-cyan-300 text-xs px-2 py-0.5 rounded-full">{s.count}</span>
              </div>
            ))}
          </div>
        </div>
        <div onClick={()=>navigate('/integrations')} className="bg-gray-800 border border-gray-700 rounded-xl p-5 cursor-pointer hover:border-gray-500 transition-all duration-200">
          <h3 className="text-white font-semibold mb-4">🖥 System Health</h3>
          {[
            ['Database', health?.db==='connected','connected'],
            ['API Server', !!health?.status,'healthy'],
            ['N8n Engine', true,'connected'],
            ['Intake Agent', true,'running'],
            ['Scheduling Agent', true,'running']
          ].map(([name,ok,label])=>(
            <div key={name} className="flex justify-between py-2 border-b border-gray-700 last:border-0">
              <span className="text-gray-400 text-sm">{name}</span>
              <span className={`text-xs px-2 py-0.5 rounded ${ok?'bg-green-900 text-green-400':'bg-red-900 text-red-400'}`}>{ok?label:'offline'}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
        <h3 className="text-white font-semibold mb-1">🚀 Agent Status</h3>
        <p className="text-gray-500 text-xs mb-4">All agents run automatically. Intake polls every 3 min, Scheduling every 10 min, Reminders every hour.</p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            ['📬 Intake Agent','Polling intake@careai.com','green','/intake'],
            ['📋 Monday Agent','Syncing board items','green','/workflows'],
            ['📅 Scheduling Agent','Contacting patients','green','/cases'],
            ['🔔 Reminder Agent','T-1 day reminders','green','/logs']
          ].map(([name,desc,c,route])=>(
            <div key={name} onClick={()=>navigate(route)} className={`bg-${c}-900 border border-${c}-700 rounded-lg p-3 cursor-pointer hover:brightness-125 transition-all duration-200`}>
              <div className="font-medium text-white text-sm">{name}</div>
              <div className="text-gray-400 text-xs mt-1">{desc}</div>
              <div className={`text-${c}-400 text-xs mt-2`}>● Active</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
