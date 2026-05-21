const pool = require('../config/database');

const getLeaveReport = async (req, res) => {
  try {
    const { month, year, department } = req.query;
    const targetMonth = month || new Date().getMonth() + 1;
    const targetYear = year || new Date().getFullYear();

    let query = `
      SELECT e.employee_id, e.full_name, e.designation, d.name as department_name,
             lb.balance, lb.used, (lb.balance - lb.used) as available,
             lp.leave_type, lp.leave_code
      FROM leave_balances lb
      JOIN employees e ON lb.employee_id = e.id
      JOIN leave_policies lp ON lb.leave_policy_id = lp.id
      LEFT JOIN departments d ON e.department_id = d.id
      WHERE lb.month = $1 AND lb.year = $2 AND e.status = 'active'
    `;
    const params = [targetMonth, targetYear];

    if (department) {
      query += ' AND e.department_id = $3';
      params.push(department);
    }

    query += ' ORDER BY e.full_name, lp.leave_type';

    const result = await pool.query(query, params);

    res.json({ success: true, data: result.rows, month: targetMonth, year: targetYear });
  } catch (error) {
    console.error('Leave report error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const getAttendanceReport = async (req, res) => {
  try {
    const { month, year, department } = req.query;
    const targetMonth = month || new Date().getMonth() + 1;
    const targetYear = year || new Date().getFullYear();

    let query = `
      SELECT e.employee_id, e.full_name, e.designation, d.name as department_name,
             COUNT(CASE WHEN a.status = 'present' THEN 1 END) as present_days,
             COUNT(CASE WHEN a.status = 'late' THEN 1 END) as late_days,
             COUNT(CASE WHEN a.status = 'absent' THEN 1 END) as absent_days,
             COUNT(CASE WHEN a.status = 'on_leave' THEN 1 END) as leave_days,
             COUNT(CASE WHEN a.status = 'work_from_home' THEN 1 END) as wfh_days,
             ROUND(AVG(a.total_hours)::numeric, 2) as avg_hours
      FROM employees e
      LEFT JOIN attendance a ON e.id = a.employee_id AND EXTRACT(MONTH FROM a.date) = $1 AND EXTRACT(YEAR FROM a.date) = $2
      LEFT JOIN departments d ON e.department_id = d.id
      WHERE e.status = 'active'
    `;
    const params = [targetMonth, targetYear];

    if (department) {
      query += ' AND e.department_id = $3';
      params.push(department);
    }

    query += ' GROUP BY e.id, e.employee_id, e.full_name, e.designation, d.name ORDER BY e.full_name';

    const result = await pool.query(query, params);

    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Attendance report error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const getDepartmentStats = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT d.name as department_name, d.id as department_id,
             COUNT(DISTINCT e.id) as total_employees,
             COUNT(DISTINCT CASE WHEN lr.status = 'pending' THEN lr.id END) as pending_leaves,
             COUNT(DISTINCT CASE WHEN lr.status = 'approved' AND lr.start_date <= CURRENT_DATE AND lr.end_date >= CURRENT_DATE THEN lr.id END) as on_leave_today
      FROM departments d
      LEFT JOIN employees e ON d.id = e.department_id AND e.status = 'active'
      LEFT JOIN leave_requests lr ON e.id = lr.employee_id
      WHERE d.is_active = true
      GROUP BY d.id, d.name
      ORDER BY d.name
    `);

    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Dept stats error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { getLeaveReport, getAttendanceReport, getDepartmentStats };
