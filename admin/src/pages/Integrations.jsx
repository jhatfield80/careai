import { useState, useEffect } from 'react';

const SERVICES = [
  // PRIMARY EHR SYSTEM
  { key:'carestitch', label:'CareStitch EHR', icon:'🏥', desc:'PRIMARY EHR: Patient management, scheduling & care coordination', primary: true, fields:[{name:'email',label:'Email',type:'text'},{name:'password',label:'Password',type:'password'}] },
  
  // CORE INTEGRATIONS
  { key:'monday', label:'Monday.com', icon:'📋', desc:'Project management & workflow boards', fields:[{name:'api_token',label:'API Token',type:'password'},{name:'intake_board_id',label:'Intake Pipeline Board ID',type:'text',default:'18409346834'},{name:'case_board_id',label:'Case Management Board ID',type:'text',default:'18409346842'}] },
  { key:'microsoft_graph', label:'Microsoft Graph', icon:'📧', desc:'Office 365 email & calendar (intake@careai.com)', fields:[{name:'tenant_id',label:'Tenant ID',type:'text',default:'DEMO_TENANT_ID'},{name:'client_id',label:'Client ID',type:'text',default:'DEMO_CLIENT_ID'},{name:'client_secret',label:'Client Secret',type:'password'},{name:'intake_email',label:'Intake Email',type:'text',default:'intake@careai.com'}] },
  { key:'openai', label:'OpenAI', icon:'🤖', desc:'AI document parsing, OCR extraction, NLP for chart review', fields:[{name:'api_key',label:'API Key',type:'password'},{name:'model',label:'Model',type:'text',default:'gpt-4o'}] },
  
  // ADDITIONAL EHR OPTIONS
  { key:'athenahealth', label:'Athenahealth', icon:'🏥', desc:'EHR and practice management platform', fields:[{name:'client_id',label:'Client ID',type:'text'},{name:'client_secret',label:'Client Secret',type:'password'},{name:'practice_id',label:'Practice ID',type:'text'}] },
  { key:'epic', label:'Epic (FHIR)', icon:'🏥', desc:'Epic EHR via FHIR API', fields:[{name:'client_id',label:'Client ID',type:'text'},{name:'client_secret',label:'Client Secret',type:'password'},{name:'fhir_base_url',label:'FHIR Base URL',type:'text'}] },
  
  // COMMUNICATION & WORKFLOW
  { key:'srfax', label:'SRFax', icon:'📠', desc:'HIPAA-compliant outbound faxing of progress notes', fields:[{name:'account_number',label:'Account Number',type:'text'},{name:'password',label:'Password',type:'password'},{name:'caller_id',label:'Caller ID Fax Number',type:'text'}] },
  { key:'availity', label:'Availity', icon:'💊', desc:'Healthcare payer connectivity & insurance eligibility', fields:[{name:'username',label:'Username',type:'text'},{name:'password',label:'Password',type:'password'},{name:'npi',label:'NPI Number',type:'text'}] },
  { key:'twilio', label:'Twilio', icon:'📱', desc:'SMS & voice calls for patient scheduling and reminders', fields:[{name:'account_sid',label:'Account SID',type:'text'},{name:'auth_token',label:'Auth Token',type:'password'},{name:'phone_number',label:'Phone Number',type:'text'}] },
  { key:'elevenlabs', label:'ElevenLabs', icon:'🔊', desc:'AI voice synthesis for scheduling calls', fields:[{name:'api_key',label:'API Key',type:'password'},{name:'voice_id',label:'Voice ID',type:'text'}] },
  { key:'slybroadcast', label:'Slybroadcast', icon:'📢', desc:'Voicemail drop service for appointment reminders', fields:[{name:'username',label:'Username / Email',type:'text'},{name:'password',label:'Password',type:'password'}] },
  
  // LEGACY SYSTEMS
  { key:'advancedmd', label:'AdvancedMD (Legacy)', icon:'🏥', desc:'LEGACY: Patient chart creation & encounter documentation', fields:[{name:'office_key',label:'Office Key',type:'text'},{name:'username',label:'Username',type:'text'},{name:'password',label:'Password',type:'password'},{name:'app_name',label:'App Name',type:'text'}], legacy: true }
];

export default function Integrations() {
  const [configs, setConfigs] = useState({});
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(null);
  const [connecting, setConnecting] = useState(null);
  const token = localStorage.getItem('token');

  useEffect(() => {
    fetch('/api/integrations', { headers:{ Authorization:'Bearer '+token } })
      .then(r => r.json()).then(data => {
        const map = {};
        data.forEach(d => map[d.service] = d);
        setConfigs(map);
      });
  }, []);

  const openEdit = (svc) => {
    const defaults = {};
    svc.fields?.forEach(f => { if (f.default) defaults[f.name] = f.default; });
    setForm(defaults);
    setEditing(svc);
  };

  const save = async () => {
    setSaving(true);
    await fetch('/api/integrations/' + editing.key, {
      method:'POST', headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},
      body: JSON.stringify(form)
    });
    setSaving(false);
    setSaved(editing.key);
    setEditing(null);
    setConfigs(prev => ({ ...prev, [editing.key]: { service: editing.key, is_active: true } }));
    setTimeout(() => setSaved(null), 3000);
  };

  const startOAuth = async (service) => {
    setConnecting(service);
    try {
      // Get OAuth authorization URL
      const response = await fetch(`/api/oauth/${service}/authorize`, {
        headers: { Authorization: 'Bearer ' + token }
      });
      const data = await response.json();
      
      if (data.authUrl) {
        // Open OAuth popup
        const popup = window.open(data.authUrl, 'oauth', 'width=600,height=600');
        
        // Listen for OAuth callback
        const checkClosed = setInterval(() => {
          if (popup.closed) {
            clearInterval(checkClosed);
            setConnecting(null);
            // Refresh integrations list
            fetch('/api/integrations', { headers: { Authorization: 'Bearer ' + token } })
              .then(r => r.json()).then(data => {
                const map = {};
                data.forEach(d => map[d.service] = d);
                setConfigs(map);
                setSaved(service);
                setTimeout(() => setSaved(null), 3000);
              });
          }
        }, 1000);
      }
    } catch (error) {
      console.error('OAuth error:', error);
      setConnecting(null);
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Integrations</h1>
        <p className="text-gray-400 mt-1">Configure credentials for all external services. Credentials are encrypted and stored securely.</p>
      </div>
      {saved && <div className="mb-4 bg-green-900 border border-green-600 text-green-300 px-4 py-3 rounded-lg">✅ {saved} configured successfully!</div>}
      {/* Primary EHR System */}
      {SERVICES.filter(svc => svc.primary).map(svc => {
        const isActive = configs[svc.key]?.is_active;
        return (
          <div key={svc.key} className="mb-8">
            <h2 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
              <span>🏥</span> Primary EHR System
            </h2>
            <div className={`bg-gradient-to-r ${isActive ? 'from-green-900/50 to-blue-900/50' : 'from-gray-800 to-gray-900'} border rounded-xl p-6 ${isActive ? 'border-green-600' : 'border-gray-600'}`}>
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-4">
                  <span className="text-3xl">{svc.icon}</span>
                  <div>
                    <h3 className="text-xl font-bold text-white">{svc.label}</h3>
                    <span className={`text-sm px-3 py-1 rounded-full font-medium ${isActive ? 'bg-green-900 text-green-400' : 'bg-red-900 text-red-400'}`}>
                      {isActive ? '✓ Connected & Active' : '⚠ Not Connected'}
                    </span>
                  </div>
                </div>
              </div>
              <p className="text-gray-300 text-sm mb-4">{svc.desc}</p>
              <div className="flex gap-3">
                <button 
                  onClick={() => openEdit(svc)}
                  className={`px-6 py-3 rounded-lg text-sm font-medium transition-colors ${isActive ? 'bg-green-600 hover:bg-green-700 text-white' : 'bg-purple-600 hover:bg-purple-700 text-white'}`}
                >
                  {isActive ? `⚙️ Update ${svc.label} Credentials` : `🔗 Connect ${svc.label}`}
                </button>
                <a
                  href="/carestitch"
                  className="px-6 py-3 rounded-lg text-sm font-medium bg-gray-700 hover:bg-gray-600 text-gray-300"
                >
                  View Dashboard
                </a>
              </div>
            </div>
          </div>
        );
      })}

      {/* Core Integrations */}
      <div className="mb-8">
        <h2 className="text-lg font-semibold text-white mb-3">Core Integrations</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {SERVICES.filter(svc => !svc.primary && !svc.legacy).map(svc => {
            const isActive = configs[svc.key]?.is_active;
            return (
              <div key={svc.key} className={`bg-gray-800 border rounded-xl p-5 ${isActive ? 'border-green-600' : 'border-gray-700'}`}>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{svc.icon}</span>
                    <div>
                      <h3 className="text-white font-semibold">{svc.label}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${isActive ? 'bg-green-900 text-green-400' : 'bg-gray-700 text-gray-400'}`}>{isActive ? '✓ Configured' : 'Not Configured'}</span>
                    </div>
                  </div>
                </div>
                <p className="text-gray-400 text-xs mb-4">{svc.desc}</p>
                <div className="space-y-2">
                  {svc.oauth ? (
                    <button 
                      onClick={() => startOAuth(svc.key)} 
                      disabled={connecting === svc.key}
                      className={`w-full py-2 rounded text-sm font-medium transition-colors ${isActive ? 'bg-green-600 hover:bg-green-700 text-white' : 'bg-purple-600 hover:bg-purple-700 text-white'} disabled:opacity-50`}
                    >
                      {connecting === svc.key ? 'Connecting...' : isActive ? `🔗 Connected to ${svc.label}` : `🔗 Connect ${svc.label}`}
                    </button>
                  ) : null}
                  {svc.fields && svc.fields.length > 0 ? (
                    <button onClick={() => openEdit(svc)} className={`w-full py-2 rounded text-sm font-medium transition-colors ${isActive && !svc.oauth ? 'bg-gray-700 hover:bg-gray-600 text-gray-300' : 'bg-gray-600 hover:bg-gray-700 text-gray-300'}`}>
                      {svc.oauth ? 'Manual Setup' : isActive ? 'Update Credentials' : 'Configure'}
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Legacy Systems */}
      {SERVICES.filter(svc => svc.legacy).length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-400 mb-3">Legacy Systems</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {SERVICES.filter(svc => svc.legacy).map(svc => {
              const isActive = configs[svc.key]?.is_active;
              return (
                <div key={svc.key} className={`bg-gray-900 border border-gray-600 rounded-xl p-5 opacity-75`}>
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl grayscale">{svc.icon}</span>
                      <div>
                        <h3 className="text-gray-300 font-semibold">{svc.label}</h3>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${isActive ? 'bg-green-900/50 text-green-500' : 'bg-gray-700 text-gray-500'}`}>{isActive ? '✓ Active' : 'Legacy'}</span>
                      </div>
                    </div>
                  </div>
                  <p className="text-gray-500 text-xs mb-4">{svc.desc}</p>
                  <div className="space-y-2">
                    {svc.oauth ? (
                      <button 
                        onClick={() => startOAuth(svc.key)} 
                        disabled={connecting === svc.key}
                        className={`w-full py-2 rounded text-sm font-medium transition-colors ${isActive ? 'bg-gray-700 hover:bg-gray-600 text-gray-300' : 'bg-gray-700 hover:bg-gray-600 text-gray-400'} disabled:opacity-50`}
                      >
                        {connecting === svc.key ? 'Connecting...' : isActive ? `Legacy Connection Active` : `Connect (Legacy)`}
                      </button>
                    ) : null}
                    {svc.fields && svc.fields.length > 0 ? (
                      <button onClick={() => openEdit(svc)} className="w-full py-2 rounded text-sm font-medium transition-colors bg-gray-700 hover:bg-gray-600 text-gray-400">
                        {svc.oauth ? 'Manual Setup' : isActive ? 'Update Credentials' : 'Configure'}
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4" onClick={() => setEditing(null)}>
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 max-w-md w-full" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-white">{editing.icon} {editing.label}</h2>
              <button onClick={() => setEditing(null)} className="text-gray-400 hover:text-white">×</button>
            </div>
            <p className="text-gray-400 text-sm mb-4">{editing.desc}</p>
            <div className="space-y-3">
              {editing.fields.map(field => (
                <div key={field.name}>
                  <label className="block text-gray-400 text-xs mb-1">{field.label}</label>
                  <input type={field.type} value={form[field.name] || ''} onChange={e => setForm(p => ({...p,[field.name]:e.target.value}))} placeholder={field.default || field.label} className="w-full bg-gray-800 border border-gray-600 text-white rounded px-3 py-2 text-sm focus:outline-none focus:border-purple-500" />
                </div>
              ))}
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setEditing(null)} className="flex-1 bg-gray-700 hover:bg-gray-600 text-gray-300 py-2 rounded text-sm">Cancel</button>
              <button onClick={save} disabled={saving} className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-2 rounded text-sm font-medium disabled:opacity-50">
                {saving ? 'Saving...' : 'Save Configuration'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}