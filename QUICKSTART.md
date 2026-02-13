# 🚀 Quick Start Guide

Get your e-commerce backend running in 5 minutes!

## ⚡ Quick Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Setup Environment
```bash
# Copy the example env file
cp env.example .env

# Edit .env with your database credentials
nano .env  # or use your favorite editor
```

### 3. Setup Database
```bash
# Create the database
createdb ecommerce_iran

# Run the schema
psql -d ecommerce_iran -f database/schema.sql

# Seed with sample data (optional but recommended)
node database/seed.js
```

### 4. Start the Server
```bash
npm start
```

🎉 Your server is now running at `http://localhost:3000`

---

## 📝 Test the API

### 1. Register a New User
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "09121234567",
    "fullName": "تست کاربر",
    "password": "Test123!@#",
    "confirmPassword": "Test123!@#"
  }'
```

Save the `accessToken` from the response!

### 2. Get Products
```bash
curl http://localhost:3000/api/products
```

### 3. Add Product to Cart
```bash
# Replace YOUR_TOKEN with your access token
# Replace PRODUCT_ID with a product ID from step 2

curl -X POST http://localhost:3000/api/cart/items \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "productId": "PRODUCT_ID",
    "quantity": 1
  }'
```

### 4. View Your Cart
```bash
curl http://localhost:3000/api/cart \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 5. Create an Order
```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "shippingAddress": {
      "recipientName": "تست کاربر",
      "phone": "09121234567",
      "province": "تهران",
      "city": "تهران",
      "address": "خیابان آزادی",
      "postalCode": "1234567890"
    },
    "paymentMethod": "online",
    "useCart": true
  }'
```

---

## 👤 Test Admin Account

If you ran the seed script, you have an admin account:

**Phone:** `09123456789`  
**Password:** `admin123`

### Login as Admin
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "09123456789",
    "password": "admin123"
  }'
```

### Get All Orders (Admin)
```bash
curl http://localhost:3000/api/admin/orders \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

### Update Order Status (Admin)
```bash
curl -X PUT http://localhost:3000/api/admin/orders/ORDER_ID/status \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -d '{
    "status": "confirmed",
    "notes": "سفارش تایید شد"
  }'
```

---

## 🛠️ Troubleshooting

### Database Connection Error
- Make sure PostgreSQL is running: `pg_isready`
- Check your database credentials in `.env`
- Verify the database exists: `psql -l | grep ecommerce_iran`

### Port Already in Use
- Change the PORT in `.env` file
- Or kill the process using port 3000:
  ```bash
  lsof -ti:3000 | xargs kill -9
  ```

### JWT Errors
- Make sure you set JWT_SECRET and JWT_REFRESH_SECRET in `.env`
- They should be at least 32 characters long

---

## 📚 Next Steps

1. Read the full [README.md](README.md) for complete API documentation
2. Explore the database schema in `database/schema.sql`
3. Check out the code structure in `src/`
4. Customize the business logic in repositories and routes

---

## 💡 Pro Tips

- Use tools like [Postman](https://www.postman.com/) or [Insomnia](https://insomnia.rest/) for easier API testing
- Check the server logs for debugging information
- Use `npm run dev` for auto-reload during development (Node 18+)
- The server logs all requests with color-coded status:
  - ✅ Green = Success (2xx)
  - ⚠️ Yellow = Client Error (4xx)
  - ❌ Red = Server Error (5xx)

---

## 🔍 Useful Commands

```bash
# View database tables
psql -d ecommerce_iran -c "\dt"

# Check if server is running
curl http://localhost:3000/health

# Check database connection
curl http://localhost:3000/health/db

# View recent orders (as admin)
curl "http://localhost:3000/api/admin/orders?limit=5" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

---

**Happy Building! 🚀**

