import { useState, useEffect } from 'react';
import { attendanceAPI, departmentAPI } from '../../services/api';

const Attendance = () => {
  const [attendance, setAttendance] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [filterDept, setFilterDept] = useState('');

  useEffect(() => {
    fetchData();
  }, [date, filterDept]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [attRes, deptRes] = await Promise.all([
        attendanceAPI.getAll({ date, department: filterDept }),
        departmentAPI.getAll()
      ]);
      setAttendance(attRes.data.data);
      setDepartments(deptRes.data.data);
    } catch (error) {
      console.error('Fetch error:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      present: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
      late: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
      absent: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
      on_leave: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      work_from_home: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
      unauthorized_leave: 'bg-red-200 text-red-900 dark:bg-red-900 dark:text-red-100',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Attendance Tracker</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Monitor daily employee attendance</p>
      </div>

      {/* Filters */}
      <div className="card mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Department</label>
            <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)} className="input-field">
              <option value="">All Departments</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 mb-6">
        {['present', 'late', 'absent', 'on_leave', 'work_from_home'].map(status => {
          const count = attendance.filter(a => a.status === status).length;
          return (
            <div key={status} className="card text-center py-3">
              <p className="text-xl font-bold text-gray-900 dark:text-white">{count}</p>
              <p className="text-xs text-gray-500 capitalize">{status.replace('_', ' ')}</p>
            </div>
          );
        })}
        <div className="card text-center py-3">
          <p className="text-xl font-bold text-gray-900 dark:text-white">{attendance.length}</p>
          <p className="text-xs text-gray-500">Total</p>
        </div>
      </div>

      {/* Attendance Table */}
      {loading ? (
        <div className="flex items-center justify-center h-40"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"></div></div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Employee</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500 hidden md:table-cell">Department</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Check In</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Check Out</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500 hidden sm:table-cell">Hours</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Status</th>
                </tr>
              </thead>
              <tbody>
                {attendance.map((att) => (
                  <tr key={att.id} className="border-b border-gray-100 dark:border-gray-700/50">
                    <td className="py-3 px-4">
                      <p className="font-medium text-gray-900 dark:text-white">{att.full_name}</p>
                      <p className="text-xs text-gray-500">{att.emp_id}</p>
                    </td>
                    <td className="py-3 px-4 text-gray-600 dark:text-gray-400 hidden md:table-cell">{att.department_name || 'N/A'}</td>
                    <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                      {att.check_in ? new Date(att.check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                    </td>
                    <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                      {att.check_out ? new Date(att.check_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                    </td>
                    <td className="py-3 px-4 text-gray-600 dark:text-gray-400 hidden sm:table-cell">{att.total_hours || '-'}</td>
                    <td className="py-3 px-4">
                      <span className={`badge ${getStatusColor(att.status)}`}>{att.status?.replace('_', ' ')}</span>
                    </td>
                  </tr>
                ))}
                {attendance.length === 0 && (
                  <tr><td colSpan="6" className="py-12 text-center text-gray-500">No attendance records for this date</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Attendance;
