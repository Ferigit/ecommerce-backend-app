-- ============================================
-- WISHLIST TABLES
-- ============================================

-- User wishlists (علاقه‌مندی‌ها)
CREATE TABLE IF NOT EXISTS wishlists (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) DEFAULT 'لیست علاقه‌مندی‌ها',
    is_default BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Wishlist items
CREATE TABLE IF NOT EXISTS wishlist_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    wishlist_id UUID REFERENCES wishlists(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    notes TEXT, -- یادداشت کاربر درباره محصول
    created_at TIMESTAMP DEFAULT NOW(),
    
    -- Product can only appear once in a wishlist
    UNIQUE(wishlist_id, product_id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_wishlists_user ON wishlists(user_id);
CREATE INDEX IF NOT EXISTS idx_wishlist_items_wishlist ON wishlist_items(wishlist_id);
CREATE INDEX IF NOT EXISTS idx_wishlist_items_product ON wishlist_items(product_id);

-- Comments
COMMENT ON TABLE wishlists IS 'لیست‌های علاقه‌مندی‌های کاربران';
COMMENT ON TABLE wishlist_items IS 'محصولات موجود در لیست‌های علاقه‌مندی';
COMMENT ON COLUMN wishlist_items.notes IS 'یادداشت کاربر درباره این محصول';

