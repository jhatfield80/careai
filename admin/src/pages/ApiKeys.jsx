import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Key, Plus, Trash2, Copy, Check } from 'lucide-react';

export default function ApiKeys() {
  const { apiFetch } = useAuth();
  const [keys, setKeys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', service: '', key_value: '' });
  const [copied, setCopied] = useState(null);

  const load = () => apiFetch('/keys').then(d => setKeys(Array.isArray(d) ? d : [])).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const add = async () => {
    await apiFetch('/keys', { method: 'POST', body: JSON.stringify(form) });
    setShowAdd(false); setForm({ name: '', service: '', key_value: '' }); load();
  };

  const revoke = async (id) => {
    if (!confirm('Revoke this key?')) return;
    await apiFetch(`/keys/${id}`, { method: 'DELETE' }); load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">API Keys</h2>
        <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg text-sm font-medium hover:opacity-90 transition">
          <Plus size={16} /> Add Key
        </button>
      </div>

      {showAdd && (
        <div className="glass rounded-xl p-6 space-y-4">
          <h3 className="font-semibold">New API Key</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input placeholder="Key name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
              className="bg-dark-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-purple-500" />
            <select value={form.service} onChange={e => setForm({ ...form, service: e.target.value })}
              className="bg-dark-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-purple-500">
              <option value="">Select service</option>
              <option value="monday_com">Monday.com</option>
              <option value="microsoft_graph">Microsoft Graph</option>
              <option value="advancedmd">AdvancedMD</option>
              <option value="srfax">SRFax</option>
              <option value="availity">Availity</option>
              <option value="other">Other</option>
            </select>
            <input placeholder="API Key value" value={form.key_value} onChange={e => setForm({ ...form, key_value: e.target.value })}
              className="bg-dark-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-purple-500" />
          </div>
          <div className="flex gap-2">
            <button onClick={add} className="px-4 py-2 bg-purple-500 rounded-lg text-sm hover:bg-purple-600 transition">Save</button>
            <button onClick={() => setShowAdd(false)} className="px-4 py-2 bg-gray-700 rounded-lg text-sm hover:bg-gray-600 transition">Cancel</button>
          </div>
        </div>
      )}

      <div className="glass rounded-xl overflow-hidden">
        {loading ? <div className="p-12 text-center text-gray-500">Loading...</div> : keys.length === 0 ? (
          <div className="p-12 text-center">
            <Key size={48} className="mx-auto text-gray-600 mb-4" />
            <p className="text-gray-400">No API keys configured</p>
          </div>
        ) : (
          <table className="w-full">
            <thead><tr className="border-b border-gray-800">
              <th className="text-left text-xs text-gray-500 px-6 py-3 font-medium">Name</th>
              <th className="text-left text-xs text-gray-500 px-6 py-3 font-medium">Service</th>
              <th className="text-left text-xs text-gray-500 px-6 py-3 font-medium">Key</th>
              <th className="text-left text-xs text-gray-500 px-6 py-3 font-medium">Status</th>
              <th className="text-left text-xs text-gray-500 px-6 py-3 font-medium">Created</th>
              <th className="text-right text-xs text-gray-500 px-6 py-3 font-medium">Actions</th>
            </tr></thead>
            <tbody>
              {keys.map(k => (
                <tr key={k.id} className="border-b border-gray-800/50 hover:bg-white/[0.02]">
                  <td className="px-6 py-4 text-sm text-white">{k.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-400">{k.service}</td>
                  <td className="px-6 py-4 text-sm font-mono text-gray-500">{k.masked_key}</td>
                  <td className="px-6 py-4">
                    <span className={`text-xs px-2 py-1 rounded-full ${k.status === 'active' ? 'bg-green-500/15 text-green-400' : 'bg-red-500/15 text-red-400'}`}>{k.status}</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-400">{new Date(k.created_at).toLocaleDateString()}</td>
                  <td className="px-6 py-4 text-right">
                    {k.status === 'active' && (
                      <button onClick={() => revoke(k.id)} className="text-gray-500 hover:text-red-400 transition"><Trash2 size={16} /></button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
