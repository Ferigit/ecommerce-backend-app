import pg from 'pg';
const { Pool } = pg;
import { dbConfig } from '../config/database.js';

class DatabasePool {
  constructor() {
    console.log('Initializing database pool...');
    
    this.pool = new Pool(dbConfig);
    
    // Test connection on startup
    this.testConnection();
    
    // Setup error handling
    this.pool.on('error', (err) => {
      console.error('Unexpected database pool error:', err);
    });
  }
  
  async testConnection() {
    try {
      const client = await this.pool.connect();
      console.log('✅ Database connected successfully!');
      
      // Run a simple query to verify
      const result = await client.query('SELECT NOW()');
      console.log('Database time:', result.rows[0].now);
      
      client.release();
    } catch (error) {
      console.error('❌ Database connection failed:', error.message);
      console.log('\nTroubleshooting steps:');
      console.log('1. Is PostgreSQL running? (brew services start postgresql)');
      console.log('2. Check DB credentials in .env file');
      console.log('3. Check if database "ecommerce_iran" exists');
      console.log('4. Check if user has access rights');
      process.exit(1);
    }
  }
  
  async query(text, params) {
    const start = Date.now();
    
    try {
      const result = await this.pool.query(text, params);
      const duration = Date.now() - start;
      
      // Log slow queries (for learning)
      if (duration > 100) {
        console.log('Query executed:', {
          text: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
          duration: `${duration}ms`,
          rows: result.rowCount
        });
      }
      
      return result;
    } catch (error) {
      console.error('Database query error:', {
        error: error.message,
        query: text,
        params: params || 'none'
      });
      throw error;
    }
  }
  
  async getClient() {
    const client = await this.pool.connect();
    
    // Add query tracking to client
    const query = client.query;
    const release = client.release;
    
    // Track how many queries this client makes
    let queryCount = 0;
    
    // Override query method to track
    client.query = (...args) => {
      queryCount++;
      return query.apply(client, args);
    };
    
    // Override release method
    client.release = () => {
      if (queryCount > 5) {
        console.log(`Client released after ${queryCount} queries`);
      }
      
      // Reset to original
      client.query = query;
      client.release = release;
      
      return release.apply(client);
    };
    
    return client;
  }
  
  async close() {
    await this.pool.end();
    console.log('Database pool closed');
  }
}

// Create singleton instance
const dbPool = new DatabasePool();
export default dbPool;