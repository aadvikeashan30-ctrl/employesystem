const fs = require('fs');
const path = require('path');
const pool = require('../config/database');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

async function runMigrations() {
  const client = await pool.connect();
  try {
    const sqlFile = path.join(__dirname, '001_initial_schema.sql');
    const sql = fs.readFileSync(sqlFile, 'utf8');
    
    await client.query(sql);
    console.log('Migrations completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

runMigrations();
