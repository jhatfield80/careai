import { useState, useEffect } from 'react';

const STATUSES = ['NEW_REFERRAL','INTAKE_COMPLETE','INSURANCE_PENDING','NEEDS_RECORDS','NEEDS_GAP','READY_TO_SCHEDULE','CONTACT_ATTEMPTED','SCHEDULED','REMINDER_SENT','APPOINTMENT_COMPLETED','REVIEW_PENDING','ORDERS_DETECTED','CASE_MANAGEMENT','FOLLOW_UP_SCHEDULED','CLOSED'];
const STATUS_COLORS = { NEW_REFERRAL:'bg-purple-500', INTAKE_COMPLETE:'bg-cyan-500', INSURANCE_PENDING:'bg-yellow-500', NEEDS_RECORDS:'bg-orange-400', NEEDS_GAP:'bg-orange-600', READY_TO_SCHEDULE:'bg-green-500', CONTACT_ATTEMPTED:'bg-purple-500', SCHEDULED:'bg-teal-500', REMINDER_SENT:'bg-teal-400', APPOINTMENT_COMPLETED:'bg-green-600', REVIEW_PENDING:'bg-amber-500', ORDERS_DETECTED:'bg-red-400', CASE_MANAGEMENT:'bg-red-500', FOLLOW_UP_SCHEDULED:'bg-indigo-500', CLOSED:'bg-gray-500' };
const STATUS_LABELS = { NEW_REFERRAL:'New Referrals', INTAKE_COMPLETE:'Intake Complete', INSURANCE_PENDING:'Insurance Review', NEEDS_RECORDS:'Pending Records', NEEDS_GAP:'Needs GAP', READY_TO_SCHEDULE:'Ready to Schedule', CONTACT_ATTEMPTED:'Contact Attempted', SCHEDULED:'Scheduled', REMINDER_SENT:'Reminder Sent', APPOINTMENT_COMPLETED:'Appt Completed', REVIEW_PENDING:'Review Pending', ORDERS_DETECTED:'Orders Detected', CASE_MANAGEMENT:'Case Management', FOLLOW_UP_SCHEDULED:'Follow-up Scheduled', CLOSED:'Closed' };

function timeAgo(dateStr) {
  if (!dateStr) return '—';
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = now - then;
  if (diff < 0) return 'just now';
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return mins + 'm ago';
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return hrs + 'h ' + (mins % 60) + 'm ago';
  const days = Math.floor(hrs / 24);
  if (days === 1) return '1 day ago';
  return days + ' days ago';
}

export default function Pipeline() {
  const [pipeline, setPipeline] = useState({});
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [filter, setFilter] = useState('');
  const [tab, setTab] = useState('info');
  const token = localStorage.getItem('token');

  const load = async () => {
    const r = await fetch('/api/pipeline', { headers: { Authorization: 'Bearer ' + token } });
    const d = await r.json();
    setPipeline(d.pipeline || {});
    setTotal(d.total || 0);
  };

  const loadDetail = async (item) => {
    setSelected(item);
    setDetail(null);
    setLoadingDetail(true);
    setTab('info');
    try {
      const r = await fetch('/api/referrals/' + item.id, { headers: { Authorization: 'Bearer ' + token } });
      const d = await r.json();
      setDetail(d);
    } catch (e) {
      console.error('Failed to load detail', e);
    }
    setLoadingDetail(false);
  };

  const updateStatus = async (id, status) => {
    await fetch('/api/referrals/' + id + '/status', { method:'PUT', headers:{'Content-Type':'application/json','Authorization':'Bearer '+token}, body: JSON.stringify({ status }) });
    setSelected(null);
    setDetail(null);
    load();
  };

  useEffect(() => { load(); const i = setInterval(load, 30000); return () => clearInterval(i); }, []);

  const activeStatuses = filter ? STATUSES.filter(s => s === filter) : STATUSES;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Referral Pipeline</h1>
          <p className="text-gray-400 mt-1">{total} total referrals across all stages</p>
        </div>
        <div className="flex gap-3">
          <select className="bg-gray-800 text-white border border-gray-600 rounded px-3 py-2 text-sm" value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="">All Stages</option>
            {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s]} ({(pipeline[s]||[]).length})</option>)}
          </select>
          <button onClick={load} className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded text-sm">Refresh</button>
        </div>
      </div>

      {/* Kanban Columns */}
      <div className="flex gap-4 overflow-x-auto pb-4">
        {activeStatuses.map(status => {
          const items = pipeline[status] || [];
          const color = STATUS_COLORS[status];
          return (
            <div key={status} className="flex-shrink-0 w-64">
              <div className={`flex items-center gap-2 mb-3 px-2 py-1.5 rounded ${color} bg-opacity-20 border border-opacity-30 ${color.replace('bg-','border-')}`}>
                <span className={`w-2 h-2 rounded-full ${color}`}></span>
                <span className="text-white text-xs font-semibold uppercase tracking-wide">{STATUS_LABELS[status]}</span>
                <span className="ml-auto bg-gray-700 text-gray-300 text-xs px-1.5 py-0.5 rounded-full">{items.length}</span>
              </div>
              <div className="space-y-2">
                {items.map(item => (
                  <div key={item.id} onClick={() => loadDetail(item)} className="bg-gray-800 border border-gray-700 rounded-lg p-3 cursor-pointer hover:border-purple-500 hover:shadow-lg hover:shadow-blue-500/10 transition-all">
                    <p className="text-white text-sm font-medium">{item.first_name || 'Unknown'} {item.last_name || 'Unknown'}</p>
                    <p className="text-gray-400 text-xs mt-1">{item.referring_provider || 'No referring provider'}</p>
                    {item.insurance_provider && <p className="text-purple-400 text-xs mt-1">{item.insurance_provider}</p>}
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-yellow-400 text-xs font-medium">{timeAgo(item.created_at)}</span>
                      {item.attempt_count > 0 && <span className="text-purple-400 text-xs">{item.attempt_count} attempts</span>}
                    </div>
                    {item.priority === 'urgent' && <span className="inline-block mt-1 bg-red-500 text-white text-xs px-1.5 py-0.5 rounded">URGENT</span>}
                  </div>
                ))}
                {items.length === 0 && <div className="bg-gray-800 border border-gray-700 border-dashed rounded-lg p-4 text-center text-gray-600 text-xs">Empty</div>}
              </div>
            </div>
          );
        })}
      </div>

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4" onClick={() => { setSelected(null); setDetail(null); }}>
          <div className="bg-gray-900 border border-gray-700 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="p-6 border-b border-gray-700">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-xl font-bold text-white">{selected.first_name || 'Unknown'} {selected.last_name || 'Unknown'}</h2>
                  <div className="flex items-center gap-3 mt-2">
                    <span className={`px-2 py-0.5 rounded text-xs text-white ${STATUS_COLORS[selected.status]}`}>{STATUS_LABELS[selected.status]}</span>
                    <span className="text-yellow-400 text-xs">{timeAgo(selected.created_at)}</span>
                    <span className="text-gray-500 text-xs">{new Date(selected.created_at).toLocaleString()}</span>
                  </div>
                </div>
                <button onClick={() => { setSelected(null); setDetail(null); }} className="text-gray-400 hover:text-white text-2xl leading-none">×</button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-gray-700">
              {['info','correspondence','timeline'].map(t => (
                <button key={t} onClick={() => setTab(t)}
                  className={`px-5 py-3 text-sm font-medium capitalize ${tab === t ? 'text-purple-400 border-b-2 border-purple-400' : 'text-gray-400 hover:text-gray-200'}`}>
                  {t === 'info' ? '📋 Details' : t === 'correspondence' ? '📧 Correspondence' : '📅 Timeline'}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="p-6 overflow-y-auto flex-1">
              {loadingDetail ? (
                <div className="text-gray-400 text-center py-8">Loading details...</div>
              ) : tab === 'info' ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      ['Patient Name', (detail?.first_name || selected.first_name || '—') + ' ' + (detail?.last_name || selected.last_name || '—')],
                      ['Phone', detail?.phone || selected.phone || '—'],
                      ['Email', detail?.email || '—'],
                      ['DOB', detail?.dob ? new Date(detail.dob).toLocaleDateString() : '—'],
                      ['Insurance', detail?.insurance_provider || selected.insurance_provider || '—'],
                      ['Member ID', detail?.member_id || '—'],
                      ['Referring Provider', detail?.referring_provider || selected.referring_provider || '—'],
                      ['Assigned Provider', detail?.provider_name || '—'],
                      ['Source', detail?.source || '—'],
                      ['Priority', detail?.priority || 'normal'],
                      ['Contact Attempts', String(detail?.attempt_count ?? selected.attempt_count ?? 0)],
                      ['Created', detail?.created_at ? new Date(detail.created_at).toLocaleString() : '—'],
                    ].map(([label, val]) => (
                      <div key={label}>
                        <p className="text-gray-500 text-xs">{label}</p>
                        <p className="text-white text-sm mt-0.5">{val}</p>
                      </div>
                    ))}
                  </div>
                  {detail?.notes && (
                    <div className="mt-4 p-3 bg-gray-800 rounded-lg">
                      <p className="text-gray-500 text-xs mb-1">Notes</p>
                      <p className="text-white text-sm whitespace-pre-wrap">{detail.notes}</p>
                    </div>
                  )}
                  {/* Status Change */}
                  <div className="mt-6 pt-4 border-t border-gray-700">
                    <p className="text-gray-400 text-xs mb-2">Move to Stage:</p>
                    <div className="flex flex-wrap gap-2">
                      {STATUSES.filter(s => s !== selected.status).map(s => (
                        <button key={s} onClick={() => updateStatus(selected.id, s)}
                          className={`text-xs px-2 py-1 rounded text-white ${STATUS_COLORS[s]} hover:opacity-80`}>
                          {STATUS_LABELS[s]}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : tab === 'correspondence' ? (
                <div className="space-y-4">
                  {/* Intake Emails */}
                  {detail?.intake_emails?.length > 0 && (
                    <div>
                      <h3 className="text-white text-sm font-semibold mb-3 flex items-center gap-2">📥 Intake Emails <span className="bg-purple-600 text-xs px-1.5 py-0.5 rounded-full">{detail.intake_emails.length}</span></h3>
                      <div className="space-y-2">
                        {detail.intake_emails.map(em => (
                          <div key={em.id} className="bg-gray-800 border border-gray-700 rounded-lg p-3">
                            <div className="flex justify-between items-start">
                              <p className="text-white text-sm font-medium">{em.subject || 'No subject'}</p>
                              <span className={`text-xs px-1.5 py-0.5 rounded ${em.classified_as === 'referral' ? 'bg-green-600' : em.classified_as === 'inquiry' ? 'bg-purple-600' : 'bg-gray-600'} text-white`}>{em.classified_as || 'unclassified'}</span>
                            </div>
                            <p className="text-gray-400 text-xs mt-1">From: {em.sender}</p>
                            <p className="text-gray-500 text-xs mt-1">{em.received_at ? timeAgo(em.received_at) + ' — ' + new Date(em.received_at).toLocaleString() : '—'}</p>
                            {em.raw_data?.body && <p className="text-gray-300 text-xs mt-2 whitespace-pre-wrap bg-gray-900 p-2 rounded max-h-40 overflow-y-auto">{typeof em.raw_data.body === 'string' ? em.raw_data.body.replace(/<[^>]+>/g, '').substring(0, 1000) : JSON.stringify(em.raw_data.body).substring(0, 500)}</p>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Contact Attempts */}
                  {detail?.contact_attempts?.length > 0 && (
                    <div>
                      <h3 className="text-white text-sm font-semibold mb-3 flex items-center gap-2">📞 Contact Attempts <span className="bg-purple-600 text-xs px-1.5 py-0.5 rounded-full">{detail.contact_attempts.length}</span></h3>
                      <div className="space-y-2">
                        {detail.contact_attempts.map(ca => (
                          <div key={ca.id} className="bg-gray-800 border border-gray-700 rounded-lg p-3 flex items-start gap-3">
                            <span className="text-lg">{ca.method === 'email' ? '📧' : ca.method === 'phone' ? '📞' : ca.method === 'sms' ? '💬' : '📋'}</span>
                            <div className="flex-1">
                              <div className="flex justify-between">
                                <p className="text-white text-sm capitalize">{ca.method || 'Unknown'} — <span className={ca.result === 'answered' || ca.result === 'connected' ? 'text-green-400' : ca.result === 'no_answer' || ca.result === 'voicemail' ? 'text-yellow-400' : 'text-gray-400'}>{ca.result || 'pending'}</span></p>
                                <span className="text-gray-500 text-xs">{timeAgo(ca.attempted_at)}</span>
                              </div>
                              {ca.notes && <p className="text-gray-400 text-xs mt-1">{ca.notes}</p>}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Orders */}
                  {detail?.orders?.length > 0 && (
                    <div>
                      <h3 className="text-white text-sm font-semibold mb-3 flex items-center gap-2">📄 Orders <span className="bg-red-600 text-xs px-1.5 py-0.5 rounded-full">{detail.orders.length}</span></h3>
                      <div className="space-y-2">
                        {detail.orders.map(o => (
                          <div key={o.id} className="bg-gray-800 border border-gray-700 rounded-lg p-3">
                            <p className="text-white text-sm">{o.order_type || 'Order'} — {o.status || 'pending'}</p>
                            {o.notes && <p className="text-gray-400 text-xs mt-1">{o.notes}</p>}
                            <p className="text-gray-500 text-xs mt-1">{o.created_at ? timeAgo(o.created_at) : '—'}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {(!detail?.intake_emails?.length && !detail?.contact_attempts?.length && !detail?.orders?.length) && (
                    <div className="text-center py-8">
                      <p className="text-gray-500 text-sm">No correspondence yet</p>
                      <p className="text-gray-600 text-xs mt-1">Emails, contact attempts, and orders will appear here</p>
                    </div>
                  )}
                </div>
              ) : tab === 'timeline' ? (
                <div>
                  {(() => {
                    const events = [];
                    if (detail?.created_at) events.push({ time: detail.created_at, icon: '🆕', text: 'Referral created', color: 'blue' });
                    (detail?.intake_emails || []).forEach(e => events.push({ time: e.received_at || e.processed_at, icon: '📥', text: `Email received: ${e.subject || 'No subject'}`, color: 'cyan' }));
                    (detail?.contact_attempts || []).forEach(c => events.push({ time: c.attempted_at, icon: c.method === 'email' ? '📧' : '📞', text: `${c.method} — ${c.result || 'attempted'}${c.notes ? ': ' + c.notes : ''}`, color: 'purple' }));
                    (detail?.orders || []).forEach(o => events.push({ time: o.created_at, icon: '📄', text: `Order: ${o.order_type || 'unknown'} (${o.status || 'pending'})`, color: 'red' }));
                    events.sort((a, b) => new Date(b.time) - new Date(a.time));
                    if (!events.length) return <p className="text-gray-500 text-sm text-center py-8">No timeline events yet</p>;
                    return (
                      <div className="relative">
                        <div className="absolute left-4 top-0 bottom-0 w-px bg-gray-700"></div>
                        <div className="space-y-4">
                          {events.map((ev, i) => (
                            <div key={i} className="flex items-start gap-4 relative">
                              <span className="relative z-10 text-lg w-8 text-center">{ev.icon}</span>
                              <div className="flex-1 bg-gray-800 rounded-lg p-3">
                                <p className="text-white text-sm">{ev.text}</p>
                                <p className="text-gray-500 text-xs mt-1">{timeAgo(ev.time)} — {new Date(ev.time).toLocaleString()}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
