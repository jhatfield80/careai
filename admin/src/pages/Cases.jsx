import { useState, useEffect } from 'react';

const TYPE_COLORS = { lab:'bg-purple-500', radiology:'bg-purple-500', referral:'bg-green-500', follow_up:'bg-yellow-500', other:'bg-gray-500' };
const STATUS_COLORS = { pending:'bg-yellow-600', scheduled:'bg-purple-600', completed:'bg-green-600', cancelled:'bg-gray-600' };

export default function Cases() {
  const [cases, setCases] = useState([]);
  const token = localStorage.getItem('token');

  const load = async () => {
    const r = await fetch('/api/cases', { headers:{ Authorization:'Bearer '+token } });
    setCases(await r.json());
  };
  useEffect(() => { load(); const i = setInterval(load, 30000); return () => clearInterval(i); }, []);

  const pending = cases.filter(c => c.status === 'pending');
  const scheduled = cases.filter(c => c.status === 'scheduled');
  const completed = cases.filter(c => c.status === 'completed');

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Case Management</h1>
        <p className="text-gray-400 mt-1">Track all post-visit orders: labs, radiology, referrals, follow-ups</p>
      </div>
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[['Pending', pending.length, 'bg-yellow-900 border-yellow-700'],['Scheduled', scheduled.length, 'bg-purple-900 border-blue-700'],['Completed', completed.length, 'bg-green-900 border-green-700']].map(([label,count,cls]) => (
          <div key={label} className={`${cls} border rounded-lg p-4 text-center`}>
            <div className="text-3xl font-bold text-white">{count}</div>
            <div className="text-sm text-gray-400 mt-1">{label}</div>
          </div>
        ))}
      </div>
      <div className="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden">
        <table className="w-full">
          <thead><tr className="border-b border-gray-700"><th className="text-left text-gray-400 text-xs px-4 py-3">Patient</th><th className="text-left text-gray-400 text-xs px-4 py-3">Order Type</th><th className="text-left text-gray-400 text-xs px-4 py-3">Status</th><th className="text-left text-gray-400 text-xs px-4 py-3">Referral Status</th><th className="text-left text-gray-400 text-xs px-4 py-3">Created</th></tr></thead>
          <tbody>
            {cases.length === 0 ? <tr><td colSpan="5" className="text-center text-gray-500 py-8">No cases yet</td></tr> : cases.map(c => (
              <tr key={c.id} className="border-b border-gray-700 hover:bg-gray-750 transition-colors">
                <td className="px-4 py-3 text-white text-sm">{c.first_name} {c.last_name}</td>
                <td className="px-4 py-3"><span className={`text-xs px-2 py-1 rounded text-white ${TYPE_COLORS[c.order_type]||'bg-gray-500'}`}>{c.order_type}</span></td>
                <td className="px-4 py-3"><span className={`text-xs px-2 py-1 rounded text-white ${STATUS_COLORS[c.status]||'bg-gray-600'}`}>{c.status}</span></td>
                <td className="px-4 py-3 text-gray-400 text-xs">{c.referral_status?.replace(/_/g,' ')}</td>
                <td className="px-4 py-3 text-gray-400 text-xs">{new Date(c.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}