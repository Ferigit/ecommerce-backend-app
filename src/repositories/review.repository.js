import dbPool from '../../database/pool.js';

class ReviewRepository {
  // ==================== CREATE REVIEW ====================
  
  async create(reviewData) {
    const client = await dbPool.getClient();
    
    try {
      await client.query('BEGIN');
      
      // Insert review
      const reviewResult = await client.query(
        `INSERT INTO product_reviews (
          product_id, user_id, rating, title, comment, 
          is_verified_purchase, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
        RETURNING *`,
        [
          reviewData.productId,
          reviewData.userId,
          reviewData.rating,
          reviewData.title || null,
          reviewData.comment,
          reviewData.isVerifiedPurchase || false
        ]
      );
      
      const review = reviewResult.rows[0];
      
      // Update product rating statistics
      await this.updateProductRating(reviewData.productId, client);
      
      await client.query('COMMIT');
      
      return review;
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Error in create review:', error);
      throw error;
    } finally {
      client.release();
    }
  }
  
  // ==================== GET REVIEWS ====================
  
  // Get reviews for a product
  async findByProductId(productId, page = 1, limit = 10, filters = {}) {
    const offset = (page - 1) * limit;
    const conditions = ['product_id = $1'];
    const params = [productId];
    let paramIndex = 2;
    
    // Apply filters
    if (filters.rating) {
      conditions.push(`rating = $${paramIndex++}`);
      params.push(filters.rating);
    }
    
    if (filters.verifiedOnly) {
      conditions.push('is_verified_purchase = true');
    }
    
    const whereClause = conditions.join(' AND ');
    
    try {
      // Get reviews with user info
      const reviewsResult = await dbPool.query(
        `SELECT 
          r.*,
          u.full_name,
          u.phone
         FROM product_reviews r
         LEFT JOIN users u ON r.user_id = u.id
         WHERE ${whereClause}
         ORDER BY r.created_at DESC
         LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
        [...params, limit, offset]
      );
      
      // Get total count
      const countResult = await dbPool.query(
        `SELECT COUNT(*) as total FROM product_reviews WHERE ${whereClause}`,
        params
      );
      
      const total = parseInt(countResult.rows[0].total);
      const totalPages = Math.ceil(total / limit);
      
      return {
        reviews: reviewsResult.rows,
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
      console.error('Error in findByProductId:', error);
      throw error;
    }
  }
  
  // Get review by ID
  async findById(reviewId) {
    try {
      const result = await dbPool.query(
        `SELECT 
          r.*,
          u.full_name,
          u.phone
         FROM product_reviews r
         LEFT JOIN users u ON r.user_id = u.id
         WHERE r.id = $1`,
        [reviewId]
      );
      
      return result.rows[0] || null;
    } catch (error) {
      console.error('Error in findById:', error);
      throw error;
    }
  }
  
  // Get user's reviews
  async findByUserId(userId, page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    
    try {
      const reviewsResult = await dbPool.query(
        `SELECT 
          r.*,
          p.name as product_name,
          p.category
         FROM product_reviews r
         LEFT JOIN products p ON r.product_id = p.id
         WHERE r.user_id = $1
         ORDER BY r.created_at DESC
         LIMIT $2 OFFSET $3`,
        [userId, limit, offset]
      );
      
      const countResult = await dbPool.query(
        'SELECT COUNT(*) as total FROM product_reviews WHERE user_id = $1',
        [userId]
      );
      
      const total = parseInt(countResult.rows[0].total);
      const totalPages = Math.ceil(total / limit);
      
      return {
        reviews: reviewsResult.rows,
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
  
  // Check if user has already reviewed a product
  async hasUserReviewed(userId, productId) {
    try {
      const result = await dbPool.query(
        'SELECT id FROM product_reviews WHERE user_id = $1 AND product_id = $2',
        [userId, productId]
      );
      
      return result.rows.length > 0;
    } catch (error) {
      console.error('Error in hasUserReviewed:', error);
      throw error;
    }
  }
  
  // Check if user has purchased the product
  async hasUserPurchased(userId, productId) {
    try {
      const result = await dbPool.query(
        `SELECT COUNT(*) as count
         FROM order_items oi
         JOIN orders o ON oi.order_id = o.id
         WHERE o.user_id = $1 
           AND oi.product_id = $2
           AND o.status = 'delivered'`,
        [userId, productId]
      );
      
      return parseInt(result.rows[0].count) > 0;
    } catch (error) {
      console.error('Error in hasUserPurchased:', error);
      throw error;
    }
  }
  
  // ==================== UPDATE REVIEW ====================
  
  async update(reviewId, updateData) {
    const client = await dbPool.getClient();
    
    try {
      await client.query('BEGIN');
      
      // Get current review to get product_id
      const currentReview = await client.query(
        'SELECT product_id FROM product_reviews WHERE id = $1',
        [reviewId]
      );
      
      if (currentReview.rows.length === 0) {
        throw new Error('Review not found');
      }
      
      const productId = currentReview.rows[0].product_id;
      
      // Update review
      const updateFields = [];
      const params = [];
      let paramIndex = 1;
      
      if (updateData.rating !== undefined) {
        updateFields.push(`rating = $${paramIndex++}`);
        params.push(updateData.rating);
      }
      
      if (updateData.title !== undefined) {
        updateFields.push(`title = $${paramIndex++}`);
        params.push(updateData.title);
      }
      
      if (updateData.comment !== undefined) {
        updateFields.push(`comment = $${paramIndex++}`);
        params.push(updateData.comment);
      }
      
      updateFields.push('updated_at = NOW()');
      params.push(reviewId);
      
      const result = await client.query(
        `UPDATE product_reviews 
         SET ${updateFields.join(', ')}
         WHERE id = $${paramIndex}
         RETURNING *`,
        params
      );
      
      // Update product rating
      await this.updateProductRating(productId, client);
      
      await client.query('COMMIT');
      
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Error in update review:', error);
      throw error;
    } finally {
      client.release();
    }
  }
  
  // ==================== DELETE REVIEW ====================
  
  async delete(reviewId) {
    const client = await dbPool.getClient();
    
    try {
      await client.query('BEGIN');
      
      // Get product_id before deleting
      const reviewResult = await client.query(
        'SELECT product_id FROM product_reviews WHERE id = $1',
        [reviewId]
      );
      
      if (reviewResult.rows.length === 0) {
        throw new Error('Review not found');
      }
      
      const productId = reviewResult.rows[0].product_id;
      
      // Delete review
      await client.query('DELETE FROM product_reviews WHERE id = $1', [reviewId]);
      
      // Update product rating
      await this.updateProductRating(productId, client);
      
      await client.query('COMMIT');
      
      return { success: true };
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Error in delete review:', error);
      throw error;
    } finally {
      client.release();
    }
  }
  
  // ==================== HELPFUL VOTES ====================
  
  async addHelpfulVote(reviewId, userId, isHelpful) {
    try {
      // Check if user already voted
      const existingVote = await dbPool.query(
        'SELECT * FROM review_helpful_votes WHERE review_id = $1 AND user_id = $2',
        [reviewId, userId]
      );
      
      if (existingVote.rows.length > 0) {
        // Update existing vote
        await dbPool.query(
          `UPDATE review_helpful_votes 
           SET is_helpful = $1, created_at = NOW()
           WHERE review_id = $2 AND user_id = $3`,
          [isHelpful, reviewId, userId]
        );
      } else {
        // Insert new vote
        await dbPool.query(
          `INSERT INTO review_helpful_votes (review_id, user_id, is_helpful, created_at)
           VALUES ($1, $2, $3, NOW())`,
          [reviewId, userId, isHelpful]
        );
      }
      
      // Update review helpful counts
      const countsResult = await dbPool.query(
        `SELECT 
          COUNT(CASE WHEN is_helpful = true THEN 1 END) as helpful_count,
          COUNT(CASE WHEN is_helpful = false THEN 1 END) as not_helpful_count
         FROM review_helpful_votes
         WHERE review_id = $1`,
        [reviewId]
      );
      
      const counts = countsResult.rows[0];
      
      await dbPool.query(
        `UPDATE product_reviews 
         SET helpful_count = $1, not_helpful_count = $2
         WHERE id = $3`,
        [counts.helpful_count, counts.not_helpful_count, reviewId]
      );
      
      return { success: true };
    } catch (error) {
      console.error('Error in addHelpfulVote:', error);
      throw error;
    }
  }
  
  // ==================== STATISTICS ====================
  
  // Get review statistics for a product
  async getProductReviewStats(productId) {
    try {
      const result = await dbPool.query(
        `SELECT 
          COUNT(*) as total_reviews,
          AVG(rating) as average_rating,
          COUNT(CASE WHEN rating = 5 THEN 1 END) as five_star,
          COUNT(CASE WHEN rating = 4 THEN 1 END) as four_star,
          COUNT(CASE WHEN rating = 3 THEN 1 END) as three_star,
          COUNT(CASE WHEN rating = 2 THEN 1 END) as two_star,
          COUNT(CASE WHEN rating = 1 THEN 1 END) as one_star,
          COUNT(CASE WHEN is_verified_purchase = true THEN 1 END) as verified_purchases
         FROM product_reviews
         WHERE product_id = $1`,
        [productId]
      );
      
      return result.rows[0];
    } catch (error) {
      console.error('Error in getProductReviewStats:', error);
      throw error;
    }
  }
  
  // ==================== HELPER METHODS ====================
  
  // Update product rating statistics
  async updateProductRating(productId, client = null) {
    const db = client || dbPool;
    
    try {
      const statsResult = await db.query(
        `SELECT 
          COUNT(*) as review_count,
          AVG(rating) as average_rating
         FROM product_reviews
         WHERE product_id = $1`,
        [productId]
      );
      
      const stats = statsResult.rows[0];
      
      await db.query(
        `UPDATE products 
         SET rating = $1, review_count = $2, updated_at = NOW()
         WHERE id = $3`,
        [
          parseFloat(stats.average_rating || 0).toFixed(2),
          parseInt(stats.review_count),
          productId
        ]
      );
      
      return stats;
    } catch (error) {
      console.error('Error in updateProductRating:', error);
      throw error;
    }
  }
}

export default ReviewRepository;

