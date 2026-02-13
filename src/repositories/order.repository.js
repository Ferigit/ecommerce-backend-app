import dbPool from '../../database/pool.js';

class OrderRepository {
  // ==================== ORDER CREATION ====================
  
  // Generate unique order number
  generateOrderNumber() {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `ORD-${timestamp}-${random}`;
  }
  
  // Create new order with transaction
  async create(orderData) {
    const client = await dbPool.getClient();
    
    try {
      await client.query('BEGIN');
      
      // Create order
      const orderResult = await client.query(
        `INSERT INTO orders (
          user_id, order_number, status, subtotal, tax_amount, 
          shipping_amount, discount_amount, total_amount,
          payment_method, payment_gateway, payment_status,
          shipping_method, shipping_address, notes,
          ip_address, user_agent, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, NOW(), NOW())
        RETURNING *`,
        [
          orderData.userId,
          this.generateOrderNumber(),
          orderData.status || 'pending',
          orderData.subtotal,
          orderData.taxAmount || 0,
          orderData.shippingAmount || 0,
          orderData.discountAmount || 0,
          orderData.totalAmount,
          orderData.paymentMethod || null,
          orderData.paymentGateway || null,
          orderData.paymentStatus || 'pending',
          orderData.shippingMethod || null,
          JSON.stringify(orderData.shippingAddress),
          orderData.notes || null,
          orderData.ipAddress || null,
          orderData.userAgent || null
        ]
      );
      
      const order = orderResult.rows[0];
      
      // Create order items
      for (const item of orderData.items) {
        await client.query(
          `INSERT INTO order_items (order_id, product_id, quantity, price, created_at)
           VALUES ($1, $2, $3, $4, NOW())`,
          [order.id, item.productId, item.quantity, item.price]
        );
        
        // Update product quantity
        await client.query(
          `UPDATE products 
           SET quantity = quantity - $1, updated_at = NOW()
           WHERE id = $2`,
          [item.quantity, item.productId]
        );
      }
      
      // Create initial status history
      await client.query(
        `INSERT INTO order_status_history (order_id, status, notes, created_at)
         VALUES ($1, $2, $3, NOW())`,
        [order.id, 'pending', 'سفارش ایجاد شد']
      );
      
      await client.query('COMMIT');
      
      return order;
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Error in create order:', error);
      throw error;
    } finally {
      client.release();
    }
  }
  
  // ==================== ORDER RETRIEVAL ====================
  
  // Find order by ID
  async findById(orderId) {
    try {
      const result = await dbPool.query(
        'SELECT * FROM orders WHERE id = $1',
        [orderId]
      );
      
      return result.rows[0] || null;
    } catch (error) {
      console.error('Error in findById:', error);
      throw error;
    }
  }
  
  // Find order by order number
  async findByOrderNumber(orderNumber) {
    try {
      const result = await dbPool.query(
        'SELECT * FROM orders WHERE order_number = $1',
        [orderNumber]
      );
      
      return result.rows[0] || null;
    } catch (error) {
      console.error('Error in findByOrderNumber:', error);
      throw error;
    }
  }
  
  // Get order with items
  async getOrderWithItems(orderId) {
    try {
      const orderResult = await dbPool.query(
        'SELECT * FROM orders WHERE id = $1',
        [orderId]
      );
      
      if (orderResult.rows.length === 0) {
        return null;
      }
      
      const order = orderResult.rows[0];
      
      // Get order items with product details
      const itemsResult = await dbPool.query(
        `SELECT 
          oi.*,
          p.name as product_name,
          p.description as product_description,
          p.category,
          p.has_iranian_product,
          p.guarantee_months
         FROM order_items oi
         JOIN products p ON oi.product_id = p.id
         WHERE oi.order_id = $1
         ORDER BY oi.created_at`,
        [orderId]
      );
      
      order.items = itemsResult.rows;
      
      return order;
    } catch (error) {
      console.error('Error in getOrderWithItems:', error);
      throw error;
    }
  }
  
  // Get user orders with pagination
  async findByUserId(userId, page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    
    try {
      const ordersResult = await dbPool.query(
        `SELECT * FROM orders 
         WHERE user_id = $1 
         ORDER BY created_at DESC 
         LIMIT $2 OFFSET $3`,
        [userId, limit, offset]
      );
      
      const countResult = await dbPool.query(
        'SELECT COUNT(*) as total FROM orders WHERE user_id = $1',
        [userId]
      );
      
      const total = parseInt(countResult.rows[0].total);
      const totalPages = Math.ceil(total / limit);
      
      return {
        orders: ordersResult.rows,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      };
    } catch (error) {
      console.error('Error in findByUserId:', error);
      throw error;
    }
  }
  
  // Get all orders (admin) with pagination and filters
  async findAll(filters = {}, page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    const conditions = [];
    const params = [];
    let paramIndex = 1;
    
    try {
      // Build WHERE conditions
      if (filters.status) {
        conditions.push(`status = $${paramIndex++}`);
        params.push(filters.status);
      }
      
      if (filters.paymentStatus) {
        conditions.push(`payment_status = $${paramIndex++}`);
        params.push(filters.paymentStatus);
      }
      
      if (filters.fromDate) {
        conditions.push(`created_at >= $${paramIndex++}`);
        params.push(filters.fromDate);
      }
      
      if (filters.toDate) {
        conditions.push(`created_at <= $${paramIndex++}`);
        params.push(filters.toDate);
      }
      
      const whereClause = conditions.length > 0 
        ? `WHERE ${conditions.join(' AND ')}` 
        : '';
      
      // Get orders
      const ordersResult = await dbPool.query(
        `SELECT o.*, u.phone, u.full_name 
         FROM orders o
         LEFT JOIN users u ON o.user_id = u.id
         ${whereClause}
         ORDER BY o.created_at DESC 
         LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
        [...params, limit, offset]
      );
      
      // Get total count
      const countResult = await dbPool.query(
        `SELECT COUNT(*) as total FROM orders ${whereClause}`,
        params
      );
      
      const total = parseInt(countResult.rows[0].total);
      const totalPages = Math.ceil(total / limit);
      
      return {
        orders: ordersResult.rows,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      };
    } catch (error) {
      console.error('Error in findAll:', error);
      throw error;
    }
  }
  
  // ==================== ORDER UPDATES ====================
  
  // Update order status
  async updateStatus(orderId, status, notes = null, userId = null) {
    const client = await dbPool.getClient();
    
    try {
      await client.query('BEGIN');
      
      // Update order status
      const updateFields = ['status = $1', 'updated_at = NOW()'];
      const params = [status, orderId];
      
      // Set timestamp fields based on status
      if (status === 'confirmed') {
        updateFields.push('confirmed_at = NOW()');
      } else if (status === 'shipped') {
        updateFields.push('shipped_at = NOW()');
      } else if (status === 'delivered') {
        updateFields.push('delivered_at = NOW()');
      } else if (status === 'cancelled') {
        updateFields.push('cancelled_at = NOW()');
      }
      
      await client.query(
        `UPDATE orders SET ${updateFields.join(', ')} WHERE id = $${params.length}`,
        params
      );
      
      // Add to status history
      await client.query(
        `INSERT INTO order_status_history (order_id, status, notes, created_by, created_at)
         VALUES ($1, $2, $3, $4, NOW())`,
        [orderId, status, notes, userId]
      );
      
      await client.query('COMMIT');
      
      return { success: true };
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Error in updateStatus:', error);
      throw error;
    } finally {
      client.release();
    }
  }
  
  // Update payment status
  async updatePaymentStatus(orderId, paymentStatus, paymentData = {}) {
    try {
      const result = await dbPool.query(
        `UPDATE orders 
         SET payment_status = $1, 
             payment_gateway = COALESCE($2, payment_gateway),
             updated_at = NOW()
         WHERE id = $3
         RETURNING *`,
        [paymentStatus, paymentData.gateway || null, orderId]
      );
      
      return result.rows[0];
    } catch (error) {
      console.error('Error in updatePaymentStatus:', error);
      throw error;
    }
  }
  
  // Update tracking number
  async updateTrackingNumber(orderId, trackingNumber, shippingMethod = null) {
    try {
      const result = await dbPool.query(
        `UPDATE orders 
         SET tracking_number = $1,
             shipping_method = COALESCE($2, shipping_method),
             updated_at = NOW()
         WHERE id = $3
         RETURNING *`,
        [trackingNumber, shippingMethod, orderId]
      );
      
      return result.rows[0];
    } catch (error) {
      console.error('Error in updateTrackingNumber:', error);
      throw error;
    }
  }
  
  // ==================== ORDER STATUS HISTORY ====================
  
  // Get order status history
  async getStatusHistory(orderId) {
    try {
      const result = await dbPool.query(
        `SELECT 
          osh.*,
          u.full_name as created_by_name
         FROM order_status_history osh
         LEFT JOIN users u ON osh.created_by = u.id
         WHERE osh.order_id = $1
         ORDER BY osh.created_at DESC`,
        [orderId]
      );
      
      return result.rows;
    } catch (error) {
      console.error('Error in getStatusHistory:', error);
      throw error;
    }
  }
  
  // ==================== ORDER STATISTICS ====================
  
  // Get order statistics for user
  async getUserOrderStats(userId) {
    try {
      const result = await dbPool.query(
        `SELECT 
          COUNT(*) as total_orders,
          COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_orders,
          COUNT(CASE WHEN status = 'confirmed' THEN 1 END) as confirmed_orders,
          COUNT(CASE WHEN status = 'shipped' THEN 1 END) as shipped_orders,
          COUNT(CASE WHEN status = 'delivered' THEN 1 END) as delivered_orders,
          COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_orders,
          SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END) as total_spent
         FROM orders
         WHERE user_id = $1`,
        [userId]
      );
      
      return result.rows[0];
    } catch (error) {
      console.error('Error in getUserOrderStats:', error);
      throw error;
    }
  }
  
  // Get order statistics (admin)
  async getOrderStats(fromDate = null, toDate = null) {
    try {
      const conditions = [];
      const params = [];
      
      if (fromDate) {
        conditions.push(`created_at >= $${params.length + 1}`);
        params.push(fromDate);
      }
      
      if (toDate) {
        conditions.push(`created_at <= $${params.length + 1}`);
        params.push(toDate);
      }
      
      const whereClause = conditions.length > 0 
        ? `WHERE ${conditions.join(' AND ')}` 
        : '';
      
      const result = await dbPool.query(
        `SELECT 
          COUNT(*) as total_orders,
          COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_orders,
          COUNT(CASE WHEN status = 'confirmed' THEN 1 END) as confirmed_orders,
          COUNT(CASE WHEN status = 'shipped' THEN 1 END) as shipped_orders,
          COUNT(CASE WHEN status = 'delivered' THEN 1 END) as delivered_orders,
          COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_orders,
          SUM(total_amount) as total_revenue,
          SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END) as paid_revenue,
          AVG(total_amount) as average_order_value
         FROM orders
         ${whereClause}`,
        params
      );
      
      return result.rows[0];
    } catch (error) {
      console.error('Error in getOrderStats:', error);
      throw error;
    }
  }
  
  // Cancel order and restore inventory
  async cancelOrder(orderId, reason = null) {
    const client = await dbPool.getClient();
    
    try {
      await client.query('BEGIN');
      
      // Get order items
      const itemsResult = await client.query(
        'SELECT product_id, quantity FROM order_items WHERE order_id = $1',
        [orderId]
      );
      
      // Restore product quantities
      for (const item of itemsResult.rows) {
        await client.query(
          `UPDATE products 
           SET quantity = quantity + $1, updated_at = NOW()
           WHERE id = $2`,
          [item.quantity, item.product_id]
        );
      }
      
      // Update order status
      await client.query(
        `UPDATE orders 
         SET status = 'cancelled', cancelled_at = NOW(), notes = $1, updated_at = NOW()
         WHERE id = $2`,
        [reason, orderId]
      );
      
      // Add to status history
      await client.query(
        `INSERT INTO order_status_history (order_id, status, notes, created_at)
         VALUES ($1, 'cancelled', $2, NOW())`,
        [orderId, reason || 'سفارش لغو شد']
      );
      
      await client.query('COMMIT');
      
      return { success: true };
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Error in cancelOrder:', error);
      throw error;
    } finally {
      client.release();
    }
  }
}

export default OrderRepository;

