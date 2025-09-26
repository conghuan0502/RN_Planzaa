import { apiService } from './api';

class WeatherService {
  async getForecast(latitude: number, longitude: number, startDate: string, endDate: string): Promise<any> {
    return apiService.getWeatherForecast(latitude, longitude, startDate, endDate);
  }
}

export default new WeatherService();
