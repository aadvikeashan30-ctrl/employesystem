const pool = require('../config/database');
const { createAuditLog } = require('../utils/helpers');

const checkIn = async (req, res) => {
  try {
    const userId = req.user.id;
    const today = new Date().toISOString().split('T')[0];

    const empResult = await pool.query('SELECT id FROM employees WHERE user_id = $1', [userId]);
    if (empResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    const existing = await pool.query(
      'SELECT * FROM attendance WHERE employee_id = $1 AND date = $2',
      [empResult.rows[0].id, today]
    );

    if (existing.rows.length > 0 && existing.rows[0].check_in) {
      return res.status(400).json({ success: false, message: 'Already checked in today.' });
    }

    const now = new Date();
    const checkInTime = now.toISOString();
    
    // Check if late (after 9:30 AM)
    const isLate = now.getHours() > 9 || (now.getHours() === 9 && now.getMinutes() > 30);
    const status = isLate ? 'late' : 'present';

    await pool.query(
      `INSERT INTO attendance (employee_id, date, check_in, status)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (employee_id, date) DO UPDATE SET check_in = $3, status = $4`,
      [empResult.rows[0].id, today, checkInTime, status]
    );

    res.json({ success: true, message: `Checked in at ${now.toLocaleTimeString()}. ${isLate ? '(Late)' : ''}` });
  } catch (error) {
    console.error('Check-in error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const checkOut = async (req, res) => {
  try {
    const userId = req.user.id;
    const today = new Date().toISOString().split('T')[0];

    const empResult = await pool.query('SELECT id FROM employees WHERE user_id = $1', [userId]);
    if (empResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    const existing = await pool.query(
      'SELECT * FROM attendance WHERE employee_id = $1 AND date = $2',
      [empResult.rows[0].id, today]
    );

    if (existing.rows.length === 0 || !existing.rows[0].check_in) {
      return res.status(400).json({ success: false, message: 'Please check in first.' });
    }

    if (existing.rows[0].check_out) {
      return res.status(400).json({ success: false, message: 'Already checked out today.' });
    }

    const now = new Date();
    const checkIn = new Date(existing.rows[0].check_in);
    const totalHours = ((now - checkIn) / (1000 * 60 * 60)).toFixed(2);

    await pool.query(
      `UPDATE attendance SET check_out = $1, total_hours = $2 WHERE employee_id = $3 AND date = $4`,
      [now.toISOString(), totalHours, empResult.rows[0].id, today]
    );

    res.json({ success: true, message: `Checked out. Total hours: ${totalHours}` });
  } catch (error) {
    console.error('Check-out error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const getMyAttendance = async (req, res) => {
  try {
    const userId = req.user.id;
    const { month, year } = req.query;
    const currentMonth = month || new Date().getMonth() + 1;
    const currentYear = year || new Date().getFullYear();

    const empResult = await pool.query('SELECT id FROM employees WHERE user_id = $1', [userId]);
    if (empResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    const result = await pool.query(
      `SELECT * FROM attendance 
       WHERE employee_id = $1 AND EXTRACT(MONTH FROM date) = $2 AND EXTRACT(YEAR FROM date) = $3
       ORDER BY date DESC`,
      [empResult.rows[0].id, currentMonth, currentYear]
    );

    // Calculate summary
    const summary = {
      present: result.rows.filter(r => r.status === 'present').length,
      late: result.rows.filter(r => r.status === 'late').length,
      absent: result.rows.filter(r => r.status === 'absent').length,
      on_leave: result.rows.filter(r => r.status === 'on_leave').length,
      wfh: result.rows.filter(r => r.status === 'work_from_home').length,
      total: result.rows.length
    };

    res.json({ success: true, data: result.rows, summary });
  } catch (error) {
    console.error('Get attendance error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const getAllAttendance = async (req, res) => {
  try {
    const { date, department, page = 1, limit = 50 } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];
    const offset = (page - 1) * limit;

    let query = `
      SELECT a.*, e.full_name, e.employee_id as emp_id, e.designation, d.name as department_name
      FROM attendance a
      JOIN employees e ON a.employee_id = e.id
      LEFT JOIN departments d ON e.department_id = d.id
      WHERE a.date = $1
    `;
    const params = [targetDate];

    if (department) {
      query += ' AND e.department_id = $2';
      params.push(department);
    }

    query += ` ORDER BY e.full_name LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({ success: true, data: result.rows, date: targetDate });
  } catch (error) {
    console.error('Get all attendance error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const getTodayStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    const today = new Date().toISOString().split('T')[0];

    const empResult = await pool.query('SELECT id FROM employees WHERE user_id = $1', [userId]);
    if (empResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    const result = await pool.query(
      'SELECT * FROM attendance WHERE employee_id = $1 AND date = $2',
      [empResult.rows[0].id, today]
    );

    res.json({ success: true, data: result.rows[0] || null });
  } catch (error) {
    console.error('Get today status error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { checkIn, checkOut, getMyAttendance, getAllAttendance, getTodayStatus };
