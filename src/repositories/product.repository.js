import dbPool from '../../database/pool.js';

class ProductRepository {
  // Get all products with pagination
  async findAll(page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    
    try {
      // Get products
      const productsResult = await dbPool.query(
        `SELECT * FROM products 
         ORDER BY created_at DESC 
         LIMIT $1 OFFSET $2`,
        [limit, offset]
      );
      
      // Get total count for pagination
      const countResult = await dbPool.query(
        'SELECT COUNT(*) as total FROM products'
      );
      
      const total = parseInt(countResult.rows[0].total);
      const totalPages = Math.ceil(total / limit);
      
      return {
        products: productsResult.rows,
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
  
  // Find product by ID
  async findById(id) {
    try {
      const result = await dbPool.query(
        'SELECT * FROM products WHERE id = $1',
        [id]
      );
      
      if (result.rows.length === 0) {
        return null;
      }
      
      return result.rows[0];
    } catch (error) {
      console.error('Error in findById:', error);
      throw error;
    }
  }
  
  // Find products by category
  // Get all product categories
  async getAllCategories() {
    try {
      const result = await dbPool.query(
        `SELECT 
          category,
          COUNT(*) as product_count
         FROM products
         GROUP BY category
         ORDER BY category`
      );
      
      return result.rows;
    } catch (error) {
      console.error('Error in getAllCategories:', error);
      throw error;
    }
  }
  
  async findByCategory(category, page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    
    try {
      const productsResult = await dbPool.query(
        `SELECT * FROM products 
         WHERE category = $1 
         ORDER BY created_at DESC 
         LIMIT $2 OFFSET $3`,
        [category, limit, offset]
      );
      
      const countResult = await dbPool.query(
        'SELECT COUNT(*) as total FROM products WHERE category = $1',
        [category]
      );
      
      const total = parseInt(countResult.rows[0].total);
      const totalPages = Math.ceil(total / limit);
      
      return {
        products: productsResult.rows,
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
      console.error('Error in findByCategory:', error);
      throw error;
    }
  }
  
  // Create new product
  async create(productData) {
    const {
      name,
      description,
      price,
      quantity,
      category,
      hasIranianProduct = false,
      guaranteeMonths = null
    } = productData;
    
    try {
      const result = await dbPool.query(
        `INSERT INTO products 
         (name, description, price, quantity, category, has_iranian_product, guarantee_months)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [name, description, price, quantity, category, hasIranianProduct, guaranteeMonths]
      );
      
      return result.rows[0];
    } catch (error) {
      console.error('Error in create:', error);
      throw error;
    }
  }
  
  // Update product
  async update(id, productData) {
    // Build dynamic update query
    const updates = [];
    const values = [];
    let paramIndex = 1;
    
    // Add each field that's provided
    if (productData.name !== undefined) {
      updates.push(`name = $${paramIndex}`);
      values.push(productData.name);
      paramIndex++;
    }
    
    if (productData.description !== undefined) {
      updates.push(`description = $${paramIndex}`);
      values.push(productData.description);
      paramIndex++;
    }
    
    if (productData.price !== undefined) {
      updates.push(`price = $${paramIndex}`);
      values.push(productData.price);
      paramIndex++;
    }
    
    if (productData.quantity !== undefined) {
      updates.push(`quantity = $${paramIndex}`);
      values.push(productData.quantity);
      paramIndex++;
    }
    
    if (productData.category !== undefined) {
      updates.push(`category = $${paramIndex}`);
      values.push(productData.category);
      paramIndex++;
    }
    
    // Add updated_at timestamp
    updates.push(`updated_at = NOW()`);
    
    // Add ID to values
    values.push(id);
    
    try {
      const result = await dbPool.query(
        `UPDATE products 
         SET ${updates.join(', ')}
         WHERE id = $${paramIndex}
         RETURNING *`,
        values
      );
      
      if (result.rows.length === 0) {
        return null;
      }
      
      return result.rows[0];
    } catch (error) {
      console.error('Error in update:', error);
      throw error;
    }
  }
  
  // Delete product
  async delete(id) {
    try {
      const result = await dbPool.query(
        'DELETE FROM products WHERE id = $1 RETURNING *',
        [id]
      );
      
      return result.rows.length > 0;
    } catch (error) {
      console.error('Error in delete:', error);
      throw error;
    }
  }
  
  // Search products
  async search(searchTerm, page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    
    try {
      const productsResult = await dbPool.query(
        `SELECT * FROM products 
         WHERE name ILIKE $1 OR description ILIKE $1
         ORDER BY created_at DESC 
         LIMIT $2 OFFSET $3`,
        [`%${searchTerm}%`, limit, offset]
      );
      
      const countResult = await dbPool.query(
        `SELECT COUNT(*) as total FROM products 
         WHERE name ILIKE $1 OR description ILIKE $1`,
        [`%${searchTerm}%`]
      );
      
      const total = parseInt(countResult.rows[0].total);
      const totalPages = Math.ceil(total / limit);
      
      return {
        products: productsResult.rows,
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
      console.error('Error in search:', error);
      throw error;
    }
  }
  
  // Update product inventory (important for e-commerce!)
  async updateInventory(productId, quantityChange) {
    try {
      // Use transaction to ensure consistency
      const client = await dbPool.getClient();
      
      try {
        await client.query('BEGIN');
        
        // Get current quantity
        const currentResult = await client.query(
          'SELECT quantity FROM products WHERE id = $1 FOR UPDATE',
          [productId]
        );
        
        if (currentResult.rows.length === 0) {
          throw new Error('Product not found');
        }
        
        const currentQuantity = currentResult.rows[0].quantity;
        const newQuantity = currentQuantity + quantityChange;
        
        if (newQuantity < 0) {
          throw new Error('Insufficient inventory');
        }
        
        // Update quantity
        const updateResult = await client.query(
          'UPDATE products SET quantity = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
          [newQuantity, productId]
        );
        
        await client.query('COMMIT');
        
        return updateResult.rows[0];
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      console.error('Error in updateInventory:', error);
      throw error;
    }
  }
}

export default ProductRepository;