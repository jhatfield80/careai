import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { ScrollText, Search, ChevronLeft, ChevronRight } from 'lucide-react';

export default function Logs() {
  const { apiFetch } = useAuth();
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const limit = 20;

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams({ page, limit, ...(search && { search }) });
    apiFetch(`/logs?${params}`).then(d => { setLogs(d.logs || []); setTotal(d.total || 0); }).finally(() => setLoading(false));
  };
  useEffect(load, [page]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Audit Logs</h2>
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && load()}
            placeholder="Search logs..." className="bg-dark-800 border border-gray-700 rounded-lg pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-purple-500 w-64" />
        </div>
      </div>
      <div className="glass rounded-xl overflow-hidden">
        {loading ? <div className="p-12 text-center text-gray-500">Loading...</div> : logs.length === 0 ? (
          <div className="p-12 text-center">
            <ScrollText size={48} className="mx-auto text-gray-600 mb-4" />
            <p className="text-gray-400">No log entries found</p>
          </div>
        ) : (
          <table className="w-full">
            <thead><tr className="border-b border-gray-800">
              <th className="text-left text-xs text-gray-500 px-6 py-3 font-medium">Time</th>
              <th className="text-left text-xs text-gray-500 px-6 py-3 font-medium">User</th>
              <th className="text-left text-xs text-gray-500 px-6 py-3 font-medium">Action</th>
              <th className="text-left text-xs text-gray-500 px-6 py-3 font-medium">Details</th>
            </tr></thead>
            <tbody>
              {logs.map(l => (
                <tr key={l.id} className="border-b border-gray-800/50 hover:bg-white/[0.02]">
                  <td className="px-6 py-3 text-sm text-gray-400 whitespace-nowrap">{new Date(l.created_at).toLocaleString()}</td>
                  <td className="px-6 py-3 text-sm text-gray-300">{l.user_name || '—'}</td>
                  <td className="px-6 py-3"><span className="text-xs px-2 py-1 rounded bg-purple-500/10 text-purple-400">{l.action}</span></td>
                  <td className="px-6 py-3 text-sm text-gray-500 font-mono truncate max-w-xs">{JSON.stringify(l.details)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {total > limit && (
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-500">{total} total entries</span>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-2 glass rounded-lg disabled:opacity-30"><ChevronLeft size={16} /></button>
            <span className="px-3 py-2 text-sm text-gray-400">Page {page} of {Math.ceil(total / limit)}</span>
            <button onClick={() => setPage(p => p + 1)} disabled={page >= Math.ceil(total / limit)} className="p-2 glass rounded-lg disabled:opacity-30"><ChevronRight size={16} /></button>
          </div>
        </div>
      )}
    </div>
  );
}
