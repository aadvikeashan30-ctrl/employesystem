const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const { generateEmployeeId, createAuditLog, createNotification } = require('../utils/helpers');

const getAllEmployees = async (req, res) => {
  try {
    const { department, status, search, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT e.*, d.name as department_name, u.email as user_email, u.role, u.is_active as user_active
      FROM employees e
      LEFT JOIN departments d ON e.department_id = d.id
      LEFT JOIN users u ON e.user_id = u.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;

    if (department) {
      paramCount++;
      query += ` AND e.department_id = $${paramCount}`;
      params.push(department);
    }

    if (status) {
      paramCount++;
      query += ` AND e.status = $${paramCount}`;
      params.push(status);
    }

    if (search) {
      paramCount++;
      query += ` AND (e.full_name ILIKE $${paramCount} OR e.employee_id ILIKE $${paramCount} OR e.email ILIKE $${paramCount})`;
      params.push(`%${search}%`);
    }

    // Get total count
    const countResult = await pool.query(
      `SELECT COUNT(*) FROM employees e WHERE 1=1 ${department ? `AND e.department_id = '${department}'` : ''} ${status ? `AND e.status = '${status}'` : ''}`,
    );

    query += ` ORDER BY e.created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({
      success: true,
      data: result.rows,
      pagination: {
        total: parseInt(countResult.rows[0].count),
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(countResult.rows[0].count / limit)
      }
    });
  } catch (error) {
    console.error('Get employees error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const getEmployeeById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT e.*, d.name as department_name, u.email as user_email, u.role, u.is_active as user_active, u.last_login
       FROM employees e
       LEFT JOIN departments d ON e.department_id = d.id
       LEFT JOIN users u ON e.user_id = u.id
       WHERE e.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Get employee error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const createEmployee = async (req, res) => {
  try {
    const {
      full_name, email, phone, gender, date_of_birth, address,
      department_id, designation, joining_date, employment_type,
      manager_name, salary, emergency_contact_name, emergency_contact_phone,
      role, password
    } = req.body;

    // Validate required fields
    if (!full_name || !email || !joining_date) {
      return res.status(400).json({ success: false, message: 'Full name, email, and joining date are required.' });
    }

    // Check if email exists
    const emailCheck = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (emailCheck.rows.length > 0) {
      return res.status(400).json({ success: false, message: 'Email already registered.' });
    }

    // Create user account
    const hashedPassword = await bcrypt.hash(password || 'Welcome@123', 12);
    const userResult = await pool.query(
      'INSERT INTO users (email, password, role) VALUES ($1, $2, $3) RETURNING id',
      [email, hashedPassword, role || 'employee']
    );
    const userId = userResult.rows[0].id;

    // Generate employee ID
    const employeeId = await generateEmployeeId();

    // Handle profile photo
    const profilePhoto = req.file ? req.file.filename : null;

    // Create employee record
    const empResult = await pool.query(
      `INSERT INTO employees (user_id, employee_id, full_name, email, phone, gender, date_of_birth, address,
       department_id, designation, joining_date, employment_type, manager_name, salary,
       profile_photo, emergency_contact_name, emergency_contact_phone)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
       RETURNING *`,
      [userId, employeeId, full_name, email, phone, gender, date_of_birth, address,
       department_id, designation, joining_date, employment_type || 'full-time',
       manager_name, salary, profilePhoto, emergency_contact_name, emergency_contact_phone]
    );

    // Initialize leave balances for current month
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();
    const policies = await pool.query('SELECT id, days_per_month FROM leave_policies WHERE is_active = true');
    
    for (const policy of policies.rows) {
      await pool.query(
        `INSERT INTO leave_balances (employee_id, leave_policy_id, balance, month, year)
         VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING`,
        [empResult.rows[0].id, policy.id, policy.days_per_month, currentMonth, currentYear]
      );
    }

    await createAuditLog(req.user.id, 'CREATE_EMPLOYEE', 'employees', empResult.rows[0].id, null, { full_name, email, employeeId }, req);

    res.status(201).json({
      success: true,
      message: 'Employee created successfully.',
      data: empResult.rows[0]
    });
  } catch (error) {
    console.error('Create employee error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const updateEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Get old values for audit
    const oldResult = await pool.query('SELECT * FROM employees WHERE id = $1', [id]);
    if (oldResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    const fields = [];
    const values = [];
    let paramCount = 0;

    const allowedFields = ['full_name', 'phone', 'gender', 'date_of_birth', 'address',
      'department_id', 'designation', 'employment_type', 'manager_name', 'salary',
      'emergency_contact_name', 'emergency_contact_phone', 'status'];

    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        paramCount++;
        fields.push(`${field} = $${paramCount}`);
        values.push(updates[field]);
      }
    }

    if (req.file) {
      paramCount++;
      fields.push(`profile_photo = $${paramCount}`);
      values.push(req.file.filename);
    }

    if (fields.length === 0) {
      return res.status(400).json({ success: false, message: 'No fields to update.' });
    }

    paramCount++;
    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const result = await pool.query(
      `UPDATE employees SET ${fields.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      values
    );

    // Update user status if employee status changed
    if (updates.status) {
      const isActive = updates.status === 'active';
      await pool.query(
        'UPDATE users SET is_active = $1 WHERE id = $2',
        [isActive, oldResult.rows[0].user_id]
      );
    }

    await createAuditLog(req.user.id, 'UPDATE_EMPLOYEE', 'employees', id, oldResult.rows[0], updates, req);

    res.json({ success: true, message: 'Employee updated successfully.', data: result.rows[0] });
  } catch (error) {
    console.error('Update employee error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const deleteEmployee = async (req, res) => {
  try {
    const { id } = req.params;

    const empResult = await pool.query('SELECT * FROM employees WHERE id = $1', [id]);
    if (empResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    // Soft delete - set status to terminated and deactivate user
    await pool.query("UPDATE employees SET status = 'terminated', updated_at = CURRENT_TIMESTAMP WHERE id = $1", [id]);
    await pool.query('UPDATE users SET is_active = false WHERE id = $1', [empResult.rows[0].user_id]);

    await createAuditLog(req.user.id, 'DELETE_EMPLOYEE', 'employees', id, empResult.rows[0], null, req);

    res.json({ success: true, message: 'Employee deactivated successfully.' });
  } catch (error) {
    console.error('Delete employee error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { getAllEmployees, getEmployeeById, createEmployee, updateEmployee, deleteEmployee };
