import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { dashboardAPI, attendanceAPI } from '../../services/api';

const EmployeeDashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [attendanceStatus, setAttendanceStatus] = useState(null);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const [dashRes, attRes] = await Promise.all([
        dashboardAPI.getEmployee(),
        attendanceAPI.getTodayStatus()
      ]);
      setData(dashRes.data.data);
      setAttendanceStatus(attRes.data.data);
    } catch (error) {
      console.error('Dashboard fetch error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async () => {
    try {
      await attendanceAPI.checkIn();
      fetchDashboard();
    } catch (error) {
      alert(error.response?.data?.message || 'Check-in failed');
    }
  };

  const handleCheckOut = async () => {
    try {
      await attendanceAPI.checkOut();
      fetchDashboard();
    } catch (error) {
      alert(error.response?.data?.message || 'Check-out failed');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"></div></div>;
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Welcome back, {user?.fullName?.split(' ')[0]}! 👋
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex space-x-3">
          {!attendanceStatus?.check_in ? (
            <button onClick={handleCheckIn} className="btn-success">
              Check In
            </button>
          ) : !attendanceStatus?.check_out ? (
            <button onClick={handleCheckOut} className="btn-danger">
              Check Out
            </button>
          ) : (
            <span className="badge-approved py-2 px-4">Day Complete ✓</span>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Pending Requests</p>
              <p className="text-2xl font-bold text-yellow-600 mt-1">{data?.leaveStats?.pending || 0}</p>
            </div>
            <div className="w-12 h-12 bg-yellow-100 dark:bg-yellow-900/30 rounded-xl flex items-center justify-center">
              <span className="text-2xl">⏳</span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Approved Leaves</p>
              <p className="text-2xl font-bold text-green-600 mt-1">{data?.leaveStats?.approved || 0}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center">
              <span className="text-2xl">✅</span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Rejected</p>
              <p className="text-2xl font-bold text-red-600 mt-1">{data?.leaveStats?.rejected || 0}</p>
            </div>
            <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-xl flex items-center justify-center">
              <span className="text-2xl">❌</span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Notifications</p>
              <p className="text-2xl font-bold text-primary-600 mt-1">{data?.unreadNotifications || 0}</p>
            </div>
            <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900/30 rounded-xl flex items-center justify-center">
              <span className="text-2xl">🔔</span>
            </div>
          </div>
        </div>
      </div>

      {/* Leave Balance & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Leave Balance */}
        <div className="lg:col-span-2 card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Leave Balance (This Month)</h2>
            <Link to="/apply-leave" className="text-sm text-primary-600 hover:text-primary-700 font-medium">Apply Leave →</Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {data?.leaveBalance?.map((balance) => (
              <div key={balance.id} className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{balance.leave_type}</span>
                  <span className="text-xs font-mono text-gray-500 dark:text-gray-400">{balance.leave_code}</span>
                </div>
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">{parseFloat(balance.available).toFixed(1)}</p>
                    <p className="text-xs text-gray-500">Available</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-600 dark:text-gray-400">Used: {parseFloat(balance.used).toFixed(1)}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Total: {parseFloat(balance.balance).toFixed(1)}</p>
                  </div>
                </div>
                <div className="mt-3 w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                  <div 
                    className="bg-primary-600 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min((parseFloat(balance.used) / parseFloat(balance.balance)) * 100, 100)}%` }}
                  ></div>
                </div>
              </div>
            ))}
            {(!data?.leaveBalance || data.leaveBalance.length === 0) && (
              <p className="text-gray-500 dark:text-gray-400 col-span-2 text-center py-4">No leave balance data available</p>
            )}
          </div>
        </div>

        {/* Quick Actions & Holidays */}
        <div className="space-y-6">
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Quick Actions</h2>
            <div className="space-y-2">
              <Link to="/apply-leave" className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                <span className="text-lg">📝</span>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Apply for Leave</span>
              </Link>
              <Link to="/leave-history" className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                <span className="text-lg">📋</span>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">View Leave History</span>
              </Link>
              <Link to="/profile" className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                <span className="text-lg">👤</span>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Update Profile</span>
              </Link>
            </div>
          </div>

          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Upcoming Holidays</h2>
            <div className="space-y-3">
              {data?.upcomingHolidays?.map((holiday) => (
                <div key={holiday.id} className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{holiday.name}</p>
                    <p className="text-xs text-gray-500">{new Date(holiday.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p>
                  </div>
                  <span className="badge bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">{holiday.type}</span>
                </div>
              ))}
              {(!data?.upcomingHolidays || data.upcomingHolidays.length === 0) && (
                <p className="text-gray-500 text-sm text-center">No upcoming holidays</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Leave Requests */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Leave Requests</h2>
          <Link to="/leave-history" className="text-sm text-primary-600 hover:text-primary-700 font-medium">View All →</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="text-left py-3 px-2 font-medium text-gray-500 dark:text-gray-400">Type</th>
                <th className="text-left py-3 px-2 font-medium text-gray-500 dark:text-gray-400">From</th>
                <th className="text-left py-3 px-2 font-medium text-gray-500 dark:text-gray-400">To</th>
                <th className="text-left py-3 px-2 font-medium text-gray-500 dark:text-gray-400">Days</th>
                <th className="text-left py-3 px-2 font-medium text-gray-500 dark:text-gray-400">Status</th>
              </tr>
            </thead>
            <tbody>
              {data?.recentLeaves?.map((leave) => (
                <tr key={leave.id} className="border-b border-gray-100 dark:border-gray-700/50">
                  <td className="py-3 px-2 font-medium text-gray-900 dark:text-white">{leave.leave_code}</td>
                  <td className="py-3 px-2 text-gray-600 dark:text-gray-400">{new Date(leave.start_date).toLocaleDateString()}</td>
                  <td className="py-3 px-2 text-gray-600 dark:text-gray-400">{new Date(leave.end_date).toLocaleDateString()}</td>
                  <td className="py-3 px-2 text-gray-600 dark:text-gray-400">{leave.total_days}</td>
                  <td className="py-3 px-2">
                    <span className={`badge-${leave.status}`}>{leave.status}</span>
                  </td>
                </tr>
              ))}
              {(!data?.recentLeaves || data.recentLeaves.length === 0) && (
                <tr><td colSpan="5" className="py-8 text-center text-gray-500">No leave requests yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default EmployeeDashboard;
