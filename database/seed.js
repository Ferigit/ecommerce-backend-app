import dbPool from '../database/pool.js';
import bcrypt from 'bcrypt';

async function seedUsers() {
  console.log('\n👥 Seeding users...');
  
  try {
    // Hash passwords
    const adminPassword = await bcrypt.hash('Admin123!', 12);
    const userPassword = await bcrypt.hash('User123!', 12);
    
    // Insert admin user - include is_admin in column list
    await dbPool.query(
      `INSERT INTO users 
       (phone, email, full_name, password_hash, province, city, national_code, is_admin)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (phone) DO NOTHING`,
      [
        '09123456789',
        'admin@example.com',
        'مدیر سیستم',
        adminPassword,
        'تهران',
        'تهران',
        '0012345678',
        true
      ]
    );
    
    console.log('✅ Admin user created: 09123456789 / Admin123!');
    
    // Insert regular user - include is_admin in column list
    await dbPool.query(
      `INSERT INTO users 
       (phone, email, full_name, password_hash, province, city, national_code, is_admin)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (phone) DO NOTHING`,
      [
        '09187654321',
        'user@example.com',
        'کاربر نمونه',
        userPassword,
        'تهران',
        'تهران',
        '1122334455',
        false
      ]
    );
    
    console.log('✅ Regular user created: 09187654321 / User123!');
    
    // First, get the user ID
    const userResult = await dbPool.query(
      'SELECT id FROM users WHERE phone = $1',
      ['09187654321']
    );
    
    if (userResult.rows.length > 0) {
      const userId = userResult.rows[0].id;
      
      // Insert sample addresses
      await dbPool.query(
        `INSERT INTO user_addresses 
         (user_id, title, recipient_name, phone, province, city, address, postal_code, is_default)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          userId,
          'خانه',
          'کاربر نمونه',
          '09187654321',
          'تهران',
          'تهران',
          'خیابان ولیعصر، پلاک ۱۰۰',
          '1234567890',
          true
        ]
      );
      
      console.log('✅ Sample address added for user');
    }
    
  } catch (error) {
    console.error('❌ Error seeding users:', error);
    throw error; // Re-throw to stop execution
  }
}

async function seedProducts() {
  console.log('📦 Seeding products...');
  
  try {
    // Insert sample products
    const products = [
      {
        name: 'گوشی موبایل سامسونگ Galaxy A54',
        description: 'گوشی موبایل سامسونگ مدل Galaxy A54 دو سیم کارت ظرفیت 128 گیگابایت',
        price: 1299000,
        quantity: 50,
        category: 'موبایل',
        has_iranian_product: false,
        guarantee_months: 18
      },
      {
        name: 'کفش ورزشی نایکی مدل Revolution 6',
        description: 'کفش ورزشی نایکی مردانه مدل Revolution 6 مناسب برای دویدن',
        price: 890000,
        quantity: 120,
        category: 'کفش ورزشی',
        has_iranian_product: false,
        guarantee_months: null
      },
      {
        name: 'روغن موتور 10W40 بهران',
        description: 'روغن موتور 10W40 ایرانی بهران مناسب برای خودروهای داخلی',
        price: 350000,
        quantity: 500,
        category: 'خودرو',
        has_iranian_product: true,
        guarantee_months: null
      },
      {
        name: 'لپ‌تاپ اپل مک‌بوک پرو 13 اینچ',
        description: 'لپ‌تاپ اپل مک‌بوک پرو 13 اینچ با چیپ M2 و 8 گیگ رم',
        price: 4590000,
        quantity: 15,
        category: 'لپ‌تاپ',
        has_iranian_product: false,
        guarantee_months: 12
      },
      {
        name: 'یخچال ساید بای ساید سامسونگ',
        description: 'یخچال ساید بای ساید سامسونگ مدل RS68 با ظرفیت 635 لیتر',
        price: 18900000,
        quantity: 8,
        category: 'لوازم خانگی',
        has_iranian_product: false,
        guarantee_months: 24
      }
    ];
    
    for (const product of products) {
      await dbPool.query(
        `INSERT INTO products 
         (name, description, price, quantity, category, has_iranian_product, guarantee_months)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          product.name,
          product.description,
          product.price,
          product.quantity,
          product.category,
          product.has_iranian_product,
          product.guarantee_months
        ]
      );
      
      console.log(`✅ Added: ${product.name}`);
    }
    
  } catch (error) {
    console.error('❌ Error seeding products:', error);
    throw error;
  }
}

async function seedDatabase() {
  console.log('🌱 Seeding database with sample data...');
  
  try {
    // Check if we need to drop existing data
    const existingProducts = await dbPool.query('SELECT COUNT(*) FROM products');
    const existingUsers = await dbPool.query('SELECT COUNT(*) FROM users');
    
    if (parseInt(existingProducts.rows[0].count) > 0 || parseInt(existingUsers.rows[0].count) > 0) {
      console.log('⚠️ Database already has data. Skipping seeding.');
      console.log('   Use: DROP DATABASE ecommerce_iran; CREATE DATABASE ecommerce_iran; to start fresh');
      return;
    }
    
    // Seed products first
    await seedProducts();
    
    // Then seed users
    await seedUsers();
    
    console.log('\n🎉 Database seeded successfully!');
    console.log('\n👤 Test users created:');
    console.log('- Admin: 09123456789 / Admin123!');
    console.log('- User:  09187654321 / User123!');
    console.log('\n📦 Sample products created:');
    console.log('- 5 products in different categories');
    console.log('- Iranian and non-Iranian products');
    console.log('- Different price ranges');
    console.log('\n🏠 Sample address added for user');
    console.log('\n🔑 You can now test authentication endpoints');
    
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  } finally {
    await dbPool.close();
  }
}

// Run seed if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedDatabase();
}

export { seedDatabase };