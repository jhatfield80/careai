import React, { useState, useEffect } from 'react';

const Wounds = () => {
  const [wounds, setWounds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingWound, setEditingWound] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    patient_id: '',
    wound_location: '',
    wound_type: '',
    status: 'active',
    initial_area_cm2: '',
    current_area_cm2: '',
    healing_rate_percent: '',
    date_onset: '',
    date_closed: '',
    time_to_closure_days: ''
  });
  const [patients, setPatients] = useState([]);

  useEffect(() => {
    fetchWounds();
    fetchPatients();
  }, []);

  const fetchWounds = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch('/api/wounds', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setWounds(data);
      }
    } catch (error) {
      console.error('Error fetching wounds:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPatients = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/patients', {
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const url = editingWound ? `/api/wounds/${editingWound.id}` : '/api/wounds';
      const method = editingWound ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      
      if (response.ok) {
        await fetchWounds();
        setShowForm(false);
        setEditingWound(null);
        resetForm();
      }
    } catch (error) {
      console.error('Error saving wound:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      patient_id: '',
      wound_location: '',
      wound_type: '',
      status: 'active',
      initial_area_cm2: '',
      current_area_cm2: '',
      healing_rate_percent: '',
      date_onset: '',
      date_closed: '',
      time_to_closure_days: ''
    });
  };

  const handleEdit = (wound) => {
    setEditingWound(wound);
    setFormData(wound);
    setShowForm(true);
  };

  const getHealingStatus = (wound) => {
    if (wound.status === 'healed') return { color: 'text-green-400', label: 'Healed' };
    if (wound.healing_rate_percent >= 80) return { color: 'text-green-400', label: 'Healing Well' };
    if (wound.healing_rate_percent >= 50) return { color: 'text-yellow-400', label: 'Progressing' };
    if (wound.healing_rate_percent >= 20) return { color: 'text-orange-400', label: 'Slow Progress' };
    return { color: 'text-red-400', label: 'Stalled' };
  };

  const stalledWounds = wounds.filter(w => w.healing_rate_percent < 20 && w.status === 'active');

  return (
    <div className="p-6 bg-gray-950 min-h-screen text-white">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">Wound Tracking</h1>
            <p className="text-gray-400 mt-1">Monitor wound healing progress and outcomes</p>
          </div>
          <button
            onClick={() => { resetForm(); setShowForm(true); }}
            className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
          >
            + Add Wound
          </button>
        </div>

        {/* Alerts for Stalled Wounds */}
        {stalledWounds.length > 0 && (
          <div className="bg-red-900/20 border border-red-600 rounded-lg p-4 mb-6">
            <div className="flex items-center gap-3 mb-2">
              <span className="text-red-400 text-xl">⚠️</span>
              <h3 className="text-red-400 font-semibold">Stalled Wound Alert</h3>
            </div>
            <p className="text-gray-300 mb-3">{stalledWounds.length} wound(s) showing poor healing progress (&lt;20%)</p>
            <div className="space-y-2">
              {stalledWounds.map(wound => (
                <div key={wound.id} className="flex items-center justify-between bg-gray-800 p-3 rounded">
                  <div>
                    <p className="text-white font-medium">{wound.name}</p>
                    <p className="text-gray-400 text-sm">
                      {wound.first_name} {wound.last_name} • {wound.wound_location}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-red-400 font-medium">{wound.healing_rate_percent}% healed</p>
                    <p className="text-gray-400 text-sm">
                      {Math.round((new Date() - new Date(wound.date_onset)) / (1000 * 60 * 60 * 24))} days open
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
            <div className="text-2xl font-bold text-white">{wounds.length}</div>
            <div className="text-gray-400 text-sm">Total Wounds</div>
          </div>
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
            <div className="text-2xl font-bold text-green-400">
              {wounds.filter(w => w.status === 'healed').length}
            </div>
            <div className="text-gray-400 text-sm">Healed</div>
          </div>
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
            <div className="text-2xl font-bold text-yellow-400">
              {wounds.filter(w => w.status === 'active').length}
            </div>
            <div className="text-gray-400 text-sm">Active</div>
          </div>
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
            <div className="text-2xl font-bold text-purple-400">
              {wounds.length > 0 
                ? Math.round(wounds.filter(w => w.healing_rate_percent).reduce((acc, w) => acc + parseFloat(w.healing_rate_percent || 0), 0) / wounds.filter(w => w.healing_rate_percent).length)
                : 0}%
            </div>
            <div className="text-gray-400 text-sm">Avg Healing Rate</div>
          </div>
        </div>

        {/* Wounds Table */}
        <div className="bg-gray-900 border border-gray-700 rounded-lg overflow-hidden">
          <div className="p-6 border-b border-gray-700">
            <h2 className="text-xl font-semibold">All Wounds</h2>
          </div>
          
          {loading ? (
            <div className="p-8 text-center text-gray-400">Loading wounds...</div>
          ) : wounds.length === 0 ? (
            <div className="p-8 text-center text-gray-400">No wounds found</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-800">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Patient</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Wound</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Location</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Type</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Healing Rate</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Days Open</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {wounds.map(wound => {
                    const healingStatus = getHealingStatus(wound);
                    const daysOpen = Math.round((new Date() - new Date(wound.date_onset)) / (1000 * 60 * 60 * 24));
                    
                    return (
                      <tr key={wound.id} className="hover:bg-gray-800 transition-colors">
                        <td className="px-6 py-4">
                          <div className="text-white font-medium">
                            {wound.first_name} {wound.last_name}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-white font-medium">{wound.name}</div>
                        </td>
                        <td className="px-6 py-4 text-gray-300">{wound.wound_location}</td>
                        <td className="px-6 py-4 text-gray-300">{wound.wound_type}</td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-20 bg-gray-700 rounded-full h-2">
                              <div 
                                className={`h-2 rounded-full ${healingStatus.color.replace('text-', 'bg-')}`}
                                style={{ width: `${wound.healing_rate_percent || 0}%` }}
                              ></div>
                            </div>
                            <span className={`text-sm ${healingStatus.color}`}>
                              {wound.healing_rate_percent || 0}%
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`${healingStatus.color} text-sm font-medium`}>
                            {healingStatus.label}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-gray-300">{daysOpen}</td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => handleEdit(wound)}
                            className="text-purple-400 hover:text-cyan-300 text-sm"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
              <h2 className="text-xl font-bold text-white mb-4">
                {editingWound ? 'Edit Wound' : 'Add New Wound'}
              </h2>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Wound Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    required
                  />
                </div>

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
                  <label className="block text-gray-300 text-sm font-medium mb-2">Location</label>
                  <input
                    type="text"
                    value={formData.wound_location}
                    onChange={(e) => setFormData({...formData, wound_location: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    placeholder="e.g., Left heel, Right forearm"
                  />
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Type</label>
                  <select
                    value={formData.wound_type}
                    onChange={(e) => setFormData({...formData, wound_type: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                  >
                    <option value="">Select Type</option>
                    <option value="pressure_ulcer">Pressure Ulcer</option>
                    <option value="diabetic_foot">Diabetic Foot</option>
                    <option value="venous_leg">Venous Leg Ulcer</option>
                    <option value="surgical">Surgical</option>
                    <option value="traumatic">Traumatic</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-300 text-sm font-medium mb-2">Initial Area (cm²)</label>
                    <input
                      type="number"
                      value={formData.initial_area_cm2}
                      onChange={(e) => setFormData({...formData, initial_area_cm2: e.target.value})}
                      className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                      step="0.1"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-300 text-sm font-medium mb-2">Current Area (cm²)</label>
                    <input
                      type="number"
                      value={formData.current_area_cm2}
                      onChange={(e) => setFormData({...formData, current_area_cm2: e.target.value})}
                      className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                      step="0.1"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Healing Rate %</label>
                  <input
                    type="number"
                    value={formData.healing_rate_percent}
                    onChange={(e) => setFormData({...formData, healing_rate_percent: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    min="0"
                    max="100"
                    step="1"
                  />
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({...formData, status: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                  >
                    <option value="active">Active</option>
                    <option value="healed">Healed</option>
                    <option value="stalled">Stalled</option>
                    <option value="deteriorating">Deteriorating</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-300 text-sm font-medium mb-2">Date Onset</label>
                    <input
                      type="date"
                      value={formData.date_onset}
                      onChange={(e) => setFormData({...formData, date_onset: e.target.value})}
                      className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-300 text-sm font-medium mb-2">Date Closed</label>
                    <input
                      type="date"
                      value={formData.date_closed}
                      onChange={(e) => setFormData({...formData, date_closed: e.target.value})}
                      className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    />
                  </div>
                </div>

                <div className="flex gap-4 pt-4">
                  <button
                    type="submit"
                    className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                  >
                    {editingWound ? 'Update' : 'Create'} Wound
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowForm(false); setEditingWound(null); resetForm(); }}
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

export default Wounds;