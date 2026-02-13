import CartRepository from '../repositories/cart.repository.js';
import ProductRepository from '../repositories/product.repository.js';

class CartController {
  constructor() {
    this.cartRepo = new CartRepository();
    this.productRepo = new ProductRepository();
  }

  // ==================== GET CART ====================
  
  async getCart(req) {
    try {
      const userId = req.user?.id;
      const sessionId = req.query.sessionId;
      
      if (!userId && !sessionId) {
        return {
          status: 400,
          data: { error: 'User authentication or session ID required' }
        };
      }
      
      // Get or create cart
      const cart = await this.cartRepo.getOrCreateCart(userId, sessionId);
      
      // Get cart items with product details
      const items = await this.cartRepo.getCartWithItems(cart.id);
      
      // Get cart summary
      const summary = await this.cartRepo.getCartSummary(cart.id);
      
      return {
        status: 200,
        data: {
          cart: {
            id: cart.id,
            userId: cart.user_id,
            sessionId: cart.session_id,
            createdAt: cart.created_at,
            updatedAt: cart.updated_at
          },
          items: items.map(item => ({
            id: item.id,
            product: {
              id: item.product_id,
              name: item.product_name,
              description: item.product_description,
              currentPrice: parseFloat(item.current_price),
              priceAtAdd: parseFloat(item.price_at_add),
              category: item.category,
              hasIranianProduct: item.has_iranian_product,
              guaranteeMonths: item.guarantee_months,
              rating: parseFloat(item.rating || 0),
              availableQuantity: item.available_quantity
            },
            quantity: item.quantity,
            itemTotal: parseFloat(item.item_total),
            addedAt: item.created_at
          })),
          summary: {
            itemCount: parseInt(summary.item_count),
            totalItems: parseInt(summary.total_items),
            subtotal: parseFloat(summary.subtotal || 0)
          }
        }
      };
    } catch (error) {
      console.error('Error in getCart:', error);
      return {
        status: 500,
        data: { error: 'خطا در دریافت سبد خرید' }
      };
    }
  }

  // ==================== ADD TO CART ====================
  
  async addToCart(req) {
    try {
      const { productId, quantity = 1 } = req.body;
      const userId = req.user?.id;
      const sessionId = req.body.sessionId;
      
      // Validation
      if (!productId) {
        return {
          status: 400,
          data: { error: 'شناسه محصول الزامی است' }
        };
      }
      
      if (quantity <= 0) {
        return {
          status: 400,
          data: { error: 'تعداد باید بیشتر از صفر باشد' }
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
      
      // Check stock availability
      if (product.quantity < quantity) {
        return {
          status: 400,
          data: { 
            error: 'موجودی کافی نیست',
            availableQuantity: product.quantity
          }
        };
      }
      
      // Get or create cart
      const cart = await this.cartRepo.getOrCreateCart(userId, sessionId);
      
      // Add item to cart
      await this.cartRepo.addItem(cart.id, productId, quantity, product.price);
      
      // Update cart timestamp
      await this.cartRepo.updateCartTimestamp(cart.id);
      
      // Get updated cart
      const items = await this.cartRepo.getCartWithItems(cart.id);
      const summary = await this.cartRepo.getCartSummary(cart.id);
      
      return {
        status: 200,
        data: {
          message: 'محصول به سبد خرید اضافه شد',
          cart: {
            id: cart.id,
            itemCount: parseInt(summary.item_count),
            totalItems: parseInt(summary.total_items),
            subtotal: parseFloat(summary.subtotal || 0)
          }
        }
      };
    } catch (error) {
      console.error('Error in addToCart:', error);
      return {
        status: 500,
        data: { error: 'خطا در افزودن به سبد خرید' }
      };
    }
  }

  // ==================== UPDATE CART ITEM ====================
  
  async updateCartItem(req) {
    try {
      const { productId, quantity } = req.body;
      const userId = req.user?.id;
      const sessionId = req.body.sessionId;
      
      // Validation
      if (!productId || quantity === undefined) {
        return {
          status: 400,
          data: { error: 'شناسه محصول و تعداد الزامی است' }
        };
      }
      
      // Get cart
      const cart = await this.cartRepo.getOrCreateCart(userId, sessionId);
      
      // If quantity is 0, remove item
      if (quantity === 0) {
        await this.cartRepo.removeItem(cart.id, productId);
        return {
          status: 200,
          data: { message: 'محصول از سبد خرید حذف شد' }
        };
      }
      
      // Check product availability
      const product = await this.productRepo.findById(productId);
      if (!product) {
        return {
          status: 404,
          data: { error: 'محصول یافت نشد' }
        };
      }
      
      if (product.quantity < quantity) {
        return {
          status: 400,
          data: { 
            error: 'موجودی کافی نیست',
            availableQuantity: product.quantity
          }
        };
      }
      
      // Update quantity
      await this.cartRepo.updateItemQuantity(cart.id, productId, quantity);
      
      // Update cart timestamp
      await this.cartRepo.updateCartTimestamp(cart.id);
      
      return {
        status: 200,
        data: { message: 'سبد خرید به‌روزرسانی شد' }
      };
    } catch (error) {
      console.error('Error in updateCartItem:', error);
      return {
        status: 500,
        data: { error: 'خطا در به‌روزرسانی سبد خرید' }
      };
    }
  }

  // ==================== REMOVE FROM CART ====================
  
  async removeFromCart(req) {
    try {
      const { productId } = req.body;
      const userId = req.user?.id;
      const sessionId = req.body.sessionId;
      
      if (!productId) {
        return {
          status: 400,
          data: { error: 'شناسه محصول الزامی است' }
        };
      }
      
      // Get cart
      const cart = await this.cartRepo.getOrCreateCart(userId, sessionId);
      
      // Remove item
      const removed = await this.cartRepo.removeItem(cart.id, productId);
      
      if (!removed) {
        return {
          status: 404,
          data: { error: 'محصول در سبد خرید یافت نشد' }
        };
      }
      
      return {
        status: 200,
        data: { message: 'محصول از سبد خرید حذف شد' }
      };
    } catch (error) {
      console.error('Error in removeFromCart:', error);
      return {
        status: 500,
        data: { error: 'خطا در حذف از سبد خرید' }
      };
    }
  }

  // ==================== CLEAR CART ====================
  
  async clearCart(req) {
    try {
      const userId = req.user?.id;
      const sessionId = req.body.sessionId || req.query.sessionId;
      
      // Get cart
      const cart = await this.cartRepo.getOrCreateCart(userId, sessionId);
      
      // Clear cart
      await this.cartRepo.clearCart(cart.id);
      
      return {
        status: 200,
        data: { message: 'سبد خرید خالی شد' }
      };
    } catch (error) {
      console.error('Error in clearCart:', error);
      return {
        status: 500,
        data: { error: 'خطا در خالی کردن سبد خرید' }
      };
    }
  }

  // ==================== CHECK CART AVAILABILITY ====================
  
  async checkAvailability(req) {
    try {
      const userId = req.user?.id;
      const sessionId = req.query.sessionId;
      
      // Get cart
      const cart = await this.cartRepo.getOrCreateCart(userId, sessionId);
      
      // Check availability
      const availability = await this.cartRepo.checkCartAvailability(cart.id);
      
      return {
        status: 200,
        data: {
          allAvailable: availability.allAvailable,
          unavailableItems: availability.unavailableItems,
          message: availability.allAvailable 
            ? 'همه محصولات موجود هستند' 
            : 'برخی محصولات موجود نیستند'
        }
      };
    } catch (error) {
      console.error('Error in checkAvailability:', error);
      return {
        status: 500,
        data: { error: 'خطا در بررسی موجودی' }
      };
    }
  }

  // ==================== MERGE GUEST CART ====================
  
  async mergeGuestCart(req) {
    try {
      const userId = req.user?.id;
      const { guestSessionId } = req.body;
      
      if (!userId) {
        return {
          status: 401,
          data: { error: 'احراز هویت لازم است' }
        };
      }
      
      if (!guestSessionId) {
        return {
          status: 400,
          data: { error: 'شناسه سشن مهمان الزامی است' }
        };
      }
      
      // Get both carts
      const guestCart = await this.cartRepo.getOrCreateCart(null, guestSessionId);
      const userCart = await this.cartRepo.getOrCreateCart(userId, null);
      
      // Merge carts
      await this.cartRepo.mergeGuestCart(guestCart.id, userCart.id);
      
      return {
        status: 200,
        data: { 
          message: 'سبدهای خرید با موفقیت ادغام شدند',
          cartId: userCart.id
        }
      };
    } catch (error) {
      console.error('Error in mergeGuestCart:', error);
      return {
        status: 500,
        data: { error: 'خطا در ادغام سبدهای خرید' }
      };
    }
  }
}

export default CartController;

