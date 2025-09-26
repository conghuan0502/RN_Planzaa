import { apiService } from './api';

class LocationService {
  async searchLocations(query: string, limit?: number): Promise<any> {
    return apiService.searchLocations(query, limit);
  }

  async reverseGeocode(latitude: number, longitude: number): Promise<any> {
    return apiService.reverseGeocode(latitude, longitude);
  }

  async nearbyLocations(latitude: number, longitude: number): Promise<any> {
    return apiService.nearbyLocations(latitude, longitude);
  }
}

export default new LocationService();
