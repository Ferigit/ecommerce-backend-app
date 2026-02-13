# ✅ Deployment Checklist

Use this checklist to ensure a smooth deployment process.

---

## Pre-Deployment

### Code Preparation
- [ ] All features working locally
- [ ] Environment variables documented in `.env.example`
- [ ] `.env` file in `.gitignore`
- [ ] No hardcoded secrets or passwords in code
- [ ] Database connection supports both `DATABASE_URL` and individual variables
- [ ] CORS middleware configured
- [ ] Health check endpoints working (`/health` and `/health/db`)
- [ ] PORT reads from `process.env.PORT`
- [ ] NODE_ENV checks in place

### Git & GitHub
- [ ] Git initialized in project
- [ ] All files committed
- [ ] GitHub repository created
- [ ] Code pushed to GitHub
- [ ] Repository is accessible (public or connected to hosting service)

### Documentation
- [ ] README updated with deployment instructions
- [ ] API endpoints documented
- [ ] Environment variables documented

---

## Deployment on Render.com

### Database Setup
- [ ] Signed up for Render.com
- [ ] Created PostgreSQL database
  - Name: `ecommerce-postgres`
  - Region: Frankfurt (for Iran)
  - Plan: Free
- [ ] Database is "Available" (green status)
- [ ] Copied "Internal Database URL"
- [ ] Connected to database via external connection
- [ ] Ran schema: `\i database/schema.sql`
- [ ] Ran seed data: `\i database/seed-provinces-cities.sql`
- [ ] Verified tables created: `\dt`

### Web Service Setup
- [ ] Created Web Service on Render
  - Connected to GitHub repository
  - Region: Frankfurt
  - Build Command: `npm install`
  - Start Command: `npm start`
  - Plan: Free

### Environment Variables
Set these in Render Dashboard → Environment:

- [ ] `DATABASE_URL` - Internal Database URL from PostgreSQL service
- [ ] `NODE_ENV` - Set to `production`
- [ ] `PORT` - Set to `10000`
- [ ] `JWT_SECRET` - Random long string (min 32 characters)
- [ ] `JWT_REFRESH_SECRET` - Different random long string
- [ ] `JWT_EXPIRES_IN` - Set to `1h`
- [ ] `JWT_REFRESH_EXPIRES_IN` - Set to `7d`
- [ ] `ALLOWED_ORIGINS` - Set to your frontend URL (can add later)

### Deployment
- [ ] Clicked "Create Web Service"
- [ ] Watched deployment logs
- [ ] Deployment succeeded (status: Live ✓)
- [ ] Copied your app URL (e.g., `https://your-app.onrender.com`)

---

## Post-Deployment Testing

### API Health Checks
- [ ] Health endpoint works: `GET https://your-app.onrender.com/health`
  - Should return: `{"status":"healthy",...}`
- [ ] Database health check: `GET https://your-app.onrender.com/health/db`
  - Should return: `{"database":"connected",...}`

### Public Endpoints
- [ ] Get products: `GET /api/products`
- [ ] Get single product: `GET /api/products/:id`
- [ ] Search products: `GET /api/products/search?q=test`

### Authentication Flow
- [ ] Register user: `POST /api/auth/register`
- [ ] Login user: `POST /api/auth/login`
- [ ] Refresh token: `POST /api/auth/refresh`
- [ ] Get profile: `GET /api/users/profile` (with auth token)

### CORS Testing
- [ ] No CORS errors when calling from React app
- [ ] OPTIONS requests work properly
- [ ] Authorization headers accepted

---

## React App Integration

### React App Setup
- [ ] Created `src/config/api.js` with API client
- [ ] Created `.env.local` with `VITE_API_URL`
- [ ] Set API URL to production backend
- [ ] Created service files (auth, products, etc.)
- [ ] Tested API calls from React app

### React App Deployment
- [ ] Deployed React app to Vercel/Netlify
- [ ] Copied React app URL
- [ ] Added React URL to backend `ALLOWED_ORIGINS`
- [ ] Redeployed backend with updated CORS settings
- [ ] Tested full flow: Login → Browse → Add to Cart → Checkout

---

## Security Checklist

- [ ] Strong JWT secrets (not "secret" or "test123")
- [ ] HTTPS enabled (automatic on Render)
- [ ] CORS properly configured (not using '*' in production)
- [ ] Rate limiting active
- [ ] Security headers set
- [ ] Passwords hashed with bcrypt
- [ ] SQL injection prevention (using parameterized queries)
- [ ] No sensitive data in logs
- [ ] Environment variables never committed to Git

---

## Monitoring & Maintenance

### Initial Monitoring
- [ ] Check logs in Render Dashboard (first 24 hours)
- [ ] Monitor for errors
- [ ] Check database connections
- [ ] Verify API response times

### Ongoing
- [ ] Set up uptime monitoring (e.g., UptimeRobot)
- [ ] Set up cron job to ping `/health` every 14 minutes (prevents sleep)
- [ ] Monitor database storage usage
- [ ] Check logs weekly for errors

---

## Troubleshooting Common Issues

### App Won't Start
- [ ] Check logs in Render Dashboard
- [ ] Verify all environment variables are set
- [ ] Check if PORT is set correctly
- [ ] Verify database connection string

### Database Connection Failed
- [ ] Verify DATABASE_URL is correct
- [ ] Check if database is "Available" in Render
- [ ] Verify SSL is enabled in database connection
- [ ] Check if schema was loaded

### CORS Errors
- [ ] Verify React app URL in ALLOWED_ORIGINS
- [ ] Check CORS middleware is active
- [ ] Verify OPTIONS requests are handled
- [ ] Check if backend was redeployed after CORS changes

### 502 Bad Gateway
- [ ] Wait 1-2 minutes (app might be starting)
- [ ] Check logs for crashes
- [ ] Verify health check endpoint works
- [ ] Check if database connection works

### Slow First Request
- [ ] Normal for Render free tier (app sleeps after 15 min)
- [ ] First request wakes app (30-60 seconds)
- [ ] Set up cron job to keep app awake
- [ ] Show loading state in frontend

---

## Performance Optimization (Optional)

- [ ] Set up cron job to prevent sleep: https://cron-job.org
  - URL: `https://your-app.onrender.com/health`
  - Interval: Every 14 minutes
- [ ] Add database indexes for frequently queried fields
- [ ] Enable query logging to find slow queries
- [ ] Consider caching frequently accessed data

---

## Documentation Updates

- [ ] Updated README with production URL
- [ ] Documented deployment process
- [ ] Added troubleshooting section
- [ ] Created API documentation for frontend team
- [ ] Noted any production-specific behaviors

---

## Cost Considerations

### Render Free Tier Limits
- **Web Service**: 750 hours/month (enough for 1 app)
- **PostgreSQL**: 100MB storage, 100 connections
- **Bandwidth**: Limited but sufficient for learning
- **Sleep**: After 15 minutes of inactivity

### When to Upgrade ($7/month)
- [ ] Need always-on (no sleep)
- [ ] More than 100MB database
- [ ] Custom domain
- [ ] Better performance

---

## Success Criteria

Your deployment is successful when:

✅ Backend API is accessible from anywhere  
✅ Database is connected and persistent  
✅ All API endpoints work correctly  
✅ React app can call the API  
✅ Authentication flow works end-to-end  
✅ CORS is properly configured  
✅ No errors in logs  
✅ Health checks return OK  
✅ Users can register, login, browse products, add to cart, and checkout  

---

## Next Steps After Successful Deployment

1. **Monitor for 48 hours** to ensure stability
2. **Add real products** to your database
3. **Integrate payment gateway** (Zarinpal, IDPay)
4. **Set up email/SMS notifications**
5. **Add product images** (use Cloudinary or similar)
6. **Implement analytics** (Google Analytics, Plausible)
7. **Set up error tracking** (Sentry)
8. **Create admin dashboard** for managing orders
9. **Add automated tests**
10. **Learn about CI/CD** for automatic deployments

---

## Resources

- **Render Documentation**: https://render.com/docs
- **PostgreSQL Documentation**: https://www.postgresql.org/docs/
- **Node.js Best Practices**: https://github.com/goldbergyoni/nodebestpractices
- **API Security**: https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html

---

**Congratulations on deploying your first production backend! 🎉**

Remember: Every backend developer started where you are now. Keep learning, keep building!


