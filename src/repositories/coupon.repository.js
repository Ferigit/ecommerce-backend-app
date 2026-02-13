import dbPool from '../../database/pool.js';

class CouponRepository {
  // ==================== COUPON CRUD ====================
  
  async create(couponData) {
    try {
      const result = await dbPool.query(
        `INSERT INTO coupons (
          code, description, discount_type, discount_value, 
          max_discount_amount, min_order_amount, max_uses, max_uses_per_user,
          valid_from, valid_until, is_active, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW(), NOW())
        RETURNING *`,
        [
          couponData.code.toUpperCase(),
          couponData.description || null,
          couponData.discountType,
          couponData.discountValue,
          couponData.maxDiscountAmount || null,
          couponData.minOrderAmount || 0,
          couponData.maxUses || null,
          couponData.maxUsesPerUser || 1,
          couponData.validFrom || new Date(),
          couponData.validUntil || null,
          couponData.isActive !== false
        ]
      );
      
      return result.rows[0];
    } catch (error) {
      console.error('Error in create coupon:', error);
      throw error;
    }
  }
  
  async findByCode(code) {
    try {
      const result = await dbPool.query(
        'SELECT * FROM coupons WHERE code = $1',
        [code.toUpperCase()]
      );
      
      return result.rows[0] || null;
    } catch (error) {
      console.error('Error in findByCode:', error);
      throw error;
    }
  }
  
  async findById(couponId) {
    try {
      const result = await dbPool.query(
        'SELECT * FROM coupons WHERE id = $1',
        [couponId]
      );
      
      return result.rows[0] || null;
    } catch (error) {
      console.error('Error in findById:', error);
      throw error;
    }
  }
  
  async findAll(filters = {}, page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    const conditions = [];
    const params = [];
    let paramIndex = 1;
    
    try {
      if (filters.isActive !== undefined) {
        conditions.push(`is_active = $${paramIndex++}`);
        params.push(filters.isActive);
      }
      
      if (filters.discountType) {
        conditions.push(`discount_type = $${paramIndex++}`);
        params.push(filters.discountType);
      }
      
      const whereClause = conditions.length > 0 
        ? `WHERE ${conditions.join(' AND ')}` 
        : '';
      
      const result = await dbPool.query(
        `SELECT * FROM coupons 
         ${whereClause}
         ORDER BY created_at DESC 
         LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
        [...params, limit, offset]
      );
      
      const countResult = await dbPool.query(
        `SELECT COUNT(*) as total FROM coupons ${whereClause}`,
        params
      );
      
      const total = parseInt(countResult.rows[0].total);
      const totalPages = Math.ceil(total / limit);
      
      return {
        coupons: result.rows,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      };
    } catch (error) {
      console.error('Error in findAll:', error);
      throw error;
    }
  }
  
  async update(couponId, updateData) {
    try {
      const updateFields = [];
      const params = [];
      let paramIndex = 1;
      
      if (updateData.description !== undefined) {
        updateFields.push(`description = $${paramIndex++}`);
        params.push(updateData.description);
      }
      
      if (updateData.discountType !== undefined) {
        updateFields.push(`discount_type = $${paramIndex++}`);
        params.push(updateData.discountType);
      }
      
      if (updateData.discountValue !== undefined) {
        updateFields.push(`discount_value = $${paramIndex++}`);
        params.push(updateData.discountValue);
      }
      
      if (updateData.maxDiscountAmount !== undefined) {
        updateFields.push(`max_discount_amount = $${paramIndex++}`);
        params.push(updateData.maxDiscountAmount);
      }
      
      if (updateData.minOrderAmount !== undefined) {
        updateFields.push(`min_order_amount = $${paramIndex++}`);
        params.push(updateData.minOrderAmount);
      }
      
      if (updateData.maxUses !== undefined) {
        updateFields.push(`max_uses = $${paramIndex++}`);
        params.push(updateData.maxUses);
      }
      
      if (updateData.validFrom !== undefined) {
        updateFields.push(`valid_from = $${paramIndex++}`);
        params.push(updateData.validFrom);
      }
      
      if (updateData.validUntil !== undefined) {
        updateFields.push(`valid_until = $${paramIndex++}`);
        params.push(updateData.validUntil);
      }
      
      if (updateData.isActive !== undefined) {
        updateFields.push(`is_active = $${paramIndex++}`);
        params.push(updateData.isActive);
      }
      
      updateFields.push('updated_at = NOW()');
      params.push(couponId);
      
      const result = await dbPool.query(
        `UPDATE coupons SET ${updateFields.join(', ')} 
         WHERE id = $${paramIndex} 
         RETURNING *`,
        params
      );
      
      return result.rows[0];
    } catch (error) {
      console.error('Error in update coupon:', error);
      throw error;
    }
  }
  
  async delete(couponId) {
    try {
      await dbPool.query('DELETE FROM coupons WHERE id = $1', [couponId]);
      return { success: true };
    } catch (error) {
      console.error('Error in delete coupon:', error);
      throw error;
    }
  }
  
  // ==================== COUPON VALIDATION ====================
  
  async validateCoupon(code, userId, orderAmount) {
    try {
      const coupon = await this.findByCode(code);
      
      if (!coupon) {
        return { valid: false, error: 'کوپن یافت نشد' };
      }
      
      if (!coupon.is_active) {
        return { valid: false, error: 'کوپن غیرفعال است' };
      }
      
      // Check validity dates
      const now = new Date();
      if (coupon.valid_from && new Date(coupon.valid_from) > now) {
        return { valid: false, error: 'کوپن هنوز فعال نشده است' };
      }
      
      if (coupon.valid_until && new Date(coupon.valid_until) < now) {
        return { valid: false, error: 'کوپن منقضی شده است' };
      }
      
      // Check minimum order amount
      if (orderAmount < parseFloat(coupon.min_order_amount)) {
        return { 
          valid: false, 
          error: `حداقل مبلغ سفارش ${coupon.min_order_amount} تومان است` 
        };
      }
      
      // Check max uses
      if (coupon.max_uses && coupon.usage_count >= coupon.max_uses) {
        return { valid: false, error: 'ظرفیت استفاده از کوپن تکمیل شده است' };
      }
      
      // Check user usage
      if (userId) {
        const userUsageResult = await dbPool.query(
          'SELECT COUNT(*) as count FROM coupon_usages WHERE coupon_id = $1 AND user_id = $2',
          [coupon.id, userId]
        );
        
        const userUsageCount = parseInt(userUsageResult.rows[0].count);
        if (userUsageCount >= coupon.max_uses_per_user) {
          return { 
            valid: false, 
            error: 'شما قبلاً از این کوپن استفاده کرده‌اید' 
          };
        }
      }
      
      // Calculate discount amount
      let discountAmount = 0;
      if (coupon.discount_type === 'percentage') {
        discountAmount = orderAmount * (parseFloat(coupon.discount_value) / 100);
        if (coupon.max_discount_amount) {
          discountAmount = Math.min(discountAmount, parseFloat(coupon.max_discount_amount));
        }
      } else if (coupon.discount_type === 'fixed') {
        discountAmount = parseFloat(coupon.discount_value);
      }
      
      // Discount cannot exceed order amount
      discountAmount = Math.min(discountAmount, orderAmount);
      
      return {
        valid: true,
        coupon,
        discountAmount
      };
    } catch (error) {
      console.error('Error in validateCoupon:', error);
      throw error;
    }
  }
  
  // ==================== COUPON USAGE ====================
  
  async recordUsage(couponId, userId, orderId, discountAmount) {
    const client = await dbPool.getClient();
    
    try {
      await client.query('BEGIN');
      
      // Record usage
      await client.query(
        `INSERT INTO coupon_usages (coupon_id, user_id, order_id, discount_amount, used_at)
         VALUES ($1, $2, $3, $4, NOW())`,
        [couponId, userId, orderId, discountAmount]
      );
      
      // Increment usage count
      await client.query(
        'UPDATE coupons SET usage_count = usage_count + 1, updated_at = NOW() WHERE id = $1',
        [couponId]
      );
      
      await client.query('COMMIT');
      
      return { success: true };
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Error in recordUsage:', error);
      throw error;
    } finally {
      client.release();
    }
  }
  
  // Get coupon usage statistics
  async getCouponStats(couponId) {
    try {
      const result = await dbPool.query(
        `SELECT 
          COUNT(*) as total_uses,
          SUM(discount_amount) as total_discount,
          COUNT(DISTINCT user_id) as unique_users,
          MAX(used_at) as last_used_at
         FROM coupon_usages
         WHERE coupon_id = $1`,
        [couponId]
      );
      
      return result.rows[0];
    } catch (error) {
      console.error('Error in getCouponStats:', error);
      throw error;
    }
  }
}

export default CouponRepository;

