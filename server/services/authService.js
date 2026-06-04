import bcrypt from 'bcryptjs';
import { query } from '../config/database.js';

class AuthService {
  async hashPassword(password) {
    const salt = await bcrypt.genSalt(10);
    return bcrypt.hash(password, salt);
  }

  async comparePasswords(password, hashedPassword) {
    return bcrypt.compare(password, hashedPassword);
  }

  async createUser(email, password, firstName, lastName) {
    try {
      const existingUser = await query(
        'SELECT id FROM users WHERE email = $1',
        [email.toLowerCase()]
      );

      if (existingUser.rows.length > 0) {
        throw new Error('User with this email already exists');
      }

      const hashedPassword = await this.hashPassword(password);
      const result = await query(
        `INSERT INTO users (email, password_hash, first_name, last_name, created_at)
         VALUES ($1, $2, $3, $4, NOW())
         RETURNING id, email, first_name, last_name, created_at`,
        [email.toLowerCase(), hashedPassword, firstName, lastName]
      );

      return result.rows[0];
    } catch (error) {
      console.error('❌ Create user failed:', error.message);
      throw error;
    }
  }

  async getUserByEmail(email) {
    try {
      const result = await query(
        'SELECT * FROM users WHERE email = $1',
        [email.toLowerCase()]
      );
      return result.rows[0];
    } catch (error) {
      console.error('❌ Get user by email failed:', error.message);
      throw error;
    }
  }

  async getUserById(id) {
    try {
      const result = await query(
        'SELECT id, email, first_name, last_name, created_at FROM users WHERE id = $1',
        [id]
      );
      return result.rows[0];
    } catch (error) {
      console.error('❌ Get user by ID failed:', error.message);
      throw error;
    }
  }

  async validatePassword(email, password) {
    try {
      const user = await this.getUserByEmail(email);
      if (!user) {
        throw new Error('User not found');
      }

      const isValid = await this.comparePasswords(password, user.password_hash);
      if (!isValid) {
        throw new Error('Invalid password');
      }

      return {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
      };
    } catch (error) {
      console.error('❌ Password validation failed:', error.message);
      throw error;
    }
  }

  async updateUserProfile(userId, firstName, lastName) {
    try {
      const result = await query(
        `UPDATE users 
         SET first_name = $2, last_name = $3
         WHERE id = $1
         RETURNING id, email, first_name, last_name`,
        [userId, firstName, lastName]
      );
      return result.rows[0];
    } catch (error) {
      console.error('❌ Update user profile failed:', error.message);
      throw error;
    }
  }
}

export default new AuthService();
