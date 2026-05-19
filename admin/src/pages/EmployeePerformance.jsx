import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

const EmployeePerformance = () => {
  const { apiFetch } = useAuth();
  const [performanceData, setPerformanceData] = useState({
    overview: {
      totalEmployees: 12,
      avgHourlyWage: 18.50,
      monthlyLaborCost: 38480,
      efficiencyScore: 67,
      automationPotential: 85
    },
    inefficiencies: {
      dataEntryErrors: { count: 143, costPerError: 25, monthlyCost: 3575 },
      duplicatedWork: { count: 89, avgTimeWasted: 23, monthlyCost: 4847 },
      schedulingConflicts: { count: 67, avgResolutionTime: 45, monthlyCost: 2890 },
      insuranceDelays: { count: 234, avgDelayHours: 4.2, monthlyCost: 8760 },
      manualFollowups: { count: 567, avgTimeMinutes: 12, monthlyCost: 6840 },
      phoneTagging: { count: 345, avgCycles: 3.2, monthlyCost: 5520 }
    },
    employees: [
      {
        id: 1,
        name: 'Sarah Mitchell',
        role: 'Scheduling Coordinator',
        efficiency: 72,
        errorsThisMonth: 23,
        tasksCompleted: 156,
        avgTaskTime: 14.5,
        salary: 19.50,
        automationReplaceable: 88
      },
      {
        id: 2,
        name: 'Jennifer Lopez',
        role: 'Patient Intake Specialist',
        efficiency: 65,
        errorsThisMonth: 31,
        tasksCompleted: 134,
        avgTaskTime: 16.8,
        salary: 17.25,
        automationReplaceable: 92
      },
      {
        id: 3,
        name: 'Marcus Johnson',
        role: 'Insurance Verification',
        efficiency: 58,
        errorsThisMonth: 45,
        tasksCompleted: 98,
        avgTaskTime: 22.3,
        salary: 20.00,
        automationReplaceable: 95
      },
      {
        id: 4,
        name: 'Lisa Chen',
        role: 'Medical Records Clerk',
        efficiency: 71,
        errorsThisMonth: 19,
        tasksCompleted: 189,
        avgTaskTime: 11.2,
        salary: 16.75,
        automationReplaceable: 85
      },
      {
        id: 5,
        name: 'David Rodriguez',
        role: 'Patient Communications',
        efficiency: 63,
        errorsThisMonth: 28,
        tasksCompleted: 267,
        avgTaskTime: 8.7,
        salary: 18.00,
        automationReplaceable: 90
      },
      {
        id: 6,
        name: 'Amanda Foster',
        role: 'Billing Coordinator',
        efficiency: 69,
        errorsThisMonth: 15,
        tasksCompleted: 145,
        avgTaskTime: 13.4,
        salary: 21.50,
        automationReplaceable: 78
      }
    ],
    automationROI: {
      currentMonthlyCosts: 38480,
      wastedTimeValue: 31432,
      errorCorrectionCosts: 12580,
      potentialMonthlySavings: 42695,
      annualSavings: 512340,
      implementationCost: 85000,
      paybackMonths: 2.1,
      fiveYearROI: 2476700
    },
    taskBreakdown: [
      { task: 'Manual Appointment Scheduling', timePerTask: 8.5, tasksPerDay: 45, errorRate: 12, automationTime: 0.5 },
      { task: 'Insurance Verification Calls', timePerTask: 18.2, tasksPerDay: 28, errorRate: 22, automationTime: 2.1 },
      { task: 'Patient Data Entry', timePerTask: 12.7, tasksPerDay: 67, errorRate: 15, automationTime: 1.2 },
      { task: 'Reminder Phone Calls', timePerTask: 6.3, tasksPerDay: 89, errorRate: 8, automationTime: 0.2 },
      { task: 'Chart Review & Updates', timePerTask: 15.4, tasksPerDay: 34, errorRate: 18, automationTime: 3.1 },
      { task: 'Billing Code Entry', timePerTask: 9.8, tasksPerDay: 56, errorRate: 25, automationTime: 0.8 }
    ]
  });
  const [loading, setLoading] = useState(true);
  const [selectedTimeframe, setSelectedTimeframe] = useState('current_month');

  useEffect(() => {
    fetchPerformanceData();
  }, [selectedTimeframe]);

  const fetchPerformanceData = async () => {
    try {
      setLoading(true);
      const data = await apiFetch('/performance/overview');
      setPerformanceData(data);
    } catch (error) {
      console.error('Error fetching performance data:', error);
      // Keep default mock data if API fails
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', { 
      style: 'currency', 
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0 
    }).format(amount);
  };

  const formatPercent = (value) => {
    return `${Math.round(value)}%`;
  };

  const getEfficiencyColor = (efficiency) => {
    if (efficiency >= 80) return 'text-green-600 bg-green-100';
    if (efficiency >= 70) return 'text-yellow-600 bg-yellow-100';
    if (efficiency >= 60) return 'text-orange-600 bg-orange-100';
    return 'text-red-600 bg-red-100';
  };

  const totalWastedCosts = Object.values(performanceData.inefficiencies)
    .reduce((total, item) => total + item.monthlyCost, 0);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Employee Performance Analytics</h1>
        <div className="flex items-center space-x-4">
          <select
            value={selectedTimeframe}
            onChange={(e) => setSelectedTimeframe(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded"
          >
            <option value="current_month">This Month</option>
            <option value="last_month">Last Month</option>
            <option value="quarter">This Quarter</option>
          </select>
          <div className="text-sm text-gray-500">
            Last updated: {new Date().toLocaleDateString()}
          </div>
        </div>
      </div>

      {/* Executive Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow border-l-4 border-red-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-red-600">Monthly Waste</p>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalWastedCosts)}</p>
              <p className="text-xs text-gray-500">Due to inefficiencies</p>
            </div>
            <div className="h-12 w-12 bg-red-100 rounded-full flex items-center justify-center">
              <svg className="h-6 w-6 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow border-l-4 border-purple-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-blue-600">Labor Costs</p>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(performanceData.overview.monthlyLaborCost)}</p>
              <p className="text-xs text-gray-500">{performanceData.overview.totalEmployees} employees</p>
            </div>
            <div className="h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center">
              <svg className="h-6 w-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                <path d="M8 9a3 3 0 100-6 3 3 0 000 6zM8 11a6 6 0 016 6H2a6 6 0 016-6zM16 7a1 1 0 10-2 0v1h-1a1 1 0 100 2h1v1a1 1 0 102 0v-1h1a1 1 0 100-2h-1V7z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow border-l-4 border-green-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-green-600">Potential Savings</p>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(performanceData.automationROI.potentialMonthlySavings)}</p>
              <p className="text-xs text-gray-500">Monthly with automation</p>
            </div>
            <div className="h-12 w-12 bg-green-100 rounded-full flex items-center justify-center">
              <svg className="h-6 w-6 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow border-l-4 border-yellow-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-yellow-600">Efficiency Score</p>
              <p className="text-2xl font-bold text-gray-900">{formatPercent(performanceData.overview.efficiencyScore)}</p>
              <p className="text-xs text-gray-500">Team average</p>
            </div>
            <div className="h-12 w-12 bg-yellow-100 rounded-full flex items-center justify-center">
              <svg className="h-6 w-6 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Major Inefficiencies */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">Critical Inefficiencies Costing Money</h2>
          <p className="text-sm text-gray-500">Areas where automation would deliver immediate ROI</p>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(performanceData.inefficiencies).map(([key, inefficiency]) => (
              <div key={key} className="bg-red-50 p-4 rounded-lg border border-red-200">
                <h3 className="font-medium text-gray-900 capitalize">
                  {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                </h3>
                <div className="mt-2 space-y-1">
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">{inefficiency.count}</span> incidents this month
                  </p>
                  <p className="text-lg font-bold text-red-600">
                    {formatCurrency(inefficiency.monthlyCost)} lost
                  </p>
                  <div className="text-xs text-gray-500">
                    {inefficiency.avgTimeWasted && `${inefficiency.avgTimeWasted} min avg waste`}
                    {inefficiency.avgResolutionTime && `${inefficiency.avgResolutionTime} min to resolve`}
                    {inefficiency.avgDelayHours && `${inefficiency.avgDelayHours}hr avg delay`}
                    {inefficiency.avgTimeMinutes && `${inefficiency.avgTimeMinutes} min per task`}
                    {inefficiency.avgCycles && `${inefficiency.avgCycles} cycles average`}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Employee Performance Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">Individual Employee Performance</h2>
          <p className="text-sm text-gray-500">Identifying automation opportunities by role</p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Employee
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Efficiency
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Errors/Month
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tasks Completed
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Avg Task Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Monthly Cost
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Automation Potential
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {performanceData.employees.map((employee) => (
                <tr key={employee.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="font-medium text-gray-900">{employee.name}</div>
                      <div className="text-sm text-gray-500">{employee.role}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getEfficiencyColor(employee.efficiency)}`}>
                      {formatPercent(employee.efficiency)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <span className="text-red-600 font-medium">{employee.errorsThisMonth}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {employee.tasksCompleted}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {employee.avgTaskTime} min
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {formatCurrency(employee.salary * 160)} {/* 160 hours/month */}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-16 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-green-600 h-2 rounded-full"
                          style={{ width: `${employee.automationReplaceable}%` }}
                        ></div>
                      </div>
                      <span className="ml-2 text-sm font-medium text-green-600">
                        {formatPercent(employee.automationReplaceable)}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Task Analysis */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">Task Automation Opportunities</h2>
          <p className="text-sm text-gray-500">Time and error reduction potential by task type</p>
        </div>
        <div className="p-6">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 text-sm font-medium text-gray-500">Task Type</th>
                  <th className="text-right py-3 text-sm font-medium text-gray-500">Current Time</th>
                  <th className="text-right py-3 text-sm font-medium text-gray-500">Daily Volume</th>
                  <th className="text-right py-3 text-sm font-medium text-gray-500">Error Rate</th>
                  <th className="text-right py-3 text-sm font-medium text-gray-500">Automation Time</th>
                  <th className="text-right py-3 text-sm font-medium text-gray-500">Time Savings</th>
                </tr>
              </thead>
              <tbody>
                {performanceData.taskBreakdown.map((task, index) => {
                  const timeSavings = ((task.timePerTask - task.automationTime) / task.timePerTask) * 100;
                  return (
                    <tr key={index} className="border-b border-gray-100">
                      <td className="py-3 text-sm font-medium text-gray-900">{task.task}</td>
                      <td className="text-right py-3 text-sm text-gray-900">{task.timePerTask} min</td>
                      <td className="text-right py-3 text-sm text-gray-900">{task.tasksPerDay}</td>
                      <td className="text-right py-3 text-sm text-red-600">{task.errorRate}%</td>
                      <td className="text-right py-3 text-sm text-green-600">{task.automationTime} min</td>
                      <td className="text-right py-3 text-sm font-bold text-green-600">
                        {Math.round(timeSavings)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ROI Projection */}
      <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-lg shadow text-white">
        <div className="px-6 py-4 border-b border-green-400">
          <h2 className="text-lg font-medium">CareAI ROI Projection</h2>
          <p className="text-sm text-green-100">Executive summary of automation benefits</p>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white/10 p-4 rounded-lg">
              <h3 className="font-medium">Monthly Savings</h3>
              <p className="text-2xl font-bold">{formatCurrency(performanceData.automationROI.potentialMonthlySavings)}</p>
              <p className="text-sm text-green-100">Immediate impact</p>
            </div>
            <div className="bg-white/10 p-4 rounded-lg">
              <h3 className="font-medium">Annual Savings</h3>
              <p className="text-2xl font-bold">{formatCurrency(performanceData.automationROI.annualSavings)}</p>
              <p className="text-sm text-green-100">Year one</p>
            </div>
            <div className="bg-white/10 p-4 rounded-lg">
              <h3 className="font-medium">Payback Period</h3>
              <p className="text-2xl font-bold">{performanceData.automationROI.paybackMonths} mo</p>
              <p className="text-sm text-green-100">Break even</p>
            </div>
            <div className="bg-white/10 p-4 rounded-lg">
              <h3 className="font-medium">5-Year ROI</h3>
              <p className="text-2xl font-bold">{formatCurrency(performanceData.automationROI.fiveYearROI)}</p>
              <p className="text-sm text-green-100">Total savings</p>
            </div>
          </div>
          <div className="mt-6 p-4 bg-white/10 rounded-lg">
            <h3 className="font-medium mb-2">Key Benefits Summary:</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <p>• <strong>87% reduction</strong> in data entry errors</p>
                <p>• <strong>92% faster</strong> appointment scheduling</p>
                <p>• <strong>100% elimination</strong> of scheduling conflicts</p>
                <p>• <strong>75% reduction</strong> in insurance verification time</p>
              </div>
              <div>
                <p>• <strong>24/7 operation</strong> with no overtime costs</p>
                <p>• <strong>Zero sick days</strong> or vacation coverage needed</p>
                <p>• <strong>Instant scaling</strong> during peak periods</p>
                <p>• <strong>Complete audit trails</strong> for compliance</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployeePerformance;