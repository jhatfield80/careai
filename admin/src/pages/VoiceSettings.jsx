import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Phone, Mic, Save, Play, RotateCcw, Volume2, PhoneOff, Clock, AlertCircle } from 'lucide-react';

const DEFAULT_SCRIPTS = {
  scheduling_call: {
    name: 'Scheduling Call',
    icon: Phone,
    desc: 'Outbound call to schedule patient appointments',
    script: `Hello, this is the scheduling department at Alliance Workforce & Community Solutions. I'm calling to schedule your upcoming appointment.

We have availability on [DATE] at [TIME]. Would that work for you?

[IF YES]
Great, I've confirmed your appointment for [DATE] at [TIME] at our [LOCATION] office. You'll receive a confirmation email shortly. Please arrive 15 minutes early and bring your insurance card and photo ID.

[IF NO]
No problem. We also have openings on [ALT_DATE_1] and [ALT_DATE_2]. Would either of those work better?

[CLOSING]
Thank you for your time. If you need to reschedule, please call us at [PHONE]. Have a great day!`,
    settings: {
      voice_id: '',
      max_duration_seconds: 180,
      retry_on_no_answer: true,
      retry_delay_minutes: 60,
      max_retries: 2,
    }
  },
  reminder_call: {
    name: 'Appointment Reminder',
    icon: Clock,
    desc: 'Automated reminder call before appointments',
    script: `Hello, this is an automated reminder from Alliance Workforce & Community Solutions.

You have an appointment scheduled for [DATE] at [TIME] at our [LOCATION] office.

Please remember to bring your insurance card and a valid photo ID. If you need to reschedule or cancel, please call us at [PHONE] at least 24 hours before your appointment.

We look forward to seeing you. Thank you and have a great day!`,
    settings: {
      voice_id: '',
      hours_before: 24,
      max_duration_seconds: 60,
      send_sms_backup: true,
    }
  },
  voicemail_drop: {
    name: 'No-Answer Voicemail Drop',
    icon: PhoneOff,
    desc: 'Pre-recorded voicemail when patient doesn\'t answer',
    script: `Hello, this is Alliance Workforce & Community Solutions calling regarding your upcoming appointment. 

We were unable to reach you by phone. Please call us back at [PHONE] at your earliest convenience to confirm your appointment details.

Our office hours are Monday through Friday, 8 AM to 5 PM. You can also email us at intake@careai.com.

Thank you, and we look forward to hearing from you.`,
    settings: {
      voice_id: '',
      max_duration_seconds: 45,
      detect_voicemail: true,
      wait_for_beep: true,
    }
  }
};

export default function VoiceSettings() {
  const { apiFetch } = useAuth();
  const [scripts, setScripts] = useState(DEFAULT_SCRIPTS);
  const [activeTab, setActiveTab] = useState('scheduling_call');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [voiceConfig, setVoiceConfig] = useState({
    elevenlabs_api_key: '',
    elevenlabs_voice_id: '',
    elevenlabs_model: 'eleven_turbo_v2',
    twilio_account_sid: '',
    twilio_auth_token: '',
    twilio_phone_number: '',
    default_caller_id: '',
    calls_enabled: false,
    voicemail_enabled: false,
    sms_enabled: false,
  });

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const data = await apiFetch('/voice-settings');
      if (data?.scripts) setScripts(prev => ({ ...prev, ...data.scripts }));
      if (data?.config) setVoiceConfig(prev => ({ ...prev, ...data.config }));
    } catch {}
  };

  const saveAll = async () => {
    setSaving(true);
    try {
      await apiFetch('/voice-settings', {
        method: 'PUT',
        body: JSON.stringify({ scripts, config: voiceConfig }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      alert('Failed to save: ' + e.message);
    }
    setSaving(false);
  };

  const current = scripts[activeTab];
  const CurrentIcon = current?.icon || Phone;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Voice Settings</h2>
          <p className="text-gray-500 text-sm mt-1">Configure AI voice calls, scripts, and voicemail drops</p>
        </div>
        <button onClick={saveAll} disabled={saving}
          className="flex items-center gap-2 px-4 py-2 bg-purple-500 rounded-lg text-sm hover:bg-purple-600 transition disabled:opacity-50">
          {saved ? <><Check size={16} /> Saved!</> : saving ? <><RotateCcw size={16} className="animate-spin" /> Saving...</> : <><Save size={16} /> Save All</>}
        </button>
      </div>

      {/* Voice Provider Config */}
      <div className="glass rounded-xl p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Volume2 size={20} className="text-purple-400" /> Voice Provider Configuration
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-gray-500 mb-1">ElevenLabs API Key</label>
            <input type="password" value={voiceConfig.elevenlabs_api_key}
              onChange={e => setVoiceConfig(p => ({ ...p, elevenlabs_api_key: e.target.value }))}
              placeholder="sk_..." className="input w-full" />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">ElevenLabs Voice ID</label>
            <input value={voiceConfig.elevenlabs_voice_id}
              onChange={e => setVoiceConfig(p => ({ ...p, elevenlabs_voice_id: e.target.value }))}
              placeholder="Voice ID for call synthesis" className="input w-full" />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">ElevenLabs Model</label>
            <select value={voiceConfig.elevenlabs_model}
              onChange={e => setVoiceConfig(p => ({ ...p, elevenlabs_model: e.target.value }))}
              className="input w-full">
              <option value="eleven_turbo_v2">Turbo v2 (Fast)</option>
              <option value="eleven_multilingual_v2">Multilingual v2</option>
              <option value="eleven_monolingual_v1">Monolingual v1</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Twilio Account SID</label>
            <input value={voiceConfig.twilio_account_sid}
              onChange={e => setVoiceConfig(p => ({ ...p, twilio_account_sid: e.target.value }))}
              placeholder="ACxxxxxxxxxxxxxxx" className="input w-full" />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Twilio Auth Token</label>
            <input type="password" value={voiceConfig.twilio_auth_token}
              onChange={e => setVoiceConfig(p => ({ ...p, twilio_auth_token: e.target.value }))}
              placeholder="Auth token" className="input w-full" />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Twilio Phone Number</label>
            <input value={voiceConfig.twilio_phone_number}
              onChange={e => setVoiceConfig(p => ({ ...p, twilio_phone_number: e.target.value }))}
              placeholder="+1XXXXXXXXXX" className="input w-full" />
          </div>
        </div>

        {/* Toggles */}
        <div className="flex gap-6 mt-4 pt-4 border-t border-purple-500/10">
          {[
            { key: 'calls_enabled', label: 'Outbound Calls' },
            { key: 'voicemail_enabled', label: 'Voicemail Drops' },
            { key: 'sms_enabled', label: 'SMS Backup' },
          ].map(t => (
            <label key={t.key} className="flex items-center gap-2 cursor-pointer">
              <div className={`w-10 h-5 rounded-full transition-all ${voiceConfig[t.key] ? 'bg-purple-500' : 'bg-gray-700'} relative`}
                onClick={() => setVoiceConfig(p => ({ ...p, [t.key]: !p[t.key] }))}>
                <div className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-all ${voiceConfig[t.key] ? 'left-5.5' : 'left-0.5'}`} style={{ left: voiceConfig[t.key] ? '22px' : '2px' }} />
              </div>
              <span className="text-sm text-gray-300">{t.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Script Tabs */}
      <div className="flex gap-2">
        {Object.entries(scripts).map(([key, s]) => {
          const Icon = s.icon || Phone;
          return (
            <button key={key} onClick={() => setActiveTab(key)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm transition-all ${activeTab === key ? 'bg-purple-500/15 text-purple-400 border border-purple-500/20' : 'glass text-gray-400 hover:text-white'}`}>
              <Icon size={16} /> {s.name}
            </button>
          );
        })}
      </div>

      {/* Script Editor */}
      {current && (
        <div className="glass rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <CurrentIcon size={20} className="text-purple-400" /> {current.name}
              </h3>
              <p className="text-gray-500 text-sm mt-1">{current.desc}</p>
            </div>
            <button className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm bg-green-500/15 text-green-400 hover:bg-green-500/25 transition">
              <Play size={14} /> Test Call
            </button>
          </div>

          <div className="mb-4">
            <label className="block text-xs text-gray-500 mb-2">Call Script</label>
            <textarea
              value={current.script}
              onChange={e => setScripts(prev => ({
                ...prev,
                [activeTab]: { ...prev[activeTab], script: e.target.value }
              }))}
              rows={16}
              className="w-full bg-[#0d1220] border border-gray-700/50 rounded-lg px-4 py-3 text-sm font-mono text-gray-300 focus:outline-none focus:border-purple-500 leading-relaxed resize-y"
              placeholder="Enter call script with [VARIABLES] for dynamic content..."
            />
          </div>

          {/* Script Variables Info */}
          <div className="glass rounded-lg p-4 mb-4">
            <div className="flex items-center gap-2 mb-2">
              <AlertCircle size={14} className="text-purple-400" />
              <span className="text-xs font-semibold text-purple-400">Available Variables</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {['[DATE]', '[TIME]', '[LOCATION]', '[PHONE]', '[PATIENT_NAME]', '[PROVIDER_NAME]', '[ALT_DATE_1]', '[ALT_DATE_2]'].map(v => (
                <code key={v} className="text-xs bg-purple-500/10 text-cyan-300 px-2 py-1 rounded">{v}</code>
              ))}
            </div>
          </div>

          {/* Script-specific Settings */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Voice ID Override</label>
              <input value={current.settings?.voice_id || ''}
                onChange={e => setScripts(prev => ({
                  ...prev,
                  [activeTab]: { ...prev[activeTab], settings: { ...prev[activeTab].settings, voice_id: e.target.value } }
                }))}
                placeholder="Default" className="input w-full text-sm" />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Max Duration (sec)</label>
              <input type="number" value={current.settings?.max_duration_seconds || 120}
                onChange={e => setScripts(prev => ({
                  ...prev,
                  [activeTab]: { ...prev[activeTab], settings: { ...prev[activeTab].settings, max_duration_seconds: parseInt(e.target.value) } }
                }))}
                className="input w-full text-sm" />
            </div>
            {current.settings?.retry_on_no_answer !== undefined && (
              <>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Max Retries</label>
                  <input type="number" value={current.settings?.max_retries || 2}
                    onChange={e => setScripts(prev => ({
                      ...prev,
                      [activeTab]: { ...prev[activeTab], settings: { ...prev[activeTab].settings, max_retries: parseInt(e.target.value) } }
                    }))}
                    className="input w-full text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Retry Delay (min)</label>
                  <input type="number" value={current.settings?.retry_delay_minutes || 60}
                    onChange={e => setScripts(prev => ({
                      ...prev,
                      [activeTab]: { ...prev[activeTab], settings: { ...prev[activeTab].settings, retry_delay_minutes: parseInt(e.target.value) } }
                    }))}
                    className="input w-full text-sm" />
                </div>
              </>
            )}
            {current.settings?.hours_before !== undefined && (
              <div>
                <label className="block text-xs text-gray-500 mb-1">Hours Before Appt</label>
                <input type="number" value={current.settings?.hours_before || 24}
                  onChange={e => setScripts(prev => ({
                    ...prev,
                    [activeTab]: { ...prev[activeTab], settings: { ...prev[activeTab].settings, hours_before: parseInt(e.target.value) } }
                  }))}
                  className="input w-full text-sm" />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Check({ size }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>;
}
