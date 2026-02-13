import ProductRepository from '../repositories/product.repository.js';

class ProductController {
  constructor() {
    this.productRepo = new ProductRepository();
  }

  async getCategories(req) {
    try {
      const categories = await this.productRepo.getAllCategories();
      
      return {
        status: 200,
        data: {
          categories: categories.map(c => ({
            name: c.category,
            productCount: parseInt(c.product_count)
          }))
        }
      };
    } catch (error) {
      console.error('Error in getCategories:', error);
      return {
        status: 500,
        data: { error: 'خطا در دریافت دسته‌بندی‌ها' }
      };
    }
  }

  async getAllProducts(req) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;
      const category = req.query.category;
      
      let result;
      
      if (category) {
        // Get products by category
        result = await this.productRepo.findByCategory(category, page, limit);
      } else {
        // Get all products
        result = await this.productRepo.findAll(page, limit);
      }
      
      return {
        status: 200,
        data: {
          products: result.products,
          pagination: result.pagination
        }
      };
    } catch (error) {
      console.error('Error in getAllProducts:', error);
      throw error;
    }
  }

  async getProductById(req) {
    try {
      const productId = req.params?.id || req.query.id;
      
      if (!productId) {
        return {
          status: 400,
          data: { error: 'Product ID is required' }
        };
      }
      
      const product = await this.productRepo.findById(productId);
      
      if (!product) {
        return {
          status: 404,
          data: { error: 'Product not found' }
        };
      }
      
      return {
        status: 200,
        data: { product }
      };
    } catch (error) {
      console.error('Error in getProductById:', error);
      throw error;
    }
  }

  async createProduct(req) {
    try {
      // Input validation
      const { name, price, category, quantity = 0 } = req.body;
      
      if (!name || !price || !category) {
        return {
          status: 400,
          data: { error: 'Name, price, and category are required' }
        };
      }
      
      if (price <= 0) {
        return {
          status: 400,
          data: { error: 'Price must be positive' }
        };
      }
      
      if (quantity < 0) {
        return {
          status: 400,
          data: { error: 'Quantity cannot be negative' }
        };
      }
      
      // Create product in database
      const productData = {
        name,
        description: req.body.description || '',
        price: parseFloat(price),
        quantity: parseInt(quantity),
        category,
        hasIranianProduct: req.body.hasIranianProduct || false,
        guaranteeMonths: req.body.guaranteeMonths || null
      };
      
      const newProduct = await this.productRepo.create(productData);
      
      return {
        status: 201,
        data: { 
          product: newProduct,
          message: 'Product created successfully'
        }
      };
    } catch (error) {
      console.error('Error in createProduct:', error);
      
      // Handle database-specific errors
      if (error.code === '23505') { // Unique violation
        return {
          status: 400,
          data: { error: 'Product with this name already exists' }
        };
      }
      
      throw error;
    }
  }

  async updateProduct(req) {
    try {
      const productId = req.params?.id;
      
      if (!productId) {
        return {
          status: 400,
          data: { error: 'Product ID is required' }
        };
      }
      
      // Check if product exists
      const existingProduct = await this.productRepo.findById(productId);
      
      if (!existingProduct) {
        return {
          status: 404,
          data: { error: 'Product not found' }
        };
      }
      
      // Validate price if provided
      if (req.body.price !== undefined && req.body.price <= 0) {
        return {
          status: 400,
          data: { error: 'Price must be positive' }
        };
      }
      
      // Validate quantity if provided
      if (req.body.quantity !== undefined && req.body.quantity < 0) {
        return {
          status: 400,
          data: { error: 'Quantity cannot be negative' }
        };
      }
      
      // Update product
      const updatedProduct = await this.productRepo.update(productId, req.body);
      
      return {
        status: 200,
        data: { 
          product: updatedProduct,
          message: 'Product updated successfully'
        }
      };
    } catch (error) {
      console.error('Error in updateProduct:', error);
      throw error;
    }
  }

  async deleteProduct(req) {
    try {
      const productId = req.params?.id;
      
      if (!productId) {
        return {
          status: 400,
          data: { error: 'Product ID is required' }
        };
      }
      
      // Check if product exists
      const existingProduct = await this.productRepo.findById(productId);
      
      if (!existingProduct) {
        return {
          status: 404,
          data: { error: 'Product not found' }
        };
      }
      
      // Delete product
      const deleted = await this.productRepo.delete(productId);
      
      if (deleted) {
        return {
          status: 200,
          data: { message: 'Product deleted successfully' }
        };
      } else {
        return {
          status: 500,
          data: { error: 'Failed to delete product' }
        };
      }
    } catch (error) {
      console.error('Error in deleteProduct:', error);
      throw error;
    }
  }

  async searchProducts(req) {
    try {
      const searchTerm = req.query.q;
      
      if (!searchTerm || searchTerm.trim() === '') {
        return {
          status: 400,
          data: { error: 'Search term is required' }
        };
      }
      
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;
      
      const result = await this.productRepo.search(searchTerm, page, limit);
      
      return {
        status: 200,
        data: {
          products: result.products,
          pagination: result.pagination
        }
      };
    } catch (error) {
      console.error('Error in searchProducts:', error);
      throw error;
    }
  }
}

export default ProductController;