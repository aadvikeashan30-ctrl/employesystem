import { useState, useEffect } from 'react';
import { authAPI } from '../../services/api';

const Profile = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await authAPI.getProfile();
      setProfile(response.data.data);
    } catch (error) {
      console.error('Profile fetch error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters.');
      return;
    }

    try {
      await authAPI.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      });
      setPasswordSuccess('Password changed successfully!');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setShowPasswordForm(false), 2000);
    } catch (error) {
      setPasswordError(error.response?.data?.message || 'Failed to change password.');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"></div></div>;
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">My Profile</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="card text-center">
          <div className="w-24 h-24 bg-primary-100 dark:bg-primary-900 rounded-full mx-auto flex items-center justify-center mb-4">
            <span className="text-primary-700 dark:text-primary-300 font-bold text-3xl">
              {profile?.full_name?.charAt(0) || 'U'}
            </span>
          </div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{profile?.full_name}</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">{profile?.designation}</p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{profile?.employee_id}</p>
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <span className={`badge ${profile?.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
              {profile?.status}
            </span>
          </div>
        </div>

        {/* Details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Personal Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InfoItem label="Full Name" value={profile?.full_name} />
              <InfoItem label="Email" value={profile?.email} />
              <InfoItem label="Phone" value={profile?.phone} />
              <InfoItem label="Gender" value={profile?.gender} />
              <InfoItem label="Date of Birth" value={profile?.date_of_birth ? new Date(profile.date_of_birth).toLocaleDateString() : 'N/A'} />
              <InfoItem label="Address" value={profile?.address} />
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Work Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InfoItem label="Employee ID" value={profile?.employee_id} />
              <InfoItem label="Department" value={profile?.department_name} />
              <InfoItem label="Designation" value={profile?.designation} />
              <InfoItem label="Employment Type" value={profile?.employment_type} />
              <InfoItem label="Joining Date" value={profile?.joining_date ? new Date(profile.joining_date).toLocaleDateString() : 'N/A'} />
              <InfoItem label="Manager" value={profile?.manager_name} />
              <InfoItem label="Role" value={profile?.role} />
              <InfoItem label="Last Login" value={profile?.last_login ? new Date(profile.last_login).toLocaleString() : 'N/A'} />
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Emergency Contact</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InfoItem label="Contact Name" value={profile?.emergency_contact_name} />
              <InfoItem label="Contact Phone" value={profile?.emergency_contact_phone} />
            </div>
          </div>

          {/* Change Password */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Security</h3>
              <button
                onClick={() => setShowPasswordForm(!showPasswordForm)}
                className="btn-secondary text-sm"
              >
                {showPasswordForm ? 'Cancel' : 'Change Password'}
              </button>
            </div>

            {showPasswordForm && (
              <form onSubmit={handlePasswordChange} className="space-y-4">
                {passwordError && <div className="p-3 bg-red-50 dark:bg-red-900/30 rounded-lg text-red-700 dark:text-red-300 text-sm">{passwordError}</div>}
                {passwordSuccess && <div className="p-3 bg-green-50 dark:bg-green-900/30 rounded-lg text-green-700 dark:text-green-300 text-sm">{passwordSuccess}</div>}
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Current Password</label>
                  <input
                    type="password"
                    value={passwordForm.currentPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                    className="input-field"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">New Password</label>
                  <input
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                    className="input-field"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Confirm New Password</label>
                  <input
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                    className="input-field"
                    required
                  />
                </div>
                <button type="submit" className="btn-primary">Update Password</button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const InfoItem = ({ label, value }) => (
  <div>
    <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
    <p className="text-sm font-medium text-gray-900 dark:text-white capitalize">{value || 'N/A'}</p>
  </div>
);

export default Profile;
