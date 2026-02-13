import UserRepository from '../repositories/user.repository.js';
import authService from '../utils/auth.js';

class UserController {
  constructor() {
    this.userRepo = new UserRepository();
  }

  // ==================== REGISTRATION ====================
  
  async register(req) {
    try {
      const {
        phone,
        email,
        fullName,
        password,
        confirmPassword,
        province,
        city,
        nationalCode
      } = req.body;
      
      // Basic validation
      if (!phone || !fullName || !password) {
        return {
          status: 400,
          data: { error: 'شماره موبایل، نام کامل و رمز عبور الزامی هستند' }
        };
      }
      
      if (password !== confirmPassword) {
        return {
          status: 400,
          data: { error: 'رمز عبور و تأیید آن مطابقت ندارند' }
        };
      }
      
      // Validate password strength
      const passwordValidation = authService.validatePasswordStrength(password);
      if (!passwordValidation.isValid) {
        return {
          status: 400,
          data: { 
            error: 'رمز عبور ضعیف است',
            details: passwordValidation.errors 
          }
        };
      }
      
      // Check if user already exists
      const existingUser = await this.userRepo.findByPhone(phone);
      if (existingUser) {
        return {
          status: 400,
          data: { error: 'شماره موبایل قبلاً ثبت شده است' }
        };
      }
      
      // Create user
      const userData = {
        phone,
        email: email || null,
        fullName,
        password,
        province: province || null,
        city: city || null,
        nationalCode: nationalCode || null
      };
      
      const newUser = await this.userRepo.create(userData);
      
      // Generate tokens
      const accessToken = authService.generateAccessToken(newUser);
      const refreshToken = authService.generateRefreshToken(newUser);
      
      // Save refresh token
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7); // 7 days
      
      await this.userRepo.saveRefreshToken(newUser.id, refreshToken, expiresAt);
      
      // Remove sensitive data
      const userResponse = {
        id: newUser.id,
        phone: newUser.phone,
        email: newUser.email,
        fullName: newUser.full_name,
        province: newUser.province,
        city: newUser.city,
        createdAt: newUser.created_at
      };
      
      return {
        status: 201,
        data: {
          user: userResponse,
          tokens: {
            accessToken,
            refreshToken,
            expiresIn: 86400 // 24 hours in seconds
          },
          message: 'ثبت‌نام با موفقیت انجام شد'
        }
      };
    } catch (error) {
      console.error('Registration error:', error);
      
      // Handle specific errors
      if (error.message.includes('شماره موبایل') || 
          error.message.includes('کد ملی') || 
          error.message.includes('ایمیل')) {
        return {
          status: 400,
          data: { error: error.message }
        };
      }
      
      throw error;
    }
  }

  // ==================== LOGIN ====================
  
  async login(req) {
    try {
      const { phone, password } = req.body;
      
      if (!phone || !password) {
        return {
          status: 400,
          data: { error: 'شماره موبایل و رمز عبور الزامی هستند' }
        };
      }
      
      // Find user
      const user = await this.userRepo.findByPhone(phone);
      
      if (!user) {
        return {
          status: 401,
          data: { error: 'شماره موبایل یا رمز عبور اشتباه است' }
        };
      }
      
      // Check if user is active
      if (!user.is_active) {
        return {
          status: 403,
          data: { error: 'حساب کاربری شما غیرفعال است' }
        };
      }
      
      // Verify password
      const isPasswordValid = await authService.verifyPassword(password, user.password_hash);
      
      if (!isPasswordValid) {
        return {
          status: 401,
          data: { error: 'شماره موبایل یا رمز عبور اشتباه است' }
        };
      }
      
      // Generate tokens
      const accessToken = authService.generateAccessToken(user);
      const refreshToken = authService.generateRefreshToken(user);
      
      // Save refresh token
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7); // 7 days
      
      await this.userRepo.saveRefreshToken(user.id, refreshToken, expiresAt);
      
      // Update last login
      await this.userRepo.updateLastLogin(user.id);
      
      // Prepare user response
      const userResponse = {
        id: user.id,
        phone: user.phone,
        email: user.email,
        fullName: user.full_name,
        province: user.province,
        city: user.city,
        isAdmin: user.is_admin,
        lastLogin: user.last_login,
        createdAt: user.created_at
      };
      
      return {
        status: 200,
        data: {
          user: userResponse,
          tokens: {
            accessToken,
            refreshToken,
            expiresIn: 86400 // 24 hours in seconds
          },
          message: 'ورود با موفقیت انجام شد'
        }
      };
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  }

  // ==================== REFRESH TOKEN ====================
  
  async refreshToken(req) {
    try {
      const { refreshToken } = req.body;
      
      if (!refreshToken) {
        return {
          status: 400,
          data: { error: 'Refresh token الزامی است' }
        };
      }
      
      // Find refresh token in database
      const tokenRecord = await this.userRepo.findRefreshToken(refreshToken);
      
      if (!tokenRecord) {
        return {
          status: 401,
          data: { error: 'Refresh token نامعتبر است' }
        };
      }
      
      // Get user
      const user = await this.userRepo.findById(tokenRecord.user_id);
      
      if (!user || !user.is_active) {
        return {
          status: 401,
          data: { error: 'کاربر یافت نشد' }
        };
      }
      
      // Generate new tokens
      const newAccessToken = authService.generateAccessToken(user);
      const newRefreshToken = authService.generateRefreshToken(user);
      
      // Save new refresh token
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);
      
      await this.userRepo.saveRefreshToken(user.id, newRefreshToken, expiresAt);
      
      // Revoke old refresh token
      await this.userRepo.revokeRefreshToken(refreshToken);
      
      return {
        status: 200,
        data: {
          accessToken: newAccessToken,
          refreshToken: newRefreshToken,
          expiresIn: 86400
        }
      };
    } catch (error) {
      console.error('Refresh token error:', error);
      throw error;
    }
  }

  // ==================== LOGOUT ====================
  
  async logout(req) {
    try {
      const authHeader = req.headers.authorization;
      
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.split(' ')[1];
        
        try {
          const decoded = authService.decodeToken(token);
          
          // Revoke all refresh tokens for this user
          await this.userRepo.revokeAllUserTokens(decoded.sub);
        } catch (error) {
          // Token might be expired, that's OK
        }
      }
      
      return {
        status: 200,
        data: { message: 'خروج با موفقیت انجام شد' }
      };
    } catch (error) {
      console.error('Logout error:', error);
      throw error;
    }
  }

  // ==================== GET PROFILE ====================
  
  async getProfile(req) {
    try {
      const user = await this.userRepo.findById(req.user.id);
      
      if (!user) {
        return {
          status: 404,
          data: { error: 'کاربر یافت نشد' }
        };
      }
      
      const userResponse = {
        id: user.id,
        phone: user.phone,
        email: user.email,
        fullName: user.full_name,
        province: user.province,
        city: user.city,
        nationalCode: user.national_code,
        avatarUrl: user.avatar_url,
        isAdmin: user.is_admin,
        lastLogin: user.last_login,
        createdAt: user.created_at,
        updatedAt: user.updated_at
      };
      
      return {
        status: 200,
        data: { user: userResponse }
      };
    } catch (error) {
      console.error('Get profile error:', error);
      throw error;
    }
  }

  // ==================== UPDATE PROFILE ====================
  
  async updateProfile(req) {
    try {
      const { fullName, email, province, city, nationalCode, avatarUrl } = req.body;
      
      const updateData = {
        fullName,
        email,
        province,
        city,
        nationalCode,
        avatarUrl
      };
      
      // Remove undefined values
      Object.keys(updateData).forEach(key => {
        if (updateData[key] === undefined) {
          delete updateData[key];
        }
      });
      
      if (Object.keys(updateData).length === 0) {
        return {
          status: 400,
          data: { error: 'هیچ داده‌ای برای بروزرسانی ارسال نشده' }
        };
      }
      
      const updatedUser = await this.userRepo.update(req.user.id, updateData);
      
      if (!updatedUser) {
        return {
          status: 404,
          data: { error: 'کاربر یافت نشد' }
        };
      }
      
      const userResponse = {
        id: updatedUser.id,
        phone: updatedUser.phone,
        email: updatedUser.email,
        fullName: updatedUser.full_name,
        province: updatedUser.province,
        city: updatedUser.city,
        nationalCode: updatedUser.national_code,
        avatarUrl: updatedUser.avatar_url,
        updatedAt: updatedUser.updated_at
      };
      
      return {
        status: 200,
        data: {
          user: userResponse,
          message: 'پروفایل با موفقیت بروزرسانی شد'
        }
      };
    } catch (error) {
      console.error('Update profile error:', error);
      
      if (error.message.includes('کد ملی') || error.message.includes('ایمیل')) {
        return {
          status: 400,
          data: { error: error.message }
        };
      }
      
      throw error;
    }
  }

  // ==================== CHANGE PASSWORD ====================
  
  async changePassword(req) {
    try {
      const { currentPassword, newPassword, confirmPassword } = req.body;
      console.log({currentPassword, newPassword, confirmPassword});
      if (!currentPassword || !newPassword || !confirmPassword) {
        return {
          status: 400,
          data: { error: 'تمام فیلدهای رمز عبور الزامی هستند' }
        };
      }
      
      if (newPassword !== confirmPassword) {
        return {
          status: 400,
          data: { error: 'رمز عبور جدید و تأیید آن مطابقت ندارند' }
        };
      }
      
      // Get user with password hash
      const user = await this.userRepo.findByPhone(req.user.phone);
      
      if (!user) {
        return {
          status: 404,
          data: { error: 'کاربر یافت نشد' }
        };
      }
      
      // Verify current password
      const isCurrentPasswordValid = await authService.verifyPassword(
        currentPassword, 
        user.password_hash
      );
      
      if (!isCurrentPasswordValid) {
        return {
          status: 401,
          data: { error: 'رمز عبور فعلی اشتباه است' }
        };
      }
      
      // Validate new password strength
      const passwordValidation = authService.validatePasswordStrength(newPassword);
      if (!passwordValidation.isValid) {
        return {
          status: 400,
          data: { 
            error: 'رمز عبور جدید ضعیف است',
            details: passwordValidation.errors 
          }
        };
      }
      
      // Update password
      await this.userRepo.updatePassword(user.id, newPassword);
      
      // Revoke all tokens (force re-login everywhere)
      await this.userRepo.revokeAllUserTokens(user.id);
      
      return {
        status: 200,
        data: { message: 'رمز عبور با موفقیت تغییر کرد' }
      };
    } catch (error) {
      console.error('Change password error:', error);
      throw error;
    }
  }

  // ==================== PASSWORD RESET REQUEST ====================
  
  async requestPasswordReset(req) {
    try {
      const { phone } = req.body;
      
      if (!phone) {
        return {
          status: 400,
          data: { error: 'شماره موبایل الزامی است' }
        };
      }
      
      const user = await this.userRepo.findByPhone(phone);
      
      if (!user) {
        // Don't reveal that user doesn't exist (security)
        return {
          status: 200,
          data: { 
            message: 'اگر شماره موبایل در سیستم وجود داشته باشد، لینک بازیابی ارسال خواهد شد' 
          }
        };
      }
      
      // Generate reset token
      const resetToken = await this.userRepo.createPasswordResetToken(user.id);
      
      // In a real application, you would send an SMS or email here
      // For now, we'll return the token (in production, never do this!)
      if (process.env.NODE_ENV === 'development') {
        console.log(`Password reset token for ${phone}: ${resetToken}`);
        console.log(`Reset URL: http://localhost:3000/reset-password?token=${resetToken}`);
      }
      
      return {
        status: 200,
        data: { 
          message: 'لینک بازیابی رمز عبور ارسال شد',
          // Only include token in development
          ...(process.env.NODE_ENV === 'development' && { token: resetToken })
        }
      };
    } catch (error) {
      console.error('Password reset request error:', error);
      throw error;
    }
  }

  // ==================== RESET PASSWORD ====================
  
  async resetPassword(req) {
    try {
      const { token, newPassword, confirmPassword } = req.body;
      
      if (!token || !newPassword || !confirmPassword) {
        return {
          status: 400,
          data: { error: 'تمام فیلدها الزامی هستند' }
        };
      }
      
      if (newPassword !== confirmPassword) {
        return {
          status: 400,
          data: { error: 'رمز عبور جدید و تأیید آن مطابقت ندارند' }
        };
      }
      
      // Validate token
      const tokenRecord = await this.userRepo.validatePasswordResetToken(token);
      
      if (!tokenRecord) {
        return {
          status: 400,
          data: { error: 'لینک بازیابی نامعتبر یا منقضی شده است' }
        };
      }
      
      // Validate new password strength
      const passwordValidation = authService.validatePasswordStrength(newPassword);
      if (!passwordValidation.isValid) {
        return {
          status: 400,
          data: { 
            error: 'رمز عبور جدید ضعیف است',
            details: passwordValidation.errors 
          }
        };
      }
      
      // Update password
      await this.userRepo.updatePassword(tokenRecord.user_id, newPassword);
      
      // Mark token as used
      await this.userRepo.usePasswordResetToken(token);
      
      // Revoke all existing tokens
      await this.userRepo.revokeAllUserTokens(tokenRecord.user_id);
      
      return {
        status: 200,
        data: { message: 'رمز عبور با موفقیت بازنشانی شد' }
      };
    } catch (error) {
      console.error('Reset password error:', error);
      throw error;
    }
  }

  // ==================== USER ADDRESSES ====================
  
  async getAddresses(req) {
    try {
      const addresses = await this.userRepo.getUserAddresses(req.user.id);
      
      return {
        status: 200,
        data: { addresses }
      };
    } catch (error) {
      console.error('Get addresses error:', error);
      throw error;
    }
  }
  
  async createAddress(req) {
    try {
      const {
        title,
        recipientName,
        phone,
        province,
        city,
        address,
        postalCode,
        isDefault = false
      } = req.body;
      
      // Validate required fields
      if (!title || !recipientName || !phone || !province || !city || !address) {
        return {
          status: 400,
          data: { error: 'عنوان، نام گیرنده، تلفن، استان، شهر و آدرس الزامی هستند' }
        };
      }
      
      // Validate phone
      const standardizedPhone = authService.validateIranianPhoneNumber(phone);
      if (!standardizedPhone) {
        return {
          status: 400,
          data: { error: 'شماره تلفن معتبر نیست' }
        };
      }
      
      const addressData = {
        title,
        recipientName,
        phone: standardizedPhone,
        province,
        city,
        address,
        postalCode: postalCode || null,
        isDefault
      };
      
      const newAddress = await this.userRepo.createAddress(req.user.id, addressData);
      
      return {
        status: 201,
        data: {
          address: newAddress,
          message: 'آدرس با موفقیت اضافه شد'
        }
      };
    } catch (error) {
      console.error('Create address error:', error);
      throw error;
    }
  }
  
  async updateAddress(req) {
    try {
      const addressId = req.params.addressId;
      const updateData = req.body;
      
      if (!addressId) {
        return {
          status: 400,
          data: { error: 'آدرس ID الزامی است' }
        };
      }
      
      // Validate phone if provided
      if (updateData.phone) {
        const standardizedPhone = authService.validateIranianPhoneNumber(updateData.phone);
        if (!standardizedPhone) {
          return {
            status: 400,
            data: { error: 'شماره تلفن معتبر نیست' }
          };
        }
        updateData.phone = standardizedPhone;
      }
      
      const updatedAddress = await this.userRepo.updateAddress(
        addressId, 
        req.user.id, 
        updateData
      );
      
      if (!updatedAddress) {
        return {
          status: 404,
          data: { error: 'آدرس یافت نشد' }
        };
      }
      
      return {
        status: 200,
        data: {
          address: updatedAddress,
          message: 'آدرس با موفقیت بروزرسانی شد'
        }
      };
    } catch (error) {
      console.error('Update address error:', error);
      throw error;
    }
  }
  
  async deleteAddress(req) {
    try {
      const addressId = req.params.addressId;
      
      if (!addressId) {
        return {
          status: 400,
          data: { error: 'آدرس ID الزامی است' }
        };
      }
      
      const deleted = await this.userRepo.deleteAddress(addressId, req.user.id);
      
      if (!deleted) {
        return {
          status: 404,
          data: { error: 'آدرس یافت نشد' }
        };
      }
      
      return {
        status: 200,
        data: { message: 'آدرس با موفقیت حذف شد' }
      };
    } catch (error) {
      console.error('Delete address error:', error);
      throw error;
    }
  }
}

export default UserController;