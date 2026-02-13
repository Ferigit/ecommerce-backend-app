import WishlistRepository from '../repositories/wishlist.repository.js';
import ProductRepository from '../repositories/product.repository.js';

class WishlistController {
  constructor() {
    this.wishlistRepo = new WishlistRepository();
    this.productRepo = new ProductRepository();
  }

  // ==================== GET WISHLISTS ====================
  
  async getWishlists(req) {
    try {
      const userId = req.user.id;
      
      const wishlists = await this.wishlistRepo.getUserWishlists(userId);
      
      return {
        status: 200,
        data: {
          wishlists: wishlists.map(w => ({
            id: w.id,
            name: w.name,
            isDefault: w.is_default,
            itemCount: parseInt(w.item_count),
            createdAt: w.created_at,
            updatedAt: w.updated_at
          }))
        }
      };
    } catch (error) {
      console.error('Error in getWishlists:', error);
      return {
        status: 500,
        data: { error: 'خطا در دریافت لیست‌های علاقه‌مندی' }
      };
    }
  }
  
  async getWishlist(req) {
    try {
      const userId = req.user.id;
      const { wishlistId } = req.params || {};
      
      let wishlist;
      
      if (wishlistId) {
        // Get specific wishlist
        wishlist = await this.wishlistRepo.findById(wishlistId);
        
        if (!wishlist) {
          return {
            status: 404,
            data: { error: 'لیست علاقه‌مندی یافت نشد' }
          };
        }
        
        // Check ownership
        if (wishlist.user_id !== userId) {
          return {
            status: 403,
            data: { error: 'دسترسی غیرمجاز' }
          };
        }
      } else {
        // Get default wishlist
        wishlist = await this.wishlistRepo.getOrCreateWishlist(userId);
      }
      
      // Get items
      const items = await this.wishlistRepo.getWishlistItems(wishlist.id);
      
      // Get summary
      const summary = await this.wishlistRepo.getWishlistSummary(wishlist.id);
      
      return {
        status: 200,
        data: {
          wishlist: {
            id: wishlist.id,
            name: wishlist.name,
            isDefault: wishlist.is_default,
            createdAt: wishlist.created_at,
            updatedAt: wishlist.updated_at
          },
          items: items.map(item => ({
            id: item.id,
            product: {
              id: item.product_id,
              name: item.product_name,
              description: item.product_description,
              price: parseFloat(item.price),
              availableQuantity: item.available_quantity,
              category: item.category,
              hasIranianProduct: item.has_iranian_product,
              rating: parseFloat(item.rating || 0),
              reviewCount: item.review_count
            },
            notes: item.notes,
            addedAt: item.created_at
          })),
          summary: {
            itemCount: parseInt(summary.item_count || 0),
            totalValue: parseFloat(summary.total_value || 0)
          }
        }
      };
    } catch (error) {
      console.error('Error in getWishlist:', error);
      return {
        status: 500,
        data: { error: 'خطا در دریافت لیست علاقه‌مندی' }
      };
    }
  }

  // ==================== CREATE WISHLIST ====================
  
  async createWishlist(req) {
    try {
      const userId = req.user.id;
      const { name } = req.body;
      
      if (!name || name.trim().length === 0) {
        return {
          status: 400,
          data: { error: 'نام لیست علاقه‌مندی الزامی است' }
        };
      }
      
      const wishlist = await this.wishlistRepo.create(userId, name.trim());
      
      return {
        status: 201,
        data: {
          message: 'لیست علاقه‌مندی ایجاد شد',
          wishlist: {
            id: wishlist.id,
            name: wishlist.name,
            isDefault: wishlist.is_default,
            createdAt: wishlist.created_at
          }
        }
      };
    } catch (error) {
      console.error('Error in createWishlist:', error);
      return {
        status: 500,
        data: { error: 'خطا در ایجاد لیست علاقه‌مندی' }
      };
    }
  }

  // ==================== UPDATE WISHLIST ====================
  
  async updateWishlist(req) {
    try {
      const userId = req.user.id;
      const { wishlistId } = req.params || {};
      const { name } = req.body;
      
      if (!wishlistId) {
        return {
          status: 400,
          data: { error: 'شناسه لیست الزامی است' }
        };
      }
      
      if (!name || name.trim().length === 0) {
        return {
          status: 400,
          data: { error: 'نام لیست الزامی است' }
        };
      }
      
      // Check ownership
      const wishlist = await this.wishlistRepo.findById(wishlistId);
      if (!wishlist) {
        return {
          status: 404,
          data: { error: 'لیست علاقه‌مندی یافت نشد' }
        };
      }
      
      if (wishlist.user_id !== userId) {
        return {
          status: 403,
          data: { error: 'دسترسی غیرمجاز' }
        };
      }
      
      const updatedWishlist = await this.wishlistRepo.update(wishlistId, name.trim());
      
      return {
        status: 200,
        data: {
          message: 'لیست به‌روزرسانی شد',
          wishlist: {
            id: updatedWishlist.id,
            name: updatedWishlist.name,
            isDefault: updatedWishlist.is_default
          }
        }
      };
    } catch (error) {
      console.error('Error in updateWishlist:', error);
      return {
        status: 500,
        data: { error: 'خطا در به‌روزرسانی لیست' }
      };
    }
  }

  // ==================== DELETE WISHLIST ====================
  
  async deleteWishlist(req) {
    try {
      const userId = req.user.id;
      const { wishlistId } = req.params || {};
      
      if (!wishlistId) {
        return {
          status: 400,
          data: { error: 'شناسه لیست الزامی است' }
        };
      }
      
      // Check ownership
      const wishlist = await this.wishlistRepo.findById(wishlistId);
      if (!wishlist) {
        return {
          status: 404,
          data: { error: 'لیست علاقه‌مندی یافت نشد' }
        };
      }
      
      if (wishlist.user_id !== userId) {
        return {
          status: 403,
          data: { error: 'دسترسی غیرمجاز' }
        };
      }
      
      // Cannot delete default wishlist
      if (wishlist.is_default) {
        return {
          status: 400,
          data: { error: 'لیست پیش‌فرض قابل حذف نیست' }
        };
      }
      
      await this.wishlistRepo.delete(wishlistId);
      
      return {
        status: 200,
        data: { message: 'لیست علاقه‌مندی حذف شد' }
      };
    } catch (error) {
      console.error('Error in deleteWishlist:', error);
      return {
        status: 500,
        data: { error: 'خطا در حذف لیست' }
      };
    }
  }

  // ==================== WISHLIST ITEMS ====================
  
  async addToWishlist(req) {
    try {
      const userId = req.user.id;
      const { productId, notes, wishlistId } = req.body;
      
      if (!productId) {
        return {
          status: 400,
          data: { error: 'شناسه محصول الزامی است' }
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
      
      // Get wishlist
      let wishlist;
      if (wishlistId) {
        wishlist = await this.wishlistRepo.findById(wishlistId);
        if (!wishlist || wishlist.user_id !== userId) {
          return {
            status: 403,
            data: { error: 'دسترسی به این لیست ندارید' }
          };
        }
      } else {
        wishlist = await this.wishlistRepo.getOrCreateWishlist(userId);
      }
      
      // Add item
      await this.wishlistRepo.addItem(wishlist.id, productId, notes);
      
      return {
        status: 200,
        data: {
          message: 'محصول به لیست علاقه‌مندی اضافه شد',
          wishlistId: wishlist.id
        }
      };
    } catch (error) {
      console.error('Error in addToWishlist:', error);
      return {
        status: 500,
        data: { error: 'خطا در افزودن به لیست' }
      };
    }
  }
  
  async removeFromWishlist(req) {
    try {
      const userId = req.user.id;
      const { wishlistId, productId } = req.params || {};
      
      if (!wishlistId || !productId) {
        return {
          status: 400,
          data: { error: 'شناسه لیست و محصول الزامی است' }
        };
      }
      
      // Check ownership
      const wishlist = await this.wishlistRepo.findById(wishlistId);
      if (!wishlist) {
        return {
          status: 404,
          data: { error: 'لیست علاقه‌مندی یافت نشد' }
        };
      }
      
      if (wishlist.user_id !== userId) {
        return {
          status: 403,
          data: { error: 'دسترسی غیرمجاز' }
        };
      }
      
      await this.wishlistRepo.removeItem(wishlistId, productId);
      
      return {
        status: 200,
        data: { message: 'محصول از لیست حذف شد' }
      };
    } catch (error) {
      console.error('Error in removeFromWishlist:', error);
      return {
        status: 500,
        data: { error: 'خطا در حذف از لیست' }
      };
    }
  }
  
  async clearWishlist(req) {
    try {
      const userId = req.user.id;
      const { wishlistId } = req.params || {};
      
      if (!wishlistId) {
        return {
          status: 400,
          data: { error: 'شناسه لیست الزامی است' }
        };
      }
      
      // Check ownership
      const wishlist = await this.wishlistRepo.findById(wishlistId);
      if (!wishlist) {
        return {
          status: 404,
          data: { error: 'لیست علاقه‌مندی یافت نشد' }
        };
      }
      
      if (wishlist.user_id !== userId) {
        return {
          status: 403,
          data: { error: 'دسترسی غیرمجاز' }
        };
      }
      
      await this.wishlistRepo.clearWishlist(wishlistId);
      
      return {
        status: 200,
        data: { message: 'لیست خالی شد' }
      };
    } catch (error) {
      console.error('Error in clearWishlist:', error);
      return {
        status: 500,
        data: { error: 'خطا در خالی کردن لیست' }
      };
    }
  }
  
  async updateItemNotes(req) {
    try {
      const userId = req.user.id;
      const { wishlistId, productId } = req.params || {};
      const { notes } = req.body;
      
      if (!wishlistId || !productId) {
        return {
          status: 400,
          data: { error: 'شناسه لیست و محصول الزامی است' }
        };
      }
      
      // Check ownership
      const wishlist = await this.wishlistRepo.findById(wishlistId);
      if (!wishlist || wishlist.user_id !== userId) {
        return {
          status: 403,
          data: { error: 'دسترسی غیرمجاز' }
        };
      }
      
      await this.wishlistRepo.updateItemNotes(wishlistId, productId, notes);
      
      return {
        status: 200,
        data: { message: 'یادداشت به‌روزرسانی شد' }
      };
    } catch (error) {
      console.error('Error in updateItemNotes:', error);
      return {
        status: 500,
        data: { error: 'خطا در به‌روزرسانی یادداشت' }
      };
    }
  }
}

export default WishlistController;

