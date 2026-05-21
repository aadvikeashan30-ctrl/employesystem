import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { leaveAPI } from '../../services/api';

const ApplyLeave = () => {
  const [policies, setPolicies] = useState([]);
  const [balance, setBalance] = useState([]);
  const [form, setForm] = useState({
    leave_policy_id: '',
    start_date: '',
    end_date: '',
    reason: '',
    is_half_day: false,
    half_day_type: 'first_half'
  });
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [policyRes, balanceRes] = await Promise.all([
        leaveAPI.getPolicies(),
        leaveAPI.getMyBalance()
      ]);
      setPolicies(policyRes.data.data);
      setBalance(balanceRes.data.data);
    } catch (error) {
      console.error('Fetch error:', error);
    }
  };

  const getAvailableBalance = () => {
    if (!form.leave_policy_id) return null;
    const bal = balance.find(b => b.leave_policy_id === form.leave_policy_id);
    return bal ? parseFloat(bal.available) : 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('leave_policy_id', form.leave_policy_id);
      formData.append('start_date', form.start_date);
      formData.append('end_date', form.end_date);
      formData.append('reason', form.reason);
      formData.append('is_half_day', form.is_half_day);
      if (form.is_half_day) {
        formData.append('half_day_type', form.half_day_type);
      }
      if (file) {
        formData.append('supporting_document', file);
      }

      await leaveAPI.apply(formData);
      setSuccess('Leave request submitted successfully!');
      setTimeout(() => navigate('/leave-history'), 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit leave request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Apply for Leave</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Submit a new leave request for approval</p>
      </div>

      {/* Balance Summary */}
      <div className="card mb-6">
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Your Leave Balance (This Month)</h2>
        <div className="flex flex-wrap gap-3">
          {balance.map((b) => (
            <div key={b.id} className="bg-gray-50 dark:bg-gray-700/50 rounded-lg px-4 py-2">
              <span className="text-xs text-gray-500 dark:text-gray-400">{b.leave_code}</span>
              <p className="text-lg font-bold text-gray-900 dark:text-white">{parseFloat(b.available).toFixed(1)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Leave Form */}
      <div className="card">
        {error && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-300 text-sm">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg text-green-700 dark:text-green-300 text-sm">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Leave Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Leave Type *</label>
            <select
              value={form.leave_policy_id}
              onChange={(e) => setForm({ ...form, leave_policy_id: e.target.value })}
              className="input-field"
              required
            >
              <option value="">Select leave type</option>
              {policies.map((policy) => (
                <option key={policy.id} value={policy.id}>
                  {policy.leave_type} ({policy.leave_code})
                </option>
              ))}
            </select>
            {form.leave_policy_id && (
              <p className="mt-1 text-xs text-gray-500">
                Available balance: <span className="font-semibold text-primary-600">{getAvailableBalance()} days</span>
              </p>
            )}
          </div>

          {/* Half Day */}
          <div className="flex items-center space-x-4">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_half_day}
                onChange={(e) => setForm({ ...form, is_half_day: e.target.checked })}
                className="w-4 h-4 text-primary-600 rounded focus:ring-primary-500"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">Half Day Leave</span>
            </label>
            {form.is_half_day && (
              <select
                value={form.half_day_type}
                onChange={(e) => setForm({ ...form, half_day_type: e.target.value })}
                className="input-field w-auto"
              >
                <option value="first_half">First Half</option>
                <option value="second_half">Second Half</option>
              </select>
            )}
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Start Date *</label>
              <input
                type="date"
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value, end_date: form.is_half_day ? e.target.value : form.end_date })}
                min={new Date().toISOString().split('T')[0]}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">End Date *</label>
              <input
                type="date"
                value={form.end_date}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                min={form.start_date || new Date().toISOString().split('T')[0]}
                className="input-field"
                required
                disabled={form.is_half_day}
              />
            </div>
          </div>

          {/* Reason */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Reason *</label>
            <textarea
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              rows={4}
              className="input-field resize-none"
              placeholder="Please provide a reason for your leave..."
              required
            ></textarea>
          </div>

          {/* File Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Supporting Document (Optional)</label>
            <input
              type="file"
              onChange={(e) => setFile(e.target.files[0])}
              accept=".pdf,.jpg,.jpeg,.png"
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100 dark:file:bg-primary-900 dark:file:text-primary-300"
            />
            <p className="mt-1 text-xs text-gray-500">PDF, JPG, PNG up to 5MB</p>
          </div>

          {/* Submit */}
          <div className="flex space-x-3 pt-4">
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? 'Submitting...' : 'Submit Leave Request'}
            </button>
            <button type="button" onClick={() => navigate(-1)} className="btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ApplyLeave;
