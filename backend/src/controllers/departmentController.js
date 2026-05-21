const pool = require('../config/database');
const { createAuditLog } = require('../utils/helpers');

const getAllDepartments = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT d.*, 
       (SELECT COUNT(*) FROM employees e WHERE e.department_id = d.id AND e.status = 'active') as employee_count
       FROM departments d WHERE d.is_active = true ORDER BY d.name`
    );
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Get departments error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const createDepartment = async (req, res) => {
  try {
    const { name, description, head_name } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: 'Department name is required.' });
    }

    const result = await pool.query(
      'INSERT INTO departments (name, description, head_name) VALUES ($1, $2, $3) RETURNING *',
      [name, description, head_name]
    );

    await createAuditLog(req.user.id, 'CREATE_DEPARTMENT', 'departments', result.rows[0].id, null, { name }, req);

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ success: false, message: 'Department already exists.' });
    }
    console.error('Create department error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const updateDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, head_name } = req.body;

    const result = await pool.query(
      'UPDATE departments SET name = COALESCE($1, name), description = COALESCE($2, description), head_name = COALESCE($3, head_name), updated_at = CURRENT_TIMESTAMP WHERE id = $4 RETURNING *',
      [name, description, head_name, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Department not found.' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Update department error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const deleteDepartment = async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query('UPDATE departments SET is_active = false WHERE id = $1', [id]);

    res.json({ success: true, message: 'Department deactivated.' });
  } catch (error) {
    console.error('Delete department error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { getAllDepartments, createDepartment, updateDepartment, deleteDepartment };
