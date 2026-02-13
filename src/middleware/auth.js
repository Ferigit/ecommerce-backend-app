import authService from '../utils/auth.js';
import UserRepository from '../repositories/user.repository.js';

const userRepo = new UserRepository();

export const authenticate = async (req, res, next) => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      const error = new Error('توکن احراز هویت ارسال نشده است');
      error.status = 401;
      throw error;
    }

    const token = authHeader.split(' ')[1];

    // Verify token
    let decoded;
    try {
      decoded = authService.verifyToken(token);
    } catch (error) {
      if (error.message === 'Token expired') {
        const err = new Error('توکن منقضی شده است');
        err.status = 401;
        throw err;
      }
      const err = new Error('توکن نامعتبر است');
      err.status = 401;
      throw err;
    }

    // Get user from database
    const user = await userRepo.findById(decoded.sub);

    if (!user) {
      const error = new Error('کاربر یافت نشد');
      error.status = 401;
      throw error;
    }

    if (!user.is_active) {
      const error = new Error('حساب کاربری غیرفعال است');
      error.status = 403;
      throw error;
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
    // Add status if not present
    if (!error.status) {
      error.status = 500;
    }
    next(error);
  }
};

export const authenticateOptional = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];

      try {
        const decoded = authService.verifyToken(token);
        const user = await userRepo.findById(decoded.sub);

        if (user && user.is_active) {
          req.user = {
            id: user.id,
            phone: user.phone,
            isAdmin: user.is_admin,
            role: user.is_admin ? 'admin' : 'customer'
          };

          await userRepo.updateLastLogin(user.id);
        }
      } catch (error) {
        // Token is invalid, but that's OK for optional auth
        console.log('Optional auth: invalid token, continuing as guest');
      }
    }

    // If no user is set, it's a guest
    if (!req.user) {
      req.user = {
        role: 'guest',
        id: null
      };
    }

    next();
  } catch (error) {
    console.error('Optional authentication error:', error);
    // Continue as guest on error
    req.user = { role: 'guest', id: null };
    next();
  }
};

export const requireAdmin = (req, res, next) => {
  if (!req.user || !req.user.isAdmin) {
    // Try to send response directly
    const responseSent = sendForbidden(res, 'دسترسی به این بخش فقط برای مدیران امکان‌پذیر است');

    // If response wasn't sent, throw error
    if (!responseSent) {
      const error = new Error('دسترسی به این بخش فقط برای مدیران امکان‌پذیر است');
      error.status = 403;
      next(error);
    }
    return;
  }
  next();
};

export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      const responseSent = sendForbidden(res, 'شما مجوز دسترسی به این بخش را ندارید');

      if (!responseSent) {
        const error = new Error('شما مجوز دسترسی به این بخش را ندارید');
        error.status = 403;
        next(error);
      }
      return;
    }
    next();
  };
};

export const validateRequestData = (schema) => {
  return (req, res, next) => {
    // Check for suspicious patterns
    if (authService.isSuspiciousRequest(req)) {
      return sendBadRequest(res, 'درخواست مشکوک تشخیص داده شد');
    }

    // Validate schema if provided
    if (schema) {
      const errors = [];

      for (const [field, rules] of Object.entries(schema)) {
        const value = req.body[field];

        if (rules.required && (value === undefined || value === null || value === '')) {
          errors.push(`${field} الزامی است`);
          continue;
        }

        if (value !== undefined && value !== null) {
          // Type validation
          if (rules.type === 'number' && isNaN(Number(value))) {
            errors.push(`${field} باید عدد باشد`);
          }

          if (rules.type === 'string' && typeof value !== 'string') {
            errors.push(`${field} باید رشته باشد`);
          }

          if (rules.type === 'boolean' && typeof value !== 'boolean') {
            errors.push(`${field} باید مقدار درست/نادرست باشد`);
          }

          if (rules.type === 'array' && !Array.isArray(value)) {
            errors.push(`${field} باید آرایه باشد`);
          }

          // Length validation
          if (rules.minLength && value.length < rules.minLength) {
            errors.push(`${field} باید حداقل ${rules.minLength} کاراکتر باشد`);
          }

          if (rules.maxLength && value.length > rules.maxLength) {
            errors.push(`${field} نباید بیشتر از ${rules.maxLength} کاراکتر باشد`);
          }

          // Value range validation
          if (rules.min !== undefined && Number(value) < rules.min) {
            errors.push(`${field} باید حداقل ${rules.min} باشد`);
          }

          if (rules.max !== undefined && Number(value) > rules.max) {
            errors.push(`${field} باید حداکثر ${rules.max} باشد`);
          }

          // Pattern validation
          if (rules.pattern && !rules.pattern.test(value)) {
            errors.push(`${field} فرمت معتبر نیست`);
          }
        }
      }

      if (errors.length > 0) {
        return sendBadRequest(res, 'اعتبارسنجی با خطا مواجه شد', errors);
      }
    }

    next();
  };
};

// Helper functions for sending error responses
// Helper functions for sending error responses
function sendUnauthorized(res, message) {
  // Check if res exists and has writeHead
  if (res && typeof res.writeHead === 'function') {
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      error: 'Unauthorized',
      message: message
    }));
    return true; // Indicate response was sent
  }
  return false; // Indicate response was not sent
}

function sendForbidden(res, message) {
  if (res && typeof res.writeHead === 'function') {
    res.writeHead(403, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      error: 'Forbidden',
      message: message
    }));
    return true;
  }
  return false;
}

function sendBadRequest(res, message, details = null) {
  const response = {
    error: 'Bad Request',
    message: message
  };

  if (details) {
    response.details = details;
  }

  if (res && typeof res.writeHead === 'function') {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(response));
    return true;
  }
  return false;
}