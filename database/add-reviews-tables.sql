-- ============================================
-- PRODUCT REVIEWS & RATINGS TABLES
-- ============================================

-- Product reviews table
CREATE TABLE IF NOT EXISTS product_reviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    title VARCHAR(200),
    comment TEXT NOT NULL,
    is_verified_purchase BOOLEAN DEFAULT false,
    helpful_count INTEGER DEFAULT 0,
    not_helpful_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    -- Ensure user can only review a product once
    UNIQUE(product_id, user_id)
);

-- Review helpful votes (برای رأی مفید بودن نظر)
CREATE TABLE IF NOT EXISTS review_helpful_votes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    review_id UUID REFERENCES product_reviews(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    is_helpful BOOLEAN NOT NULL, -- true = helpful, false = not helpful
    created_at TIMESTAMP DEFAULT NOW(),
    
    -- User can vote once per review
    UNIQUE(review_id, user_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_product_reviews_product ON product_reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_product_reviews_user ON product_reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_product_reviews_rating ON product_reviews(rating);
CREATE INDEX IF NOT EXISTS idx_product_reviews_verified ON product_reviews(is_verified_purchase);
CREATE INDEX IF NOT EXISTS idx_review_helpful_votes_review ON review_helpful_votes(review_id);
CREATE INDEX IF NOT EXISTS idx_review_helpful_votes_user ON review_helpful_votes(user_id);

-- Comments on tables
COMMENT ON TABLE product_reviews IS 'نظرات و امتیازات کاربران برای محصولات';
COMMENT ON TABLE review_helpful_votes IS 'رأی‌های مفید/غیرمفید برای نظرات';
COMMENT ON COLUMN product_reviews.is_verified_purchase IS 'آیا کاربر این محصول را خریداری کرده است؟';
COMMENT ON COLUMN product_reviews.helpful_count IS 'تعداد رأی‌های «مفید بود»';
COMMENT ON COLUMN product_reviews.not_helpful_count IS 'تعداد رأی‌های «مفید نبود»';

