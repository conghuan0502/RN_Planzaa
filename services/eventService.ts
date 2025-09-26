import { apiService, CreateEventData, Event } from './api';

class EventService {
  async createEvent(eventData: CreateEventData): Promise<Event> {
    const formData = new FormData();
    const { poster, ...eventDetails } = eventData;

    // Append the poster file
    if (poster && poster.uri) {
      const posterFile = {
        uri: poster.uri,
        name: poster.name || 'poster.jpg',
        type: poster.type || 'image/jpeg',
      };
      formData.append('poster', posterFile as any);
    }

    // Append each field from eventDetails to formData
    Object.entries(eventDetails).forEach(([key, value]) => {
      if (value !== null && value !== undefined) {
        // For objects and arrays (like location or todoItems), stringify them.
        // For primitive values, append them directly.
        if (typeof value === 'object' || Array.isArray(value)) {
          formData.append(key, JSON.stringify(value));
        } else {
          formData.append(key, String(value));
        }
      }
    });

    return apiService.createEventForm(formData);
  }

  async getAllEvents(params?: any): Promise<{ events: Event[]; totalPages: number; currentPage: number; totalEvents: number }> {
    return apiService.getAllEvents(params);
  }

  async getEvent(eventId: string): Promise<Event> {
    return apiService.getEvent(eventId);
  }

  async updateEvent(eventId: string, eventData: Partial<CreateEventData>): Promise<Event> {
    return apiService.updateEvent(eventId, eventData);
  }

  async deleteEvent(eventId: string): Promise<void> {
    return apiService.deleteEvent(eventId);
  }

  async joinEvent(eventId: string): Promise<Event> {
    return apiService.joinEvent(eventId);
  }

  async getUserEvents(params?: any): Promise<{ events: Event[]; totalPages: number; currentPage: number; totalEvents: number }> {
    return apiService.getUserEvents(params);
  }
}

export default new EventService();
