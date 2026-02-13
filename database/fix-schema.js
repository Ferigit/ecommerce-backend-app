import dbPool from './pool.js';

async function fixSchema() {
  console.log('🔧 Fixing database schema...');
  
  try {
    // Fix products table
    await dbPool.query(`
      ALTER TABLE products 
      ALTER COLUMN price TYPE DECIMAL(12, 2)
    `);
    console.log('✅ Fixed products.price column');
    
    // Fix orders table
    await dbPool.query(`
      ALTER TABLE orders 
      ALTER COLUMN total_amount TYPE DECIMAL(12, 2)
    `);
    console.log('✅ Fixed orders.total_amount column');
    
    // Fix order_items table
    await dbPool.query(`
      ALTER TABLE order_items 
      ALTER COLUMN price TYPE DECIMAL(12, 2)
    `);
    console.log('✅ Fixed order_items.price column');
    
    console.log('\n🎉 Schema fixed successfully!');
    console.log('\n📈 New limits:');
    console.log('- Maximum price: 9,999,999,999.99 تومان');
    console.log('- That\'s about 10 billion تومان!');
    
  } catch (error) {
    console.error('❌ Error fixing schema:', error.message);
    
    if (error.message.includes('does not exist')) {
      console.log('\n💡 Tip: Make sure you\'ve created the tables first!');
      console.log('Run: psql -d ecommerce_iran -f database/schema.sql');
    }
  } finally {
    await dbPool.close();
  }
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  fixSchema();
}

export { fixSchema };