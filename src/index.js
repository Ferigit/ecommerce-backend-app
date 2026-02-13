import HTTPServer from './server.js';
import ProductController from './routes/products.js';
import UserController from './routes/users.js';
import { 
  cors,
  logger, 
  securityHeaders, 
  createRateLimiter
} from './middleware/index.js';

import { 
  authenticate,
  authenticateOptional,
  requireAdmin,
  requireRole,
  validateRequestData
} from './middleware/auth.js';

// Configuration
const config = {
  port: process.env.PORT || 3000,
  environment: process.env.NODE_ENV || 'development'
};

// Create server instance
const server = new HTTPServer(config);

// Add global middlewares (order matters!)
server.use(cors);           // Must be first to handle OPTIONS requests
server.use(logger);
server.use(securityHeaders);
server.use(createRateLimiter());

// Create controller instances
const productController = new ProductController();
const userController = new UserController();

// ==================== PUBLIC ROUTES (No auth required) ====================

// Product routes (public)
server.route('GET', 'api/products', (req, res) => productController.getAllProducts(req));
server.route('GET', 'api/products/:id', (req, res) => productController.getProductById(req));
server.route('GET', 'api/products/search', (req, res) => productController.searchProducts(req));

// Auth routes (public)
server.route('POST', 'api/auth/register', (req, res) => userController.register(req));
server.route('POST', 'api/auth/login', (req, res) => userController.login(req));
server.route('POST', 'api/auth/refresh', (req, res) => userController.refreshToken(req));
server.route('POST', 'api/auth/request-password-reset', (req, res) => userController.requestPasswordReset(req));
server.route('POST', 'api/auth/reset-password', (req, res) => userController.resetPassword(req));

// ==================== PROTECTED ROUTES (Auth required) ====================

// User profile routes (authenticated)
server.route('GET', 'api/users/profile', authenticate, (req, res) => userController.getProfile(req));
server.route('PUT', 'api/users/profile', authenticate, (req, res) => userController.updateProfile(req));
server.route('POST', 'api/auth/logout', authenticate, (req, res) => userController.logout(req));
server.route('POST', 'api/users/change-password', authenticate, (req, res) => userController.changePassword(req));

// User addresses (authenticated)
server.route('GET', 'api/users/addresses', authenticate, (req, res) => userController.getAddresses(req));
server.route('POST', 'api/users/addresses', authenticate, (req, res) => userController.createAddress(req));
server.route('PUT', 'api/users/addresses/:addressId', authenticate, (req, res) => userController.updateAddress(req));
server.route('DELETE', 'api/users/addresses/:addressId', authenticate, (req, res) => userController.deleteAddress(req));

// Product management (admin only)
server.route('POST', 'api/products', authenticate, requireAdmin, (req, res) => productController.createProduct(req));
server.route('PUT', 'api/products/:id', authenticate, requireAdmin, (req, res) => productController.updateProduct(req));
server.route('DELETE', 'api/products/:id', authenticate, requireAdmin, (req, res) => productController.deleteProduct(req));

// ==================== HEALTH & STATUS ====================

// Health check endpoint (for monitoring)
server.route('GET', 'health', (req, res) => ({
  status: 200,
  data: {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage()
  }
}));

// Database health check
server.route('GET', 'health/db', async (req, res) => {
  try {
    // Try to connect to database
    const dbPool = (await import('../database/pool.js')).default;
    const result = await dbPool.query('SELECT NOW()');
    
    return {
      status: 200,
      data: {
        database: 'connected',
        timestamp: result.rows[0].now
      }
    };
  } catch (error) {
    return {
      status: 503,
      data: {
        database: 'disconnected',
        error: error.message
      }
    };
  }
});

// Default 404 handler
server.route('GET', '*', (req, res) => ({
  status: 404,
  data: { error: 'Endpoint not found' }
}));

// Start server
server.start();

console.log(`E-commerce API starting in ${config.environment} mode...`);
console.log(`Database: ${process.env.DB_NAME || 'ecommerce_iran'}`);
console.log(`Server: http://localhost:${config.port}`);
console.log('\nAvailable routes:');
console.log('  GET  /api/products              - List products');
console.log('  GET  /api/products/:id          - Get product by ID');
console.log('  POST /api/auth/register         - Register new user');
console.log('  POST /api/auth/login            - Login');
console.log('  GET  /api/users/profile         - Get user profile (auth required)');
console.log('  GET  /health                    - Health check');