const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Create departments
    const departments = [
      { name: 'Information Technology', description: 'IT Department' },
      { name: 'Human Resources', description: 'HR Department' },
      { name: 'Finance', description: 'Finance & Accounting' },
      { name: 'Marketing', description: 'Marketing & Sales' },
      { name: 'Operations', description: 'Operations & Logistics' }
    ];

    for (const dept of departments) {
      await client.query(
        'INSERT INTO departments (name, description) VALUES ($1, $2) ON CONFLICT (name) DO NOTHING',
        [dept.name, dept.description]
      );
    }

    // Create leave policies
    const policies = [
      { leave_type: 'Casual Leave', leave_code: 'CL', description: 'Monthly casual leave', days_per_month: 2, carry_forward: false },
      { leave_type: 'Sick Leave', leave_code: 'SL', description: 'Sick leave for medical reasons', days_per_month: 1, carry_forward: false },
      { leave_type: 'Earned Leave', leave_code: 'EL', description: 'Earned/privilege leave', days_per_month: 1.5, carry_forward: true, max_carry_forward_days: 5 },
      { leave_type: 'Work From Home', leave_code: 'WFH', description: 'Work from home', days_per_month: 4, carry_forward: false },
      { leave_type: 'Emergency Leave', leave_code: 'EMRG', description: 'Emergency leave for urgent matters', days_per_month: 1, carry_forward: false },
    ];

    for (const policy of policies) {
      await client.query(
        `INSERT INTO leave_policies (leave_type, leave_code, description, days_per_month, carry_forward, max_carry_forward_days) 
         VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (leave_code) DO NOTHING`,
        [policy.leave_type, policy.leave_code, policy.description, policy.days_per_month, policy.carry_forward, policy.max_carry_forward_days || 0]
      );
    }

    // Create admin user
    const adminPassword = await bcrypt.hash('admin123', 12);
    const adminResult = await client.query(
      `INSERT INTO users (email, password, role) VALUES ($1, $2, $3) 
       ON CONFLICT (email) DO UPDATE SET password = $2 RETURNING id`,
      ['admin@codeorigin.ai', adminPassword, 'admin']
    );

    const hrPassword = await bcrypt.hash('hr123', 12);
    const hrResult = await client.query(
      `INSERT INTO users (email, password, role) VALUES ($1, $2, $3) 
       ON CONFLICT (email) DO UPDATE SET password = $2 RETURNING id`,
      ['hr@codeorigin.ai', hrPassword, 'hr']
    );

    // Create admin employee record
    const hrDept = await client.query("SELECT id FROM departments WHERE name = 'Human Resources'");
    if (hrDept.rows.length > 0) {
      await client.query(
        `INSERT INTO employees (user_id, employee_id, full_name, email, phone, gender, department_id, designation, joining_date, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (employee_id) DO NOTHING`,
        [adminResult.rows[0].id, 'EMP001', 'System Admin', 'admin@codeorigin.ai', '9999999999', 'male', hrDept.rows[0].id, 'System Administrator', '2024-01-01', 'active']
      );

      await client.query(
        `INSERT INTO employees (user_id, employee_id, full_name, email, phone, gender, department_id, designation, joining_date, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (employee_id) DO NOTHING`,
        [hrResult.rows[0].id, 'EMP002', 'HR Manager', 'hr@codeorigin.ai', '9999999998', 'female', hrDept.rows[0].id, 'HR Manager', '2024-01-01', 'active']
      );
    }

    // Create a sample employee
    const empPassword = await bcrypt.hash('emp123', 12);
    const empResult = await client.query(
      `INSERT INTO users (email, password, role) VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE SET password = $2 RETURNING id`,
      ['john@codeorigin.ai', empPassword, 'employee']
    );

    const itDept = await client.query("SELECT id FROM departments WHERE name = 'Information Technology'");
    if (itDept.rows.length > 0) {
      await client.query(
        `INSERT INTO employees (user_id, employee_id, full_name, email, phone, gender, department_id, designation, joining_date, manager_name, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         ON CONFLICT (employee_id) DO NOTHING`,
        [empResult.rows[0].id, 'EMP003', 'John Doe', 'john@codeorigin.ai', '9876543210', 'male', itDept.rows[0].id, 'Software Developer', '2024-03-15', 'System Admin', 'active']
      );
    }

    // Add holidays
    const holidays = [
      { name: 'New Year', date: '2025-01-01', type: 'public' },
      { name: 'Republic Day', date: '2025-01-26', type: 'public' },
      { name: 'Holi', date: '2025-03-14', type: 'public' },
      { name: 'Independence Day', date: '2025-08-15', type: 'public' },
      { name: 'Diwali', date: '2025-10-20', type: 'public' },
      { name: 'Christmas', date: '2025-12-25', type: 'public' },
    ];

    for (const holiday of holidays) {
      await client.query(
        'INSERT INTO holidays (name, date, type) VALUES ($1, $2, $3)',
        [holiday.name, holiday.date, holiday.type]
      );
    }

    await client.query('COMMIT');
    console.log('Seed data inserted successfully!');
    console.log('---');
    console.log('Default Credentials:');
    console.log('Admin: admin@codeorigin.ai / admin123');
    console.log('HR: hr@codeorigin.ai / hr123');
    console.log('Employee: john@codeorigin.ai / emp123');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', error.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
