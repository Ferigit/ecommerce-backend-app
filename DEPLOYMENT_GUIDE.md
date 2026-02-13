# 🚀 Complete Deployment Guide for Iran

## 📖 Table of Contents
1. [Understanding Backend Deployment](#understanding-backend-deployment)
2. [Prerequisites](#prerequisites)
3. [Deployment Steps](#deployment-steps)
4. [Post-Deployment Configuration](#post-deployment-configuration)
5. [Connecting from React.js](#connecting-from-reactjs)
6. [Troubleshooting](#troubleshooting)

---

## 🎓 Understanding Backend Deployment

### What is Deployment?
Deployment is the process of making your application available on the internet so others can use it. Think of it like moving your app from your laptop (localhost) to a computer that's always on and connected to the internet (server).

### Key Concepts You Must Know:

#### 1. **Environment Variables**
- Secret values (passwords, API keys) that should NOT be in your code
- Different for development (your laptop) vs production (live server)
- Stored in `.env` file locally, but set in hosting platform for production

#### 2. **Database Hosting**
- Your PostgreSQL database also needs to be on the internet
- Can't use `localhost` anymore
- Free options: Render, Supabase, Neon, Railway

#### 3. **CORS (Cross-Origin Resource Sharing)**
- Security feature that controls which websites can call your API
- Must configure to allow your React app to make requests
- Example: If your React app is at `https://myshop.com`, you must allow it in CORS

#### 4. **Environment Modes**
- **Development**: Your laptop, lots of logging, auto-restart
- **Production**: Live server, optimized, secure, no debug info exposed

#### 5. **Health Checks**
- Endpoints like `/health` that hosting services ping to ensure your app is running
- If health check fails, service may restart your app

#### 6. **SSL/HTTPS**
- Production apps should use HTTPS (secure)
- Most free hosting services provide this automatically
- Important for security (especially login/passwords)

---

## ✅ Prerequisites

### 1. Git & GitHub Account
Your code must be in a Git repository (GitHub, GitLab, or Bitbucket).

**If you haven't set up Git yet:**

```bash
# Initialize git in your project
cd /Users/macbook/Desktop/work/tutorial/node/ecommerce-backend
git init

# Add all files
git add .

# Make first commit
git commit -m "Initial commit - ready for deployment"

# Create a repository on GitHub (https://github.com/new)
# Then link it:
git remote add origin https://github.com/YOUR_USERNAME/ecommerce-backend.git
git branch -M main
git push -u origin main
```

### 2. Create Accounts (All Free)
- **GitHub**: https://github.com (if not already have)
- **Render**: https://render.com (recommended for Iran)

---

## 🚀 Deployment Steps

### **Option A: Deploy to Render.com (Recommended)**

#### Step 1: Sign Up for Render
1. Go to https://render.com
2. Sign up with GitHub (easier deployment)
3. Authorize Render to access your repositories

#### Step 2: Create PostgreSQL Database

1. **In Render Dashboard:**
   - Click "New +" → "PostgreSQL"
   - **Name**: `ecommerce-postgres`
   - **Database**: `ecommerce_iran`
   - **Region**: Select **Frankfurt** (closest to Iran)
   - **Plan**: Free
   - Click "Create Database"

2. **Wait 2-3 minutes** for database to be ready

3. **Get Database Connection String:**
   - In your database dashboard, find "Internal Database URL"
   - Copy it (looks like: `postgresql://user:password@host:5432/database`)
   - Save this for later!

4. **Set Up Database Schema:**
   - In Render database dashboard, click "Connect" → "External Connection"
   - Copy the PSQL command
   - Open your terminal and run it (it will connect you to your cloud database)
   
   ```bash
   # It will look something like:
   PGPASSWORD=xxxxx psql -h hostname -U username dbname
   ```
   
   - Once connected, run your schema:
   
   ```sql
   \i database/schema.sql
   \i database/seed-provinces-cities.sql
   \q
   ```

#### Step 3: Create Web Service

1. **In Render Dashboard:**
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - **Name**: `ecommerce-backend-iran`
   - **Region**: Frankfurt
   - **Branch**: main
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Plan**: Free

2. **Set Environment Variables:**
   Click "Advanced" and add these:

   ```
   NODE_ENV = production
   PORT = 10000
   
   # Database (use Internal Database URL from Step 2)
   DATABASE_URL = postgresql://user:password@host:5432/database
   
   # OR set individually:
   DB_HOST = your-db-host.render.com
   DB_PORT = 5432
   DB_NAME = ecommerce_iran
   DB_USER = your_username
   DB_PASSWORD = your_password
   
   # JWT Secrets (generate random strings)
   JWT_SECRET = use_a_very_long_random_string_here_123456789
   JWT_REFRESH_SECRET = another_different_long_random_string_987654321
   JWT_EXPIRES_IN = 1h
   JWT_REFRESH_EXPIRES_IN = 7d
   
   # CORS (add your React app URL later)
   ALLOWED_ORIGINS = http://localhost:5173,http://localhost:3001
   ```

3. **Click "Create Web Service"**

4. **Wait for Deployment:**
   - Render will install dependencies and start your app
   - Takes 5-10 minutes for first deployment
   - Watch the logs in the dashboard

5. **Your API is Live!**
   - Render gives you a URL like: `https://ecommerce-backend-iran.onrender.com`
   - Test it: `https://ecommerce-backend-iran.onrender.com/health`

---

### **Option B: Railway.app (Alternative)**

1. Go to https://railway.app
2. Sign up with GitHub
3. Click "New Project"
4. Select "Deploy from GitHub repo"
5. Choose your repository
6. Railway will auto-detect Node.js
7. Add PostgreSQL: Click "New" → "Database" → "PostgreSQL"
8. Set environment variables (same as Render)
9. Deploy!

Railway URL: `https://your-app.up.railway.app`

---

## 🔧 Post-Deployment Configuration

### 1. Update Database Connection Code

Check if your `database/pool.js` or `src/config/database.js` supports DATABASE_URL:

```javascript
// Should look like this:
import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({
  // Support both DATABASE_URL (Render/Railway) and individual vars
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  
  // Fallback to individual environment variables
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

export default pool;
```

### 2. Configure CORS for Your React App

Update your server to allow requests from your React app:

```javascript
// In your server.js or middleware
const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:5173'];

// Add CORS headers
res.setHeader('Access-Control-Allow-Origin', allowedOrigins.includes(origin) ? origin : allowedOrigins[0]);
res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
res.setHeader('Access-Control-Allow-Credentials', 'true');
```

### 3. Test Your Deployed API

```bash
# Health check
curl https://your-app.onrender.com/health

# Get products
curl https://your-app.onrender.com/api/products

# Register a user (POST request)
curl -X POST https://your-app.onrender.com/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"Test123!","name":"Test User"}'
```

---

## ⚛️ Connecting from React.js

### 1. Create API Configuration in Your React App

Create `src/config/api.js` in your React project:

```javascript
// API Base URL - change based on environment
const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://your-app.onrender.com';

export const api = {
  baseURL: API_BASE_URL,
  
  // Helper function for API calls
  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    
    const config = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    };
    
    // Add token if exists
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    const response = await fetch(url, config);
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || 'API request failed');
    }
    
    return data;
  },
  
  // Convenience methods
  get: (endpoint) => api.request(endpoint, { method: 'GET' }),
  post: (endpoint, body) => api.request(endpoint, { method: 'POST', body: JSON.stringify(body) }),
  put: (endpoint, body) => api.request(endpoint, { method: 'PUT', body: JSON.stringify(body) }),
  delete: (endpoint) => api.request(endpoint, { method: 'DELETE' }),
};
```

### 2. Create `.env` in Your React App

```env
VITE_API_URL=https://your-app.onrender.com
```

### 3. Use in React Components

```javascript
import { api } from './config/api';
import { useState, useEffect } from 'react';

function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    async function loadProducts() {
      try {
        const data = await api.get('/api/products');
        setProducts(data.products);
      } catch (error) {
        console.error('Failed to load products:', error);
      } finally {
        setLoading(false);
      }
    }
    
    loadProducts();
  }, []);
  
  if (loading) return <div>Loading...</div>;
  
  return (
    <div>
      {products.map(product => (
        <div key={product.id}>
          <h3>{product.name}</h3>
          <p>{product.price}</p>
        </div>
      ))}
    </div>
  );
}
```

---

## 🐛 Troubleshooting

### Common Issues:

#### 1. **App Crashes on Startup**
- **Check logs** in Render dashboard
- Common causes:
  - Missing environment variables
  - Database connection failed
  - Port not set to `process.env.PORT`

#### 2. **Database Connection Errors**
- Ensure `DATABASE_URL` is set correctly
- For production, SSL must be enabled
- Check if your database code supports SSL

#### 3. **CORS Errors in React**
```
Access to fetch at 'https://api...' from origin 'https://myapp...' has been blocked by CORS
```
- **Solution**: Add your React app URL to `ALLOWED_ORIGINS`
- Redeploy backend after changing environment variables

#### 4. **Free Tier Limitations**

**Render Free Tier:**
- App "sleeps" after 15 minutes of inactivity
- First request takes 30-60 seconds to "wake up"
- 750 hours/month (enough for one app)

**Solutions:**
- Use a cron job service to ping your app every 14 minutes
- Upgrade to paid tier ($7/month) for always-on
- Show loading state in React app for first request

#### 5. **502 Bad Gateway**
- App is starting up (wait 30-60 seconds)
- Health check failing
- App crashed (check logs)

---

## 🎯 Essential Backend Developer Knowledge

### 1. **Logging is Your Best Friend**
Always log important events:
```javascript
console.log('[INFO] User registered:', user.email);
console.error('[ERROR] Database connection failed:', error);
```

### 2. **Never Commit Secrets**
- `.env` should be in `.gitignore`
- Use environment variables for all secrets
- Never hardcode passwords, API keys, tokens

### 3. **Database Connection Pooling**
- Don't create new connection for each request
- Use connection pool (you already have `pg.Pool`)
- Close connections gracefully on shutdown

### 4. **Error Handling**
```javascript
try {
  // Your code
} catch (error) {
  console.error('Error:', error);
  return { status: 500, data: { error: 'Internal server error' } };
}
```

### 5. **Security Checklist**
- ✅ Use HTTPS (Render provides this)
- ✅ Validate all input data
- ✅ Hash passwords (you're using bcrypt ✓)
- ✅ Use JWT tokens (you already have ✓)
- ✅ Set up CORS properly
- ✅ Rate limiting (you have ✓)
- ✅ SQL injection prevention (use parameterized queries)

### 6. **Monitoring Your App**
- Check logs regularly
- Set up health checks
- Monitor response times
- Track error rates

### 7. **Database Migrations**
When you update schema:
1. Don't delete old tables immediately
2. Add new columns with default values
3. Test on staging before production
4. Have rollback plan

---

## 📊 Deployment Checklist

Before going live:

- [ ] All environment variables set
- [ ] Database schema deployed
- [ ] Database seeded with initial data
- [ ] Health endpoint works
- [ ] CORS configured for your React app
- [ ] Tested all API endpoints
- [ ] Error handling in place
- [ ] Logs are readable
- [ ] `.env` not committed to Git
- [ ] README updated with API URL

---

## 🌍 Iran-Specific Notes

### Working Services in Iran:
✅ Render.com
✅ Railway.app
✅ Fly.io
✅ Vercel (for frontend)
✅ GitHub
✅ Supabase

### Potentially Blocked:
❌ AWS (sometimes blocked)
❌ Google Cloud (often blocked)
❌ Heroku (restricted)

### VPN Considerations:
- You might need VPN for initial signup
- Once deployed, your API should be accessible without VPN
- Use Frankfurt/Europe regions (closest to Iran)

### Payment-Free Options:
All recommended services have free tiers that don't require credit cards!

---

## 🎓 Next Steps After Deployment

1. **Learn Docker** (for advanced deployment)
2. **Set up CI/CD** (automatic deployment on git push)
3. **Add monitoring** (e.g., Sentry for error tracking)
4. **Implement caching** (Redis for better performance)
5. **Add automated tests**
6. **Learn about load balancing** (when you scale)

---

## 📞 Quick Help

If something doesn't work:

1. **Check the logs** (most important!)
2. **Verify environment variables**
3. **Test health endpoint**
4. **Check database connection**
5. **Review CORS settings**

Remember: Deployment is a learning process. Don't worry if it takes a few tries to get everything right!

---

**Good luck with your deployment! 🚀**


