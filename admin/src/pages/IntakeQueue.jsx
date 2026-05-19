import { useState, useEffect } from 'react';

const TYPE_COLORS = { new_referral:'bg-green-500', additional_records:'bg-purple-500', insurance_response:'bg-yellow-500', voicemail:'bg-purple-500', internal:'bg-gray-500', follow_up:'bg-cyan-500', duplicate:'bg-red-500' };

export default function IntakeQueue() {
  const [emails, setEmails] = useState([]);
  const [loading, setLoading] = useState(true);
  const token = localStorage.getItem('token');

  const load = async () => {
    setLoading(true);
    const r = await fetch('/api/intake/queue', { headers: { Authorization: 'Bearer ' + token } });
    const d = await r.json();
    setEmails(d);
    setLoading(false);
  };

  useEffect(() => { load(); const i = setInterval(load, 15000); return () => clearInterval(i); }, []);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Intake Queue</h1>
          <p className="text-gray-400 mt-1">{emails.length} emails pending processing</p>
        </div>
        <button onClick={load} className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded text-sm">Refresh</button>
      </div>
      {loading ? <div className="text-gray-400">Loading...</div> : emails.length === 0 ? (
        <div className="bg-gray-800 border border-gray-700 border-dashed rounded-xl p-12 text-center">
          <div className="text-4xl mb-3">📬</div>
          <p className="text-gray-400">No emails pending — intake agent is caught up</p>
        </div>
      ) : (
        <div className="space-y-3">
          {emails.map(email => (
            <div key={email.id} className="bg-gray-800 border border-gray-700 rounded-lg p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    {email.classified_as && <span className={`text-xs px-2 py-0.5 rounded text-white ${TYPE_COLORS[email.classified_as] || 'bg-gray-500'}`}>{email.classified_as?.replace(/_/g,' ')}</span>}
                    {email.confidence && <span className="text-gray-500 text-xs">{Math.round(email.confidence * 100)}% confidence</span>}
                  </div>
                  <p className="text-white font-medium">{email.subject || '(no subject)'}</p>
                  <p className="text-gray-400 text-sm mt-1">From: {email.sender}</p>
                </div>
                <div className="text-right text-xs text-gray-500 ml-4">
                  <div>{email.received_at ? new Date(email.received_at).toLocaleDateString() : '—'}</div>
                  <div>{email.received_at ? new Date(email.received_at).toLocaleTimeString() : ''}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}