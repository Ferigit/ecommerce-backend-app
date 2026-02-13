// src/database/pool.js
import pg from 'pg';
const { Pool } = pg;

class DatabasePool {
  constructor() {
    // Configuration based on environment
    // Support both DATABASE_URL (used by Render, Railway, etc.) and individual variables
    const config = process.env.DATABASE_URL ? {
      // Production: Use DATABASE_URL (connection string from hosting provider)
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' 
        ? { rejectUnauthorized: false } 
        : false,
      max: process.env.DB_POOL_MAX || 10, // Free tiers have connection limits
      min: process.env.DB_POOL_MIN || 2,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000, // Longer timeout for production
    } : {
      // Development: Use individual environment variables
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      database: process.env.DB_NAME || 'ecommerce_iran',
      user: process.env.DB_USER || 'macbook',
      password: process.env.DB_PASSWORD || 'postgres',
      
      // Pool configuration (مهم!)
      max: process.env.DB_POOL_MAX || 20,
      min: process.env.DB_POOL_MIN || 4,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
      
      ssl: false
    };
    
    console.log(`Database connecting in ${process.env.NODE_ENV || 'development'} mode...`);
    this.pool = new Pool(config);
    
    // Event listeners for pool health
    this.pool.on('connect', (client) => {
      console.log('New database connection established');
    });
    
    this.pool.on('error', (err, client) => {
      console.error('Unexpected database error:', err);
    });
    
    this.pool.on('remove', (client) => {
      console.log('Database connection removed');
    });
    
    // Test connection on startup
    this.testConnection();
  }
  
  async testConnection() {
    try {
      const client = await this.pool.connect();
      const result = await client.query('SELECT NOW()');
      console.log('Database connected successfully:', result.rows[0].now);
      client.release();
    } catch (error) {
      console.error('Database connection failed:', error);
      process.exit(1); // Exit if DB is critical
    }
  }
  
  async query(text, params) {
    const start = Date.now();
    
    try {
      const result = await this.pool.query(text, params);
      const duration = Date.now() - start;
      
      // Log slow queries
      if (duration > 1000) { // بیش از ۱ ثانیه
        console.warn('Slow query detected:', {
          text,
          duration: `${duration}ms`,
          rows: result.rowCount
        });
      }
      
      return result;
    } catch (error) {
      console.error('Database query error:', {
        error: error.message,
        query: text,
        params
      });
      throw error;
    }
  }
  
  // Get a client for transactions
  async getClient() {
    const client = await this.pool.connect();
    
    // Add query method to client with profiling
    const query = client.query;
    const release = client.release;
    
    // Track queries for this client
    const queries = [];
    const startTime = Date.now();
    
    // Override query method
    client.query = (...args) => {
      const start = Date.now();
      return query.apply(client, args)
        .then(result => {
          const duration = Date.now() - start;
          queries.push({
            text: args[0],
            duration,
            rows: result.rowCount
          });
          return result;
        });
    };
    
    // Override release method
    client.release = () => {
      const totalDuration = Date.now() - startTime;
      
      // Log if this client had many or slow queries
      if (queries.length > 10 || totalDuration > 5000) {
        console.log('Client query summary:', {
          totalQueries: queries.length,
          totalDuration: `${totalDuration}ms`,
          avgDuration: `${totalDuration / queries.length}ms`,
          queries: queries.map(q => q.text.substring(0, 100))
        });
      }
      
      // Reset to original
      client.query = query;
      client.release = release;
      
      return release.apply(client);
    };
    
    return client;
  }
  
  // Transaction helper
  async transaction(callback) {
    const client = await this.getClient();
    
    try {
      await client.query('BEGIN');
      
      const result = await callback(client);
      
      await client.query('COMMIT');
      client.release();
      
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      client.release();
      throw error;
    }
  }
  
  async close() {
    await this.pool.end();
    console.log('Database pool closed');
  }
}

// Singleton instance
const dbPool = new DatabasePool();
export default dbPool;