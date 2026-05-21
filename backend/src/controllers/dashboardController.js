const pool = require('../config/database');

const getEmployeeDashboard = async (req, res) => {
  try {
    const userId = req.user.id;

    const empResult = await pool.query('SELECT id, full_name FROM employees WHERE user_id = $1', [userId]);
    if (empResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    const employeeId = empResult.rows[0].id;
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();

    // Leave balance
    const balance = await pool.query(
      `SELECT lb.*, lp.leave_type, lp.leave_code, (lb.balance - lb.used) as available
       FROM leave_balances lb JOIN leave_policies lp ON lb.leave_policy_id = lp.id
       WHERE lb.employee_id = $1 AND lb.month = $2 AND lb.year = $3`,
      [employeeId, currentMonth, currentYear]
    );

    // Leave stats
    const leaveStats = await pool.query(
      `SELECT 
         COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
         COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved,
         COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected
       FROM leave_requests WHERE employee_id = $1 AND EXTRACT(YEAR FROM created_at) = $2`,
      [employeeId, currentYear]
    );

    // Recent leave requests
    const recentLeaves = await pool.query(
      `SELECT lr.*, lp.leave_type, lp.leave_code FROM leave_requests lr
       JOIN leave_policies lp ON lr.leave_policy_id = lp.id
       WHERE lr.employee_id = $1 ORDER BY lr.created_at DESC LIMIT 5`,
      [employeeId]
    );

    // Upcoming holidays
    const holidays = await pool.query(
      `SELECT * FROM holidays WHERE date >= CURRENT_DATE AND is_active = true ORDER BY date LIMIT 5`
    );

    // Today's attendance
    const todayAttendance = await pool.query(
      `SELECT * FROM attendance WHERE employee_id = $1 AND date = CURRENT_DATE`,
      [employeeId]
    );

    // Unread notifications
    const notifications = await pool.query(
      'SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND is_read = false',
      [userId]
    );

    res.json({
      success: true,
      data: {
        leaveBalance: balance.rows,
        leaveStats: leaveStats.rows[0],
        recentLeaves: recentLeaves.rows,
        upcomingHolidays: holidays.rows,
        todayAttendance: todayAttendance.rows[0] || null,
        unreadNotifications: parseInt(notifications.rows[0].count)
      }
    });
  } catch (error) {
    console.error('Employee dashboard error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const getHRDashboard = async (req, res) => {
  try {
    // Total employees
    const totalEmployees = await pool.query(
      "SELECT COUNT(*) FROM employees WHERE status = 'active'"
    );

    // Employees on leave today
    const onLeaveToday = await pool.query(
      `SELECT COUNT(DISTINCT e.id) FROM employees e
       JOIN leave_requests lr ON e.id = lr.employee_id
       WHERE lr.status = 'approved' AND lr.start_date <= CURRENT_DATE AND lr.end_date >= CURRENT_DATE`
    );

    // Pending approvals
    const pendingApprovals = await pool.query(
      "SELECT COUNT(*) FROM leave_requests WHERE status = 'pending'"
    );

    // Department stats
    const deptStats = await pool.query(`
      SELECT d.name, COUNT(e.id) as count
      FROM departments d
      LEFT JOIN employees e ON d.id = e.department_id AND e.status = 'active'
      WHERE d.is_active = true
      GROUP BY d.id, d.name ORDER BY count DESC
    `);

    // Recent leave requests
    const recentRequests = await pool.query(`
      SELECT lr.*, e.full_name, e.employee_id as emp_id, lp.leave_type, lp.leave_code, d.name as department_name
      FROM leave_requests lr
      JOIN employees e ON lr.employee_id = e.id
      JOIN leave_policies lp ON lr.leave_policy_id = lp.id
      LEFT JOIN departments d ON e.department_id = d.id
      WHERE lr.status = 'pending'
      ORDER BY lr.created_at DESC LIMIT 10
    `);

    // Monthly leave usage stats
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();
    const monthlyUsage = await pool.query(`
      SELECT lp.leave_type, lp.leave_code, 
             SUM(lb.used) as total_used, SUM(lb.balance) as total_allocated
      FROM leave_balances lb
      JOIN leave_policies lp ON lb.leave_policy_id = lp.id
      WHERE lb.month = $1 AND lb.year = $2
      GROUP BY lp.id, lp.leave_type, lp.leave_code
    `, [currentMonth, currentYear]);

    // New employees this month
    const newEmployees = await pool.query(
      `SELECT COUNT(*) FROM employees WHERE EXTRACT(MONTH FROM joining_date) = $1 AND EXTRACT(YEAR FROM joining_date) = $2`,
      [currentMonth, currentYear]
    );

    res.json({
      success: true,
      data: {
        totalEmployees: parseInt(totalEmployees.rows[0].count),
        onLeaveToday: parseInt(onLeaveToday.rows[0].count),
        pendingApprovals: parseInt(pendingApprovals.rows[0].count),
        departmentStats: deptStats.rows,
        recentRequests: recentRequests.rows,
        monthlyUsage: monthlyUsage.rows,
        newEmployees: parseInt(newEmployees.rows[0].count)
      }
    });
  } catch (error) {
    console.error('HR dashboard error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { getEmployeeDashboard, getHRDashboard };
