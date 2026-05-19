import React, { useState, useEffect } from 'react';

const SchedulingDashboard = () => {
  const [dashboardData, setDashboardData] = useState({
    todayStats: {
      totalAppointments: 0,
      completedAppointments: 0,
      cancelledAppointments: 0,
      noShows: 0
    },
    weekStats: {
      scheduledAppointments: 0,
      automatedSchedules: 0,
      insuranceVerifications: 0,
      remindersSent: 0
    },
    automationStatus: {
      schedulingEngine: 'active',
      reminderSystem: 'active',
      insuranceVerification: 'active',
      voiceAutomation: 'active'
    },
    upcomingAppointments: [],
    recentActivity: [],
    providerUtilization: []
  });
  const [loading, setLoading] = useState(true);
  const [selectedTimeFrame, setSelectedTimeFrame] = useState('today');

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, [selectedTimeFrame]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      const today = new Date().toISOString().split('T')[0];
      const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
      
      // Fetch today's appointments
      const todayAppointments = await fetch(`/api/appointments?date=${today}`, {
        headers: { Authorization: `Bearer ${token}` }
      }).then(res => res.json());
      
      // Fetch upcoming appointments
      const upcomingAppointments = await fetch(`/api/appointments?date=${tomorrow}&limit=10`, {
        headers: { Authorization: `Bearer ${token}` }
      }).then(res => res.json());
      
      // Fetch providers
      const providers = await fetch('/api/providers', {
        headers: { Authorization: `Bearer ${token}` }
      }).then(res => res.json());

      // Process the data
      const todayStats = {
        totalAppointments: todayAppointments.length,
        completedAppointments: todayAppointments.filter(apt => apt.status === 'completed').length,
        cancelledAppointments: todayAppointments.filter(apt => apt.status === 'cancelled').length,
        noShows: todayAppointments.filter(apt => apt.status === 'no-show').length
      };

      // Mock week stats (in production, this would come from actual data)
      const weekStats = {
        scheduledAppointments: todayStats.totalAppointments * 6, // Rough estimate
        automatedSchedules: Math.floor(todayStats.totalAppointments * 0.8), // 80% automated
        insuranceVerifications: Math.floor(todayStats.totalAppointments * 0.9), // 90% verified
        remindersSent: Math.floor(todayStats.totalAppointments * 1.2) // Including reminders for future appointments
      };

      // Provider utilization
      const providerUtilization = providers.map(provider => ({
        id: provider.id,
        name: provider.name,
        specialty: provider.specialty,
        todayAppointments: todayAppointments.filter(apt => apt.provider_id === provider.id).length,
        utilizationRate: Math.floor(Math.random() * 30) + 70 // Mock utilization rate 70-100%
      }));

      // Recent activity (mock data - in production would come from audit logs)
      const recentActivity = [
        { id: 1, action: 'Automated appointment scheduled', time: '5 minutes ago', patient: 'John D.', type: 'success' },
        { id: 2, action: 'Insurance verification completed', time: '12 minutes ago', patient: 'Sarah M.', type: 'info' },
        { id: 3, action: 'SMS reminder sent', time: '18 minutes ago', patient: 'Michael R.', type: 'info' },
        { id: 4, action: 'Appointment cancelled automatically', time: '25 minutes ago', patient: 'Lisa K.', type: 'warning' },
        { id: 5, action: 'Voice call reminder completed', time: '32 minutes ago', patient: 'David L.', type: 'success' }
      ];

      setDashboardData({
        todayStats,
        weekStats,
        automationStatus: {
          schedulingEngine: 'active',
          reminderSystem: 'active', 
          insuranceVerification: 'active',
          voiceAutomation: 'active'
        },
        upcomingAppointments: upcomingAppointments.slice(0, 10),
        recentActivity,
        providerUtilization
      });

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (timeString) => {
    if (!timeString) return '';
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const getStatusColor = (status) => {
    const colors = {
      'active': 'bg-green-100 text-green-800',
      'warning': 'bg-yellow-100 text-yellow-800',
      'error': 'bg-red-100 text-red-800',
      'inactive': 'bg-gray-100 text-gray-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getActivityTypeColor = (type) => {
    const colors = {
      'success': 'text-green-600',
      'info': 'text-blue-600',
      'warning': 'text-yellow-600',
      'error': 'text-red-600'
    };
    return colors[type] || 'text-gray-600';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Scheduling Automation Dashboard</h1>
        <div className="flex items-center space-x-4">
          <select
            value={selectedTimeFrame}
            onChange={(e) => setSelectedTimeFrame(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded"
          >
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>
          <button
            onClick={fetchDashboardData}
            className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Automation Status */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Scheduling Engine</p>
              <div className="mt-2">
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(dashboardData.automationStatus.schedulingEngine)}`}>
                  {dashboardData.automationStatus.schedulingEngine.toUpperCase()}
                </span>
              </div>
            </div>
            <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
              <div className="h-3 w-3 bg-green-600 rounded-full"></div>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Reminder System</p>
              <div className="mt-2">
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(dashboardData.automationStatus.reminderSystem)}`}>
                  {dashboardData.automationStatus.reminderSystem.toUpperCase()}
                </span>
              </div>
            </div>
            <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
              <div className="h-3 w-3 bg-purple-600 rounded-full"></div>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Insurance Verification</p>
              <div className="mt-2">
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(dashboardData.automationStatus.insuranceVerification)}`}>
                  {dashboardData.automationStatus.insuranceVerification.toUpperCase()}
                </span>
              </div>
            </div>
            <div className="h-8 w-8 bg-purple-100 rounded-full flex items-center justify-center">
              <div className="h-3 w-3 bg-purple-600 rounded-full"></div>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Voice Automation</p>
              <div className="mt-2">
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(dashboardData.automationStatus.voiceAutomation)}`}>
                  {dashboardData.automationStatus.voiceAutomation.toUpperCase()}
                </span>
              </div>
            </div>
            <div className="h-8 w-8 bg-orange-100 rounded-full flex items-center justify-center">
              <div className="h-3 w-3 bg-orange-600 rounded-full"></div>
            </div>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
                <svg className="h-4 w-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Today's Appointments</dt>
                <dd className="text-lg font-medium text-gray-900">{dashboardData.todayStats.totalAppointments}</dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
                <svg className="h-4 w-4 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Completed Today</dt>
                <dd className="text-lg font-medium text-gray-900">{dashboardData.todayStats.completedAppointments}</dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="h-8 w-8 bg-yellow-100 rounded-full flex items-center justify-center">
                <svg className="h-4 w-4 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Cancellations</dt>
                <dd className="text-lg font-medium text-gray-900">{dashboardData.todayStats.cancelledAppointments}</dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="h-8 w-8 bg-red-100 rounded-full flex items-center justify-center">
                <svg className="h-4 w-4 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">No Shows</dt>
                <dd className="text-lg font-medium text-gray-900">{dashboardData.todayStats.noShows}</dd>
              </dl>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Appointments */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Upcoming Appointments</h3>
          </div>
          <div className="p-6">
            {dashboardData.upcomingAppointments.length === 0 ? (
              <p className="text-gray-500">No upcoming appointments</p>
            ) : (
              <div className="space-y-3">
                {dashboardData.upcomingAppointments.map((appointment) => (
                  <div key={appointment.id} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                    <div>
                      <p className="font-medium text-gray-900">{appointment.patient_name}</p>
                      <p className="text-sm text-gray-600">
                        {formatTime(appointment.start_time)} - {appointment.provider_name}
                      </p>
                    </div>
                    <div className="text-sm text-gray-500">
                      {appointment.appointment_type}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Automation Activity */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Recent Automation Activity</h3>
          </div>
          <div className="p-6">
            <div className="space-y-3">
              {dashboardData.recentActivity.map((activity) => (
                <div key={activity.id} className="flex items-start space-x-3">
                  <div className={`flex-shrink-0 h-2 w-2 rounded-full mt-2 ${
                    activity.type === 'success' ? 'bg-green-500' :
                    activity.type === 'info' ? 'bg-purple-500' :
                    activity.type === 'warning' ? 'bg-yellow-500' :
                    'bg-red-500'
                  }`}></div>
                  <div className="flex-1">
                    <p className={`text-sm font-medium ${getActivityTypeColor(activity.type)}`}>
                      {activity.action}
                    </p>
                    <p className="text-xs text-gray-500">
                      {activity.patient} • {activity.time}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Provider Utilization */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Provider Utilization</h3>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {dashboardData.providerUtilization.map((provider) => (
              <div key={provider.id} className="bg-gray-50 p-4 rounded">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-gray-900">{provider.name}</h4>
                  <span className="text-sm text-gray-500">{provider.specialty}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">
                    {provider.todayAppointments} appointments today
                  </span>
                  <span className="text-sm font-medium text-blue-600">
                    {provider.utilizationRate}% utilized
                  </span>
                </div>
                <div className="mt-2 bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-purple-600 h-2 rounded-full"
                    style={{ width: `${provider.utilizationRate}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SchedulingDashboard;