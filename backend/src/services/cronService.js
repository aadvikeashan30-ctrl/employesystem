const cron = require('node-cron');
const pool = require('../config/database');
const { createNotification } = require('../utils/helpers');

function initCronJobs() {
  // Monthly leave credit - Runs at midnight on the 1st of every month
  cron.schedule('0 0 1 * *', async () => {
    console.log('Running monthly leave credit job...');
    try {
      const currentMonth = new Date().getMonth() + 1;
      const currentYear = new Date().getFullYear();

      // Get all active employees
      const employees = await pool.query("SELECT id, user_id FROM employees WHERE status = 'active'");
      
      // Get all active leave policies
      const policies = await pool.query('SELECT id, days_per_month, leave_type FROM leave_policies WHERE is_active = true AND days_per_month > 0');

      for (const employee of employees.rows) {
        for (const policy of policies.rows) {
          // Insert new month's balance (no carry forward for CL)
          await pool.query(
            `INSERT INTO leave_balances (employee_id, leave_policy_id, balance, used, month, year)
             VALUES ($1, $2, $3, 0, $4, $5)
             ON CONFLICT (employee_id, leave_policy_id, month, year) DO NOTHING`,
            [employee.id, policy.id, policy.days_per_month, currentMonth, currentYear]
          );
        }

        // Notify employee
        await createNotification(
          employee.user_id,
          'Monthly Leave Credited',
          `Your monthly leaves have been credited for ${new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}.`,
          'leave_credited',
          null
        );
      }

      console.log(`Monthly leave credit completed for ${employees.rows.length} employees.`);
    } catch (error) {
      console.error('Monthly leave credit error:', error);
    }
  });

  // Mark absent employees at end of day (6 PM)
  cron.schedule('0 18 * * 1-5', async () => {
    console.log('Running daily attendance check...');
    try {
      const today = new Date().toISOString().split('T')[0];
      
      // Get active employees who didn't check in and don't have approved leave
      const absent = await pool.query(`
        SELECT e.id FROM employees e
        WHERE e.status = 'active'
        AND e.id NOT IN (SELECT employee_id FROM attendance WHERE date = $1)
        AND e.id NOT IN (
          SELECT employee_id FROM leave_requests 
          WHERE status = 'approved' AND start_date <= $1 AND end_date >= $1
        )
      `, [today]);

      for (const emp of absent.rows) {
        await pool.query(
          `INSERT INTO attendance (employee_id, date, status) VALUES ($1, $2, 'absent')
           ON CONFLICT (employee_id, date) DO NOTHING`,
          [emp.id, today]
        );
      }

      console.log(`Marked ${absent.rows.length} employees as absent.`);
    } catch (error) {
      console.error('Daily attendance check error:', error);
    }
  });

  console.log('Cron jobs initialized.');
}

module.exports = { initCronJobs };
