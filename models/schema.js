const pool = require('../config/database');

/**
 * Initialize database schema
 * Creates tables for users, roles, permissions, financial records, and audit logs
 */
async function initializeDatabase() {
  try {
    // Create roles table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS roles (
        id SERIAL PRIMARY KEY,
        name VARCHAR(50) UNIQUE NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create users table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(100) UNIQUE NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role_id INTEGER NOT NULL,
        status VARCHAR(20) DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE RESTRICT
      );
    `);

    // Create financial records table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS financial_records (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL,
        amount DECIMAL(12, 2) NOT NULL,
        type VARCHAR(20) NOT NULL CHECK (type IN ('income', 'expense')),
        category VARCHAR(50) NOT NULL,
        date DATE NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
    `);

    // Create indexes for better query performance
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_records_user_id ON financial_records(user_id);
      CREATE INDEX IF NOT EXISTS idx_records_date ON financial_records(date);
      CREATE INDEX IF NOT EXISTS idx_records_type ON financial_records(type);
      CREATE INDEX IF NOT EXISTS idx_users_role_id ON users(role_id);
    `);

    // Insert default roles if they don't exist
    await pool.query(`
      INSERT INTO roles (name, description)
      VALUES 
        ('viewer', 'Can only view dashboard data and their own records'),
        ('analyst', 'Can view records, analyze data, and access insights'),
        ('admin', 'Full management access including user and record management')
      ON CONFLICT (name) DO NOTHING;
    `);

    console.log('Database schema initialized successfully!');
  } catch (error) {
    console.error('Error initializing database schema:', error);
    throw error;
  }
}

module.exports = { initializeDatabase };
