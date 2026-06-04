import { query } from '../config/database.js';

export const initializeDatabase = async () => {
  try {
    // Create users table
    await query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        first_name VARCHAR(100),
        last_name VARCHAR(100),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Create kyc_verifications table if not exists
    await query(`
      CREATE TABLE IF NOT EXISTS kyc_verifications (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        document_name VARCHAR(255) NOT NULL,
        blob_url TEXT,
        status VARCHAR(50) DEFAULT 'pending',
        first_name VARCHAR(100),
        last_name VARCHAR(100),
        date_of_birth VARCHAR(50),
        document_number VARCHAR(100),
        country VARCHAR(100),
        confidence FLOAT,
        processed_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Create indexes
    await query(`
      CREATE INDEX IF NOT EXISTS idx_kyc_user_id ON kyc_verifications(user_id);
      CREATE INDEX IF NOT EXISTS idx_kyc_status ON kyc_verifications(status);
      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    `);

    console.log('✅ Database initialized successfully');
    return true;
  } catch (error) {
    console.error('❌ Database initialization failed:', error.message);
    throw error;
  }
};

export default { initializeDatabase };
