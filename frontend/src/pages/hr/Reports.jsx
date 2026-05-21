import { useState, useEffect } from 'react';
import { reportAPI, departmentAPI } from '../../services/api';

const Reports = () => {
  const [activeTab, setActiveTab] = useState('leave');
  const [leaveReport, setLeaveReport] = useState([]);
  const [attendanceReport, setAttendanceReport] = useState([]);
  const [deptStats, setDeptStats] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [filterDept, setFilterDept] = useState('');

  useEffect(() => {
    fetchDepartments();
    fetchReport();
  }, [activeTab, month, year, filterDept]);

  const fetchDepartments = async () => {
    try {
      const res = await departmentAPI.getAll();
      setDepartments(res.data.data);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchReport = async () => {
    setLoading(true);
    try {
      if (activeTab === 'leave') {
        const res = await reportAPI.getLeaveReport({ month, year, department: filterDept });
        setLeaveReport(res.data.data);
      } else if (activeTab === 'attendance') {
        const res = await reportAPI.getAttendanceReport({ month, year, department: filterDept });
        setAttendanceReport(res.data.data);
      } else {
        const res = await reportAPI.getDepartmentStats();
        setDeptStats(res.data.data);
      }
    } catch (error) {
      console.error('Report error:', error);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'leave', name: 'Leave Report' },
    { id: 'attendance', name: 'Attendance Report' },
    { id: 'department', name: 'Department Stats' }
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Reports & Analytics</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Comprehensive leave and attendance reports</p>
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
                : 'text-gray-600 dark:text-gray-300 hover:text-gray-900'
            }`}
          >
            {tab.name}
          </button>
        ))}
      </div>

      {/* Filters */}
      {activeTab !== 'department' && (
        <div className="card mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <select value={month} onChange={(e) => setMonth(parseInt(e.target.value))} className="input-field">
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={i + 1}>{new Date(2000, i).toLocaleString('default', { month: 'long' })}</option>
              ))}
            </select>
            <select value={year} onChange={(e) => setYear(parseInt(e.target.value))} className="input-field">
              {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)} className="input-field">
              <option value="">All Departments</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-40"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"></div></div>
      ) : (
        <>
          {/* Leave Report */}
          {activeTab === 'leave' && (
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
                      <th className="text-left py-3 px-3 font-medium text-gray-500">Employee</th>
                      <th className="text-left py-3 px-3 font-medium text-gray-500">Department</th>
                      <th className="text-left py-3 px-3 font-medium text-gray-500">Leave Type</th>
                      <th className="text-center py-3 px-3 font-medium text-gray-500">Balance</th>
                      <th className="text-center py-3 px-3 font-medium text-gray-500">Used</th>
                      <th className="text-center py-3 px-3 font-medium text-gray-500">Available</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaveReport.map((row, i) => (
                      <tr key={i} className="border-b border-gray-100 dark:border-gray-700/50">
                        <td className="py-3 px-3">
                          <p className="font-medium text-gray-900 dark:text-white">{row.full_name}</p>
                          <p className="text-xs text-gray-500">{row.employee_id}</p>
                        </td>
                        <td className="py-3 px-3 text-gray-600 dark:text-gray-400">{row.department_name || 'N/A'}</td>
                        <td className="py-3 px-3 text-gray-600 dark:text-gray-400">{row.leave_code}</td>
                        <td className="py-3 px-3 text-center">{parseFloat(row.balance).toFixed(1)}</td>
                        <td className="py-3 px-3 text-center text-orange-600">{parseFloat(row.used).toFixed(1)}</td>
                        <td className="py-3 px-3 text-center text-green-600 font-medium">{parseFloat(row.available).toFixed(1)}</td>
                      </tr>
                    ))}
                    {leaveReport.length === 0 && (
                      <tr><td colSpan="6" className="py-12 text-center text-gray-500">No data available</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Attendance Report */}
          {activeTab === 'attendance' && (
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
                      <th className="text-left py-3 px-3 font-medium text-gray-500">Employee</th>
                      <th className="text-left py-3 px-3 font-medium text-gray-500">Department</th>
                      <th className="text-center py-3 px-3 font-medium text-gray-500">Present</th>
                      <th className="text-center py-3 px-3 font-medium text-gray-500">Late</th>
                      <th className="text-center py-3 px-3 font-medium text-gray-500">Absent</th>
                      <th className="text-center py-3 px-3 font-medium text-gray-500">Leave</th>
                      <th className="text-center py-3 px-3 font-medium text-gray-500">WFH</th>
                      <th className="text-center py-3 px-3 font-medium text-gray-500">Avg Hours</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendanceReport.map((row, i) => (
                      <tr key={i} className="border-b border-gray-100 dark:border-gray-700/50">
                        <td className="py-3 px-3">
                          <p className="font-medium text-gray-900 dark:text-white">{row.full_name}</p>
                          <p className="text-xs text-gray-500">{row.employee_id}</p>
                        </td>
                        <td className="py-3 px-3 text-gray-600 dark:text-gray-400">{row.department_name || 'N/A'}</td>
                        <td className="py-3 px-3 text-center text-green-600">{row.present_days || 0}</td>
                        <td className="py-3 px-3 text-center text-yellow-600">{row.late_days || 0}</td>
                        <td className="py-3 px-3 text-center text-red-600">{row.absent_days || 0}</td>
                        <td className="py-3 px-3 text-center text-blue-600">{row.leave_days || 0}</td>
                        <td className="py-3 px-3 text-center text-purple-600">{row.wfh_days || 0}</td>
                        <td className="py-3 px-3 text-center">{row.avg_hours || '-'}</td>
                      </tr>
                    ))}
                    {attendanceReport.length === 0 && (
                      <tr><td colSpan="8" className="py-12 text-center text-gray-500">No data available</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Department Stats */}
          {activeTab === 'department' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {deptStats.map((dept, i) => (
                <div key={i} className="card">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-3">{dept.department_name}</h3>
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <p className="text-2xl font-bold text-blue-600">{dept.total_employees}</p>
                      <p className="text-xs text-gray-500">Total</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-yellow-600">{dept.pending_leaves}</p>
                      <p className="text-xs text-gray-500">Pending</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-orange-600">{dept.on_leave_today}</p>
                      <p className="text-xs text-gray-500">On Leave</p>
                    </div>
                  </div>
                </div>
              ))}
              {deptStats.length === 0 && (
                <div className="card col-span-2 text-center py-12 text-gray-500">No department data</div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Reports;
