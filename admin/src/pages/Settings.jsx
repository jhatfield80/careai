import React, { useState } from 'react';
import { Settings as SettingsIcon, Server, Mail, Globe } from 'lucide-react';

export default function Settings() {
  const [health, setHealth] = useState(null);

  const checkHealth = () => {
    fetch('/health').then(r => r.json()).then(setHealth).catch(() => setHealth({ status: 'error' }));
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Settings</h2>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <Server size={20} className="text-purple-400" />
            <h3 className="text-lg font-semibold">System</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between py-2 border-b border-gray-800">
              <span className="text-sm text-gray-400">Platform</span>
              <span className="text-sm text-white">CareAI v1.0.0</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-800">
              <span className="text-sm text-gray-400">n8n URL</span>
              <a href="/n8n/" target="_blank" className="text-sm text-purple-400 hover:text-cyan-300">/n8n/</a>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-800">
              <span className="text-sm text-gray-400">API Endpoint</span>
              <span className="text-sm text-gray-300">/api/</span>
            </div>
            <button onClick={checkHealth} className="mt-2 px-4 py-2 bg-purple-500/15 text-purple-400 rounded-lg text-sm hover:bg-purple-500/25 transition">
              Check Health
            </button>
            {health && (
              <pre className="mt-2 bg-dark-800 rounded-lg p-3 text-xs text-gray-400 overflow-auto">
                {JSON.stringify(health, null, 2)}
              </pre>
            )}
          </div>
        </div>

        <div className="glass rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <Globe size={20} className="text-cyan-400" />
            <h3 className="text-lg font-semibold">Environment</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between py-2 border-b border-gray-800">
              <span className="text-sm text-gray-400">Domain</span>
              <span className="text-sm text-white">automation.careai.com</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-800">
              <span className="text-sm text-gray-400">SSL</span>
              <span className="text-sm text-green-400">Cloudflare (Full)</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-800">
              <span className="text-sm text-gray-400">Admin Port</span>
              <span className="text-sm text-gray-300">4100</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-800">
              <span className="text-sm text-gray-400">API Port</span>
              <span className="text-sm text-gray-300">4101</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-sm text-gray-400">Database Port</span>
              <span className="text-sm text-gray-300">5433</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
