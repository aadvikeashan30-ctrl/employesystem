const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');
const { createAuditLog } = require('../utils/helpers');

const login = async (req, res) => {
  try {
    const { email, password, employeeId } = req.body;

    if (!password || (!email && !employeeId)) {
      return res.status(400).json({ success: false, message: 'Email/Employee ID and password are required.' });
    }

    let query, params;
    if (employeeId) {
      query = `SELECT u.*, e.employee_id, e.full_name, e.profile_photo, e.department_id, d.name as department_name
               FROM users u 
               JOIN employees e ON u.id = e.user_id 
               LEFT JOIN departments d ON e.department_id = d.id
               WHERE e.employee_id = $1`;
      params = [employeeId];
    } else {
      query = `SELECT u.*, e.employee_id, e.full_name, e.profile_photo, e.department_id, d.name as department_name
               FROM users u 
               LEFT JOIN employees e ON u.id = e.user_id 
               LEFT JOIN departments d ON e.department_id = d.id
               WHERE u.email = $1`;
      params = [email];
    }

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    const user = result.rows[0];

    if (!user.is_active) {
      return res.status(401).json({ success: false, message: 'Account is deactivated. Contact HR.' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    // Update last login
    await pool.query('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1', [user.id]);

    const token = jwt.sign(
      { userId: user.id, role: user.role, email: user.email },
      process.env.JWT_SECRET || 'your-super-secret-jwt-key',
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    await createAuditLog(user.id, 'LOGIN', 'users', user.id, null, null, req);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          fullName: user.full_name,
          employeeId: user.employee_id,
          profilePhoto: user.profile_photo,
          departmentId: user.department_id,
          departmentName: user.department_name
        }
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Server error during login.' });
  }
};

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Current and new password are required.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters.' });
    }

    const result = await pool.query('SELECT password FROM users WHERE id = $1', [userId]);
    const isValid = await bcrypt.compare(currentPassword, result.rows[0].password);

    if (!isValid) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await pool.query('UPDATE users SET password = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [hashedPassword, userId]);

    await createAuditLog(userId, 'CHANGE_PASSWORD', 'users', userId, null, null, req);

    res.json({ success: true, message: 'Password changed successfully.' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const getProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT u.id, u.email, u.role, u.last_login, u.created_at,
              e.employee_id, e.full_name, e.phone, e.gender, e.date_of_birth, e.address,
              e.designation, e.joining_date, e.employment_type, e.manager_name,
              e.profile_photo, e.emergency_contact_name, e.emergency_contact_phone, e.status,
              d.name as department_name
       FROM users u
       LEFT JOIN employees e ON u.id = e.user_id
       LEFT JOIN departments d ON e.department_id = d.id
       WHERE u.id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Profile not found.' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { userId, newPassword } = req.body;

    if (!userId || !newPassword) {
      return res.status(400).json({ success: false, message: 'User ID and new password are required.' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await pool.query('UPDATE users SET password = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [hashedPassword, userId]);

    await createAuditLog(req.user.id, 'RESET_PASSWORD', 'users', userId, null, null, req);

    res.json({ success: true, message: 'Password reset successfully.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { login, changePassword, getProfile, resetPassword };
