# 🛍️ E-Commerce Backend API (Iran)

A complete e-commerce backend built with vanilla Node.js (no frameworks like Express). This backend is specifically designed for the Iranian market with features like Persian language support, Iran-specific payment gateways, and regional shipping.

## 🚀 Quick Start - Deployment

**Want to deploy this to production?** Check these guides:
- 📖 **[Complete Deployment Guide](DEPLOYMENT_GUIDE.md)** - Full English documentation
- 🇮🇷 **[راهنمای فارسی دیپلوی](QUICK_START_IRAN.md)** - Step-by-step Persian guide
- ⚛️ **[React Integration Guide](REACT_INTEGRATION.md)** - Connect your React app

**Recommended hosting (works in Iran 🇮🇷):**
- ✅ [Render.com](https://render.com) - Free tier, PostgreSQL included
- ✅ [Railway.app](https://railway.app) - Easy deployment
- ✅ [Fly.io](https://fly.io) - Good performance

## 🌟 Features

### ✅ Implemented
- **Authentication & Authorization**
  - User registration with phone number
  - JWT-based authentication (access & refresh tokens)
  - Password reset functionality
  - Role-based access control (Admin/Customer)
  
- **User Management**
  - User profiles with Persian data (province, city, national code)
  - Multiple shipping addresses per user
  - User activity tracking (last login)
  
- **Product Management**
  - Complete CRUD operations
  - Product categories and filtering
  - Search functionality
  - Iranian product identification
  - Product ratings and reviews
  - Inventory management
  
- **Shopping Cart**
  - Guest and authenticated user carts
  - Add/update/remove items
  - Cart persistence
  - Automatic cart merging on login
  - Stock availability checking
  
- **Order Management**
  - Order creation from cart
  - Order status tracking (pending → confirmed → shipped → delivered)
  - Order history for users
  - Order cancellation with inventory restoration
  - Shipping cost calculation based on location
  - Tax calculation (9% VAT)
  
- **Admin Features**
  - Product management
  - Order management and status updates
  - Order statistics and analytics
  - Tracking number management
  
- **Custom HTTP Server**
  - Built without Express.js
  - Dynamic route parameters support (`:id`, `:param`)
  - Middleware system (global and route-specific)
  - Error handling
  - Request logging
  - Security headers
  - Rate limiting

### 🚧 Ready for Integration
- Payment gateway integration (Zarinpal, IDPay, etc.)
- Inventory reservations
- Product attributes and variations
- Discount codes and coupons
- Email/SMS notifications
- Advanced analytics

## 📋 Prerequisites

- **Node.js** >= 18.x
- **PostgreSQL** >= 14.x
- **npm** or **yarn**

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd ecommerce-backend
```

### 2. Install Dependencies

```bash
npm install
# or
yarn install
```

### 3. Environment Configuration

Create a `.env` file in the root directory:

```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=ecommerce_iran

# Server
PORT=3000
NODE_ENV=development

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-this-in-production
JWT_EXPIRES_IN=24h
JWT_REFRESH_EXPIRES_IN=7d

# Security
BCRYPT_ROUNDS=10
```

### 4. Database Setup

```bash
# Create database
createdb ecommerce_iran

# Run schema
psql -d ecommerce_iran -f database/schema.sql

# Seed data (optional)
node database/seed.js
```

### 5. Start the Server

```bash
# Development
npm start

# Or with watch mode (Node 18+)
npm run dev
```

The server will start on `http://localhost:3000`

## 📚 API Documentation

### Base URL
```
http://localhost:3000
```

### Response Format
All responses follow this structure:
```json
{
  "data": { ... },      // Success response
  "error": "...",       // Error message
  "message": "..."      // Additional info
}
```

---

## 🔐 Authentication Endpoints

### Register
```http
POST /api/auth/register
Content-Type: application/json

{
  "phone": "09123456789",
  "fullName": "علی احمدی",
  "password": "SecurePass123!",
  "confirmPassword": "SecurePass123!",
  "email": "ali@example.com",          // Optional
  "province": "تهران",                  // Optional
  "city": "تهران",                      // Optional
  "nationalCode": "0012345678"          // Optional
}
```

**Response:**
```json
{
  "user": {
    "id": "uuid",
    "phone": "09123456789",
    "fullName": "علی احمدی",
    "email": "ali@example.com"
  },
  "tokens": {
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc...",
    "expiresIn": 86400
  }
}
```

### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "phone": "09123456789",
  "password": "SecurePass123!"
}
```

### Refresh Token
```http
POST /api/auth/refresh
Content-Type: application/json

{
  "refreshToken": "eyJhbGc..."
}
```

### Logout
```http
POST /api/auth/logout
Authorization: Bearer {accessToken}
```

---

## 👤 User Endpoints

### Get Profile
```http
GET /api/users/profile
Authorization: Bearer {accessToken}
```

### Update Profile
```http
PUT /api/users/profile
Authorization: Bearer {accessToken}
Content-Type: application/json

{
  "fullName": "علی احمدی",
  "email": "newemail@example.com",
  "province": "تهران",
  "city": "تهران"
}
```

### Get User Addresses
```http
GET /api/users/addresses
Authorization: Bearer {accessToken}
```

### Add Address
```http
POST /api/users/addresses
Authorization: Bearer {accessToken}
Content-Type: application/json

{
  "title": "خانه",
  "recipientName": "علی احمدی",
  "phone": "09123456789",
  "province": "تهران",
  "city": "تهران",
  "address": "خیابان ولیعصر، پلاک ۱۲۳",
  "postalCode": "1234567890",
  "isDefault": true
}
```

---

## 📦 Product Endpoints

### Get All Products
```http
GET /api/products?page=1&limit=20&category=لوازم+خانگی
```

**Query Parameters:**
- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 20)
- `category` (string): Filter by category

### Get Product by ID
```http
GET /api/products/{productId}
```

### Search Products
```http
GET /api/products/search?q=تلویزیون&minPrice=1000000&maxPrice=10000000
```

**Query Parameters:**
- `q` (string): Search query
- `minPrice` (number): Minimum price
- `maxPrice` (number): Maximum price
- `category` (string): Filter by category
- `hasIranianProduct` (boolean): Filter Iranian products

### Create Product (Admin)
```http
POST /api/products
Authorization: Bearer {adminAccessToken}
Content-Type: application/json

{
  "name": "تلویزیون سامسونگ 55 اینچ",
  "description": "تلویزیون هوشمند 4K",
  "price": 15000000,
  "quantity": 10,
  "category": "لوازم خانگی",
  "hasIranianProduct": false,
  "guaranteeMonths": 24
}
```

---

## 🛒 Shopping Cart Endpoints

### Get Cart
```http
GET /api/cart
# For authenticated users:
Authorization: Bearer {accessToken}

# For guest users:
GET /api/cart?sessionId={uniqueSessionId}
```

**Response:**
```json
{
  "cart": {
    "id": "uuid",
    "userId": "uuid",
    "sessionId": null
  },
  "items": [
    {
      "id": "uuid",
      "product": {
        "id": "uuid",
        "name": "تلویزیون سامسونگ",
        "currentPrice": 15000000,
        "availableQuantity": 10
      },
      "quantity": 2,
      "itemTotal": 30000000
    }
  ],
  "summary": {
    "itemCount": 1,
    "totalItems": 2,
    "subtotal": 30000000
  }
}
```

### Add to Cart
```http
POST /api/cart/items
Authorization: Bearer {accessToken}  # Optional
Content-Type: application/json

{
  "productId": "uuid",
  "quantity": 2,
  "sessionId": "guest-session-id"  # For guest users
}
```

### Update Cart Item
```http
PUT /api/cart/items
Authorization: Bearer {accessToken}  # Optional
Content-Type: application/json

{
  "productId": "uuid",
  "quantity": 3,  # Set to 0 to remove item
  "sessionId": "guest-session-id"  # For guest users
}
```

### Remove from Cart
```http
DELETE /api/cart/items
Authorization: Bearer {accessToken}  # Optional
Content-Type: application/json

{
  "productId": "uuid",
  "sessionId": "guest-session-id"  # For guest users
}
```

### Clear Cart
```http
DELETE /api/cart
Authorization: Bearer {accessToken}  # Optional
```

### Merge Guest Cart (After Login)
```http
POST /api/cart/merge
Authorization: Bearer {accessToken}
Content-Type: application/json

{
  "guestSessionId": "guest-session-id"
}
```

---

## 📝 Order Endpoints

### Create Order
```http
POST /api/orders
Authorization: Bearer {accessToken}
Content-Type: application/json

{
  "shippingAddress": {
    "recipientName": "علی احمدی",
    "phone": "09123456789",
    "province": "تهران",
    "city": "تهران",
    "address": "خیابان ولیعصر، پلاک ۱۲۳",
    "postalCode": "1234567890"
  },
  "paymentMethod": "online",
  "paymentGateway": "zarinpal",
  "shippingMethod": "express",
  "notes": "لطفا بعدازظهر تحویل دهید",
  "useCart": true  # Create order from cart
}
```

**Response:**
```json
{
  "message": "سفارش با موفقیت ثبت شد",
  "order": {
    "id": "uuid",
    "orderNumber": "ORD-123456",
    "status": "pending",
    "subtotal": 30000000,
    "taxAmount": 2700000,
    "shippingAmount": 50000,
    "discountAmount": 0,
    "totalAmount": 32750000,
    "items": [...],
    "createdAt": "2026-02-06T12:00:00Z"
  }
}
```

### Get User Orders
```http
GET /api/orders?page=1&limit=10&status=pending
Authorization: Bearer {accessToken}
```

### Get Order Details
```http
GET /api/orders/{orderId}
Authorization: Bearer {accessToken}
```

### Get Order by Order Number
```http
GET /api/orders/number/{orderNumber}
Authorization: Bearer {accessToken}
```

### Cancel Order
```http
POST /api/orders/{orderId}/cancel
Authorization: Bearer {accessToken}
Content-Type: application/json

{
  "reason": "تغییر نظر"
}
```

### Get Order Statistics
```http
GET /api/orders/stats
Authorization: Bearer {accessToken}
```

---

## 🔧 Admin Endpoints

### Get All Orders
```http
GET /api/admin/orders?page=1&limit=20&status=pending&paymentStatus=paid
Authorization: Bearer {adminAccessToken}
```

### Get Order Statistics
```http
GET /api/admin/orders/stats?fromDate=2026-01-01&toDate=2026-12-31
Authorization: Bearer {adminAccessToken}
```

### Update Order Status
```http
PUT /api/admin/orders/{orderId}/status
Authorization: Bearer {adminAccessToken}
Content-Type: application/json

{
  "status": "confirmed",  # pending, confirmed, processing, shipped, delivered, cancelled
  "notes": "سفارش تأیید و آماده ارسال شد"
}
```

### Update Tracking Number
```http
PUT /api/admin/orders/{orderId}/tracking
Authorization: Bearer {adminAccessToken}
Content-Type: application/json

{
  "trackingNumber": "TRK123456789",
  "shippingMethod": "tipax"
}
```

---

## 💚 Health Check

```http
GET /health
```

```http
GET /health/db
```

---

## 🗄️ Database Schema

### Main Tables
- `users` - User accounts
- `user_addresses` - User shipping addresses
- `refresh_tokens` - JWT refresh tokens
- `password_reset_tokens` - Password reset tokens
- `products` - Product catalog
- `shopping_carts` - Shopping carts
- `cart_items` - Cart items
- `orders` - Orders
- `order_items` - Order line items
- `order_status_history` - Order status changes
- `payments` - Payment transactions
- `inventory_reservations` - Stock reservations
- `provinces` - Iranian provinces
- `cities` - Iranian cities
- `shipping_zones` - Shipping zones and costs

---

## 🔒 Security Features

- **Password Hashing**: bcrypt with configurable rounds
- **JWT Authentication**: Access and refresh tokens
- **Rate Limiting**: Prevents brute force attacks
- **Security Headers**: XSS, CSRF protection
- **Input Validation**: Comprehensive validation for all inputs
- **SQL Injection Prevention**: Parameterized queries
- **Role-Based Access Control**: Admin and customer roles

---

## 🏗️ Project Structure

```
ecommerce-backend/
├── src/
│   ├── config/           # Configuration files
│   ├── middleware/       # Authentication & middleware
│   ├── repositories/     # Database access layer
│   │   ├── user.repository.js
│   │   ├── product.repository.js
│   │   ├── cart.repository.js
│   │   └── order.repository.js
│   ├── routes/          # Controllers/Route handlers
│   │   ├── users.js
│   │   ├── products.js
│   │   ├── cart.js
│   │   └── orders.js
│   ├── utils/           # Utility functions
│   ├── server.js        # Custom HTTP server
│   └── index.js         # Application entry point
├── database/
│   ├── schema.sql       # Database schema
│   ├── seed.js          # Seed data
│   └── pool.js          # Database connection pool
├── data/
│   └── products.json    # Sample product data
├── package.json
└── README.md
```

---

## 🧪 Testing

### Manual Testing with curl

#### Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"phone":"09123456789","password":"admin123"}'
```

#### Get Products
```bash
curl http://localhost:3000/api/products
```

#### Add to Cart
```bash
curl -X POST http://localhost:3000/api/cart/items \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"productId":"PRODUCT_UUID","quantity":2}'
```

#### Create Order
```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "shippingAddress": {
      "recipientName": "علی احمدی",
      "phone": "09123456789",
      "province": "تهران",
      "city": "تهران",
      "address": "خیابان ولیعصر",
      "postalCode": "1234567890"
    },
    "paymentMethod": "online",
    "useCart": true
  }'
```

---

## 📊 Order Status Flow

```
pending → confirmed → processing → shipped → delivered
    ↓
cancelled (can be cancelled before shipped)
```

## 💳 Payment Status Flow

```
pending → paid → refunded
    ↓
  failed
```

---

## 🌍 Iranian Market Features

- **Persian Language**: Full support for Persian text and right-to-left layout
- **Iranian Provinces & Cities**: Complete database of Iranian locations
- **Phone Number Authentication**: Primary authentication method
- **National Code**: Optional validation
- **Iranian Payment Gateways**: Ready for Zarinpal, IDPay, etc.
- **Regional Shipping**: Province-based shipping cost calculation
- **Tax Calculation**: 9% VAT included in orders
- **Free Shipping Threshold**: Configurable minimum order amount

---

## 🚀 Deployment

### Quick Deployment to Render.com

1. **Push to GitHub**
```bash
git init
git add .
git commit -m "Ready for deployment"
git remote add origin https://github.com/YOUR_USERNAME/ecommerce-backend.git
git push -u origin main
```

2. **Create Database on Render**
   - Go to https://render.com
   - New → PostgreSQL (Free tier)
   - Region: Frankfurt (closest to Iran)
   - Copy the DATABASE_URL

3. **Deploy Web Service**
   - New → Web Service
   - Connect your GitHub repository
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Add Environment Variables:
     - `DATABASE_URL` = [from step 2]
     - `NODE_ENV` = production
     - `PORT` = 10000
     - `JWT_SECRET` = [random long string]
     - `JWT_REFRESH_SECRET` = [random long string]
     - `ALLOWED_ORIGINS` = [your React app URL]

4. **Run Database Schema**
```bash
# Connect to production database
PGPASSWORD=xxx psql -h xxx.render.com -U user dbname
\i database/schema.sql
\i database/seed-provinces-cities.sql
\q
```

5. **Test Your API**
```bash
curl https://your-app.onrender.com/health
```

**For detailed step-by-step instructions, see [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)**

### Production Considerations

1. **Environment Variables**
   - Use strong JWT secrets (use https://randomkeygen.com)
   - Configure proper database credentials
   - Set NODE_ENV=production
   - Configure CORS for your frontend URL

2. **Database**
   - Uses connection pooling (already implemented)
   - Supports both DATABASE_URL and individual credentials
   - SSL enabled for production
   - Regular backups recommended

3. **Security**
   - HTTPS only (provided by Render/Railway)
   - Rate limiting per IP (already implemented)
   - CORS configured
   - Security headers set
   - JWT token expiration
   - Password hashing with bcrypt

4. **Monitoring**
   - Health check endpoints: `/health` and `/health/db`
   - Request logging with timestamps
   - Error tracking in logs
   - Performance metrics

5. **Free Tier Limitations**
   - Render free tier: App sleeps after 15 minutes (30-60s wake time)
   - 750 hours/month
   - Database: 100MB storage (enough for learning)
   - Solution: Use cron-job.org to ping every 14 minutes

### Alternative Hosting Options

- **Railway.app**: Similar to Render, easy deployment
- **Fly.io**: Good performance, free tier available
- **Cyclic.sh**: Good for Node.js, serverless
- **Vercel**: Better for serverless functions (requires adaptation)

---

## 📝 License

This project is for educational purposes.

---

## 👨‍💻 Author

Built with ❤️ for the Iranian e-commerce market

---

## 🤝 Contributing

This is a learning project. Feel free to fork and modify for your needs!

---

## 📞 Support

For questions and issues, please check the code comments or create an issue.

---

## 🔮 Future Enhancements

- [ ] Payment gateway integration (Zarinpal, IDPay)
- [ ] Product reviews and ratings
- [ ] Wishlist functionality
- [ ] Discount codes and coupons
- [ ] Email/SMS notifications
- [ ] Product image upload
- [ ] Advanced search with Elasticsearch
- [ ] Admin dashboard
- [ ] Real-time order tracking
- [ ] WebSocket support for notifications
- [ ] Multi-language support
- [ ] Product recommendations

---

**Happy Coding! 🚀**

