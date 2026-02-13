# 🇮🇷 راهنمای سریع دیپلوی برای ایران

## گام به گام دیپلوی کردن بکند در ایران 🚀

این راهنما به زبان ساده برای توسعه‌دهندگان ایرانی نوشته شده است.

---

## ✅ پیش‌نیازها

### 1. اکانت GitHub

اگر ندارید:
1. بروید به https://github.com
2. ثبت‌نام کنید (ممکن است نیاز به VPN باشد)
3. ایمیل خود را تأیید کنید

### 2. آپلود پروژه به GitHub

```bash
# در پوشه پروژه خود
cd /Users/macbook/Desktop/work/tutorial/node/ecommerce-backend

# اگر Git راه‌اندازی نکرده‌اید
git init
git add .
git commit -m "Ready for deployment"

# در GitHub یک repository جدید بسازید (مثلاً ecommerce-backend)
# سپس لینک کنید:
git remote add origin https://github.com/YOUR_USERNAME/ecommerce-backend.git
git branch -M main
git push -u origin main
```

---

## 🌍 گام 1: ثبت‌نام در Render.com

**چرا Render؟**
- ✅ در ایران کار می‌کند (بدون نیاز به VPN برای استفاده)
- ✅ رایگان (بدون نیاز به کارت اعتباری)
- ✅ دیتابیس PostgreSQL رایگان
- ✅ SSL رایگان (HTTPS)
- ✅ آسان برای مبتدی‌ها

### مراحل:

1. **بروید به**: https://render.com
2. **Sign up with GitHub** را بزنید
3. GitHub شما را Authorize کند
4. وارد Dashboard شوید

---

## 🗄️ گام 2: ساخت دیتابیس PostgreSQL

### 2.1 ایجاد دیتابیس

1. در Dashboard رندر، کلیک کنید: **New +** → **PostgreSQL**
2. تنظیمات:
   - **Name**: `ecommerce-postgres`
   - **Database**: `ecommerce_iran`
   - **Region**: **Frankfurt** (نزدیک‌ترین به ایران)
   - **Plan**: **Free**
3. کلیک کنید: **Create Database**
4. منتظر بمانید 2-3 دقیقه تا دیتابیس آماده شود

### 2.2 آماده‌سازی دیتابیس

1. در صفحه دیتابیس، پیدا کنید: **Connect** → **External Connection**
2. دستور PSQL را کپی کنید (شبیه این):
   ```
   PGPASSWORD=xxxx psql -h xxxx-postgres.render.com -U ecommerce_postgres ecommerce_iran
   ```
3. در Terminal خود این دستور را اجرا کنید
4. بعد از اتصال، این دستورات را اجرا کنید:
   ```sql
   \i database/schema.sql
   \i database/seed-provinces-cities.sql
   \q
   ```

**تبریک! دیتابیس شما آماده است ✅**

---

## 🚀 گام 3: دیپلوی کردن بکند

### 3.1 ایجاد Web Service

1. در Dashboard رندر: **New +** → **Web Service**
2. **Connect Repository** → انتخاب کنید repository خود را
3. تنظیمات:
   - **Name**: `ecommerce-backend-iran` (یا هر اسمی که می‌خواهید)
   - **Region**: **Frankfurt**
   - **Branch**: `main`
   - **Runtime**: Node (خودش تشخیص می‌دهد)
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: **Free**

### 3.2 تنظیم Environment Variables (مهم!)

در بخش **Environment Variables**، این متغیرها را اضافه کنید:

#### دیتابیس:
```
DATABASE_URL = [کپی کنید از بخش "Internal Database URL" در صفحه دیتابیس]
```

برای پیدا کردن DATABASE_URL:
1. بروید به صفحه دیتابیس PostgreSQL
2. پیدا کنید: **Internal Database URL**
3. کپی کنید (شبیه به: `postgresql://user:pass@hostname:5432/dbname`)
4. در Web Service پیست کنید

#### تنظیمات دیگر:
```
NODE_ENV = production
PORT = 10000

# JWT Secrets (رشته‌های تصادفی طولانی بسازید)
JWT_SECRET = your_very_long_random_secret_string_here_123456789
JWT_REFRESH_SECRET = another_different_random_string_987654321
JWT_EXPIRES_IN = 1h
JWT_REFRESH_EXPIRES_IN = 7d

# CORS (آدرس React app خود را بعداً اضافه کنید)
ALLOWED_ORIGINS = http://localhost:5173,http://localhost:3000
```

**نکته مهم**: برای JWT_SECRET و JWT_REFRESH_SECRET باید رشته‌های تصادفی و طولانی بسازید. می‌توانید از این سایت استفاده کنید:
- https://randomkeygen.com

### 3.3 دیپلوی کردن

1. کلیک کنید: **Create Web Service**
2. Render شروع به ساخت و دیپلوی می‌کند
3. لاگ‌ها را ببینید (5-10 دقیقه طول می‌کشد)
4. منتظر بمانید تا ببینید: `Live ✓`

### 3.4 تست API

URL شما چیزی شبیه این است:
```
https://ecommerce-backend-iran.onrender.com
```

تست کنید:
```bash
# در مرورگر یا Terminal
curl https://YOUR-APP-NAME.onrender.com/health
```

باید ببینید:
```json
{
  "status": "healthy",
  "timestamp": "...",
  "uptime": 123
}
```

**تبریک! بکند شما زنده است! 🎉**

---

## ⚛️ گام 4: اتصال از React

### 4.1 ساخت فایل API Config

در پروژه React خود، فایل `src/config/api.js` بسازید:

```javascript
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export const api = {
  baseURL: API_BASE_URL,
  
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
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    const response = await fetch(url, config);
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || 'خطا در درخواست');
    }
    
    return data;
  },
  
  get: (endpoint) => api.request(endpoint, { method: 'GET' }),
  post: (endpoint, body) => api.request(endpoint, { 
    method: 'POST', 
    body: JSON.stringify(body) 
  }),
  put: (endpoint, body) => api.request(endpoint, { 
    method: 'PUT', 
    body: JSON.stringify(body) 
  }),
  delete: (endpoint) => api.request(endpoint, { method: 'DELETE' }),
};
```

### 4.2 ساخت `.env.local` در React

```env
VITE_API_URL=https://YOUR-APP-NAME.onrender.com
```

### 4.3 استفاده در کامپوننت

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
        setProducts(data.products || data);
      } catch (error) {
        console.error('خطا:', error);
      } finally {
        setLoading(false);
      }
    }
    
    loadProducts();
  }, []);
  
  if (loading) return <div>در حال بارگذاری...</div>;
  
  return (
    <div>
      {products.map(product => (
        <div key={product.id}>
          <h3>{product.name}</h3>
          <p>{product.price} تومان</p>
        </div>
      ))}
    </div>
  );
}
```

### 4.4 اضافه کردن React URL به CORS

**مهم**: بعد از دیپلوی کردن React app، باید URL آن را به بکند اضافه کنید.

1. بروید به Render Dashboard
2. انتخاب کنید Web Service بکند
3. بروید به **Environment**
4. ویرایش کنید `ALLOWED_ORIGINS`:
   ```
   ALLOWED_ORIGINS=http://localhost:5173,https://your-react-app.vercel.app
   ```
5. کلیک کنید **Save Changes**
6. Render خودکار دوباره دیپلوی می‌کند

---

## 📱 گام 5: دیپلوی React App

### گزینه 1: Vercel (توصیه می‌شود)

1. بروید به: https://vercel.com
2. Sign up with GitHub
3. **New Project**
4. انتخاب کنید React repository
5. اضافه کنید Environment Variable:
   - Key: `VITE_API_URL`
   - Value: `https://your-backend.onrender.com`
6. کلیک کنید **Deploy**
7. منتظر بمانید 2-3 دقیقه
8. آدرس شما: `https://your-app.vercel.app`

### گزینه 2: Netlify

1. بروید به: https://netlify.com
2. Drag and drop پوشه `dist` (بعد از `npm run build`)
3. یا connect کنید به GitHub

---

## 🐛 رفع مشکلات متداول

### مشکل 1: CORS Error

```
Access to fetch has been blocked by CORS policy
```

**حل**:
1. URL React app را به `ALLOWED_ORIGINS` اضافه کنید
2. مطمئن شوید CORS middleware فعال است
3. دوباره دیپلوی کنید backend

### مشکل 2: App خیلی کند است (اولین بار)

**توضیح**: در Free Tier رندر، بعد از 15 دقیقه بی‌فعالیت، app "می‌خوابد". اولین request باید آن را "بیدار" کند (30-60 ثانیه طول می‌کشد).

**حل**:
- صبر کنید 1 دقیقه در اولین بار
- یا از سرویس cron-job.org استفاده کنید که هر 14 دقیقه یک‌بار `/health` را ping کند

### مشکل 3: Database Connection Failed

**حل**:
1. چک کنید `DATABASE_URL` درست است
2. مطمئن شوید SSL در `database/pool.js` فعال است برای production
3. لاگ‌ها را بررسی کنید در Render Dashboard

### مشکل 4: 502 Bad Gateway

**معنی**: App در حال راه‌اندازی است یا crash کرده

**حل**:
1. منتظر بمانید 1-2 دقیقه
2. لاگ‌ها را بررسی کنید
3. چک کنید Environment Variables

---

## 📊 چک‌لیست نهایی

- [ ] Backend deployed on Render
- [ ] Database created and schema loaded
- [ ] Environment variables set correctly
- [ ] Health endpoint working
- [ ] React app deployed
- [ ] React app URL added to CORS
- [ ] API calls working from React
- [ ] Login/Register working
- [ ] Products loading correctly

---

## 🎓 چیزهایی که یاد گرفتید

1. ✅ چطور backend را deploy کنیم
2. ✅ چطور database را setup کنیم
3. ✅ چطور environment variables کار می‌کنند
4. ✅ چطور CORS را configure کنیم
5. ✅ چطور React را به backend وصل کنیم
6. ✅ چطور authentication handle کنیم
7. ✅ چطور مشکلات را debug کنیم

---

## 🚀 مراحل بعدی

1. **یاد بگیرید Docker** (برای deployment پیشرفته‌تر)
2. **CI/CD راه‌اندازی کنید** (دیپلوی خودکار با git push)
3. **Monitoring اضافه کنید** (Sentry برای error tracking)
4. **Caching پیاده کنید** (Redis برای performance)
5. **Testing بنویسید** (Jest + Supertest)
6. **سیستم پرداخت اضافه کنید** (زرین‌پال، پی‌پینگ، و...)

---

## 💡 نکات مهم برای ایران

### سرویس‌هایی که کار می‌کنند:
✅ Render.com  
✅ Railway.app  
✅ Fly.io  
✅ Vercel (برای frontend)  
✅ Netlify (برای frontend)  
✅ GitHub  
✅ Supabase  

### سرویس‌هایی که ممکن است مسدود باشند:
❌ AWS (گاهی فیلتر است)  
❌ Google Cloud (اغلب فیلتر است)  
❌ Heroku (محدودیت دارد)  

### درباره VPN:
- برای ثبت‌نام اولیه ممکن است لازم باشد
- بعد از deployment، API شما بدون VPN accessible است
- Region Frankfurt را انتخاب کنید (نزدیک‌ترین به ایران)

---

## 📞 کمک بیشتر

اگر مشکلی داشتید:

1. **لاگ‌ها را چک کنید** (مهم‌ترین!)
2. **Environment variables را بررسی کنید**
3. **Health endpoint را تست کنید**
4. **CORS settings را چک کنید**
5. **گوگل کنید error message را**

---

**موفق باشید! 🎉**

اگر سوالی داشتید، در community‌های ایرانی بپرسید:
- تلگرام: کانال‌های برنامه‌نویسی ایران
- ویرگول: مقالات آموزشی فارسی
- GitHub Issues: برای مشکلات تکنیکی


