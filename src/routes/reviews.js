import ReviewRepository from '../repositories/review.repository.js';
import ProductRepository from '../repositories/product.repository.js';

class ReviewController {
  constructor() {
    this.reviewRepo = new ReviewRepository();
    this.productRepo = new ProductRepository();
  }

  // ==================== CREATE REVIEW ====================
  
  async createReview(req) {
    try {
      const userId = req.user.id;
      const { productId, rating, title, comment } = req.body;
      
      // Validation
      if (!productId || !rating || !comment) {
        return {
          status: 400,
          data: { error: 'شناسه محصول، امتیاز و نظر الزامی است' }
        };
      }
      
      if (rating < 1 || rating > 5) {
        return {
          status: 400,
          data: { error: 'امتیاز باید بین ۱ تا ۵ باشد' }
        };
      }
      
      if (comment.length < 10) {
        return {
          status: 400,
          data: { error: 'نظر باید حداقل ۱۰ کاراکتر باشد' }
        };
      }
      
      // Check if product exists
      const product = await this.productRepo.findById(productId);
      if (!product) {
        return {
          status: 404,
          data: { error: 'محصول یافت نشد' }
        };
      }
      
      // Check if user already reviewed
      const hasReviewed = await this.reviewRepo.hasUserReviewed(userId, productId);
      if (hasReviewed) {
        return {
          status: 400,
          data: { error: 'شما قبلاً این محصول را نظردهی کرده‌اید' }
        };
      }
      
      // Check if user purchased the product
      const hasPurchased = await this.reviewRepo.hasUserPurchased(userId, productId);
      
      // Create review
      const review = await this.reviewRepo.create({
        productId,
        userId,
        rating,
        title,
        comment,
        isVerifiedPurchase: hasPurchased
      });
      
      return {
        status: 201,
        data: {
          message: 'نظر شما با موفقیت ثبت شد',
          review: this.formatReviewResponse(review, hasPurchased ? 'خرید تایید شده' : null)
        }
      };
    } catch (error) {
      console.error('Error in createReview:', error);
      return {
        status: 500,
        data: { error: 'خطا در ثبت نظر' }
      };
    }
  }

  // ==================== GET REVIEWS ====================
  
  async getProductReviews(req) {
    try {
      const { productId } = req.params || {};
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const rating = req.query.rating ? parseInt(req.query.rating) : null;
      const verifiedOnly = req.query.verifiedOnly === 'true';
      
      if (!productId) {
        return {
          status: 400,
          data: { error: 'شناسه محصول الزامی است' }
        };
      }
      
      const filters = {};
      if (rating) filters.rating = rating;
      if (verifiedOnly) filters.verifiedOnly = true;
      
      // Get reviews
      const result = await this.reviewRepo.findByProductId(productId, page, limit, filters);
      
      // Get review statistics
      const stats = await this.reviewRepo.getProductReviewStats(productId);
      
      return {
        status: 200,
        data: {
          reviews: result.reviews.map(r => this.formatReviewResponse(r)),
          pagination: result.pagination,
          statistics: {
            totalReviews: parseInt(stats.total_reviews),
            averageRating: parseFloat(stats.average_rating || 0).toFixed(2),
            ratingDistribution: {
              5: parseInt(stats.five_star),
              4: parseInt(stats.four_star),
              3: parseInt(stats.three_star),
              2: parseInt(stats.two_star),
              1: parseInt(stats.one_star)
            },
            verifiedPurchases: parseInt(stats.verified_purchases)
          }
        }
      };
    } catch (error) {
      console.error('Error in getProductReviews:', error);
      return {
        status: 500,
        data: { error: 'خطا در دریافت نظرات' }
      };
    }
  }
  
  async getReviewById(req) {
    try {
      const { reviewId } = req.params || {};
      
      if (!reviewId) {
        return {
          status: 400,
          data: { error: 'شناسه نظر الزامی است' }
        };
      }
      
      const review = await this.reviewRepo.findById(reviewId);
      
      if (!review) {
        return {
          status: 404,
          data: { error: 'نظر یافت نشد' }
        };
      }
      
      return {
        status: 200,
        data: {
          review: this.formatReviewResponse(review)
        }
      };
    } catch (error) {
      console.error('Error in getReviewById:', error);
      return {
        status: 500,
        data: { error: 'خطا در دریافت نظر' }
      };
    }
  }
  
  async getUserReviews(req) {
    try {
      const userId = req.user.id;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      
      const result = await this.reviewRepo.findByUserId(userId, page, limit);
      
      return {
        status: 200,
        data: {
          reviews: result.reviews.map(r => this.formatReviewResponse(r, r.product_name)),
          pagination: result.pagination
        }
      };
    } catch (error) {
      console.error('Error in getUserReviews:', error);
      return {
        status: 500,
        data: { error: 'خطا در دریافت نظرات' }
      };
    }
  }

  // ==================== UPDATE REVIEW ====================
  
  async updateReview(req) {
    try {
      const { reviewId } = req.params || {};
      const userId = req.user.id;
      const { rating, title, comment } = req.body;
      
      if (!reviewId) {
        return {
          status: 400,
          data: { error: 'شناسه نظر الزامی است' }
        };
      }
      
      // Get review
      const review = await this.reviewRepo.findById(reviewId);
      
      if (!review) {
        return {
          status: 404,
          data: { error: 'نظر یافت نشد' }
        };
      }
      
      // Check ownership
      if (review.user_id !== userId) {
        return {
          status: 403,
          data: { error: 'شما مجاز به ویرایش این نظر نیستید' }
        };
      }
      
      // Validation
      if (rating && (rating < 1 || rating > 5)) {
        return {
          status: 400,
          data: { error: 'امتیاز باید بین ۱ تا ۵ باشد' }
        };
      }
      
      if (comment && comment.length < 10) {
        return {
          status: 400,
          data: { error: 'نظر باید حداقل ۱۰ کاراکتر باشد' }
        };
      }
      
      // Update
      const updateData = {};
      if (rating !== undefined) updateData.rating = rating;
      if (title !== undefined) updateData.title = title;
      if (comment !== undefined) updateData.comment = comment;
      
      const updatedReview = await this.reviewRepo.update(reviewId, updateData);
      
      return {
        status: 200,
        data: {
          message: 'نظر با موفقیت به‌روزرسانی شد',
          review: this.formatReviewResponse(updatedReview)
        }
      };
    } catch (error) {
      console.error('Error in updateReview:', error);
      return {
        status: 500,
        data: { error: 'خطا در به‌روزرسانی نظر' }
      };
    }
  }

  // ==================== DELETE REVIEW ====================
  
  async deleteReview(req) {
    try {
      const { reviewId } = req.params || {};
      const userId = req.user.id;
      const isAdmin = req.user.isAdmin;
      
      if (!reviewId) {
        return {
          status: 400,
          data: { error: 'شناسه نظر الزامی است' }
        };
      }
      
      // Get review
      const review = await this.reviewRepo.findById(reviewId);
      
      if (!review) {
        return {
          status: 404,
          data: { error: 'نظر یافت نشد' }
        };
      }
      
      // Check ownership (user can delete own review, admin can delete any)
      if (review.user_id !== userId && !isAdmin) {
        return {
          status: 403,
          data: { error: 'شما مجاز به حذف این نظر نیستید' }
        };
      }
      
      await this.reviewRepo.delete(reviewId);
      
      return {
        status: 200,
        data: { message: 'نظر با موفقیت حذف شد' }
      };
    } catch (error) {
      console.error('Error in deleteReview:', error);
      return {
        status: 500,
        data: { error: 'خطا در حذف نظر' }
      };
    }
  }

  // ==================== HELPFUL VOTES ====================
  
  async markReviewHelpful(req) {
    try {
      const { reviewId } = req.params || {};
      const userId = req.user.id;
      const { helpful } = req.body; // true or false
      
      if (!reviewId) {
        return {
          status: 400,
          data: { error: 'شناسه نظر الزامی است' }
        };
      }
      
      if (helpful === undefined) {
        return {
          status: 400,
          data: { error: 'مقدار helpful الزامی است' }
        };
      }
      
      // Check if review exists
      const review = await this.reviewRepo.findById(reviewId);
      if (!review) {
        return {
          status: 404,
          data: { error: 'نظر یافت نشد' }
        };
      }
      
      // Can't vote on own review
      if (review.user_id === userId) {
        return {
          status: 400,
          data: { error: 'شما نمی‌توانید به نظر خود رأی دهید' }
        };
      }
      
      await this.reviewRepo.addHelpfulVote(reviewId, userId, helpful);
      
      return {
        status: 200,
        data: { message: 'رأی شما ثبت شد' }
      };
    } catch (error) {
      console.error('Error in markReviewHelpful:', error);
      return {
        status: 500,
        data: { error: 'خطا در ثبت رأی' }
      };
    }
  }

  // ==================== HELPER METHODS ====================
  
  formatReviewResponse(review, extraInfo = null) {
    return {
      id: review.id,
      productId: review.product_id,
      productName: review.product_name || extraInfo,
      userId: review.user_id,
      userName: review.full_name,
      rating: review.rating,
      title: review.title,
      comment: review.comment,
      isVerifiedPurchase: review.is_verified_purchase,
      helpfulCount: review.helpful_count || 0,
      notHelpfulCount: review.not_helpful_count || 0,
      createdAt: review.created_at,
      updatedAt: review.updated_at
    };
  }
}

export default ReviewController;

