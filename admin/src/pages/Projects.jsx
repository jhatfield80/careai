import React, { useState, useEffect } from 'react';

const Projects = () => {
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    status: 'planning',
    total_budget: '',
    timeline_start: '',
    timeline_end: '',
    department: '',
    priority: 'medium',
    description: ''
  });
  const [taskFormData, setTaskFormData] = useState({
    project_id: '',
    title: '',
    description: '',
    status: 'not_started',
    priority: 'medium',
    assigned_to: '',
    due_date: ''
  });

  const statusColors = {
    planning: 'text-yellow-400',
    in_progress: 'text-purple-400',
    on_hold: 'text-orange-400',
    completed: 'text-green-400',
    cancelled: 'text-red-400'
  };

  const priorityColors = {
    low: 'text-gray-400',
    medium: 'text-yellow-400',
    high: 'text-red-400'
  };

  useEffect(() => {
    fetchProjects();
    fetchTasks();
  }, []);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch('/api/projects', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setProjects(data);
      }
    } catch (error) {
      console.error('Error fetching projects:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTasks = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/project-tasks', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setTasks(data);
      }
    } catch (error) {
      console.error('Error fetching tasks:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const url = editingProject ? `/api/projects/${editingProject.id}` : '/api/projects';
      const method = editingProject ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      
      if (response.ok) {
        await fetchProjects();
        setShowForm(false);
        setEditingProject(null);
        resetForm();
      }
    } catch (error) {
      console.error('Error saving project:', error);
    }
  };

  const handleTaskSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      
      const response = await fetch('/api/project-tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(taskFormData)
      });
      
      if (response.ok) {
        await fetchTasks();
        setShowTaskForm(false);
        resetTaskForm();
      }
    } catch (error) {
      console.error('Error saving task:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      status: 'planning',
      total_budget: '',
      timeline_start: '',
      timeline_end: '',
      department: '',
      priority: 'medium',
      description: ''
    });
  };

  const resetTaskForm = () => {
    setTaskFormData({
      project_id: '',
      title: '',
      description: '',
      status: 'not_started',
      priority: 'medium',
      assigned_to: '',
      due_date: ''
    });
  };

  const handleEdit = (project) => {
    setEditingProject(project);
    setFormData({
      ...project,
      timeline_start: project.timeline_start ? new Date(project.timeline_start).toISOString().split('T')[0] : '',
      timeline_end: project.timeline_end ? new Date(project.timeline_end).toISOString().split('T')[0] : ''
    });
    setShowForm(true);
  };

  const getProjectProgress = (project) => {
    const projectTasks = tasks.filter(t => t.project_id === project.id);
    if (projectTasks.length === 0) return 0;
    const completedTasks = projectTasks.filter(t => t.status === 'completed').length;
    return Math.round((completedTasks / projectTasks.length) * 100);
  };

  const getProjectHealth = (project) => {
    const progress = getProjectProgress(project);
    const today = new Date();
    const startDate = new Date(project.timeline_start);
    const endDate = new Date(project.timeline_end);
    const totalDays = (endDate - startDate) / (1000 * 60 * 60 * 24);
    const daysPassed = (today - startDate) / (1000 * 60 * 60 * 24);
    const expectedProgress = Math.max(0, Math.min(100, (daysPassed / totalDays) * 100));
    
    if (progress >= expectedProgress - 10) return { color: 'text-green-400', label: 'On Track' };
    if (progress >= expectedProgress - 25) return { color: 'text-yellow-400', label: 'At Risk' };
    return { color: 'text-red-400', label: 'Behind' };
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const totalBudget = projects.reduce((sum, p) => sum + parseFloat(p.total_budget || 0), 0);
  const totalExpenses = projects.reduce((sum, p) => sum + parseFloat(p.total_expenses || 0), 0);

  return (
    <div className="p-6 bg-gray-950 min-h-screen text-white">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">Projects</h1>
            <p className="text-gray-400 mt-1">Manage project portfolio and track progress</p>
          </div>
          <div className="flex gap-4">
            <button
              onClick={() => setShowTaskForm(true)}
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
            >
              + Add Task
            </button>
            <button
              onClick={() => { resetForm(); setShowForm(true); }}
              className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
            >
              + New Project
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
            <div className="text-2xl font-bold text-white">{projects.length}</div>
            <div className="text-gray-400 text-sm">Total Projects</div>
          </div>
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
            <div className="text-2xl font-bold text-purple-400">
              {projects.filter(p => p.status === 'in_progress').length}
            </div>
            <div className="text-gray-400 text-sm">In Progress</div>
          </div>
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
            <div className="text-2xl font-bold text-green-400">{formatCurrency(totalBudget)}</div>
            <div className="text-gray-400 text-sm">Total Budget</div>
          </div>
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
            <div className="text-2xl font-bold text-yellow-400">{formatCurrency(totalExpenses)}</div>
            <div className="text-gray-400 text-sm">Total Expenses</div>
          </div>
        </div>

        {/* Projects Grid */}
        {loading ? (
          <div className="p-8 text-center text-gray-400">Loading projects...</div>
        ) : projects.length === 0 ? (
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-8 text-center text-gray-400">
            No projects found. Create your first project to get started.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {projects.map(project => {
              const progress = getProjectProgress(project);
              const health = getProjectHealth(project);
              const projectTasks = tasks.filter(t => t.project_id === project.id);
              
              return (
                <div key={project.id} className="bg-gray-900 border border-gray-700 rounded-lg p-6 hover:border-gray-600 transition-colors">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-1">{project.name}</h3>
                      <div className="flex items-center gap-4 text-sm">
                        <span className={`${statusColors[project.status]} capitalize font-medium`}>
                          {project.status.replace('_', ' ')}
                        </span>
                        <span className={`${priorityColors[project.priority]} capitalize`}>
                          {project.priority} priority
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleEdit(project)}
                      className="text-gray-400 hover:text-white text-sm"
                    >
                      ⚙️
                    </button>
                  </div>

                  <div className="mb-4">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm text-gray-400">Progress</span>
                      <span className="text-sm text-white font-medium">{progress}%</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2">
                      <div 
                        className="bg-purple-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                    <div>
                      <div className="text-gray-400">Budget</div>
                      <div className="text-white font-medium">{formatCurrency(project.total_budget)}</div>
                    </div>
                    <div>
                      <div className="text-gray-400">Health</div>
                      <div className={`${health.color} font-medium`}>{health.label}</div>
                    </div>
                    <div>
                      <div className="text-gray-400">Tasks</div>
                      <div className="text-white font-medium">{projectTasks.length}</div>
                    </div>
                    <div>
                      <div className="text-gray-400">Department</div>
                      <div className="text-white font-medium">{project.department || 'Unassigned'}</div>
                    </div>
                  </div>

                  {project.timeline_start && project.timeline_end && (
                    <div className="text-sm text-gray-400 mb-4">
                      {new Date(project.timeline_start).toLocaleDateString()} - {new Date(project.timeline_end).toLocaleDateString()}
                    </div>
                  )}

                  <p className="text-gray-300 text-sm">{project.description}</p>
                </div>
              );
            })}
          </div>
        )}

        {/* Recent Tasks */}
        <div className="bg-gray-900 border border-gray-700 rounded-lg overflow-hidden">
          <div className="p-6 border-b border-gray-700">
            <h2 className="text-xl font-semibold">Recent Tasks</h2>
          </div>
          
          {tasks.length === 0 ? (
            <div className="p-8 text-center text-gray-400">No tasks found</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-800">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Task</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Project</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Priority</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Assigned</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Due Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {tasks.slice(0, 10).map(task => {
                    const project = projects.find(p => p.id === task.project_id);
                    return (
                      <tr key={task.id} className="hover:bg-gray-800 transition-colors">
                        <td className="px-6 py-4">
                          <div className="text-white font-medium">{task.title}</div>
                          <div className="text-gray-400 text-sm">{task.description}</div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="bg-gray-700 text-gray-300 px-2 py-1 rounded text-xs">
                            {project?.name || 'Unknown'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`${statusColors[task.status] || 'text-gray-400'} text-sm font-medium capitalize`}>
                            {task.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`${priorityColors[task.priority]} text-sm capitalize`}>
                            {task.priority}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-gray-300">{task.assigned_to || 'Unassigned'}</td>
                        <td className="px-6 py-4 text-gray-300">
                          {task.due_date ? new Date(task.due_date).toLocaleDateString() : 'No due date'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Project Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
              <h2 className="text-xl font-bold text-white mb-4">
                {editingProject ? 'Edit Project' : 'New Project'}
              </h2>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Project Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    required
                  />
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-300 text-sm font-medium mb-2">Status</label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({...formData, status: e.target.value})}
                      className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    >
                      <option value="planning">Planning</option>
                      <option value="in_progress">In Progress</option>
                      <option value="on_hold">On Hold</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-gray-300 text-sm font-medium mb-2">Priority</label>
                    <select
                      value={formData.priority}
                      onChange={(e) => setFormData({...formData, priority: e.target.value})}
                      className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Total Budget</label>
                  <input
                    type="number"
                    value={formData.total_budget}
                    onChange={(e) => setFormData({...formData, total_budget: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    step="0.01"
                  />
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Department</label>
                  <input
                    type="text"
                    value={formData.department}
                    onChange={(e) => setFormData({...formData, department: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-300 text-sm font-medium mb-2">Start Date</label>
                    <input
                      type="date"
                      value={formData.timeline_start}
                      onChange={(e) => setFormData({...formData, timeline_start: e.target.value})}
                      className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-300 text-sm font-medium mb-2">End Date</label>
                    <input
                      type="date"
                      value={formData.timeline_end}
                      onChange={(e) => setFormData({...formData, timeline_end: e.target.value})}
                      className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    />
                  </div>
                </div>

                <div className="flex gap-4 pt-4">
                  <button
                    type="submit"
                    className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                  >
                    {editingProject ? 'Update' : 'Create'} Project
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowForm(false); setEditingProject(null); resetForm(); }}
                    className="bg-gray-700 hover:bg-gray-600 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Task Form Modal */}
        {showTaskForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
              <h2 className="text-xl font-bold text-white mb-4">Add New Task</h2>
              
              <form onSubmit={handleTaskSubmit} className="space-y-4">
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Project</label>
                  <select
                    value={taskFormData.project_id}
                    onChange={(e) => setTaskFormData({...taskFormData, project_id: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    required
                  >
                    <option value="">Select Project</option>
                    {projects.map(project => (
                      <option key={project.id} value={project.id}>{project.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Task Title</label>
                  <input
                    type="text"
                    value={taskFormData.title}
                    onChange={(e) => setTaskFormData({...taskFormData, title: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    required
                  />
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Description</label>
                  <textarea
                    value={taskFormData.description}
                    onChange={(e) => setTaskFormData({...taskFormData, description: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-300 text-sm font-medium mb-2">Status</label>
                    <select
                      value={taskFormData.status}
                      onChange={(e) => setTaskFormData({...taskFormData, status: e.target.value})}
                      className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    >
                      <option value="not_started">Not Started</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="blocked">Blocked</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-gray-300 text-sm font-medium mb-2">Priority</label>
                    <select
                      value={taskFormData.priority}
                      onChange={(e) => setTaskFormData({...taskFormData, priority: e.target.value})}
                      className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Assigned To</label>
                  <input
                    type="text"
                    value={taskFormData.assigned_to}
                    onChange={(e) => setTaskFormData({...taskFormData, assigned_to: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                  />
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Due Date</label>
                  <input
                    type="date"
                    value={taskFormData.due_date}
                    onChange={(e) => setTaskFormData({...taskFormData, due_date: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <button
                    type="submit"
                    className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                  >
                    Create Task
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowTaskForm(false); resetTaskForm(); }}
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

export default Projects;