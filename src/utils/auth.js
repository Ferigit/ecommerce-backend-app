import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

class AuthService {
  constructor() {
    this.jwtSecret = process.env.JWT_SECRET || 'your-secret-key-change-this';
    this.jwtExpiresIn = process.env.JWT_EXPIRES_IN || '24h';
    this.refreshTokenExpiresIn = process.env.REFRESH_TOKEN_EXPIRES_IN || '7d';
  }

  // ==================== PASSWORD HASHING ====================
  
  async hashPassword(password) {
    // در ایران از رمزنگاری قوی استفاده می‌کنیم
    const saltRounds = 12; // مناسب برای امنیت بالا
    return await bcrypt.hash(password, saltRounds);
  }

  async verifyPassword(password, hash) {
    return await bcrypt.compare(password, hash);
  }

  validatePasswordStrength(password) {
    const errors = [];
    
    if (password.length < 8) {
      errors.push('رمز عبور باید حداقل ۸ کاراکتر باشد');
    }
    
    if (!/[A-Z]/.test(password)) {
      errors.push('رمز عبور باید حداقل یک حرف بزرگ داشته باشد');
    }
    
    if (!/[a-z]/.test(password)) {
      errors.push('رمز عبور باید حداقل یک حرف کوچک داشته باشد');
    }
    
    if (!/\d/.test(password)) {
      errors.push('رمز عبور باید حداقل یک عدد داشته باشد');
    }
    
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      errors.push('رمز عبور باید حداقل یک کاراکتر خاص داشته باشد');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }

  // ==================== JWT TOKENS ====================
  
  generateAccessToken(user) {
    const payload = {
      sub: user.id,
      phone: user.phone,
      isAdmin: user.is_admin || false,
      iat: Math.floor(Date.now() / 1000)
    };
    
    return jwt.sign(payload, this.jwtSecret, {
      expiresIn: this.jwtExpiresIn
    });
  }

  generateRefreshToken(user) {
    const payload = {
      sub: user.id,
      type: 'refresh',
      iat: Math.floor(Date.now() / 1000)
    };
    
    return jwt.sign(payload, this.jwtSecret, {
      expiresIn: this.refreshTokenExpiresIn
    });
  }

  verifyToken(token) {
    try {
      return jwt.verify(token, this.jwtSecret);
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw new Error('Token expired');
      } else if (error.name === 'JsonWebTokenError') {
        throw new Error('Invalid token');
      } else {
        throw error;
      }
    }
  }

  decodeToken(token) {
    try {
      return jwt.decode(token);
    } catch (error) {
      throw new Error('Failed to decode token');
    }
  }

  // ==================== PHONE VALIDATION (ایرانی) ====================
  
  validateIranianPhoneNumber(phone) {
    // فرمت‌های قابل قبول: 09123456789 یا +989123456789
    const iranianPhoneRegex = /^(?:\+98|0)?9\d{9}$/;
    
    if (!iranianPhoneRegex.test(phone)) {
      return false;
    }
    
    // تبدیل به فرمت استاندارد: 09123456789
    let standardized = phone;
    
    if (phone.startsWith('+98')) {
      standardized = '0' + phone.slice(3);
    } else if (phone.startsWith('98')) {
      standardized = '0' + phone.slice(2);
    } else if (phone.startsWith('9')) {
      standardized = '0' + phone;
    }
    
    // اطمینان از اینکه با ۰۹ شروع می‌شود
    if (!standardized.startsWith('09')) {
      return false;
    }
    
    return standardized;
  }

  generateOTP(length = 6) {
    const digits = '0123456789';
    let otp = '';
    
    for (let i = 0; i < length; i++) {
      otp += digits[Math.floor(Math.random() * 10)];
    }
    
    return otp;
  }

  // ==================== NATIONAL CODE VALIDATION (کد ملی) ====================
  
  validateIranianNationalCode(code) {
    if (!/^\d{10}$/.test(code)) {
      return false;
    }
    
    // الگوریتم اعتبارسنجی کد ملی ایران
    const check = parseInt(code[9]);
    let sum = 0;
    
    for (let i = 0; i < 9; i++) {
      sum += parseInt(code[i]) * (10 - i);
    }
    
    sum %= 11;
    
    return (sum < 2 && check === sum) || (sum >= 2 && check === 11 - sum);
  }

  // ==================== SECURITY TOKENS ====================
  
  generateSecureToken(length = 32) {
    return crypto.randomBytes(length).toString('hex');
  }

  generatePasswordResetToken() {
    const token = this.generateSecureToken(32);
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 1); // 1 hour expiry
    
    return {
      token,
      expiresAt
    };
  }

  // ==================== RATE LIMITING & SECURITY ====================
  
  isSuspiciousRequest(req) {
    const suspiciousPatterns = [
      // SQL Injection patterns
      /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|UNION|OR|AND)\b)/i,
      /(\b(OR|AND)\s+\d+\s*=\s*\d+)/i,
      /(--|\/\*|\*\/)/,
      
      // XSS patterns
      /(<script|javascript:|onload=|onerror=|alert\(|document\.|window\.)/i,
      
      // Path traversal
      /(\.\.\/|\.\.\\|\.\.%2f|\.\.%5c)/i,
      
      // Command injection
      /(\b(exec|system|passthru|shell_exec)\b)/i
    ];
    
    // Check query parameters
    for (const param in req.query) {
      const value = req.query[param];
      if (typeof value === 'string') {
        for (const pattern of suspiciousPatterns) {
          if (pattern.test(value)) {
            return true;
          }
        }
      }
    }
    
    // Check body
    if (req.body) {
      const bodyStr = JSON.stringify(req.body);
      for (const pattern of suspiciousPatterns) {
        if (pattern.test(bodyStr)) {
          return true;
        }
      }
    }
    
    return false;
  }

  // ==================== PERMISSION CHECKING ====================
  
  hasPermission(user, requiredPermissions) {
    if (!user || !user.role) {
      return false;
    }
    
    // در این نسخه ساده، فقط چک می‌کنیم که ادمین باشد یا نه
    // در نسخه کامل می‌توانید سیستم RBAC پیاده‌سازی کنید
    if (user.is_admin) {
      return true; // ادمین به همه چیز دسترسی دارد
    }
    
    // برای کاربران عادی
    const userPermissions = this.getUserPermissions(user.role);
    
    if (Array.isArray(requiredPermissions)) {
      return requiredPermissions.every(perm => userPermissions.includes(perm));
    }
    
    return userPermissions.includes(requiredPermissions);
  }

  getUserPermissions(role) {
    const permissions = {
      admin: ['read', 'write', 'delete', 'manage_users', 'manage_products', 'manage_orders'],
      customer: ['read', 'create_order', 'manage_own_profile'],
      guest: ['read']
    };
    
    return permissions[role] || permissions.guest;
  }
}

export default new AuthService();