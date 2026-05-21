import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { dashboardAPI } from '../../services/api';

const HRDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await dashboardAPI.getHR();
      setData(response.data.data);
    } catch (error) {
      console.error('HR Dashboard error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"></div></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">HR Dashboard</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Overview of employee leave management</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 border-blue-200 dark:border-blue-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-blue-600 dark:text-blue-400">Total Employees</p>
              <p className="text-3xl font-bold text-blue-700 dark:text-blue-300 mt-1">{data?.totalEmployees || 0}</p>
            </div>
            <div className="w-12 h-12 bg-blue-200 dark:bg-blue-800 rounded-xl flex items-center justify-center">
              <span className="text-2xl">👥</span>
            </div>
          </div>
        </div>

        <div className="card bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 border-orange-200 dark:border-orange-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-orange-600 dark:text-orange-400">On Leave Today</p>
              <p className="text-3xl font-bold text-orange-700 dark:text-orange-300 mt-1">{data?.onLeaveToday || 0}</p>
            </div>
            <div className="w-12 h-12 bg-orange-200 dark:bg-orange-800 rounded-xl flex items-center justify-center">
              <span className="text-2xl">🏖️</span>
            </div>
          </div>
        </div>

        <div className="card bg-gradient-to-br from-yellow-50 to-yellow-100 dark:from-yellow-900/20 dark:to-yellow-800/20 border-yellow-200 dark:border-yellow-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-yellow-600 dark:text-yellow-400">Pending Approvals</p>
              <p className="text-3xl font-bold text-yellow-700 dark:text-yellow-300 mt-1">{data?.pendingApprovals || 0}</p>
            </div>
            <div className="w-12 h-12 bg-yellow-200 dark:bg-yellow-800 rounded-xl flex items-center justify-center">
              <span className="text-2xl">⏳</span>
            </div>
          </div>
        </div>

        <div className="card bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 border-green-200 dark:border-green-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-green-600 dark:text-green-400">New This Month</p>
              <p className="text-3xl font-bold text-green-700 dark:text-green-300 mt-1">{data?.newEmployees || 0}</p>
            </div>
            <div className="w-12 h-12 bg-green-200 dark:bg-green-800 rounded-xl flex items-center justify-center">
              <span className="text-2xl">🆕</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pending Leave Requests */}
        <div className="lg:col-span-2 card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Pending Leave Requests</h2>
            <Link to="/hr/leave-approval" className="text-sm text-primary-600 hover:text-primary-700 font-medium">View All →</Link>
          </div>
          <div className="space-y-3">
            {data?.recentRequests?.map((request) => (
              <div key={request.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 bg-primary-100 dark:bg-primary-900 rounded-full flex items-center justify-center">
                    <span className="text-primary-700 dark:text-primary-300 font-semibold text-sm">
                      {request.full_name?.charAt(0)}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{request.full_name}</p>
                    <p className="text-xs text-gray-500">{request.leave_code} • {request.total_days} days • {new Date(request.start_date).toLocaleDateString()}</p>
                  </div>
                </div>
                <span className="badge-pending">Pending</span>
              </div>
            ))}
            {(!data?.recentRequests || data.recentRequests.length === 0) && (
              <p className="text-gray-500 text-center py-8">No pending requests</p>
            )}
          </div>
        </div>

        {/* Department Stats */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Department Overview</h2>
          <div className="space-y-3">
            {data?.departmentStats?.map((dept, index) => (
              <div key={index} className="flex items-center justify-between">
                <span className="text-sm text-gray-700 dark:text-gray-300">{dept.name}</span>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">{dept.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Monthly Leave Usage */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Monthly Leave Usage</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {data?.monthlyUsage?.map((usage, index) => (
            <div key={index} className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 text-center">
              <p className="text-xs text-gray-500 dark:text-gray-400">{usage.leave_type}</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">{parseFloat(usage.total_used || 0).toFixed(1)}</p>
              <p className="text-xs text-gray-400">of {parseFloat(usage.total_allocated || 0).toFixed(1)} allocated</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HRDashboard;
