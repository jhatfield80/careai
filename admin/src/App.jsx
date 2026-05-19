import { Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Dashboard from './pages/Dashboard';
import Workflows from './pages/Workflows';
import ApiKeys from './pages/ApiKeys';
import Integrations from './pages/Integrations';
import VoiceSettings from './pages/VoiceSettings';
import Logs from './pages/Logs';
import Users from './pages/Users';
import Settings from './pages/Settings';
import Pipeline from './pages/Pipeline';
import IntakeQueue from './pages/IntakeQueue';
import Cases from './pages/Cases';
import AdvancedMDIntegration from './pages/AdvancedMDIntegration';
import CareStitchIntegration from './pages/CareStitchIntegration';
import EnhancedDashboard from './pages/EnhancedDashboard';
import ChatWidget from './components/ChatWidget';
import Patients from './pages/Patients';
import Wounds from './pages/Wounds';
import Expenses from './pages/Expenses';
import Projects from './pages/Projects';
import Staff from './pages/Staff';
import Scheduling from './pages/Scheduling';
import AIAgents from './pages/AIAgents';
import Workforce from './pages/Workforce';
import Tutorial from './pages/Tutorial';
import Oversight from './pages/Oversight';
import Reporting from './pages/Reporting';

const NAV = [
  { to:'/dashboard', icon:'📊', label:'Dashboard' },
  { to:'/pipeline', icon:'🔄', label:'Pipeline' },
  { to:'/intake', icon:'📬', label:'Intake Queue' },
  { to:'/cases', icon:'📋', label:'Cases' },
  { to:'/patients', icon:'👤', label:'Patients' },
  { to:'/wounds', icon:'🩹', label:'Wounds' },
  { to:'/expenses', icon:'💰', label:'Expenses' },
  { to:'/projects', icon:'📈', label:'Projects' },
  { to:'/workforce', icon:'⚡', label:'Workforce' },
  { to:'/scheduling', icon:'📅', label:'Scheduling' },
  { to:'/staff', icon:'👥', label:'Staff' },
  { to:'/ai-agents', icon:'🤖', label:'AI Agents' },
  { to:'/oversight', icon:'👁️', label:'Oversight' },
  { to:'/reporting', icon:'📊', label:'Reporting' },
  { to:'/workflows', icon:'⚡', label:'Workflows' },
  { to:'/integrations', icon:'🔗', label:'Integrations' },
  { to:'/carestitch', icon:'🏥', label:'CareStitch' },
  { to:'/tutorial', icon:'📚', label:'Tutorial' },
  { to:'/api-keys', icon:'🔑', label:'API Keys' },
  { to:'/voice', icon:'🎙️', label:'Voice Settings' },
  { to:'/logs', icon:'📜', label:'Logs' },
  { to:'/users', icon:'👥', label:'Users' },
  { to:'/settings', icon:'⚙️', label:'Settings' },
];

function Login({ onLogin }) {
  const [u,setU]=useState('admin@careai.com'), [p,setP]=useState(''), [err,setErr]=useState(''), [loading,setLoading]=useState(false);
  const submit = async (e) => {
    e.preventDefault(); setLoading(true); setErr('');
    try {
      const r = await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:u,password:p})});
      const d = await r.json();
      if (d.token) { localStorage.setItem('token',d.token); onLogin(d.user); }
      else { setErr(d.error||'Login failed'); setLoading(false); }
    } catch(e) { setErr('Network error'); setLoading(false); }
  };
  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl p-8 w-full max-w-sm">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">CareAI</h1>
          <p className="text-gray-400 text-sm mt-1">Intelligent Clinic Management</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <input className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3 focus:outline-none focus:border-purple-500" placeholder="Email" value={u} onChange={e=>setU(e.target.value)} />
          <input type="password" className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3 focus:outline-none focus:border-purple-500" placeholder="Password" value={p} onChange={e=>setP(e.target.value)} />
          {err && <p className="text-red-400 text-sm">{err}</p>}
          <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700 text-white py-3 rounded-lg font-medium disabled:opacity-50">{loading?'Signing in...':'Sign In'}</button>
        </form>
      </div>
    </div>
  );
}

function Layout({ user, setUser }) {
  const [collapsed, setCollapsed] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  // Poll for notifications every 30 seconds
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/notifications', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (response.ok) {
          const data = await response.json();
          setNotifications(data);
        }
      } catch (error) {
        console.error('Error fetching notifications:', error);
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex min-h-screen bg-gray-950">
      <aside className={`${collapsed?'w-16':'w-56'} bg-gray-900 border-r border-gray-800 flex flex-col transition-all duration-200`}>
        <div className="p-4 border-b border-gray-800 flex items-center justify-between">
          {!collapsed && <span className="bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent font-bold text-sm">CareAI</span>}
          <button onClick={()=>setCollapsed(!collapsed)} className="text-gray-400 hover:text-white text-lg ml-auto">☰</button>
        </div>
        <nav className="flex-1 py-4">
          {NAV.map(n => (
            <NavLink key={n.to} to={n.to} className={({isActive})=>`flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${isActive?'bg-gradient-to-r from-purple-600/80 to-cyan-600/80 text-white':'text-gray-400 hover:text-white hover:bg-gray-800/60'}`}>
              <span className="text-base flex-shrink-0">{n.icon}</span>
              {!collapsed && <span>{n.label}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-800">
          {!collapsed && <p className="text-gray-500 text-xs mb-2">{user?.username}</p>}
          <button onClick={()=>{localStorage.removeItem('token');setUser(null);}} className="text-gray-400 hover:text-red-400 text-xs flex items-center gap-2">
            <span>⏻</span>{!collapsed&&<span>Logout</span>}
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-auto relative">
        {/* Notifications Bell */}
        <div className="absolute top-4 right-4 z-50">
          <div className="relative">
            <button 
              onClick={() => setShowNotifications(!showNotifications)}
              className="bg-gray-800 hover:bg-gray-700 text-white p-3 rounded-full border border-gray-600 transition-colors relative"
            >
              🔔
              {notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {notifications.length > 9 ? '9+' : notifications.length}
                </span>
              )}
            </button>
            
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 bg-gray-900 border border-gray-700 rounded-lg shadow-xl max-h-96 overflow-y-auto">
                <div className="p-4 border-b border-gray-700">
                  <h3 className="text-white font-medium">Notifications</h3>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-4 text-gray-400 text-center">No new notifications</div>
                  ) : (
                    notifications.map((notif, idx) => (
                      <div key={idx} className="p-4 border-b border-gray-800 hover:bg-gray-800 transition-colors">
                        <div className="flex items-start gap-3">
                          <span className="text-lg">{notif.icon || '📢'}</span>
                          <div className="flex-1">
                            <p className="text-white text-sm font-medium">{notif.title}</p>
                            <p className="text-gray-400 text-xs mt-1">{notif.message}</p>
                            <p className="text-gray-500 text-xs mt-2">{notif.time}</p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<EnhancedDashboard />} />
          <Route path="/pipeline" element={<Pipeline />} />
          <Route path="/intake" element={<IntakeQueue />} />
          <Route path="/cases" element={<Cases />} />
          <Route path="/patients" element={<Patients />} />
          <Route path="/wounds" element={<Wounds />} />
          <Route path="/expenses" element={<Expenses />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/workforce" element={<Workforce />} />
          <Route path="/staff" element={<Staff />} />
          <Route path="/scheduling" element={<Scheduling />} />
          <Route path="/ai-agents" element={<AIAgents />} />
          <Route path="/oversight" element={<Oversight />} />
          <Route path="/reporting" element={<Reporting />} />
          <Route path="/tutorial" element={<Tutorial />} />
          <Route path="/workflows" element={<Workflows />} />
          <Route path="/integrations" element={<Integrations />} />
          <Route path="/carestitch" element={<CareStitchIntegration />} />
          <Route path="/advancedmd" element={<AdvancedMDIntegration />} />
          <Route path="/api-keys" element={<ApiKeys />} />
          <Route path="/voice" element={<VoiceSettings />} />
          <Route path="/logs" element={<Logs />} />
          <Route path="/users" element={<Users />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/dashboard" />} />
        </Routes>

        {/* AI Chat Widget */}

      </main>
      <ChatWidget />
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      fetch('/api/auth/me',{headers:{Authorization:'Bearer '+token}})
        .then(r=>r.json())
        .then(d=>{ if(d.id) setUser(d); })
        .catch(()=>{})
        .finally(()=>setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  if (loading) return <div className="min-h-screen bg-gray-950 flex items-center justify-center text-white text-xl">Loading...</div>;

  return !user
    ? <Login onLogin={u=>setUser(u)} />
    : <Layout user={user} setUser={setUser} />;
}