import React, { useState, useEffect } from 'react';

const Scheduling = () => {
  const [appointments, setAppointments] = useState([]);
  const [providers, setProviders] = useState([]);
  const [patients, setPatients] = useState([]);
  const [referrals, setReferrals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedProvider, setSelectedProvider] = useState('');
  const [calendarView, setCalendarView] = useState('day'); // day, week, month
  const [formData, setFormData] = useState({
    patient_id: '',
    provider_id: '',
    referral_id: '',
    scheduled_at: '',
    duration_min: 60,
    notes: '',
    appointment_type: 'consultation'
  });

  const appointmentTypes = [
    'consultation',
    'follow_up',
    'procedure',
    'assessment',
    'treatment',
    'urgent'
  ];

  useEffect(() => {
    fetchAppointments();
    fetchProviders();
    fetchPatients();
    fetchReferrals();
  }, [selectedDate, selectedProvider]);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const params = new URLSearchParams({ date: selectedDate });
      if (selectedProvider) params.append('provider_id', selectedProvider);
      
      const response = await fetch(`/api/appointments?${params}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setAppointments(data);
      }
    } catch (error) {
      console.error('Error fetching appointments:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchProviders = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/providers', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setProviders(data);
      }
    } catch (error) {
      console.error('Error fetching providers:', error);
    }
  };

  const fetchPatients = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/patients?limit=100', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setPatients(data);
      }
    } catch (error) {
      console.error('Error fetching patients:', error);
    }
  };

  const fetchReferrals = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/referrals?status=READY_TO_SCHEDULE&limit=50', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setReferrals(data);
      }
    } catch (error) {
      console.error('Error fetching referrals:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      
      const response = await fetch('/api/appointments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      
      if (response.ok) {
        await fetchAppointments();
        setShowForm(false);
        resetForm();
      }
    } catch (error) {
      console.error('Error scheduling appointment:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      patient_id: '',
      provider_id: '',
      referral_id: '',
      scheduled_at: '',
      duration_min: 60,
      notes: '',
      appointment_type: 'consultation'
    });
  };

  const updateAppointmentStatus = async (appointmentId, status) => {
    try {
      const token = localStorage.getItem('token');
      await fetch(`/api/appointments/${appointmentId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      
      await fetchAppointments();
    } catch (error) {
      console.error('Error updating appointment status:', error);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'scheduled': return 'text-purple-400';
      case 'completed': return 'text-green-400';
      case 'cancelled': return 'text-red-400';
      case 'no_show': return 'text-orange-400';
      case 'in_progress': return 'text-yellow-400';
      default: return 'text-gray-400';
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case 'urgent': return 'bg-red-600';
      case 'procedure': return 'bg-purple-600';
      case 'assessment': return 'bg-yellow-600';
      case 'follow_up': return 'bg-green-600';
      default: return 'bg-purple-600';
    }
  };

  const generateTimeSlots = () => {
    const slots = [];
    for (let hour = 8; hour < 17; hour++) {
      for (let min = 0; min < 60; min += 30) {
        const time = `${hour.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
        slots.push(time);
      }
    }
    return slots;
  };

  const timeSlots = generateTimeSlots();
  const todayAppointments = appointments.filter(apt => 
    new Date(apt.scheduled_at).toDateString() === new Date(selectedDate).toDateString()
  );

  const getAppointmentForSlot = (time, providerId) => {
    return todayAppointments.find(apt => {
      const aptTime = new Date(apt.scheduled_at).toLocaleTimeString('en-US', { 
        hour12: false, 
        hour: '2-digit', 
        minute: '2-digit' 
      });
      return aptTime === time && (!providerId || apt.provider_id === parseInt(providerId));
    });
  };

  const stats = {
    total: appointments.length,
    scheduled: appointments.filter(a => a.status === 'scheduled').length,
    completed: appointments.filter(a => a.status === 'completed').length,
    cancelled: appointments.filter(a => a.status === 'cancelled').length,
    utilization: providers.length > 0 ? Math.round((appointments.length / (providers.length * timeSlots.length)) * 100) : 0
  };

  return (
    <div className="p-6 bg-gray-950 min-h-screen text-white">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">Scheduling Dashboard</h1>
            <p className="text-gray-400 mt-1">Manage appointments and provider availability</p>
          </div>
          <div className="flex gap-4">
            <div className="flex items-center gap-2">
              <label className="text-gray-300 text-sm">View:</label>
              <select
                value={calendarView}
                onChange={(e) => setCalendarView(e.target.value)}
                className="bg-gray-800 border border-gray-600 text-white rounded-lg px-3 py-2"
              >
                <option value="day">Day</option>
                <option value="week">Week</option>
                <option value="month">Month</option>
              </select>
            </div>
            <button
              onClick={() => setShowForm(true)}
              className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
            >
              + Schedule Appointment
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
            <div className="text-2xl font-bold text-white">{stats.total}</div>
            <div className="text-gray-400 text-sm">Total Today</div>
          </div>
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
            <div className="text-2xl font-bold text-purple-400">{stats.scheduled}</div>
            <div className="text-gray-400 text-sm">Scheduled</div>
          </div>
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
            <div className="text-2xl font-bold text-green-400">{stats.completed}</div>
            <div className="text-gray-400 text-sm">Completed</div>
          </div>
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
            <div className="text-2xl font-bold text-red-400">{stats.cancelled}</div>
            <div className="text-gray-400 text-sm">Cancelled</div>
          </div>
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
            <div className="text-2xl font-bold text-yellow-400">{stats.utilization}%</div>
            <div className="text-gray-400 text-sm">Utilization</div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-gray-900 border border-gray-700 rounded-lg p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-2"
              />
            </div>
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">Provider</label>
              <select
                value={selectedProvider}
                onChange={(e) => setSelectedProvider(e.target.value)}
                className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-2"
              >
                <option value="">All Providers</option>
                {providers.map(provider => (
                  <option key={provider.id} value={provider.id}>{provider.name}</option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <button
                onClick={() => { setSelectedDate(new Date().toISOString().split('T')[0]); setSelectedProvider(''); }}
                className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="bg-gray-900 border border-gray-700 rounded-lg overflow-hidden mb-8">
          <div className="p-6 border-b border-gray-700">
            <h2 className="text-xl font-semibold">
              Schedule for {new Date(selectedDate).toLocaleDateString()}
              {selectedProvider && ` - ${providers.find(p => p.id === parseInt(selectedProvider))?.name}`}
            </h2>
          </div>
          
          <div className="overflow-x-auto">
            {calendarView === 'day' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 p-6">
                {(selectedProvider ? [providers.find(p => p.id === parseInt(selectedProvider))] : providers).map(provider => (
                  <div key={provider.id} className="bg-gray-800 rounded-lg overflow-hidden">
                    <div className="bg-gray-700 p-4">
                      <h3 className="font-semibold text-white">{provider.name}</h3>
                      <p className="text-gray-300 text-sm">{provider.specialty}</p>
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                      {timeSlots.map(time => {
                        const appointment = getAppointmentForSlot(time, provider.id);
                        return (
                          <div key={time} className="border-b border-gray-700 p-3 min-h-[60px] flex items-center">
                            <div className="text-gray-400 text-sm w-16">{time}</div>
                            <div className="flex-1 ml-4">
                              {appointment ? (
                                <div className={`p-2 rounded text-xs ${getTypeColor(appointment.appointment_type)}`}>
                                  <div className="font-medium text-white">
                                    {appointment.first_name} {appointment.last_name}
                                  </div>
                                  <div className="text-gray-200">{appointment.appointment_type}</div>
                                  <div className="flex items-center gap-2 mt-1">
                                    <span className={`${getStatusColor(appointment.status)} capitalize`}>
                                      {appointment.status}
                                    </span>
                                    {appointment.status === 'scheduled' && (
                                      <button
                                        onClick={() => updateAppointmentStatus(appointment.id, 'completed')}
                                        className="text-green-400 hover:text-green-300 text-xs"
                                      >
                                        Mark Complete
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <div className="text-gray-600 text-xs">Available</div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Ready to Schedule Queue */}
        {referrals.length > 0 && (
          <div className="bg-gray-900 border border-gray-700 rounded-lg overflow-hidden">
            <div className="p-6 border-b border-gray-700">
              <h2 className="text-xl font-semibold">Ready to Schedule</h2>
              <p className="text-gray-400 text-sm">Referrals ready for appointment scheduling</p>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-800">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Patient</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Referring Provider</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Service</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Priority</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Received</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {referrals.map(referral => (
                    <tr key={referral.id} className="hover:bg-gray-800 transition-colors">
                      <td className="px-6 py-4">
                        <div className="text-white font-medium">
                          {referral.first_name} {referral.last_name}
                        </div>
                        <div className="text-gray-400 text-sm">{referral.phone}</div>
                      </td>
                      <td className="px-6 py-4 text-gray-300">{referral.referring_provider}</td>
                      <td className="px-6 py-4 text-gray-300">{referral.requested_service}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded text-xs ${
                          referral.priority === 'high' ? 'bg-red-600 text-white' :
                          referral.priority === 'medium' ? 'bg-yellow-600 text-white' :
                          'bg-green-600 text-white'
                        }`}>
                          {referral.priority}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-300">
                        {new Date(referral.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => {
                            setFormData({
                              ...formData,
                              patient_id: referral.patient_id,
                              referral_id: referral.id
                            });
                            setShowForm(true);
                          }}
                          className="text-purple-400 hover:text-cyan-300 text-sm"
                        >
                          Schedule
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Scheduling Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
              <h2 className="text-xl font-bold text-white mb-4">Schedule Appointment</h2>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Patient</label>
                  <select
                    value={formData.patient_id}
                    onChange={(e) => setFormData({...formData, patient_id: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    required
                  >
                    <option value="">Select Patient</option>
                    {patients.map(patient => (
                      <option key={patient.id} value={patient.id}>
                        {patient.first_name} {patient.last_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Provider</label>
                  <select
                    value={formData.provider_id}
                    onChange={(e) => setFormData({...formData, provider_id: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    required
                  >
                    <option value="">Select Provider</option>
                    {providers.map(provider => (
                      <option key={provider.id} value={provider.id}>
                        {provider.name} - {provider.specialty}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Referral (Optional)</label>
                  <select
                    value={formData.referral_id}
                    onChange={(e) => setFormData({...formData, referral_id: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                  >
                    <option value="">No Referral</option>
                    {referrals.map(referral => (
                      <option key={referral.id} value={referral.id}>
                        Referral #{referral.id} - {referral.requested_service}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Date & Time</label>
                  <input
                    type="datetime-local"
                    value={formData.scheduled_at}
                    onChange={(e) => setFormData({...formData, scheduled_at: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-300 text-sm font-medium mb-2">Duration (min)</label>
                    <input
                      type="number"
                      value={formData.duration_min}
                      onChange={(e) => setFormData({...formData, duration_min: parseInt(e.target.value)})}
                      className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                      min="15"
                      step="15"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-300 text-sm font-medium mb-2">Type</label>
                    <select
                      value={formData.appointment_type}
                      onChange={(e) => setFormData({...formData, appointment_type: e.target.value})}
                      className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    >
                      {appointmentTypes.map(type => (
                        <option key={type} value={type} className="capitalize">
                          {type.replace('_', ' ')}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Notes</label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({...formData, notes: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    rows={3}
                    placeholder="Additional notes or special instructions"
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <button
                    type="submit"
                    className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                  >
                    Schedule Appointment
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowForm(false); resetForm(); }}
                    className="bg-gray-700 hover:bg-gray-600 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Scheduling;