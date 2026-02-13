import dbPool from '../../database/pool.js';

class LocationRepository {
  // ==================== PROVINCES ====================
  
  async getAllProvinces() {
    try {
      const result = await dbPool.query(
        'SELECT * FROM provinces ORDER BY name_fa'
      );
      
      return result.rows;
    } catch (error) {
      console.error('Error in getAllProvinces:', error);
      throw error;
    }
  }
  
  async getProvinceById(provinceId) {
    try {
      const result = await dbPool.query(
        'SELECT * FROM provinces WHERE id = $1',
        [provinceId]
      );
      
      return result.rows[0] || null;
    } catch (error) {
      console.error('Error in getProvinceById:', error);
      throw error;
    }
  }
  
  // ==================== CITIES ====================
  
  async getCitiesByProvinceId(provinceId) {
    try {
      const result = await dbPool.query(
        'SELECT * FROM cities WHERE province_id = $1 ORDER BY name_fa',
        [provinceId]
      );
      
      return result.rows;
    } catch (error) {
      console.error('Error in getCitiesByProvinceId:', error);
      throw error;
    }
  }
  
  async getCityById(cityId) {
    try {
      const result = await dbPool.query(
        `SELECT c.*, p.name_fa as province_name_fa, p.name as province_name
         FROM cities c
         JOIN provinces p ON c.province_id = p.id
         WHERE c.id = $1`,
        [cityId]
      );
      
      return result.rows[0] || null;
    } catch (error) {
      console.error('Error in getCityById:', error);
      throw error;
    }
  }
  
  async searchCities(query) {
    try {
      const result = await dbPool.query(
        `SELECT c.*, p.name_fa as province_name_fa
         FROM cities c
         JOIN provinces p ON c.province_id = p.id
         WHERE c.name_fa ILIKE $1 OR c.name ILIKE $1
         ORDER BY c.name_fa
         LIMIT 50`,
        [`%${query}%`]
      );
      
      return result.rows;
    } catch (error) {
      console.error('Error in searchCities:', error);
      throw error;
    }
  }
}

export default LocationRepository;

