// src/middleware/index.js

// 1. CORS Middleware (برای اتصال از React)
export const cors = (req, res, next) => {
  // Get allowed origins from environment or use defaults
  const allowedOrigins = process.env.ALLOWED_ORIGINS 
    ? process.env.ALLOWED_ORIGINS.split(',').map(origin => origin.trim())
    : ['http://localhost:5173', 'http://localhost:3000', 'http://localhost:3001'];
  
  const origin = req.headers.origin;
  
  // Check if origin is allowed
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else if (allowedOrigins.includes('*')) {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  
  // Allow credentials (for cookies/auth)
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  
  // Allow specific methods
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  
  // Allow specific headers
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  
  // Set max age for preflight cache
  res.setHeader('Access-Control-Max-Age', '86400'); // 24 hours
  
  // Handle preflight requests (OPTIONS method)
  if (req.method === 'OPTIONS') {
    res.writeHead(204); // No Content
    res.end();
    return;
  }
  
  next();
};

// 2. Logging Middleware (چی بلاک نمیشه!)
export const logger = (req, res, next) => {
    const start = Date.now();
    
    // Log when response finishes
    res.on('finish', () => {
      const duration = Date.now() - start;
      const logData = {
        timestamp: new Date().toISOString(),
        method: req.method,
        url: req.url,
        statusCode: res.statusCode,
        duration: `${duration}ms`,
        ip: req.ip,
        userAgent: req.headers['user-agent'] || 'Unknown'
      };
      
      // Different log levels based on status code
      if (res.statusCode >= 500) {
        console.error('❌ SERVER ERROR:', logData);
      } else if (res.statusCode >= 400) {
        console.warn('⚠️ CLIENT ERROR:', logData);
      } else {
        console.log('✅ REQUEST:', logData);
      }
    });
    
    next();
  };
  
  // 3. Security Headers Middleware
  export const securityHeaders = (req, res, next) => {
    // Set security headers
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    
    // Hide server technology (security through obscurity)
    res.removeHeader('X-Powered-By');
    
    next();
  };
  
  // 4. Rate Limiting Middleware (برای جلوگیری از حمله)
  export const createRateLimiter = (windowMs = 15 * 60 * 1000, maxRequests = 100) => {
    const requests = new Map(); // IP -> {count, resetTime}
    
    return (req, res, next) => {
      const ip = req.ip;
      const now = Date.now();
      
      if (!requests.has(ip)) {
        requests.set(ip, { count: 1, resetTime: now + windowMs });
      } else {
        const record = requests.get(ip);
        
        // Reset if window passed
        if (now > record.resetTime) {
          record.count = 1;
          record.resetTime = now + windowMs;
        } else {
          record.count += 1;
        }
        
        // Check if exceeded limit
        if (record.count > maxRequests) {
          res.setHeader('Retry-After', Math.ceil((record.resetTime - now) / 1000));
          res.writeHead(429, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ 
            error: 'Too many requests',
            retryAfter: Math.ceil((record.resetTime - now) / 1000)
          }));
          return;
        }
        
        // Set rate limit headers for client information
        res.setHeader('X-RateLimit-Limit', maxRequests);
        res.setHeader('X-RateLimit-Remaining', maxRequests - record.count);
        res.setHeader('X-RateLimit-Reset', Math.ceil(record.resetTime / 1000));
      }
      
      next();
    };
  };
  
  // 5. Request Validation Middleware
  export const validateRequest = (schema) => {
    return (req, res, next) => {
      // Skip validation for GET requests without body
      if (req.method === 'GET' || req.method === 'DELETE') {
        return next();
      }
      
      // Simple validation example
      const errors = [];
      
      if (!req.body) {
        errors.push('Request body is required');
      }
      
      // Type validation
      if (schema) {
        for (const [field, rules] of Object.entries(schema)) {
          const value = req.body[field];
          
          if (rules.required && (value === undefined || value === null || value === '')) {
            errors.push(`${field} is required`);
          }
          
          if (value !== undefined && value !== null) {
            if (rules.type === 'number' && isNaN(Number(value))) {
              errors.push(`${field} must be a number`);
            }
            
            if (rules.type === 'string' && typeof value !== 'string') {
              errors.push(`${field} must be a string`);
            }
            
            if (rules.min && Number(value) < rules.min) {
              errors.push(`${field} must be at least ${rules.min}`);
            }
            
            if (rules.max && Number(value) > rules.max) {
              errors.push(`${field} must be at most ${rules.max}`);
            }
          }
        }
      }
      
      if (errors.length > 0) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ 
          error: 'Validation failed',
          details: errors 
        }));
        return;
      }
      
      next();
    };
  };

  export const authenticate = async (req, res, next) => {
    try {
      // Get token from Authorization header
      const authHeader = req.headers.authorization;
      
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return sendUnauthorized(res, 'توکن احراز هویت ارسال نشده است');
      }
      
      const token = authHeader.split(' ')[1];
      
      // Verify token
      let decoded;
      try {
        decoded = authService.verifyToken(token);
      } catch (error) {
        if (error.message === 'Token expired') {
          return sendUnauthorized(res, 'توکن منقضی شده است');
        }
        return sendUnauthorized(res, 'توکن نامعتبر است');
      }
      
      // Get user from database
      const user = await userRepo.findById(decoded.sub);
      
      if (!user) {
        return sendUnauthorized(res, 'کاربر یافت نشد');
      }
      
      if (!user.is_active) {
        return sendUnauthorized(res, 'حساب کاربری غیرفعال است');
      }
      
      // Add user to request object
      req.user = {
        id: user.id,
        phone: user.phone,
        isAdmin: user.is_admin,
        role: user.is_admin ? 'admin' : 'customer'
      };
      
      // Update last login time
      await userRepo.updateLastLogin(user.id);
      
      next();
    } catch (error) {
      console.error('Authentication error:', error);
      sendUnauthorized(res, 'خطا در احراز هویت');
    }
  };

  function sendUnauthorized(res, message) {
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      error: 'Unauthorized',
      message: message
    }));
  }
  
  export const requireAdmin = (req, res, next) => {
    if (!req.user || !req.user.isAdmin) {
      return sendForbidden(res, 'دسترسی به این بخش فقط برای مدیران امکان‌پذیر است');
    }
    next();
  };