import React, { useState, useEffect } from 'react';

const Expenses = () => {
  const [expenses, setExpenses] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    amount: '',
    expense_date: new Date().toISOString().split('T')[0],
    status: 'pending',
    vendor: '',
    invoice_url: '',
    invoice_text: '',
    project_id: ''
  });

  const categories = [
    'medical_supplies',
    'equipment',
    'staffing',
    'transportation',
    'facility',
    'software',
    'training',
    'other'
  ];

  useEffect(() => {
    fetchExpenses();
    fetchProjects();
  }, []);

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch('/api/expenses', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setExpenses(data);
      }
    } catch (error) {
      console.error('Error fetching expenses:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchProjects = async () => {
    try {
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
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const url = editingExpense ? `/api/expenses/${editingExpense.id}` : '/api/expenses';
      const method = editingExpense ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      
      if (response.ok) {
        await fetchExpenses();
        setShowForm(false);
        setEditingExpense(null);
        resetForm();
      }
    } catch (error) {
      console.error('Error saving expense:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      category: '',
      amount: '',
      expense_date: new Date().toISOString().split('T')[0],
      status: 'pending',
      vendor: '',
      invoice_url: '',
      invoice_text: '',
      project_id: ''
    });
  };

  const handleEdit = (expense) => {
    setEditingExpense(expense);
    setFormData({
      ...expense,
      expense_date: new Date(expense.expense_date).toISOString().split('T')[0]
    });
    setShowForm(true);
  };

  const filteredExpenses = expenses.filter(expense => {
    const matchesCategory = !selectedCategory || expense.category === selectedCategory;
    const expenseDate = new Date(expense.expense_date);
    const matchesDateRange = (!dateRange.start || expenseDate >= new Date(dateRange.start)) &&
                             (!dateRange.end || expenseDate <= new Date(dateRange.end));
    return matchesCategory && matchesDateRange;
  });

  const totalExpenses = filteredExpenses.reduce((sum, exp) => sum + parseFloat(exp.amount || 0), 0);
  const expensesByCategory = categories.map(cat => ({
    category: cat,
    amount: expenses.filter(e => e.category === cat).reduce((sum, e) => sum + parseFloat(e.amount || 0), 0),
    count: expenses.filter(e => e.category === cat).length
  }));

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved': return 'text-green-400';
      case 'rejected': return 'text-red-400';
      case 'pending': return 'text-yellow-400';
      default: return 'text-gray-400';
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const formatCategoryName = (category) => {
    return category.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  };

  return (
    <div className="p-6 bg-gray-950 min-h-screen text-white">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">Expenses & Budget</h1>
            <p className="text-gray-400 mt-1">Track expenses and manage budget allocation</p>
          </div>
          <button
            onClick={() => { resetForm(); setShowForm(true); }}
            className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
          >
            + Add Expense
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
            <div className="text-2xl font-bold text-white">{formatCurrency(totalExpenses)}</div>
            <div className="text-gray-400 text-sm">Total Expenses</div>
          </div>
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
            <div className="text-2xl font-bold text-green-400">
              {expenses.filter(e => e.status === 'approved').length}
            </div>
            <div className="text-gray-400 text-sm">Approved</div>
          </div>
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
            <div className="text-2xl font-bold text-yellow-400">
              {expenses.filter(e => e.status === 'pending').length}
            </div>
            <div className="text-gray-400 text-sm">Pending</div>
          </div>
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
            <div className="text-2xl font-bold text-purple-400">
              {formatCurrency(expenses.filter(e => e.status === 'approved').reduce((sum, e) => sum + parseFloat(e.amount || 0), 0))}
            </div>
            <div className="text-gray-400 text-sm">Approved Amount</div>
          </div>
        </div>

        {/* Budget by Category Chart */}
        <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Expenses by Category</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {expensesByCategory.filter(cat => cat.amount > 0).map(cat => (
              <div key={cat.category} className="bg-gray-800 rounded-lg p-4">
                <div className="text-lg font-bold text-white">{formatCurrency(cat.amount)}</div>
                <div className="text-gray-400 text-sm capitalize">{formatCategoryName(cat.category)}</div>
                <div className="text-gray-500 text-xs">{cat.count} items</div>
              </div>
            ))}
          </div>
        </div>

        {/* Filters */}
        <div className="bg-gray-900 border border-gray-700 rounded-lg p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">Category</label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-2"
              >
                <option value="">All Categories</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{formatCategoryName(cat)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">Start Date</label>
              <input
                type="date"
                value={dateRange.start}
                onChange={(e) => setDateRange({...dateRange, start: e.target.value})}
                className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-2"
              />
            </div>
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">End Date</label>
              <input
                type="date"
                value={dateRange.end}
                onChange={(e) => setDateRange({...dateRange, end: e.target.value})}
                className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-2"
              />
            </div>
          </div>
        </div>

        {/* Expenses Table */}
        <div className="bg-gray-900 border border-gray-700 rounded-lg overflow-hidden">
          <div className="p-6 border-b border-gray-700">
            <h2 className="text-xl font-semibold">Recent Expenses</h2>
          </div>
          
          {loading ? (
            <div className="p-8 text-center text-gray-400">Loading expenses...</div>
          ) : filteredExpenses.length === 0 ? (
            <div className="p-8 text-center text-gray-400">No expenses found</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-800">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Description</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Category</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Amount</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Vendor</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Project</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {filteredExpenses.map(expense => (
                    <tr key={expense.id} className="hover:bg-gray-800 transition-colors">
                      <td className="px-6 py-4 text-gray-300">
                        {new Date(expense.expense_date).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-white font-medium">{expense.name}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="bg-gray-700 text-gray-300 px-2 py-1 rounded text-xs">
                          {formatCategoryName(expense.category)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-white font-medium">{formatCurrency(expense.amount)}</div>
                      </td>
                      <td className="px-6 py-4 text-gray-300">{expense.vendor}</td>
                      <td className="px-6 py-4 text-gray-300">
                        {expense.project_name || 'Unassigned'}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`${getStatusColor(expense.status)} text-sm font-medium capitalize`}>
                          {expense.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => handleEdit(expense)}
                          className="text-purple-400 hover:text-cyan-300 text-sm mr-4"
                        >
                          Edit
                        </button>
                        {expense.invoice_url && (
                          <a
                            href={expense.invoice_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-green-400 hover:text-green-300 text-sm"
                          >
                            View Invoice
                          </a>
                        )}
                      </td>
                    </tr>
                  ))}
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
                {editingExpense ? 'Edit Expense' : 'Add New Expense'}
              </h2>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Description</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    required
                  />
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({...formData, category: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    required
                  >
                    <option value="">Select Category</option>
                    {categories.map(cat => (
                      <option key={cat} value={cat}>{formatCategoryName(cat)}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-300 text-sm font-medium mb-2">Amount</label>
                    <input
                      type="number"
                      value={formData.amount}
                      onChange={(e) => setFormData({...formData, amount: e.target.value})}
                      className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                      step="0.01"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-gray-300 text-sm font-medium mb-2">Date</label>
                    <input
                      type="date"
                      value={formData.expense_date}
                      onChange={(e) => setFormData({...formData, expense_date: e.target.value})}
                      className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Vendor</label>
                  <input
                    type="text"
                    value={formData.vendor}
                    onChange={(e) => setFormData({...formData, vendor: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                  />
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Project</label>
                  <select
                    value={formData.project_id}
                    onChange={(e) => setFormData({...formData, project_id: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                  >
                    <option value="">No Project</option>
                    {projects.map(project => (
                      <option key={project.id} value={project.id}>{project.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({...formData, status: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                  >
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>

                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Invoice URL</label>
                  <input
                    type="url"
                    value={formData.invoice_url}
                    onChange={(e) => setFormData({...formData, invoice_url: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-4 py-3"
                    placeholder="https://..."
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <button
                    type="submit"
                    className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                  >
                    {editingExpense ? 'Update' : 'Create'} Expense
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowForm(false); setEditingExpense(null); resetForm(); }}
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

export default Expenses;