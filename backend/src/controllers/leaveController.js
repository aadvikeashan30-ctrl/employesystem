const pool = require('../config/database');
const { createAuditLog, createNotification, calculateBusinessDays } = require('../utils/helpers');

const applyLeave = async (req, res) => {
  try {
    const userId = req.user.id;
    const { leave_policy_id, start_date, end_date, reason, is_half_day, half_day_type } = req.body;

    if (!leave_policy_id || !start_date || !end_date || !reason) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    // Get employee
    const empResult = await pool.query('SELECT id, full_name FROM employees WHERE user_id = $1', [userId]);
    if (empResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }
    const employee = empResult.rows[0];

    // Calculate total days
    let totalDays = is_half_day ? 0.5 : calculateBusinessDays(start_date, end_date);

    // Check leave balance
    const currentMonth = new Date(start_date).getMonth() + 1;
    const currentYear = new Date(start_date).getFullYear();

    const balanceResult = await pool.query(
      `SELECT balance, used FROM leave_balances 
       WHERE employee_id = $1 AND leave_policy_id = $2 AND month = $3 AND year = $4`,
      [employee.id, leave_policy_id, currentMonth, currentYear]
    );

    if (balanceResult.rows.length === 0) {
      return res.status(400).json({ success: false, message: 'No leave balance found for this period.' });
    }

    const balance = balanceResult.rows[0];
    const available = balance.balance - balance.used;

    if (totalDays > available) {
      return res.status(400).json({ 
        success: false, 
        message: `Insufficient leave balance. Available: ${available} days, Requested: ${totalDays} days.` 
      });
    }

    // Check for overlapping leave requests
    const overlapCheck = await pool.query(
      `SELECT id FROM leave_requests 
       WHERE employee_id = $1 AND status IN ('pending', 'approved')
       AND ((start_date <= $2 AND end_date >= $2) OR (start_date <= $3 AND end_date >= $3) OR (start_date >= $2 AND end_date <= $3))`,
      [employee.id, start_date, end_date]
    );

    if (overlapCheck.rows.length > 0) {
      return res.status(400).json({ success: false, message: 'You already have a leave request for these dates.' });
    }

    // Handle document upload
    const supportingDocument = req.file ? req.file.filename : null;

    // Create leave request
    const leaveResult = await pool.query(
      `INSERT INTO leave_requests (employee_id, leave_policy_id, start_date, end_date, total_days, is_half_day, half_day_type, reason, supporting_document)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [employee.id, leave_policy_id, start_date, end_date, totalDays, is_half_day || false, half_day_type, reason, supportingDocument]
    );

    // Notify HR/Admin users
    const hrUsers = await pool.query("SELECT id FROM users WHERE role IN ('hr', 'admin') AND is_active = true");
    for (const hr of hrUsers.rows) {
      await createNotification(
        hr.id,
        'New Leave Request',
        `${employee.full_name} has applied for leave from ${start_date} to ${end_date}.`,
        'leave_applied',
        leaveResult.rows[0].id
      );
    }

    await createAuditLog(userId, 'APPLY_LEAVE', 'leave_requests', leaveResult.rows[0].id, null, { start_date, end_date, totalDays }, req);

    res.status(201).json({
      success: true,
      message: 'Leave request submitted successfully.',
      data: leaveResult.rows[0]
    });
  } catch (error) {
    console.error('Apply leave error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const getMyLeaves = async (req, res) => {
  try {
    const userId = req.user.id;
    const { status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const empResult = await pool.query('SELECT id FROM employees WHERE user_id = $1', [userId]);
    if (empResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    let query = `
      SELECT lr.*, lp.leave_type, lp.leave_code,
             u.email as approved_by_email
      FROM leave_requests lr
      JOIN leave_policies lp ON lr.leave_policy_id = lp.id
      LEFT JOIN users u ON lr.approved_by = u.id
      WHERE lr.employee_id = $1
    `;
    const params = [empResult.rows[0].id];

    if (status) {
      query += ' AND lr.status = $2';
      params.push(status);
    }

    query += ' ORDER BY lr.created_at DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2);
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Get my leaves error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const getMyLeaveBalance = async (req, res) => {
  try {
    const userId = req.user.id;
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();

    const empResult = await pool.query('SELECT id FROM employees WHERE user_id = $1', [userId]);
    if (empResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    const result = await pool.query(
      `SELECT lb.*, lp.leave_type, lp.leave_code, lp.days_per_month,
              (lb.balance - lb.used) as available
       FROM leave_balances lb
       JOIN leave_policies lp ON lb.leave_policy_id = lp.id
       WHERE lb.employee_id = $1 AND lb.month = $2 AND lb.year = $3`,
      [empResult.rows[0].id, currentMonth, currentYear]
    );

    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Get leave balance error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const getAllLeaveRequests = async (req, res) => {
  try {
    const { status, department, employee_id, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT lr.*, lp.leave_type, lp.leave_code,
             e.full_name as employee_name, e.employee_id as emp_id, e.designation,
             d.name as department_name,
             u2.email as approved_by_email
      FROM leave_requests lr
      JOIN employees e ON lr.employee_id = e.id
      JOIN leave_policies lp ON lr.leave_policy_id = lp.id
      LEFT JOIN departments d ON e.department_id = d.id
      LEFT JOIN users u2 ON lr.approved_by = u2.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;

    if (status) {
      paramCount++;
      query += ` AND lr.status = $${paramCount}`;
      params.push(status);
    }

    if (department) {
      paramCount++;
      query += ` AND e.department_id = $${paramCount}`;
      params.push(department);
    }

    if (employee_id) {
      paramCount++;
      query += ` AND lr.employee_id = $${paramCount}`;
      params.push(employee_id);
    }

    query += ` ORDER BY lr.created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Get all leaves error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const approveLeave = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const leaveResult = await pool.query(
      `SELECT lr.*, e.full_name, e.user_id as employee_user_id 
       FROM leave_requests lr JOIN employees e ON lr.employee_id = e.id WHERE lr.id = $1`,
      [id]
    );

    if (leaveResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Leave request not found.' });
    }

    const leave = leaveResult.rows[0];

    if (leave.status !== 'pending') {
      return res.status(400).json({ success: false, message: `Leave request is already ${leave.status}.` });
    }

    // Approve leave
    await pool.query(
      `UPDATE leave_requests SET status = 'approved', approved_by = $1, approval_date = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
      [userId, id]
    );

    // Deduct from leave balance
    const leaveMonth = new Date(leave.start_date).getMonth() + 1;
    const leaveYear = new Date(leave.start_date).getFullYear();

    await pool.query(
      `UPDATE leave_balances SET used = used + $1, updated_at = CURRENT_TIMESTAMP
       WHERE employee_id = $2 AND leave_policy_id = $3 AND month = $4 AND year = $5`,
      [leave.total_days, leave.employee_id, leave.leave_policy_id, leaveMonth, leaveYear]
    );

    // Mark attendance as on_leave for approved dates
    let currentDate = new Date(leave.start_date);
    const endDate = new Date(leave.end_date);
    while (currentDate <= endDate) {
      const day = currentDate.getDay();
      if (day !== 0 && day !== 6) {
        await pool.query(
          `INSERT INTO attendance (employee_id, date, status) VALUES ($1, $2, 'on_leave')
           ON CONFLICT (employee_id, date) DO UPDATE SET status = 'on_leave'`,
          [leave.employee_id, currentDate.toISOString().split('T')[0]]
        );
      }
      currentDate.setDate(currentDate.getDate() + 1);
    }

    // Notify employee
    await createNotification(
      leave.employee_user_id,
      'Leave Approved',
      `Your leave request from ${leave.start_date} to ${leave.end_date} has been approved.`,
      'leave_approved',
      id
    );

    await createAuditLog(userId, 'APPROVE_LEAVE', 'leave_requests', id, { status: 'pending' }, { status: 'approved' }, req);

    res.json({ success: true, message: 'Leave request approved successfully.' });
  } catch (error) {
    console.error('Approve leave error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const rejectLeave = async (req, res) => {
  try {
    const { id } = req.params;
    const { rejection_reason } = req.body;
    const userId = req.user.id;

    const leaveResult = await pool.query(
      `SELECT lr.*, e.full_name, e.user_id as employee_user_id 
       FROM leave_requests lr JOIN employees e ON lr.employee_id = e.id WHERE lr.id = $1`,
      [id]
    );

    if (leaveResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Leave request not found.' });
    }

    const leave = leaveResult.rows[0];

    if (leave.status !== 'pending') {
      return res.status(400).json({ success: false, message: `Leave request is already ${leave.status}.` });
    }

    await pool.query(
      `UPDATE leave_requests SET status = 'rejected', approved_by = $1, approval_date = CURRENT_TIMESTAMP, rejection_reason = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3`,
      [userId, rejection_reason || 'No reason provided', id]
    );

    // Notify employee
    await createNotification(
      leave.employee_user_id,
      'Leave Rejected',
      `Your leave request from ${leave.start_date} to ${leave.end_date} has been rejected. Reason: ${rejection_reason || 'No reason provided'}`,
      'leave_rejected',
      id
    );

    await createAuditLog(userId, 'REJECT_LEAVE', 'leave_requests', id, { status: 'pending' }, { status: 'rejected', rejection_reason }, req);

    res.json({ success: true, message: 'Leave request rejected.' });
  } catch (error) {
    console.error('Reject leave error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const cancelLeave = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const empResult = await pool.query('SELECT id FROM employees WHERE user_id = $1', [userId]);
    const leaveResult = await pool.query('SELECT * FROM leave_requests WHERE id = $1 AND employee_id = $2', [id, empResult.rows[0].id]);

    if (leaveResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Leave request not found.' });
    }

    const leave = leaveResult.rows[0];

    if (leave.status === 'approved') {
      // Restore leave balance
      const leaveMonth = new Date(leave.start_date).getMonth() + 1;
      const leaveYear = new Date(leave.start_date).getFullYear();
      await pool.query(
        `UPDATE leave_balances SET used = used - $1 WHERE employee_id = $2 AND leave_policy_id = $3 AND month = $4 AND year = $5`,
        [leave.total_days, leave.employee_id, leave.leave_policy_id, leaveMonth, leaveYear]
      );
    }

    if (leave.status === 'rejected') {
      return res.status(400).json({ success: false, message: 'Cannot cancel a rejected leave.' });
    }

    await pool.query(
      `UPDATE leave_requests SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
      [id]
    );

    await createAuditLog(userId, 'CANCEL_LEAVE', 'leave_requests', id, { status: leave.status }, { status: 'cancelled' }, req);

    res.json({ success: true, message: 'Leave request cancelled.' });
  } catch (error) {
    console.error('Cancel leave error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const getLeavePolicies = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM leave_policies WHERE is_active = true ORDER BY leave_type');
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Get policies error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = {
  applyLeave, getMyLeaves, getMyLeaveBalance, getAllLeaveRequests,
  approveLeave, rejectLeave, cancelLeave, getLeavePolicies
};
