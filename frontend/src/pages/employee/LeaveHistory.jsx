import { useState, useEffect } from 'react';
import { leaveAPI } from '../../services/api';

const LeaveHistory = () => {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    fetchLeaves();
  }, [filter]);

  const fetchLeaves = async () => {
    try {
      const params = filter ? { status: filter } : {};
      const response = await leaveAPI.getMyLeaves(params);
      setLeaves(response.data.data);
    } catch (error) {
      console.error('Fetch error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (id) => {
    if (!confirm('Are you sure you want to cancel this leave request?')) return;
    try {
      await leaveAPI.cancel(id);
      fetchLeaves();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to cancel');
    }
  };

  const getStatusBadge = (status) => {
    const classes = {
      pending: 'badge-pending',
      approved: 'badge-approved',
      rejected: 'badge-rejected',
      cancelled: 'badge-cancelled'
    };
    return <span className={classes[status] || 'badge'}>{status}</span>;
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"></div></div>;
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Leave History</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Track all your leave requests</p>
        </div>
        <div className="mt-4 sm:mt-0">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="input-field w-auto"
          >
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Desktop Table */}
      <div className="card hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="text-left py-3 px-3 font-medium text-gray-500 dark:text-gray-400">Type</th>
                <th className="text-left py-3 px-3 font-medium text-gray-500 dark:text-gray-400">From</th>
                <th className="text-left py-3 px-3 font-medium text-gray-500 dark:text-gray-400">To</th>
                <th className="text-left py-3 px-3 font-medium text-gray-500 dark:text-gray-400">Days</th>
                <th className="text-left py-3 px-3 font-medium text-gray-500 dark:text-gray-400">Reason</th>
                <th className="text-left py-3 px-3 font-medium text-gray-500 dark:text-gray-400">Status</th>
                <th className="text-left py-3 px-3 font-medium text-gray-500 dark:text-gray-400">Action</th>
              </tr>
            </thead>
            <tbody>
              {leaves.map((leave) => (
                <tr key={leave.id} className="border-b border-gray-100 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30">
                  <td className="py-3 px-3">
                    <span className="font-medium text-gray-900 dark:text-white">{leave.leave_code}</span>
                    <p className="text-xs text-gray-500">{leave.leave_type}</p>
                  </td>
                  <td className="py-3 px-3 text-gray-600 dark:text-gray-400">{new Date(leave.start_date).toLocaleDateString()}</td>
                  <td className="py-3 px-3 text-gray-600 dark:text-gray-400">{new Date(leave.end_date).toLocaleDateString()}</td>
                  <td className="py-3 px-3 text-gray-600 dark:text-gray-400">{leave.total_days} {leave.is_half_day && '(Half)'}</td>
                  <td className="py-3 px-3 text-gray-600 dark:text-gray-400 max-w-[200px] truncate">{leave.reason}</td>
                  <td className="py-3 px-3">{getStatusBadge(leave.status)}</td>
                  <td className="py-3 px-3">
                    {(leave.status === 'pending' || leave.status === 'approved') && (
                      <button onClick={() => handleCancel(leave.id)} className="text-red-600 hover:text-red-700 text-xs font-medium">
                        Cancel
                      </button>
                    )}
                    {leave.status === 'rejected' && leave.rejection_reason && (
                      <span className="text-xs text-gray-500" title={leave.rejection_reason}>View reason</span>
                    )}
                  </td>
                </tr>
              ))}
              {leaves.length === 0 && (
                <tr><td colSpan="7" className="py-12 text-center text-gray-500">No leave requests found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-4">
        {leaves.map((leave) => (
          <div key={leave.id} className="card">
            <div className="flex items-center justify-between mb-3">
              <div>
                <span className="font-medium text-gray-900 dark:text-white">{leave.leave_type}</span>
                <span className="ml-2 text-xs text-gray-500">({leave.leave_code})</span>
              </div>
              {getStatusBadge(leave.status)}
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <p className="text-gray-500 text-xs">From</p>
                <p className="text-gray-900 dark:text-white">{new Date(leave.start_date).toLocaleDateString()}</p>
              </div>
              <div>
                <p className="text-gray-500 text-xs">To</p>
                <p className="text-gray-900 dark:text-white">{new Date(leave.end_date).toLocaleDateString()}</p>
              </div>
              <div>
                <p className="text-gray-500 text-xs">Days</p>
                <p className="text-gray-900 dark:text-white">{leave.total_days}</p>
              </div>
              <div>
                <p className="text-gray-500 text-xs">Reason</p>
                <p className="text-gray-900 dark:text-white truncate">{leave.reason}</p>
              </div>
            </div>
            {(leave.status === 'pending' || leave.status === 'approved') && (
              <button onClick={() => handleCancel(leave.id)} className="mt-3 text-red-600 text-sm font-medium">
                Cancel Request
              </button>
            )}
            {leave.status === 'rejected' && leave.rejection_reason && (
              <p className="mt-2 text-xs text-red-600 dark:text-red-400">Reason: {leave.rejection_reason}</p>
            )}
          </div>
        ))}
        {leaves.length === 0 && (
          <div className="card text-center py-12 text-gray-500">No leave requests found</div>
        )}
      </div>
    </div>
  );
};

export default LeaveHistory;
