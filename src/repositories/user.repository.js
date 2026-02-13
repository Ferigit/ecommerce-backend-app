import dbPool from '../../database/pool.js';
import authService from '../utils/auth.js';

class UserRepository {
  // ==================== USER CRUD ====================
  
  async create(userData) {
    const {
      phone,
      email,
      fullName,
      password,
      province,
      city,
      nationalCode
    } = userData;
    
    // Validate phone number
    const standardizedPhone = authService.validateIranianPhoneNumber(phone);
    if (!standardizedPhone) {
      throw new Error('شماره موبایل معتبر نیست');
    }
    
    // Validate national code if provided
    if (nationalCode && !authService.validateIranianNationalCode(nationalCode)) {
      throw new Error('کد ملی معتبر نیست');
    }
    
    // Hash password
    const passwordHash = await authService.hashPassword(password);
    
    try {
      const result = await dbPool.query(
        `INSERT INTO users 
         (phone, email, full_name, password_hash, province, city, national_code)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, phone, email, full_name, province, city, national_code, created_at`,
        [standardizedPhone, email, fullName, passwordHash, province, city, nationalCode]
      );
      
      return result.rows[0];
    } catch (error) {
      // Handle unique constraint violations
      if (error.code === '23505') {
        if (error.constraint.includes('phone')) {
          throw new Error('شماره موبایل قبلاً ثبت شده است');
        } else if (error.constraint.includes('national_code')) {
          throw new Error('کد ملی قبلاً ثبت شده است');
        } else if (error.constraint.includes('email')) {
          throw new Error('ایمیل قبلاً ثبت شده است');
        }
      }
      throw error;
    }
  }
  
  async findByPhone(phone) {
    const standardizedPhone = authService.validateIranianPhoneNumber(phone);
    
    if (!standardizedPhone) {
      return null;
    }
    
    const result = await dbPool.query(
      `SELECT id, phone, email, full_name, password_hash, 
              province, city, national_code, is_active, is_admin,
              created_at, updated_at, last_login
       FROM users 
       WHERE phone = $1`,
      [standardizedPhone]
    );
    
    return result.rows[0] || null;
  }
  
  async findById(id) {
    const result = await dbPool.query(
      `SELECT id, phone, email, full_name, 
              province, city, national_code, is_active, is_admin,
              created_at, updated_at, last_login
       FROM users 
       WHERE id = $1`,
      [id]
    );
    
    return result.rows[0] || null;
  }
  
  async update(id, updateData) {
    const updates = [];
    const values = [];
    let paramIndex = 1;
    
    // Add each field that's provided
    if (updateData.fullName !== undefined) {
      updates.push(`full_name = $${paramIndex}`);
      values.push(updateData.fullName);
      paramIndex++;
    }
    
    if (updateData.email !== undefined) {
      updates.push(`email = $${paramIndex}`);
      values.push(updateData.email);
      paramIndex++;
    }
    
    if (updateData.province !== undefined) {
      updates.push(`province = $${paramIndex}`);
      values.push(updateData.province);
      paramIndex++;
    }
    
    if (updateData.city !== undefined) {
      updates.push(`city = $${paramIndex}`);
      values.push(updateData.city);
      paramIndex++;
    }
    
    if (updateData.nationalCode !== undefined) {
      if (!authService.validateIranianNationalCode(updateData.nationalCode)) {
        throw new Error('کد ملی معتبر نیست');
      }
      updates.push(`national_code = $${paramIndex}`);
      values.push(updateData.nationalCode);
      paramIndex++;
    }
    
    if (updateData.avatarUrl !== undefined) {
      updates.push(`avatar_url = $${paramIndex}`);
      values.push(updateData.avatarUrl);
      paramIndex++;
    }
    
    // Always update updated_at
    updates.push(`updated_at = NOW()`);
    
    // Add ID to values
    values.push(id);
    
    try {
      const result = await dbPool.query(
        `UPDATE users 
         SET ${updates.join(', ')}
         WHERE id = $${paramIndex}
         RETURNING id, phone, email, full_name, province, city, 
                  national_code, avatar_url, created_at, updated_at`,
        values
      );
      
      return result.rows[0] || null;
    } catch (error) {
      if (error.code === '23505') {
        if (error.constraint.includes('national_code')) {
          throw new Error('کد ملی قبلاً ثبت شده است');
        } else if (error.constraint.includes('email')) {
          throw new Error('ایمیل قبلاً ثبت شده است');
        }
      }
      throw error;
    }
  }
  
  async updatePassword(userId, newPassword) {
    const passwordHash = await authService.hashPassword(newPassword);
    
    await dbPool.query(
      `UPDATE users 
       SET password_hash = $1, updated_at = NOW()
       WHERE id = $2`,
      [passwordHash, userId]
    );
    
    return true;
  }
  
  async updateLastLogin(userId) {
    await dbPool.query(
      'UPDATE users SET last_login = NOW() WHERE id = $1',
      [userId]
    );
  }
  
  async delete(id) {
    const result = await dbPool.query(
      'DELETE FROM users WHERE id = $1 RETURNING id',
      [id]
    );
    
    return result.rows.length > 0;
  }
  
  // ==================== AUTHENTICATION TOKENS ====================
  
  async saveRefreshToken(userId, token, expiresAt) {
    await dbPool.query(
      `INSERT INTO refresh_tokens (user_id, token, expires_at)
       VALUES ($1, $2, $3)`,
      [userId, token, expiresAt]
    );
  }
  
  async findRefreshToken(token) {
    const result = await dbPool.query(
      `SELECT rt.*, u.id as user_id, u.phone, u.is_admin
       FROM refresh_tokens rt
       JOIN users u ON rt.user_id = u.id
       WHERE rt.token = $1 AND rt.revoked = false AND rt.expires_at > NOW()`,
      [token]
    );
    
    return result.rows[0] || null;
  }
  
  async revokeRefreshToken(token) {
    await dbPool.query(
      'UPDATE refresh_tokens SET revoked = true WHERE token = $1',
      [token]
    );
  }
  
  async revokeAllUserTokens(userId) {
    await dbPool.query(
      'UPDATE refresh_tokens SET revoked = true WHERE user_id = $1',
      [userId]
    );
  }
  
  // ==================== PASSWORD RESET ====================
  
  async createPasswordResetToken(userId) {
    const { token, expiresAt } = authService.generatePasswordResetToken();
    
    // Revoke any existing tokens
    await dbPool.query(
      'UPDATE password_reset_tokens SET used = true WHERE user_id = $1 AND used = false',
      [userId]
    );
    
    // Create new token
    await dbPool.query(
      `INSERT INTO password_reset_tokens (user_id, token, expires_at)
       VALUES ($1, $2, $3)`,
      [userId, token, expiresAt]
    );
    
    return token;
  }
  
  async validatePasswordResetToken(token) {
    const result = await dbPool.query(
      `SELECT prt.*, u.id as user_id, u.phone, u.email
       FROM password_reset_tokens prt
       JOIN users u ON prt.user_id = u.id
       WHERE prt.token = $1 
         AND prt.used = false 
         AND prt.expires_at > NOW()`,
      [token]
    );
    
    return result.rows[0] || null;
  }
  
  async usePasswordResetToken(token) {
    await dbPool.query(
      'UPDATE password_reset_tokens SET used = true WHERE token = $1',
      [token]
    );
  }
  
  // ==================== USER ADDRESSES ====================
  
  async createAddress(userId, addressData) {
    const {
      title,
      recipientName,
      phone,
      province,
      city,
      address,
      postalCode,
      isDefault = false
    } = addressData;
    
    // If this is default, remove default from other addresses
    if (isDefault) {
      await dbPool.query(
        'UPDATE user_addresses SET is_default = false WHERE user_id = $1',
        [userId]
      );
    }
    
    const result = await dbPool.query(
      `INSERT INTO user_addresses 
       (user_id, title, recipient_name, phone, province, city, 
        address, postal_code, is_default)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [userId, title, recipientName, phone, province, city, 
       address, postalCode, isDefault]
    );
    
    return result.rows[0];
  }
  
  async getUserAddresses(userId) {
    const result = await dbPool.query(
      'SELECT * FROM user_addresses WHERE user_id = $1 ORDER BY is_default DESC, created_at DESC',
      [userId]
    );
    
    return result.rows;
  }
  
  async updateAddress(addressId, userId, updateData) {
    const updates = [];
    const values = [];
    let paramIndex = 1;
    
    // Add each field that's provided
    if (updateData.title !== undefined) {
      updates.push(`title = $${paramIndex}`);
      values.push(updateData.title);
      paramIndex++;
    }
    
    if (updateData.recipientName !== undefined) {
      updates.push(`recipient_name = $${paramIndex}`);
      values.push(updateData.recipientName);
      paramIndex++;
    }
    
    if (updateData.phone !== undefined) {
      updates.push(`phone = $${paramIndex}`);
      values.push(updateData.phone);
      paramIndex++;
    }
    
    if (updateData.province !== undefined) {
      updates.push(`province = $${paramIndex}`);
      values.push(updateData.province);
      paramIndex++;
    }
    
    if (updateData.city !== undefined) {
      updates.push(`city = $${paramIndex}`);
      values.push(updateData.city);
      paramIndex++;
    }
    
    if (updateData.address !== undefined) {
      updates.push(`address = $${paramIndex}`);
      values.push(updateData.address);
      paramIndex++;
    }
    
    if (updateData.postalCode !== undefined) {
      updates.push(`postal_code = $${paramIndex}`);
      values.push(updateData.postalCode);
      paramIndex++;
    }
    
    if (updateData.isDefault !== undefined) {
      updates.push(`is_default = $${paramIndex}`);
      values.push(updateData.isDefault);
      paramIndex++;
      
      // If setting as default, update other addresses
      if (updateData.isDefault) {
        await dbPool.query(
          'UPDATE user_addresses SET is_default = false WHERE user_id = $1 AND id != $2',
          [userId, addressId]
        );
      }
    }
    
    // Always update updated_at
    updates.push(`updated_at = NOW()`);
    
    // Add IDs to values
    values.push(addressId, userId);
    
    const result = await dbPool.query(
      `UPDATE user_addresses 
       SET ${updates.join(', ')}
       WHERE id = $${paramIndex} AND user_id = $${paramIndex + 1}
       RETURNING *`,
      values
    );
    
    return result.rows[0] || null;
  }
  
  async deleteAddress(addressId, userId) {
    const result = await dbPool.query(
      `DELETE FROM user_addresses 
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [addressId, userId]
    );
    
    return result.rows.length > 0;
  }
  
  async getDefaultAddress(userId) {
    const result = await dbPool.query(
      `SELECT * FROM user_addresses 
       WHERE user_id = $1 AND is_default = true`,
      [userId]
    );
    
    return result.rows[0] || null;
  }
}

export default UserRepository;