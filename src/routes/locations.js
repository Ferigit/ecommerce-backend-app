import LocationRepository from '../repositories/location.repository.js';

class LocationController {
  constructor() {
    this.locationRepo = new LocationRepository();
  }

  // ==================== PROVINCES ====================
  
  async getProvinces(req) {
    try {
      const provinces = await this.locationRepo.getAllProvinces();
      
      return {
        status: 200,
        data: {
          provinces: provinces.map(p => ({
            id: p.id,
            name: p.name,
            nameFa: p.name_fa
          }))
        }
      };
    } catch (error) {
      console.error('Error in getProvinces:', error);
      return {
        status: 500,
        data: { error: 'خطا در دریافت لیست استان‌ها' }
      };
    }
  }
  
  async getProvince(req) {
    try {
      const { provinceId } = req.params || {};
      
      if (!provinceId) {
        return {
          status: 400,
          data: { error: 'شناسه استان الزامی است' }
        };
      }
      
      const province = await this.locationRepo.getProvinceById(provinceId);
      
      if (!province) {
        return {
          status: 404,
          data: { error: 'استان یافت نشد' }
        };
      }
      
      // Get cities for this province
      const cities = await this.locationRepo.getCitiesByProvinceId(provinceId);
      
      return {
        status: 200,
        data: {
          province: {
            id: province.id,
            name: province.name,
            nameFa: province.name_fa
          },
          cities: cities.map(c => ({
            id: c.id,
            name: c.name,
            nameFa: c.name_fa
          }))
        }
      };
    } catch (error) {
      console.error('Error in getProvince:', error);
      return {
        status: 500,
        data: { error: 'خطا در دریافت اطلاعات استان' }
      };
    }
  }

  // ==================== CITIES ====================
  
  async getCities(req) {
    try {
      const { provinceId } = req.query;
      
      if (!provinceId) {
        return {
          status: 400,
          data: { error: 'شناسه استان الزامی است' }
        };
      }
      
      const cities = await this.locationRepo.getCitiesByProvinceId(provinceId);
      
      return {
        status: 200,
        data: {
          cities: cities.map(c => ({
            id: c.id,
            name: c.name,
            nameFa: c.name_fa,
            provinceId: c.province_id
          }))
        }
      };
    } catch (error) {
      console.error('Error in getCities:', error);
      return {
        status: 500,
        data: { error: 'خطا در دریافت لیست شهرها' }
      };
    }
  }
  
  async searchCities(req) {
    try {
      const { q } = req.query;
      
      if (!q || q.trim().length < 2) {
        return {
          status: 400,
          data: { error: 'حداقل ۲ کاراکتر برای جستجو لازم است' }
        };
      }
      
      const cities = await this.locationRepo.searchCities(q.trim());
      
      return {
        status: 200,
        data: {
          cities: cities.map(c => ({
            id: c.id,
            name: c.name,
            nameFa: c.name_fa,
            provinceName: c.province_name_fa
          }))
        }
      };
    } catch (error) {
      console.error('Error in searchCities:', error);
      return {
        status: 500,
        data: { error: 'خطا در جستجوی شهر' }
      };
    }
  }
}

export default LocationController;

