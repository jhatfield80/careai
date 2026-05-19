import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Workflow, ExternalLink } from 'lucide-react';

export default function Workflows() {
  const { apiFetch } = useAuth();
  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/workflows').then(d => setWorkflows(Array.isArray(d) ? d : [])).catch(() => setWorkflows([])).finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Workflows</h2>
        <a href="/n8n/" target="_blank" className="flex items-center gap-2 px-4 py-2 bg-purple-500/15 text-purple-400 rounded-lg text-sm hover:bg-purple-500/25 transition">
          Open n8n <ExternalLink size={14} />
        </a>
      </div>
      <div className="glass rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-500">Loading workflows...</div>
        ) : workflows.length === 0 ? (
          <div className="p-12 text-center">
            <Workflow size={48} className="mx-auto text-gray-600 mb-4" />
            <p className="text-gray-400">No workflows found</p>
            <p className="text-gray-600 text-sm mt-1">Create workflows in n8n to see them here</p>
          </div>
        ) : (
          <table className="w-full">
            <thead><tr className="border-b border-gray-800">
              <th className="text-left text-xs text-gray-500 px-6 py-3 font-medium">Name</th>
              <th className="text-left text-xs text-gray-500 px-6 py-3 font-medium">Status</th>
              <th className="text-left text-xs text-gray-500 px-6 py-3 font-medium">Created</th>
              <th className="text-left text-xs text-gray-500 px-6 py-3 font-medium">Updated</th>
            </tr></thead>
            <tbody>
              {workflows.map(w => (
                <tr key={w.id} className="border-b border-gray-800/50 hover:bg-white/[0.02]">
                  <td className="px-6 py-4 text-sm text-white">{w.name}</td>
                  <td className="px-6 py-4">
                    <span className={`text-xs px-2 py-1 rounded-full ${w.active ? 'bg-green-500/15 text-green-400' : 'bg-gray-500/15 text-gray-400'}`}>
                      {w.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-400">{new Date(w.createdAt).toLocaleDateString()}</td>
                  <td className="px-6 py-4 text-sm text-gray-400">{new Date(w.updatedAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
