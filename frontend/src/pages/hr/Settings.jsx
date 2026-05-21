import { useState, useEffect } from 'react';
import { departmentAPI, holidayAPI, leaveAPI } from '../../services/api';

const Settings = () => {
  const [activeTab, setActiveTab] = useState('departments');
  const [departments, setDepartments] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [showHolidayModal, setShowHolidayModal] = useState(false);
  const [deptForm, setDeptForm] = useState({ name: '', description: '', head_name: '' });
  const [holidayForm, setHolidayForm] = useState({ name: '', date: '', type: 'public', description: '' });

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    try {
      if (activeTab === 'departments') {
        const res = await departmentAPI.getAll();
        setDepartments(res.data.data);
      } else if (activeTab === 'holidays') {
        const res = await holidayAPI.getAll({});
        setHolidays(res.data.data);
      } else {
        const res = await leaveAPI.getPolicies();
        setPolicies(res.data.data);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleAddDepartment = async (e) => {
    e.preventDefault();
    try {
      await departmentAPI.create(deptForm);
      setShowDeptModal(false);
      setDeptForm({ name: '', description: '', head_name: '' });
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to add department');
    }
  };

  const handleDeleteDept = async (id) => {
    if (!confirm('Deactivate this department?')) return;
    try {
      await departmentAPI.delete(id);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed');
    }
  };

  const handleAddHoliday = async (e) => {
    e.preventDefault();
    try {
      await holidayAPI.create(holidayForm);
      setShowHolidayModal(false);
      setHolidayForm({ name: '', date: '', type: 'public', description: '' });
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to add holiday');
    }
  };

  const handleDeleteHoliday = async (id) => {
    if (!confirm('Remove this holiday?')) return;
    try {
      await holidayAPI.delete(id);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed');
    }
  };

  const tabs = [
    { id: 'departments', name: 'Departments' },
    { id: 'holidays', name: 'Holidays' },
    { id: 'policies', name: 'Leave Policies' }
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Settings</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Manage system configuration</p>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 bg-gray-100 dark:bg-gray-700 p-1 rounded-lg mb-6 overflow-x-auto">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm'
                : 'text-gray-600 dark:text-gray-300'
            }`}
          >
            {tab.name}
          </button>
        ))}
      </div>

      {/* Departments */}
      {activeTab === 'departments' && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Departments</h2>
            <button onClick={() => setShowDeptModal(true)} className="btn-primary text-sm">+ Add Department</button>
          </div>
          <div className="space-y-3">
            {departments.map(dept => (
              <div key={dept.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">{dept.name}</p>
                  <p className="text-xs text-gray-500">{dept.description} • {dept.employee_count} employees</p>
                </div>
                <button onClick={() => handleDeleteDept(dept.id)} className="text-red-600 hover:text-red-700 text-xs font-medium">Remove</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Holidays */}
      {activeTab === 'holidays' && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Company Holidays</h2>
            <button onClick={() => setShowHolidayModal(true)} className="btn-primary text-sm">+ Add Holiday</button>
          </div>
          <div className="space-y-3">
            {holidays.map(holiday => (
              <div key={holiday.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">{holiday.name}</p>
                  <p className="text-xs text-gray-500">{new Date(holiday.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
                </div>
                <div className="flex items-center space-x-3">
                  <span className="badge bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">{holiday.type}</span>
                  <button onClick={() => handleDeleteHoliday(holiday.id)} className="text-red-600 hover:text-red-700 text-xs font-medium">Remove</button>
                </div>
              </div>
            ))}
            {holidays.length === 0 && <p className="text-gray-500 text-center py-4">No holidays added</p>}
          </div>
        </div>
      )}

      {/* Leave Policies */}
      {activeTab === 'policies' && (
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Leave Policies</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-3 px-3 font-medium text-gray-500">Type</th>
                  <th className="text-left py-3 px-3 font-medium text-gray-500">Code</th>
                  <th className="text-left py-3 px-3 font-medium text-gray-500">Days/Month</th>
                  <th className="text-left py-3 px-3 font-medium text-gray-500">Carry Forward</th>
                  <th className="text-left py-3 px-3 font-medium text-gray-500">Description</th>
                </tr>
              </thead>
              <tbody>
                {policies.map(policy => (
                  <tr key={policy.id} className="border-b border-gray-100 dark:border-gray-700/50">
                    <td className="py-3 px-3 font-medium text-gray-900 dark:text-white">{policy.leave_type}</td>
                    <td className="py-3 px-3 text-gray-600 dark:text-gray-400">{policy.leave_code}</td>
                    <td className="py-3 px-3 text-gray-600 dark:text-gray-400">{policy.days_per_month}</td>
                    <td className="py-3 px-3">
                      <span className={`badge ${policy.carry_forward ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                        {policy.carry_forward ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-gray-600 dark:text-gray-400">{policy.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Department Modal */}
      {showDeptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-md p-6 shadow-2xl">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Add Department</h3>
            <form onSubmit={handleAddDepartment} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name *</label>
                <input type="text" value={deptForm.name} onChange={(e) => setDeptForm({...deptForm, name: e.target.value})} className="input-field" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                <input type="text" value={deptForm.description} onChange={(e) => setDeptForm({...deptForm, description: e.target.value})} className="input-field" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Department Head</label>
                <input type="text" value={deptForm.head_name} onChange={(e) => setDeptForm({...deptForm, head_name: e.target.value})} className="input-field" />
              </div>
              <div className="flex space-x-3">
                <button type="submit" className="btn-primary flex-1">Add</button>
                <button type="button" onClick={() => setShowDeptModal(false)} className="btn-secondary">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Holiday Modal */}
      {showHolidayModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-md p-6 shadow-2xl">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Add Holiday</h3>
            <form onSubmit={handleAddHoliday} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Holiday Name *</label>
                <input type="text" value={holidayForm.name} onChange={(e) => setHolidayForm({...holidayForm, name: e.target.value})} className="input-field" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date *</label>
                <input type="date" value={holidayForm.date} onChange={(e) => setHolidayForm({...holidayForm, date: e.target.value})} className="input-field" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Type</label>
                <select value={holidayForm.type} onChange={(e) => setHolidayForm({...holidayForm, type: e.target.value})} className="input-field">
                  <option value="public">Public</option>
                  <option value="company">Company</option>
                  <option value="optional">Optional</option>
                </select>
              </div>
              <div className="flex space-x-3">
                <button type="submit" className="btn-primary flex-1">Add Holiday</button>
                <button type="button" onClick={() => setShowHolidayModal(false)} className="btn-secondary">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;
