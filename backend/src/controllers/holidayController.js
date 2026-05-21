const pool = require('../config/database');

const getHolidays = async (req, res) => {
  try {
    const { year } = req.query;
    const targetYear = year || new Date().getFullYear();

    const result = await pool.query(
      'SELECT * FROM holidays WHERE EXTRACT(YEAR FROM date) = $1 AND is_active = true ORDER BY date',
      [targetYear]
    );

    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Get holidays error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const createHoliday = async (req, res) => {
  try {
    const { name, date, type, description } = req.body;

    if (!name || !date) {
      return res.status(400).json({ success: false, message: 'Name and date are required.' });
    }

    const result = await pool.query(
      'INSERT INTO holidays (name, date, type, description) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, date, type || 'public', description]
    );

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Create holiday error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

const deleteHoliday = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('UPDATE holidays SET is_active = false WHERE id = $1', [id]);
    res.json({ success: true, message: 'Holiday removed.' });
  } catch (error) {
    console.error('Delete holiday error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { getHolidays, createHoliday, deleteHoliday };
