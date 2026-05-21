import { useState, useEffect } from 'react';
import { leaveAPI, departmentAPI } from '../../services/api';

const LeaveApproval = () => {
  const [leaves, setLeaves] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');
  const [filterDept, setFilterDept] = useState('');
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    fetchData();
  }, [filter, filterDept]);

  const fetchData = async () => {
    try {
      const [leaveRes, deptRes] = await Promise.all([
        leaveAPI.getAll({ status: filter, department: filterDept }),
        departmentAPI.getAll()
      ]);
      setLeaves(leaveRes.data.data);
      setDepartments(deptRes.data.data);
    } catch (error) {
      console.error('Fetch error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id) => {
    if (!confirm('Approve this leave request?')) return;
    try {
      await leaveAPI.approve(id);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to approve');
    }
  };

  const handleReject = async () => {
    try {
      await leaveAPI.reject(rejectModal, { rejection_reason: rejectReason });
      setRejectModal(null);
      setRejectReason('');
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to reject');
    }
  };

  const getStatusBadge = (status) => {
    const classes = { pending: 'badge-pending', approved: 'badge-approved', rejected: 'badge-rejected', cancelled: 'badge-cancelled' };
    return <span className={classes[status]}>{status}</span>;
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"></div></div>;
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Leave Approval</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Review and manage leave requests</p>
      </div>

      {/* Filters */}
      <div className="card mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="input-field">
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
          <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)} className="input-field">
            <option value="">All Departments</option>
            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
      </div>

      {/* Leave Requests */}
      <div className="space-y-4">
        {leaves.map((leave) => (
          <div key={leave.id} className="card hover:shadow-md transition-shadow">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-start space-x-4">
                <div className="w-11 h-11 bg-primary-100 dark:bg-primary-900 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-primary-700 dark:text-primary-300 font-semibold">
                    {leave.employee_name?.charAt(0)}
                  </span>
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="font-medium text-gray-900 dark:text-white">{leave.employee_name}</h3>
                    <span className="text-xs text-gray-500">({leave.emp_id})</span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5">
                    {leave.department_name} • {leave.designation}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs">
                    <span className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-2 py-1 rounded">
                      {leave.leave_type} ({leave.leave_code})
                    </span>
                    <span className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-2 py-1 rounded">
                      {new Date(leave.start_date).toLocaleDateString()} - {new Date(leave.end_date).toLocaleDateString()}
                    </span>
                    <span className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-2 py-1 rounded">
                      {leave.total_days} day(s) {leave.is_half_day && '(Half Day)'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                    <span className="font-medium">Reason:</span> {leave.reason}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-3 ml-auto md:ml-0">
                {leave.status === 'pending' ? (
                  <>
                    <button onClick={() => handleApprove(leave.id)} className="btn-success text-sm">
                      Approve
                    </button>
                    <button onClick={() => setRejectModal(leave.id)} className="btn-danger text-sm">
                      Reject
                    </button>
                  </>
                ) : (
                  getStatusBadge(leave.status)
                )}
              </div>
            </div>
          </div>
        ))}
        {leaves.length === 0 && (
          <div className="card text-center py-12 text-gray-500">
            No leave requests found for the selected filters.
          </div>
        )}
      </div>

      {/* Reject Modal */}
      {rejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-md p-6 shadow-2xl">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Reject Leave Request</h3>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Rejection Reason</label>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={3}
                className="input-field resize-none"
                placeholder="Provide a reason for rejection..."
              ></textarea>
            </div>
            <div className="flex space-x-3 mt-4">
              <button onClick={handleReject} className="btn-danger flex-1">Reject</button>
              <button onClick={() => { setRejectModal(null); setRejectReason(''); }} className="btn-secondary">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LeaveApproval;
