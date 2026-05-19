import React, { useState, useEffect } from 'react';

const Staff = () => {
  const [staff, setStaff] = useState([]);
  const [jobRoles, setJobRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    department: '',
    position: '',
    start_date: '',
    status: 'active',
    hourly_rate: '',
    manager: '',
    location: '',
    skills: ''
  });

  const departments = [
    'Clinical',
    'Administrative', 
    'Operations',
    'IT',
    'Finance',
    'HR',
    'Quality',
    'Compliance'
  ];

  const statusColors = {
    active: 'text-green-400',
    inactive: 'text-gray-400',
    on_leave: 'text-yellow-400',
    terminated: 'text-red-400'
  };

  useEffect(() => {
    fetchStaff();
    fetchJobRoles();
  }, []);

  const fetchStaff = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch('/api/staff', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setStaff(data);
      }
    } catch (error) {
      console.error('Error fetching staff:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchJobRoles = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/job-roles', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setJobRoles(data);
      }
    } catch (error) {
      console.error('Error fetching job roles:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const url = editingStaff ? `/api/staff/${editingStaff.id}` : '/api/staff';
      const method = editingStaff ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      
      if (response.ok) {
        await fetchStaff();
        setShowForm(false);
        setEditingStaff(null);
        resetForm();
      }
    } catch (error) {
      console.error('Error saving staff member:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      department: '',
      position: '',
      start_date: '',
      status: 'active',
      hourly_rate: '',
      manager: '',
      location: '',
      skills: ''
    });
  };

  const handleEdit = (staffMember) => {
    setEditingStaff(staffMember);
    setFormData({
      ...staffMember,
      start_date: staffMember.start_date ? new Date(staffMember.start_date).toISOString().split('T')[0] : ''
    });
    setShowForm(true);
  };

  const filteredStaff = selectedDepartment 
    ? staff.filter(s => s.department === selectedDepartment)
    : staff;

  const staffByDepartment = departments.map(dept => ({
    department: dept,
    count: staff.filter(s => s.department === dept).length,
    active: staff.filter(s => s.department === dept && s.status === 'active').length
  }));

  const totalPayroll = staff
    .filter(s => s.status === 'active' && s.hourly_rate)
    .reduce((sum, s) => sum + parseFloat(s.hourly_rate || 0) * 40 * 4, 0); // Assuming 40 hours/week, 4 weeks/month

  return (
    <div className="p-6 bg-gray-950 min-h-screen text-white">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">Staff Directory</h1>
            <p className="text-gray-400 mt-1">Manage team members and organizational structure</p>
          </div>
          <button
            onClick={() => { resetForm(); setShowForm(true); }}
            className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
          >
            + Add Staff Member
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
            <div className="text-2xl font-bold text-white">{staff.length}</div>
            <div className="text-gray-400 text-sm">Total Staff</div>
          </div>
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
            <div className="text-2xl font-bold text-green-400">
              {staff.filter(s => s.status === 'active').length}
            </div>
            <div className="text-gray-400 text-sm">Active</div>
          </div>
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
            <div className="text-2xl font-bold text-yellow-400">
              {staff.filter(s => s.status === 'on_leave').length}
            </div>
            <div className="text-gray-400 text-sm">On Leave</div>
          </div>
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
            <div className="text-2xl font-bold text-purple-400">
              ${totalPayroll.toLocaleString()}
            </div>
            <div className="text-gray-400 text-sm">Monthly Payroll</div>
          </div>
        </div>

        {/* Department Breakdown */}
        <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Staff by Department</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {staffByDepartment.filter(dept => dept.count > 0).map(dept => (
              <div key={dept.department} className="bg-gray-800 rounded-lg p-4">
                <div className="text-lg font-bold text-white">{dept.count}</div>
                <div className="text-gray-400 text-sm">{dept.department}</div>
                <div className="text-green-400 text-xs">{dept.active} active</div>
              </div>
            ))}
          </div>
        </div>

        {/* Filters */}
        <div className="bg-gray-900 border border-gray-700 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-4">
            <label className="text-gray-300 text-sm font-medium">Filter by Department:</label>
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-2"
            >
              <option value="">All Departments</option>
              {departments.map(dept => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
            {selectedDepartment && (
              <button
                onClick={() => setSelectedDepartment('')}
                className="text-purple-400 hover:text-cyan-300 text-sm"
              >
                Clear Filter
              </button>
            )}
          </div>
        </div>

        {/* Staff Grid */}
        {loading ? (
          <div className="p-8 text-center text-gray-400">Loading staff...</div>
        ) : filteredStaff.length === 0 ? (
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-8 text-center text-gray-400">
            {selectedDepartment ? `No staff found in ${selectedDepartment} department` : 'No staff members found'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {filteredStaff.map(member => (
              <div key={member.id} className="bg-gray-900 border border-gray-700 rounded-lg p-6 hover:border-gray-600 transition-colors">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                      {member.name.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white">{member.name}</h3>
                      <p className="text-gray-400 text-sm">{member.position}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`${statusColors[member.status]} text-xs px-2 py-1 rounded capitalize`}>
                      {member.status.replace('_', ' ')}
                    </span>
                    <button
                      onClick={() => handleEdit(member)}
                      className="text-gray-400 hover:text-white text-sm"
                    >
                      ⚙️
                    </button>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-gray-400">📧</span>
                    <span className="text-gray-300">{member.email}</span>
                  </div>
                  {member.phone && (
                    <div className="flex items-center gap-2">
                      <span className="text-gray-400">📞</span>
                      <span className="text-gray-300">{member.phone}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <span className="text-gray-400">🏢</span>
                    <span className="text-gray-300">{member.department}</span>
                  </div>
                  {member.location && (
                    <div className="flex items-center gap-2">
                      <span className="text-gray-400">📍</span>
                      <span className="text-gray-300">{member.location}</span>
                    </div>
                  )}
                  {member.hourly_rate && (
                    <div className="flex items-center gap-2">
                      <span className="text-gray-400">💰</span>
                      <span className="text-green-400">${member.hourly_rate}/hr</span>
                    </div>
                  )}
                </div>

                {member.skills && (
                  <div className="mt-4">
                    <div className="text-gray-400 text-xs mb-2">Skills:</div>
                    <div className="flex flex-wrap gap-1">
                      {member.skills.split(',').map((skill, idx) => (
                        <span key={idx} className="bg-gray-800 text-gray-300 px-2 py-1 rounded text-xs">
                          {skill.trim()}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {member.start_date && (
                  <div className="mt-4 text-xs text-gray-500">
                    Started: {new Date(member.start_date).toLocaleDateString()}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Job Roles Summary */}
        {jobRoles.length > 0 && (
          <div className="bg-gray-900 border border-gray-700 rounded-lg overflow-hidden">
            <div className="p-6 border-b border-gray-700">
              <h2 className="text-xl font-semibold">Job Roles & Responsibilities</h2>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-800">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Role</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Department</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Level</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Responsibilities</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Required Skills</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {jobRoles.map(role => (
                    <tr key={role.id} className="hover:bg-gray-800 transition-colors">
                      <td className="px-6 py-4">
                        <div className="text-white font-medium">{role.title}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="bg-gray-700 text-gray-300 px-2 py-1 rounded text-xs">
                          {role.department}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-300">{role.level}</td>
                      <td className="px-6 py-4">
                        <div className="text-gray-300 max-w-xs truncate">{role.responsibilities}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-gray-300 max-w-xs truncate">{role.required_skills}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
              <h2 className="text-xl font-bold text-white mb-4">
                {editingStaff ? 'Edit Staff Member' : 'Add New Staff Member'}
              </h2>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Full Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    required
                  />
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-300 text-sm font-medium mb-2">Phone</label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({...formData, phone: e.target.value})}
                      className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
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
                      <option value="inactive">Inactive</option>
                      <option value="on_leave">On Leave</option>
                      <option value="terminated">Terminated</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Department</label>
                  <select
                    value={formData.department}
                    onChange={(e) => setFormData({...formData, department: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    required
                  >
                    <option value="">Select Department</option>
                    {departments.map(dept => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Position</label>
                  <input
                    type="text"
                    value={formData.position}
                    onChange={(e) => setFormData({...formData, position: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-300 text-sm font-medium mb-2">Start Date</label>
                    <input
                      type="date"
                      value={formData.start_date}
                      onChange={(e) => setFormData({...formData, start_date: e.target.value})}
                      className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-300 text-sm font-medium mb-2">Hourly Rate</label>
                    <input
                      type="number"
                      value={formData.hourly_rate}
                      onChange={(e) => setFormData({...formData, hourly_rate: e.target.value})}
                      className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                      step="0.01"
                      placeholder="0.00"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Manager</label>
                  <input
                    type="text"
                    value={formData.manager}
                    onChange={(e) => setFormData({...formData, manager: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                  />
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Location</label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({...formData, location: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    placeholder="e.g., Main Office, Remote, Field"
                  />
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Skills</label>
                  <input
                    type="text"
                    value={formData.skills}
                    onChange={(e) => setFormData({...formData, skills: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    placeholder="Comma-separated list"
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <button
                    type="submit"
                    className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                  >
                    {editingStaff ? 'Update' : 'Add'} Staff Member
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowForm(false); setEditingStaff(null); resetForm(); }}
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

export default Staff;