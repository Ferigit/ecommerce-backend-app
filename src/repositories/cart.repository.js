import dbPool from '../../database/pool.js';

class CartRepository {
  // ==================== CART MANAGEMENT ====================
  
  // Get or create cart for user
  async getOrCreateCart(userId, sessionId = null) {
    try {
      let cart;
      
      // Try to find existing cart
      if (userId) {
        const result = await dbPool.query(
          'SELECT * FROM shopping_carts WHERE user_id = $1',
          [userId]
        );
        cart = result.rows[0];
      } else if (sessionId) {
        const result = await dbPool.query(
          'SELECT * FROM shopping_carts WHERE session_id = $1',
          [sessionId]
        );
        cart = result.rows[0];
      }
      
      // Create new cart if doesn't exist
      if (!cart) {
        const insertResult = await dbPool.query(
          `INSERT INTO shopping_carts (user_id, session_id, created_at, updated_at)
           VALUES ($1, $2, NOW(), NOW())
           RETURNING *`,
          [userId || null, sessionId || null]
        );
        cart = insertResult.rows[0];
      }
      
      return cart;
    } catch (error) {
      console.error('Error in getOrCreateCart:', error);
      throw error;
    }
  }
  
  // Get cart with items
  async getCartWithItems(cartId) {
    try {
      const result = await dbPool.query(
        `SELECT 
          ci.*,
          p.id as product_id,
          p.name as product_name,
          p.description as product_description,
          p.price as current_price,
          p.quantity as available_quantity,
          p.category,
          p.has_iranian_product,
          p.guarantee_months,
          p.rating,
          (ci.quantity * ci.price_at_add) as item_total
         FROM cart_items ci
         JOIN products p ON ci.product_id = p.id
         WHERE ci.cart_id = $1
         ORDER BY ci.created_at DESC`,
        [cartId]
      );
      
      return result.rows;
    } catch (error) {
      console.error('Error in getCartWithItems:', error);
      throw error;
    }
  }
  
  // Add item to cart
  async addItem(cartId, productId, quantity, priceAtAdd) {
    try {
      // Check if item already exists
      const existingItem = await dbPool.query(
        'SELECT * FROM cart_items WHERE cart_id = $1 AND product_id = $2',
        [cartId, productId]
      );
      
      if (existingItem.rows.length > 0) {
        // Update existing item quantity
        const result = await dbPool.query(
          `UPDATE cart_items 
           SET quantity = quantity + $1, updated_at = NOW()
           WHERE cart_id = $2 AND product_id = $3
           RETURNING *`,
          [quantity, cartId, productId]
        );
        return result.rows[0];
      } else {
        // Insert new item
        const result = await dbPool.query(
          `INSERT INTO cart_items (cart_id, product_id, quantity, price_at_add, created_at, updated_at)
           VALUES ($1, $2, $3, $4, NOW(), NOW())
           RETURNING *`,
          [cartId, productId, quantity, priceAtAdd]
        );
        return result.rows[0];
      }
    } catch (error) {
      console.error('Error in addItem:', error);
      throw error;
    }
  }
  
  // Update cart item quantity
  async updateItemQuantity(cartId, productId, quantity) {
    try {
      if (quantity <= 0) {
        // Remove item if quantity is 0 or less
        return await this.removeItem(cartId, productId);
      }
      
      const result = await dbPool.query(
        `UPDATE cart_items 
         SET quantity = $1, updated_at = NOW()
         WHERE cart_id = $2 AND product_id = $3
         RETURNING *`,
        [quantity, cartId, productId]
      );
      
      return result.rows[0];
    } catch (error) {
      console.error('Error in updateItemQuantity:', error);
      throw error;
    }
  }
  
  // Remove item from cart
  async removeItem(cartId, productId) {
    try {
      const result = await dbPool.query(
        'DELETE FROM cart_items WHERE cart_id = $1 AND product_id = $2 RETURNING *',
        [cartId, productId]
      );
      
      return result.rows[0];
    } catch (error) {
      console.error('Error in removeItem:', error);
      throw error;
    }
  }
  
  // Clear cart (remove all items)
  async clearCart(cartId) {
    try {
      await dbPool.query(
        'DELETE FROM cart_items WHERE cart_id = $1',
        [cartId]
      );
      
      return { success: true };
    } catch (error) {
      console.error('Error in clearCart:', error);
      throw error;
    }
  }
  
  // Get cart summary
  async getCartSummary(cartId) {
    try {
      const result = await dbPool.query(
        `SELECT 
          COUNT(*) as item_count,
          SUM(quantity) as total_items,
          SUM(quantity * price_at_add) as subtotal
         FROM cart_items
         WHERE cart_id = $1`,
        [cartId]
      );
      
      return result.rows[0];
    } catch (error) {
      console.error('Error in getCartSummary:', error);
      throw error;
    }
  }
  
  // Merge guest cart with user cart
  async mergeGuestCart(guestCartId, userCartId) {
    try {
      // Get all items from guest cart
      const guestItems = await dbPool.query(
        'SELECT * FROM cart_items WHERE cart_id = $1',
        [guestCartId]
      );
      
      // Transfer each item to user cart
      for (const item of guestItems.rows) {
        await this.addItem(
          userCartId,
          item.product_id,
          item.quantity,
          item.price_at_add
        );
      }
      
      // Delete guest cart
      await dbPool.query(
        'DELETE FROM shopping_carts WHERE id = $1',
        [guestCartId]
      );
      
      return { success: true };
    } catch (error) {
      console.error('Error in mergeGuestCart:', error);
      throw error;
    }
  }
  
  // Check product availability for cart
  async checkCartAvailability(cartId) {
    try {
      const result = await dbPool.query(
        `SELECT 
          ci.product_id,
          ci.quantity as requested_quantity,
          p.quantity as available_quantity,
          p.name as product_name,
          (ci.quantity > p.quantity) as insufficient_stock
         FROM cart_items ci
         JOIN products p ON ci.product_id = p.id
         WHERE ci.cart_id = $1`,
        [cartId]
      );
      
      const unavailableItems = result.rows.filter(item => item.insufficient_stock);
      
      return {
        allAvailable: unavailableItems.length === 0,
        unavailableItems: unavailableItems.map(item => ({
          productId: item.product_id,
          productName: item.product_name,
          requestedQuantity: item.requested_quantity,
          availableQuantity: item.available_quantity
        }))
      };
    } catch (error) {
      console.error('Error in checkCartAvailability:', error);
      throw error;
    }
  }
  
  // Update cart timestamp
  async updateCartTimestamp(cartId) {
    try {
      await dbPool.query(
        'UPDATE shopping_carts SET updated_at = NOW() WHERE id = $1',
        [cartId]
      );
    } catch (error) {
      console.error('Error in updateCartTimestamp:', error);
      throw error;
    }
  }
}

export default CartRepository;

