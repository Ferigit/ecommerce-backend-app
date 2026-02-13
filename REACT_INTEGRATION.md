# ⚛️ React.js Integration Guide

This guide shows you how to connect your React app to the deployed backend API.

---

## 🚀 Quick Setup

### Step 1: Create API Configuration

Create `src/config/api.js` in your React project:

```javascript
// API Configuration
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

class APIClient {
  constructor(baseURL) {
    this.baseURL = baseURL;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    
    // Default headers
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };
    
    // Add authentication token if it exists
    const token = localStorage.getItem('access_token');
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    
    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });
      
      // Parse JSON response
      const data = await response.json();
      
      // Handle errors
      if (!response.ok) {
        if (response.status === 401) {
          // Token expired, try to refresh
          const refreshed = await this.refreshToken();
          if (refreshed) {
            // Retry original request with new token
            return this.request(endpoint, options);
          } else {
            // Redirect to login
            localStorage.removeItem('access_token');
            localStorage.removeItem('refresh_token');
            window.location.href = '/login';
            throw new Error('Session expired. Please login again.');
          }
        }
        
        throw new Error(data.message || data.error || 'Request failed');
      }
      
      return data;
    } catch (error) {
      console.error('API Request Error:', error);
      throw error;
    }
  }
  
  // Refresh access token
  async refreshToken() {
    const refreshToken = localStorage.getItem('refresh_token');
    if (!refreshToken) return false;
    
    try {
      const response = await fetch(`${this.baseURL}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      
      if (response.ok) {
        const data = await response.json();
        localStorage.setItem('access_token', data.accessToken);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Token refresh failed:', error);
      return false;
    }
  }
  
  // Convenience methods
  get(endpoint) {
    return this.request(endpoint, { method: 'GET' });
  }
  
  post(endpoint, body) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }
  
  put(endpoint, body) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  }
  
  delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  }
}

// Create and export API client instance
export const api = new APIClient(API_BASE_URL);
export default api;
```

### Step 2: Create `.env` File in React Project

Create `.env.local` in your React project root:

```env
# Development (local backend)
VITE_API_URL=http://localhost:3000

# Production (deployed backend)
# VITE_API_URL=https://your-app.onrender.com
```

**Important:** After deployment, uncomment the production URL and update it with your actual URL.

---

## 📦 API Service Examples

### Authentication Service

Create `src/services/auth.service.js`:

```javascript
import api from '../config/api';

export const authService = {
  // Register new user
  async register(userData) {
    const data = await api.post('/api/auth/register', userData);
    if (data.accessToken) {
      localStorage.setItem('access_token', data.accessToken);
      localStorage.setItem('refresh_token', data.refreshToken);
      localStorage.setItem('user', JSON.stringify(data.user));
    }
    return data;
  },
  
  // Login user
  async login(credentials) {
    const data = await api.post('/api/auth/login', credentials);
    if (data.accessToken) {
      localStorage.setItem('access_token', data.accessToken);
      localStorage.setItem('refresh_token', data.refreshToken);
      localStorage.setItem('user', JSON.stringify(data.user));
    }
    return data;
  },
  
  // Logout user
  async logout() {
    try {
      await api.post('/api/auth/logout');
    } finally {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
    }
  },
  
  // Get current user
  getCurrentUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },
  
  // Check if user is authenticated
  isAuthenticated() {
    return !!localStorage.getItem('access_token');
  },
};
```

### Products Service

Create `src/services/product.service.js`:

```javascript
import api from '../config/api';

export const productService = {
  // Get all products
  async getAllProducts(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return api.get(`/api/products?${queryString}`);
  },
  
  // Get single product
  async getProduct(id) {
    return api.get(`/api/products/${id}`);
  },
  
  // Search products
  async searchProducts(query) {
    return api.get(`/api/products/search?q=${encodeURIComponent(query)}`);
  },
  
  // Create product (admin only)
  async createProduct(productData) {
    return api.post('/api/products', productData);
  },
  
  // Update product (admin only)
  async updateProduct(id, productData) {
    return api.put(`/api/products/${id}`, productData);
  },
  
  // Delete product (admin only)
  async deleteProduct(id) {
    return api.delete(`/api/products/${id}`);
  },
};
```

---

## 🎨 React Component Examples

### Login Component

```javascript
import React, { useState } from 'react';
import { authService } from '../services/auth.service';
import { useNavigate } from 'react-router-dom';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    try {
      await authService.login({ email, password });
      navigate('/'); // Redirect to home page
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="login-container">
      <h2>Login</h2>
      
      {error && <div className="error">{error}</div>}
      
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Email:</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        
        <div className="form-group">
          <label>Password:</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        
        <button type="submit" disabled={loading}>
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>
    </div>
  );
}

export default Login;
```

### Products List Component

```javascript
import React, { useState, useEffect } from 'react';
import { productService } from '../services/product.service';

function ProductsList() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    loadProducts();
  }, []);
  
  const loadProducts = async () => {
    try {
      setLoading(true);
      const data = await productService.getAllProducts();
      setProducts(data.products || data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  
  if (loading) {
    return <div className="loading">Loading products...</div>;
  }
  
  if (error) {
    return <div className="error">Error: {error}</div>;
  }
  
  return (
    <div className="products-grid">
      {products.length === 0 ? (
        <p>No products available</p>
      ) : (
        products.map((product) => (
          <div key={product.id} className="product-card">
            <img src={product.image_url} alt={product.name} />
            <h3>{product.name}</h3>
            <p>{product.description}</p>
            <p className="price">{product.price.toLocaleString('fa-IR')} تومان</p>
            <button>Add to Cart</button>
          </div>
        ))
      )}
    </div>
  );
}

export default ProductsList;
```

### Protected Route Component

```javascript
import React from 'react';
import { Navigate } from 'react-router-dom';
import { authService } from '../services/auth.service';

function ProtectedRoute({ children }) {
  const isAuthenticated = authService.isAuthenticated();
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  return children;
}

export default ProtectedRoute;
```

---

## 🎯 Custom Hooks

### useAuth Hook

Create `src/hooks/useAuth.js`:

```javascript
import { useState, useEffect, createContext, useContext } from 'react';
import { authService } from '../services/auth.service';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    // Check if user is logged in on mount
    const currentUser = authService.getCurrentUser();
    setUser(currentUser);
    setLoading(false);
  }, []);
  
  const login = async (credentials) => {
    const data = await authService.login(credentials);
    setUser(data.user);
    return data;
  };
  
  const register = async (userData) => {
    const data = await authService.register(userData);
    setUser(data.user);
    return data;
  };
  
  const logout = async () => {
    await authService.logout();
    setUser(null);
  };
  
  const value = {
    user,
    loading,
    login,
    register,
    logout,
    isAuthenticated: !!user,
  };
  
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
```

### useProducts Hook

Create `src/hooks/useProducts.js`:

```javascript
import { useState, useEffect } from 'react';
import { productService } from '../services/product.service';

export const useProducts = (filters = {}) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    loadProducts();
  }, [JSON.stringify(filters)]);
  
  const loadProducts = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await productService.getAllProducts(filters);
      setProducts(data.products || data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  
  const refreshProducts = () => {
    loadProducts();
  };
  
  return {
    products,
    loading,
    error,
    refreshProducts,
  };
};
```

---

## 🔐 App.jsx Setup

Update your `App.jsx`:

```javascript
import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Products from './pages/Products';
import Profile from './pages/Profile';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/products" element={<Products />} />
          
          {/* Protected routes */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
```

---

## 🐛 Testing Your Integration

### 1. Test Health Check

```javascript
// In browser console
fetch('https://your-app.onrender.com/health')
  .then(res => res.json())
  .then(data => console.log(data));
```

### 2. Test CORS

```javascript
// In your React app console
fetch('https://your-app.onrender.com/api/products')
  .then(res => res.json())
  .then(data => console.log(data))
  .catch(err => console.error(err));
```

If you get CORS errors, ensure:
- Your React app URL is in `ALLOWED_ORIGINS` environment variable
- CORS middleware is active in backend
- Backend has been redeployed after adding your React URL

---

## 📊 Error Handling Best Practices

### Global Error Handler

```javascript
// src/utils/errorHandler.js
export const handleAPIError = (error) => {
  if (error.response) {
    // Server responded with error status
    const { status, data } = error.response;
    
    switch (status) {
      case 400:
        return 'Invalid request. Please check your input.';
      case 401:
        return 'You need to login to access this resource.';
      case 403:
        return 'You do not have permission to perform this action.';
      case 404:
        return 'Resource not found.';
      case 429:
        return 'Too many requests. Please try again later.';
      case 500:
        return 'Server error. Please try again later.';
      default:
        return data?.message || 'An error occurred.';
    }
  } else if (error.request) {
    // Request made but no response
    return 'Network error. Please check your connection.';
  } else {
    // Something else happened
    return error.message || 'An unexpected error occurred.';
  }
};
```

---

## 🚀 Deployment Checklist for React App

- [ ] Update `VITE_API_URL` to your production backend URL
- [ ] Build your React app: `npm run build`
- [ ] Deploy to Vercel/Netlify/Render
- [ ] Add your React app URL to backend `ALLOWED_ORIGINS`
- [ ] Test all API calls in production
- [ ] Check browser console for errors
- [ ] Verify authentication flow works

---

## 🌐 Deploying React App (Quick Guide)

### Option 1: Vercel (Recommended for React)

1. Push your React code to GitHub
2. Go to https://vercel.com
3. Sign up with GitHub
4. Click "New Project"
5. Select your React repository
6. Add environment variable:
   - `VITE_API_URL` = `https://your-backend.onrender.com`
7. Click "Deploy"
8. Your React app will be live at: `https://your-app.vercel.app`

### Option 2: Netlify

1. Go to https://netlify.com
2. Drag and drop your `dist` folder (after running `npm run build`)
3. Or connect to GitHub for automatic deployments

### After Deployment:

1. Copy your React app URL (e.g., `https://your-app.vercel.app`)
2. Add it to your backend's `ALLOWED_ORIGINS` environment variable in Render
3. Redeploy your backend

---

## ✅ Final Testing

Test these scenarios:

1. **Public access**: Browse products without logging in
2. **Registration**: Create a new account
3. **Login**: Login with your account
4. **Protected routes**: Access profile/cart (should work)
5. **Logout**: Logout and try accessing protected routes (should redirect to login)
6. **Token refresh**: Keep app open for >1 hour, ensure auto-refresh works
7. **Error handling**: Test with network offline

---

**Congratulations! Your full-stack e-commerce app is now live! 🎉**


