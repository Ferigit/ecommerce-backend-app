import dbPool from '../../database/pool.js';

class WishlistRepository {
  // ==================== WISHLIST MANAGEMENT ====================
  
  // Get or create default wishlist for user
  async getOrCreateWishlist(userId) {
    try {
      // Try to find default wishlist
      let result = await dbPool.query(
        'SELECT * FROM wishlists WHERE user_id = $1 AND is_default = true',
        [userId]
      );
      
      if (result.rows.length === 0) {
        // Create default wishlist
        result = await dbPool.query(
          `INSERT INTO wishlists (user_id, name, is_default, created_at, updated_at)
           VALUES ($1, 'لیست علاقه‌مندی‌ها', true, NOW(), NOW())
           RETURNING *`,
          [userId]
        );
      }
      
      return result.rows[0];
    } catch (error) {
      console.error('Error in getOrCreateWishlist:', error);
      throw error;
    }
  }
  
  // Get all user wishlists
  async getUserWishlists(userId) {
    try {
      const result = await dbPool.query(
        `SELECT w.*, COUNT(wi.id) as item_count
         FROM wishlists w
         LEFT JOIN wishlist_items wi ON w.id = wi.wishlist_id
         WHERE w.user_id = $1
         GROUP BY w.id
         ORDER BY w.is_default DESC, w.created_at DESC`,
        [userId]
      );
      
      return result.rows;
    } catch (error) {
      console.error('Error in getUserWishlists:', error);
      throw error;
    }
  }
  
  // Get wishlist by ID
  async findById(wishlistId) {
    try {
      const result = await dbPool.query(
        'SELECT * FROM wishlists WHERE id = $1',
        [wishlistId]
      );
      
      return result.rows[0] || null;
    } catch (error) {
      console.error('Error in findById:', error);
      throw error;
    }
  }
  
  // Create new wishlist
  async create(userId, name) {
    try {
      const result = await dbPool.query(
        `INSERT INTO wishlists (user_id, name, is_default, created_at, updated_at)
         VALUES ($1, $2, false, NOW(), NOW())
         RETURNING *`,
        [userId, name]
      );
      
      return result.rows[0];
    } catch (error) {
      console.error('Error in create wishlist:', error);
      throw error;
    }
  }
  
  // Update wishlist name
  async update(wishlistId, name) {
    try {
      const result = await dbPool.query(
        `UPDATE wishlists 
         SET name = $1, updated_at = NOW()
         WHERE id = $2
         RETURNING *`,
        [name, wishlistId]
      );
      
      return result.rows[0];
    } catch (error) {
      console.error('Error in update wishlist:', error);
      throw error;
    }
  }
  
  // Delete wishlist
  async delete(wishlistId) {
    try {
      await dbPool.query('DELETE FROM wishlists WHERE id = $1', [wishlistId]);
      return { success: true };
    } catch (error) {
      console.error('Error in delete wishlist:', error);
      throw error;
    }
  }
  
  // ==================== WISHLIST ITEMS ====================
  
  // Get wishlist items with product details
  async getWishlistItems(wishlistId) {
    try {
      const result = await dbPool.query(
        `SELECT 
          wi.*,
          p.id as product_id,
          p.name as product_name,
          p.description as product_description,
          p.price,
          p.quantity as available_quantity,
          p.category,
          p.has_iranian_product,
          p.rating,
          p.review_count
         FROM wishlist_items wi
         JOIN products p ON wi.product_id = p.id
         WHERE wi.wishlist_id = $1
         ORDER BY wi.created_at DESC`,
        [wishlistId]
      );
      
      return result.rows;
    } catch (error) {
      console.error('Error in getWishlistItems:', error);
      throw error;
    }
  }
  
  // Add item to wishlist
  async addItem(wishlistId, productId, notes = null) {
    try {
      const result = await dbPool.query(
        `INSERT INTO wishlist_items (wishlist_id, product_id, notes, created_at)
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT (wishlist_id, product_id) 
         DO UPDATE SET notes = EXCLUDED.notes, created_at = NOW()
         RETURNING *`,
        [wishlistId, productId, notes]
      );
      
      // Update wishlist timestamp
      await dbPool.query(
        'UPDATE wishlists SET updated_at = NOW() WHERE id = $1',
        [wishlistId]
      );
      
      return result.rows[0];
    } catch (error) {
      console.error('Error in addItem:', error);
      throw error;
    }
  }
  
  // Remove item from wishlist
  async removeItem(wishlistId, productId) {
    try {
      const result = await dbPool.query(
        'DELETE FROM wishlist_items WHERE wishlist_id = $1 AND product_id = $2 RETURNING *',
        [wishlistId, productId]
      );
      
      return result.rows[0];
    } catch (error) {
      console.error('Error in removeItem:', error);
      throw error;
    }
  }
  
  // Update item notes
  async updateItemNotes(wishlistId, productId, notes) {
    try {
      const result = await dbPool.query(
        `UPDATE wishlist_items 
         SET notes = $1
         WHERE wishlist_id = $2 AND product_id = $3
         RETURNING *`,
        [notes, wishlistId, productId]
      );
      
      return result.rows[0];
    } catch (error) {
      console.error('Error in updateItemNotes:', error);
      throw error;
    }
  }
  
  // Clear wishlist
  async clearWishlist(wishlistId) {
    try {
      await dbPool.query('DELETE FROM wishlist_items WHERE wishlist_id = $1', [wishlistId]);
      return { success: true };
    } catch (error) {
      console.error('Error in clearWishlist:', error);
      throw error;
    }
  }
  
  // Check if product is in wishlist
  async isProductInWishlist(wishlistId, productId) {
    try {
      const result = await dbPool.query(
        'SELECT id FROM wishlist_items WHERE wishlist_id = $1 AND product_id = $2',
        [wishlistId, productId]
      );
      
      return result.rows.length > 0;
    } catch (error) {
      console.error('Error in isProductInWishlist:', error);
      throw error;
    }
  }
  
  // Move item to another wishlist
  async moveItem(fromWishlistId, toWishlistId, productId) {
    try {
      const result = await dbPool.query(
        `UPDATE wishlist_items 
         SET wishlist_id = $1
         WHERE wishlist_id = $2 AND product_id = $3
         RETURNING *`,
        [toWishlistId, fromWishlistId, productId]
      );
      
      return result.rows[0];
    } catch (error) {
      console.error('Error in moveItem:', error);
      throw error;
    }
  }
  
  // Get wishlist summary
  async getWishlistSummary(wishlistId) {
    try {
      const result = await dbPool.query(
        `SELECT 
          COUNT(*) as item_count,
          SUM(p.price) as total_value
         FROM wishlist_items wi
         JOIN products p ON wi.product_id = p.id
         WHERE wi.wishlist_id = $1`,
        [wishlistId]
      );
      
      return result.rows[0];
    } catch (error) {
      console.error('Error in getWishlistSummary:', error);
      throw error;
    }
  }
}

export default WishlistRepository;

