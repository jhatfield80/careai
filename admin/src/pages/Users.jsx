import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Users as UsersIcon, Plus, Trash2, Edit, X } from 'lucide-react';

export default function Users() {
  const { apiFetch } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'viewer' });

  const load = () => apiFetch('/users').then(d => setUsers(Array.isArray(d) ? d : [])).catch(() => setUsers([])).finally(() => setLoading(false));
  useEffect(load, []);

  const add = async () => {
    await apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(form) });
    setShowAdd(false); setForm({ name: '', email: '', password: '', role: 'viewer' }); load();
  };

  const remove = async (id) => {
    if (!confirm('Disable this user?')) return;
    await apiFetch(`/users/${id}`, { method: 'DELETE' }); load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Users</h2>
        <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg text-sm font-medium hover:opacity-90 transition">
          <Plus size={16} /> Add User
        </button>
      </div>

      {showAdd && (
        <div className="glass rounded-xl p-6 space-y-4">
          <h3 className="font-semibold">New User</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
              className="bg-dark-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-purple-500" />
            <input placeholder="Email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
              className="bg-dark-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-purple-500" />
            <input placeholder="Password" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}
              className="bg-dark-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-purple-500" />
            <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}
              className="bg-dark-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-purple-500">
              <option value="admin">Admin</option>
              <option value="editor">Editor</option>
              <option value="viewer">Viewer</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button onClick={add} className="px-4 py-2 bg-purple-500 rounded-lg text-sm hover:bg-purple-600 transition">Create</button>
            <button onClick={() => setShowAdd(false)} className="px-4 py-2 bg-gray-700 rounded-lg text-sm hover:bg-gray-600 transition">Cancel</button>
          </div>
        </div>
      )}

      <div className="glass rounded-xl overflow-hidden">
        {loading ? <div className="p-12 text-center text-gray-500">Loading...</div> : (
          <table className="w-full">
            <thead><tr className="border-b border-gray-800">
              <th className="text-left text-xs text-gray-500 px-6 py-3 font-medium">Name</th>
              <th className="text-left text-xs text-gray-500 px-6 py-3 font-medium">Email</th>
              <th className="text-left text-xs text-gray-500 px-6 py-3 font-medium">Role</th>
              <th className="text-left text-xs text-gray-500 px-6 py-3 font-medium">Status</th>
              <th className="text-left text-xs text-gray-500 px-6 py-3 font-medium">Last Login</th>
              <th className="text-right text-xs text-gray-500 px-6 py-3 font-medium">Actions</th>
            </tr></thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} className="border-b border-gray-800/50 hover:bg-white/[0.02]">
                  <td className="px-6 py-4 text-sm text-white">{u.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-400">{u.email}</td>
                  <td className="px-6 py-4"><span className={`text-xs px-2 py-1 rounded-full ${u.role === 'admin' ? 'bg-purple-500/15 text-purple-400' : 'bg-gray-500/15 text-gray-400'}`}>{u.role}</span></td>
                  <td className="px-6 py-4"><span className={`text-xs px-2 py-1 rounded-full ${u.status === 'active' ? 'bg-green-500/15 text-green-400' : 'bg-red-500/15 text-red-400'}`}>{u.status}</span></td>
                  <td className="px-6 py-4 text-sm text-gray-500">{u.last_login ? new Date(u.last_login).toLocaleString() : 'Never'}</td>
                  <td className="px-6 py-4 text-right">
                    <button onClick={() => remove(u.id)} className="text-gray-500 hover:text-red-400 transition"><Trash2 size={16} /></button>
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
