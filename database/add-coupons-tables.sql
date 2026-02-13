-- ============================================
-- DISCOUNT COUPONS TABLES
-- ============================================

-- Coupons table (کوپن تخفیف)
CREATE TABLE IF NOT EXISTS coupons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    discount_type VARCHAR(20) NOT NULL, -- 'percentage' or 'fixed'
    discount_value DECIMAL(10, 2) NOT NULL CHECK (discount_value > 0),
    max_discount_amount DECIMAL(10, 2), -- Maximum discount for percentage type
    min_order_amount DECIMAL(10, 2) DEFAULT 0, -- Minimum order value required
    max_uses INTEGER, -- Maximum total uses (null = unlimited)
    max_uses_per_user INTEGER DEFAULT 1, -- Maximum uses per user
    usage_count INTEGER DEFAULT 0, -- Current usage count
    valid_from TIMESTAMP DEFAULT NOW(),
    valid_until TIMESTAMP,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Coupon usage history (تاریخچه استفاده از کوپن)
CREATE TABLE IF NOT EXISTS coupon_usages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    coupon_id UUID REFERENCES coupons(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
    discount_amount DECIMAL(10, 2) NOT NULL,
    used_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_coupons_code ON coupons(code);
CREATE INDEX IF NOT EXISTS idx_coupons_active ON coupons(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_coupons_valid ON coupons(valid_from, valid_until);
CREATE INDEX IF NOT EXISTS idx_coupon_usages_coupon ON coupon_usages(coupon_id);
CREATE INDEX IF NOT EXISTS idx_coupon_usages_user ON coupon_usages(user_id);
CREATE INDEX IF NOT EXISTS idx_coupon_usages_order ON coupon_usages(order_id);

-- Comments
COMMENT ON TABLE coupons IS 'کوپن‌های تخفیف';
COMMENT ON TABLE coupon_usages IS 'تاریخچه استفاده از کوپن‌های تخفیف';
COMMENT ON COLUMN coupons.discount_type IS 'نوع تخفیف: percentage (درصدی) یا fixed (مبلغ ثابت)';
COMMENT ON COLUMN coupons.max_discount_amount IS 'حداکثر مبلغ تخفیف برای کوپن‌های درصدی';
COMMENT ON COLUMN coupons.min_order_amount IS 'حداقل مبلغ سفارش برای استفاده از کوپن';

