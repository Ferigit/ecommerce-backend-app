# 🎉 New Features Setup Guide

This guide will help you set up and use all the new features added to your ecommerce backend.

## 📋 Table of Contents
1. [Database Setup](#database-setup)
2. [Reviews & Ratings](#reviews--ratings)
3. [Wishlist](#wishlist)
4. [Provinces & Cities](#provinces--cities)
5. [Product Categories](#product-categories)
6. [Discount Coupons](#discount-coupons)
7. [Testing Examples](#testing-examples)

---

## Database Setup

### Step 1: Run the New Table Migrations

Execute these SQL files in order to add the new tables:

```bash
# 1. Add Reviews Tables
psql -d ecommerce_iran -f database/add-reviews-tables.sql

# 2. Add Wishlist Tables
psql -d ecommerce_iran -f database/add-wishlist-tables.sql

# 3. Add Coupon Tables
psql -d ecommerce_iran -f database/add-coupons-tables.sql

# 4. Seed Provinces & Cities (Optional but recommended)
psql -d ecommerce_iran -f database/seed-provinces-cities.sql
```

### Step 2: Verify Tables Were Created

```bash
psql -d ecommerce_iran -c "\dt"
```

You should see these new tables:
- `product_reviews`
- `review_helpful_votes`
- `wishlists`
- `wishlist_items`
- `coupons`
- `coupon_usages`
- `provinces`
- `cities`

---

## Reviews & Ratings

### Features
- ✅ Users can review products they've purchased
- ✅ Star ratings (1-5)
- ✅ Verified purchase badges
- ✅ Helpful/Not helpful voting
- ✅ Review statistics per product
- ✅ Rating distribution display

### API Endpoints

#### Get Product Reviews
```bash
curl http://localhost:3000/api/products/{productId}/reviews?page=1&limit=10
```

Response includes:
- List of reviews
- Average rating
- Rating distribution (5-star, 4-star, etc.)
- Verified purchase count

#### Create Review (Authenticated)
```bash
curl -X POST http://localhost:3000/api/reviews \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "productId": "uuid-here",
    "rating": 5,
    "title": "عالی بود!",
    "comment": "محصول خیلی خوبی است و توصیه می‌کنم"
  }'
```

#### Mark Review as Helpful
```bash
curl -X POST http://localhost:3000/api/reviews/{reviewId}/helpful \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"helpful": true}'
```

### Business Rules
- Users can only review products once
- Users cannot vote on their own reviews
- Reviews from verified purchases are marked with a badge
- Product ratings are automatically recalculated when reviews are added/updated/deleted

---

## Wishlist

### Features
- ✅ Multiple wishlists per user
- ✅ Default wishlist auto-created
- ✅ Add products with optional notes
- ✅ Move items between wishlists
- ✅ Wishlist value calculation

### API Endpoints

#### Get Default Wishlist
```bash
curl http://localhost:3000/api/wishlist \
  -H "Authorization: Bearer YOUR_TOKEN"
```

#### Get All Wishlists
```bash
curl http://localhost:3000/api/wishlists \
  -H "Authorization: Bearer YOUR_TOKEN"
```

#### Add to Wishlist
```bash
curl -X POST http://localhost:3000/api/wishlist/items \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "productId": "uuid-here",
    "notes": "برای خرید در عید"
  }'
```

#### Create Named Wishlist
```bash
curl -X POST http://localhost:3000/api/wishlists \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "لیست تولد"}'
```

#### Remove from Wishlist
```bash
curl -X DELETE http://localhost:3000/api/wishlists/{wishlistId}/items/{productId} \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## Provinces & Cities

### Features
- ✅ Complete list of Iranian provinces
- ✅ Cities for each province
- ✅ City search functionality
- ✅ Persian and English names

### API Endpoints

#### Get All Provinces
```bash
curl http://localhost:3000/api/provinces
```

#### Get Province with Cities
```bash
curl http://localhost:3000/api/provinces/{provinceId}
```

#### Get Cities by Province
```bash
curl http://localhost:3000/api/cities?provinceId=1
```

#### Search Cities
```bash
curl http://localhost:3000/api/cities/search?q=تهران
```

### Usage in Frontend
Use these endpoints to populate address forms:

```javascript
// 1. Load provinces dropdown
fetch('/api/provinces')
  .then(res => res.json())
  .then(data => {
    // Populate province dropdown
    const provinces = data.provinces;
  });

// 2. When user selects province, load cities
fetch(`/api/cities?provinceId=${selectedProvinceId}`)
  .then(res => res.json())
  .then(data => {
    // Populate city dropdown
    const cities = data.cities;
  });
```

---

## Product Categories

### Features
- ✅ Get all unique product categories
- ✅ Product count per category
- ✅ Auto-generated from products

### API Endpoint

#### Get All Categories
```bash
curl http://localhost:3000/api/products/categories
```

Response:
```json
{
  "categories": [
    {
      "name": "لوازم خانگی",
      "productCount": 15
    },
    {
      "name": "الکترونیک",
      "productCount": 23
    }
  ]
}
```

---

## Discount Coupons

### Features
- ✅ Percentage or fixed amount discounts
- ✅ Minimum order requirements
- ✅ Maximum discount limits
- ✅ Usage limits (total and per user)
- ✅ Validity dates
- ✅ Usage tracking

### API Endpoints

#### Validate Coupon (Public)
```bash
curl -X POST http://localhost:3000/api/coupons/validate \
  -H "Content-Type: application/json" \
  -d '{
    "code": "WELCOME10",
    "orderAmount": 1000000
  }'
```

Response:
```json
{
  "valid": true,
  "code": "WELCOME10",
  "discountType": "percentage",
  "discountValue": 10,
  "discountAmount": 100000,
  "finalAmount": 900000
}
```

#### Admin: Create Coupon
```bash
curl -X POST http://localhost:3000/api/admin/coupons \
  -H "Authorization: Bearer ADMIN_TOKEN" \
  -H "Content-Type": "application/json" \
  -d '{
    "code": "WELCOME10",
    "description": "10% discount for new users",
    "discountType": "percentage",
    "discountValue": 10,
    "maxDiscountAmount": 200000,
    "minOrderAmount": 500000,
    "maxUses": 100,
    "maxUsesPerUser": 1,
    "validFrom": "2026-02-01T00:00:00Z",
    "validUntil": "2026-03-01T23:59:59Z",
    "isActive": true
  }'
```

#### Admin: Get All Coupons
```bash
curl http://localhost:3000/api/admin/coupons?page=1&limit=20&isActive=true \
  -H "Authorization: Bearer ADMIN_TOKEN"
```

#### Admin: Get Coupon Statistics
```bash
curl http://localhost:3000/api/admin/coupons/{couponId} \
  -H "Authorization: Bearer ADMIN_TOKEN"
```

### Coupon Types

**Percentage Discount:**
```json
{
  "code": "SAVE20",
  "discountType": "percentage",
  "discountValue": 20,
  "maxDiscountAmount": 300000
}
```

**Fixed Amount Discount:**
```json
{
  "code": "50K-OFF",
  "discountType": "fixed",
  "discountValue": 50000
}
```

### Using Coupons in Orders

When creating an order, validate the coupon first:
1. User enters coupon code
2. Frontend calls `/api/coupons/validate` with code and order amount
3. If valid, show discount amount
4. Include coupon code in order creation
5. Backend will apply discount and record usage

---

## Testing Examples

### Complete User Flow

#### 1. Register User
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "09123456789",
    "fullName": "علی احمدی",
    "password": "SecurePass123!",
    "confirmPassword": "SecurePass123!"
  }'
```

#### 2. Browse Products by Category
```bash
curl "http://localhost:3000/api/products?category=لوازم+خانگی&page=1&limit=10"
```

#### 3. View Product with Reviews
```bash
curl http://localhost:3000/api/products/{productId}
curl http://localhost:3000/api/products/{productId}/reviews
```

#### 4. Add to Wishlist
```bash
curl -X POST http://localhost:3000/api/wishlist/items \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "productId": "uuid-here",
    "notes": "برای خرید ماه آینده"
  }'
```

#### 5. Add to Cart
```bash
curl -X POST http://localhost:3000/api/cart/items \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"productId": "uuid-here", "quantity": 2}'
```

#### 6. Validate Coupon
```bash
curl -X POST http://localhost:3000/api/coupons/validate \
  -H "Content-Type: application/json" \
  -d '{"code": "WELCOME10", "orderAmount": 2000000}'
```

#### 7. Create Order
```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "shippingAddress": {
      "recipientName": "علی احمدی",
      "phone": "09123456789",
      "province": "تهران",
      "city": "تهران",
      "address": "خیابان ولیعصر، پلاک ۱۲۳",
      "postalCode": "1234567890"
    },
    "paymentMethod": "online",
    "couponCode": "WELCOME10",
    "useCart": true
  }'
```

#### 8. After Delivery, Leave Review
```bash
curl -X POST http://localhost:3000/api/reviews \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "productId": "uuid-here",
    "rating": 5,
    "title": "عالی!",
    "comment": "محصول خیلی خوبی بود، توصیه می‌کنم"
  }'
```

---

## Frontend Integration Tips

### 1. Product Page
```jsx
// Show product with reviews
<ProductDetails product={product} />
<ReviewStats stats={reviewStats} />
<ReviewList reviews={reviews} />
<AddToWishlistButton productId={product.id} />
```

### 2. Wishlist Page
```jsx
// Show user's wishlists
<WishlistList wishlists={wishlists} />
<WishlistItems items={wishlistItems} />
```

### 3. Checkout Page
```jsx
// Coupon input
<CouponInput 
  onValidate={(code, amount) => validateCoupon(code, amount)}
  onApply={(discount) => applyDiscount(discount)}
/>
```

### 4. Address Form
```jsx
// Province and city selectors
<ProvinceSelect 
  provinces={provinces}
  onChange={(id) => loadCities(id)}
/>
<CitySelect 
  cities={cities}
  disabled={!selectedProvince}
/>
```

---

## Performance Considerations

### Indexes Created
All new features include proper database indexes:
- Review lookups by product, user, rating
- Wishlist queries
- Coupon code lookups
- Province/city searches

### Caching Recommendations
Consider caching these endpoints:
- `/api/products/categories` (rarely changes)
- `/api/provinces` (static data)
- Product reviews (cache with short TTL)

---

## Security Notes

### Reviews
- Users can only review once per product
- Users cannot vote on their own reviews
- Admin can delete any review

### Wishlists
- Users can only access their own wishlists
- Wishlist items are private

### Coupons
- Validated server-side
- Usage tracked to prevent abuse
- Per-user limits enforced

---

## Next Steps

### Recommended Enhancements
1. **Payment Gateway**: Integrate Zarinpal/IDPay
2. **Product Images**: Add image upload functionality
3. **Email Notifications**: Send order confirmations
4. **Search**: Add Elasticsearch for better search
5. **Analytics**: Add Google Analytics or custom analytics

### Optional Features
- Product variations (size, color)
- Bundle discounts
- Loyalty points
- Gift cards
- Pre-orders

---

## Support

For questions or issues:
1. Check the main README.md
2. Review code comments
3. Check database schema

---

**Congratulations! Your ecommerce backend now has:**
- ⭐ Product Reviews & Ratings
- ❤️ Wishlist Management
- 📍 Iranian Provinces & Cities
- 🏷️ Product Categories
- 🎟️ Discount Coupons System

Happy Coding! 🚀

