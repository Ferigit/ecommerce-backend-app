import CouponRepository from '../repositories/coupon.repository.js';

class CouponController {
  constructor() {
    this.couponRepo = new CouponRepository();
  }

  // ==================== VALIDATE COUPON (Public) ====================
  
  async validateCoupon(req) {
    try {
      const { code, orderAmount } = req.body;
      const userId = req.user?.id;
      
      if (!code || !orderAmount) {
        return {
          status: 400,
          data: { error: 'کد کوپن و مبلغ سفارش الزامی است' }
        };
      }
      
      if (orderAmount <= 0) {
        return {
          status: 400,
          data: { error: 'مبلغ سفارش نامعتبر است' }
        };
      }
      
      const validation = await this.couponRepo.validateCoupon(code, userId, orderAmount);
      
      if (!validation.valid) {
        return {
          status: 400,
          data: { 
            valid: false,
            error: validation.error 
          }
        };
      }
      
      return {
        status: 200,
        data: {
          valid: true,
          code: validation.coupon.code,
          discountType: validation.coupon.discount_type,
          discountValue: parseFloat(validation.coupon.discount_value),
          discountAmount: parseFloat(validation.discountAmount.toFixed(2)),
          finalAmount: parseFloat((orderAmount - validation.discountAmount).toFixed(2))
        }
      };
    } catch (error) {
      console.error('Error in validateCoupon:', error);
      return {
        status: 500,
        data: { error: 'خطا در اعتبارسنجی کوپن' }
      };
    }
  }

  // ==================== ADMIN: COUPON MANAGEMENT ====================
  
  async createCoupon(req) {
    try {
      const { 
        code, 
        description, 
        discountType, 
        discountValue,
        maxDiscountAmount,
        minOrderAmount,
        maxUses,
        maxUsesPerUser,
        validFrom,
        validUntil,
        isActive
      } = req.body;
      
      // Validation
      if (!code || !discountType || !discountValue) {
        return {
          status: 400,
          data: { error: 'کد کوپن، نوع تخفیف و مقدار تخفیف الزامی است' }
        };
      }
      
      if (!['percentage', 'fixed'].includes(discountType)) {
        return {
          status: 400,
          data: { error: 'نوع تخفیف باید percentage یا fixed باشد' }
        };
      }
      
      if (discountType === 'percentage' && (discountValue < 0 || discountValue > 100)) {
        return {
          status: 400,
          data: { error: 'درصد تخفیف باید بین ۰ تا ۱۰۰ باشد' }
        };
      }
      
      // Check if code already exists
      const existingCoupon = await this.couponRepo.findByCode(code);
      if (existingCoupon) {
        return {
          status: 400,
          data: { error: 'این کد کوپن قبلاً ثبت شده است' }
        };
      }
      
      const coupon = await this.couponRepo.create({
        code,
        description,
        discountType,
        discountValue,
        maxDiscountAmount,
        minOrderAmount,
        maxUses,
        maxUsesPerUser,
        validFrom,
        validUntil,
        isActive
      });
      
      return {
        status: 201,
        data: {
          message: 'کوپن با موفقیت ایجاد شد',
          coupon: this.formatCouponResponse(coupon)
        }
      };
    } catch (error) {
      console.error('Error in createCoupon:', error);
      return {
        status: 500,
        data: { error: 'خطا در ایجاد کوپن' }
      };
    }
  }
  
  async getCoupons(req) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;
      const isActive = req.query.isActive === 'true' ? true : req.query.isActive === 'false' ? false : undefined;
      const discountType = req.query.discountType;
      
      const result = await this.couponRepo.findAll({ isActive, discountType }, page, limit);
      
      return {
        status: 200,
        data: {
          coupons: result.coupons.map(c => this.formatCouponResponse(c)),
          pagination: result.pagination
        }
      };
    } catch (error) {
      console.error('Error in getCoupons:', error);
      return {
        status: 500,
        data: { error: 'خطا در دریافت کوپن‌ها' }
      };
    }
  }
  
  async getCoupon(req) {
    try {
      const { couponId } = req.params || {};
      
      if (!couponId) {
        return {
          status: 400,
          data: { error: 'شناسه کوپن الزامی است' }
        };
      }
      
      const coupon = await this.couponRepo.findById(couponId);
      
      if (!coupon) {
        return {
          status: 404,
          data: { error: 'کوپن یافت نشد' }
        };
      }
      
      // Get statistics
      const stats = await this.couponRepo.getCouponStats(couponId);
      
      return {
        status: 200,
        data: {
          coupon: this.formatCouponResponse(coupon),
          statistics: {
            totalUses: parseInt(stats.total_uses || 0),
            totalDiscount: parseFloat(stats.total_discount || 0),
            uniqueUsers: parseInt(stats.unique_users || 0),
            lastUsedAt: stats.last_used_at
          }
        }
      };
    } catch (error) {
      console.error('Error in getCoupon:', error);
      return {
        status: 500,
        data: { error: 'خطا در دریافت کوپن' }
      };
    }
  }
  
  async updateCoupon(req) {
    try {
      const { couponId } = req.params || {};
      
      if (!couponId) {
        return {
          status: 400,
          data: { error: 'شناسه کوپن الزامی است' }
        };
      }
      
      const coupon = await this.couponRepo.findById(couponId);
      if (!coupon) {
        return {
          status: 404,
          data: { error: 'کوپن یافت نشد' }
        };
      }
      
      const updateData = {};
      const allowedFields = [
        'description', 'discountType', 'discountValue', 
        'maxDiscountAmount', 'minOrderAmount', 'maxUses',
        'validFrom', 'validUntil', 'isActive'
      ];
      
      allowedFields.forEach(field => {
        if (req.body[field] !== undefined) {
          updateData[field] = req.body[field];
        }
      });
      
      const updatedCoupon = await this.couponRepo.update(couponId, updateData);
      
      return {
        status: 200,
        data: {
          message: 'کوپن به‌روزرسانی شد',
          coupon: this.formatCouponResponse(updatedCoupon)
        }
      };
    } catch (error) {
      console.error('Error in updateCoupon:', error);
      return {
        status: 500,
        data: { error: 'خطا در به‌روزرسانی کوپن' }
      };
    }
  }
  
  async deleteCoupon(req) {
    try {
      const { couponId } = req.params || {};
      
      if (!couponId) {
        return {
          status: 400,
          data: { error: 'شناسه کوپن الزامی است' }
        };
      }
      
      const coupon = await this.couponRepo.findById(couponId);
      if (!coupon) {
        return {
          status: 404,
          data: { error: 'کوپن یافت نشد' }
        };
      }
      
      await this.couponRepo.delete(couponId);
      
      return {
        status: 200,
        data: { message: 'کوپن حذف شد' }
      };
    } catch (error) {
      console.error('Error in deleteCoupon:', error);
      return {
        status: 500,
        data: { error: 'خطا در حذف کوپن' }
      };
    }
  }

  // ==================== HELPER METHODS ====================
  
  formatCouponResponse(coupon) {
    return {
      id: coupon.id,
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discount_type,
      discountValue: parseFloat(coupon.discount_value),
      maxDiscountAmount: coupon.max_discount_amount ? parseFloat(coupon.max_discount_amount) : null,
      minOrderAmount: parseFloat(coupon.min_order_amount),
      maxUses: coupon.max_uses,
      maxUsesPerUser: coupon.max_uses_per_user,
      usageCount: coupon.usage_count,
      validFrom: coupon.valid_from,
      validUntil: coupon.valid_until,
      isActive: coupon.is_active,
      createdAt: coupon.created_at,
      updatedAt: coupon.updated_at
    };
  }
}

export default CouponController;

