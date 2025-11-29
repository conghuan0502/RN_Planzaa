import { apiService, CreateEventData, Event } from './api';

class EventService {
  async createEvent(eventData: CreateEventData): Promise<Event> {
    const formData = new FormData();
    const { poster, ...eventDetails } = eventData;

    // Log the event data being sent
    console.log('📤 EventService: Creating event with data:', {
      ...eventDetails,
      spotifyPlaylist: eventDetails.spotifyPlaylist ? {
        id: eventDetails.spotifyPlaylist.id,
        name: eventDetails.spotifyPlaylist.name,
        owner: eventDetails.spotifyPlaylist.owner,
        trackCount: eventDetails.spotifyPlaylist.trackCount
      } : null
    });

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
        // Map frontend field names to backend field names
        let backendKey = key;
        if (key === 'hasImageAlbum') {
          backendKey = 'isAlbumImageEnable';
        }

        // For objects and arrays (like location or todoItems), stringify them.
        // For primitive values, append them directly.
        if (typeof value === 'object' || Array.isArray(value)) {
          const stringified = JSON.stringify(value);
          formData.append(backendKey, stringified);

          // Log Spotify playlist specifically
          if (key === 'spotifyPlaylist') {
            console.log('📤 EventService: Appending spotifyPlaylist to FormData:', stringified);
          }
        } else {
          formData.append(backendKey, String(value));

          // Log image album specifically
          if (key === 'hasImageAlbum' || key === 'hasWeather' || key === 'hasTodoList') {
            console.log(`📤 EventService: Appending ${key} (as ${backendKey}) to FormData:`, value, 'as string:', String(value));
          }
        }
      }
    });

    console.log('📤 EventService: FormData prepared, sending to API...');
    return apiService.createEventForm(formData);
  }

  async getAllEvents(params?: any): Promise<{ events: Event[]; totalPages: number; currentPage: number; totalEvents: number }> {
    return apiService.getAllEvents(params);
  }

  async getEvent(eventId: string): Promise<Event> {
    return apiService.getEvent(eventId);
  }

  async updateEvent(eventId: string, eventData: Partial<CreateEventData>): Promise<Event> {
    // Map frontend field names to backend field names
    const mappedData: any = { ...eventData };
    if ('hasImageAlbum' in mappedData) {
      mappedData.isAlbumImageEnable = mappedData.hasImageAlbum;
      delete mappedData.hasImageAlbum;
    }
    return apiService.updateEvent(eventId, mappedData);
  }

  async updateEventWithPoster(eventId: string, eventData: Partial<CreateEventData>, poster: { uri: string; name: string; type: string }): Promise<Event> {
    const formData = new FormData();

    console.log('📤 EventService: Updating event with poster');

    // Append the poster file - MUST be first for some backends
    const posterFile = {
      uri: poster.uri,
      name: poster.name,
      type: poster.type,
    };

    // Log the exact posterFile object being appended
    console.log('📎 PosterFile object:', JSON.stringify(posterFile, null, 2));
    formData.append('poster', posterFile as any);
    console.log('✅ Poster appended to FormData as first field');

    // Append other event fields
    let fieldCount = 0;
    Object.entries(eventData).forEach(([key, value]) => {
      if (value !== null && value !== undefined) {
        // Map frontend field names to backend field names
        let backendKey = key;
        if (key === 'hasImageAlbum') {
          backendKey = 'isAlbumImageEnable';
        }

        if (typeof value === 'object' || Array.isArray(value)) {
          formData.append(backendKey, JSON.stringify(value));
        } else {
          formData.append(backendKey, String(value));
        }
        fieldCount++;
      }
    });

    console.log(`📤 EventService: FormData prepared with poster + ${fieldCount} fields`);
    console.log('📤 EventService: Sending FormData to API for event:', eventId);
    return apiService.updateEventForm(eventId, formData);
  }

  async deleteEvent(eventId: string): Promise<void> {
    return apiService.deleteEvent(eventId);
  }

  async joinEvent(eventId: string, status?: 'yes' | 'no' | 'maybe'): Promise<Event> {
    return apiService.joinEvent(eventId, status);
  }

  async updateRSVP(eventId: string, status: 'yes' | 'no' | 'maybe'): Promise<Event> {
    return apiService.updateRSVP(eventId, status);
  }

  async leaveEvent(eventId: string): Promise<void> {
    return apiService.leaveEvent(eventId);
  }

  async joinEventByInviteLink(inviteLink: string, status?: 'yes' | 'no' | 'maybe'): Promise<Event> {
    return apiService.joinEventByInviteLink(inviteLink, status);
  }

  async getUserEvents(params?: any): Promise<{ events: Event[]; totalPages: number; currentPage: number; totalEvents: number }> {
    return apiService.getUserEvents(params);
  }

  async getTodos(eventId: string): Promise<{ todos: any[]; stats: any; overdue: any[] }> {
    return apiService.getTodos(eventId);
  }

  async addTodo(eventId: string, todoData: any): Promise<any> {
    return apiService.addTodo(eventId, todoData);
  }

  async updateTodo(eventId: string, todoId: string, updates: any): Promise<any> {
    return apiService.updateTodo(eventId, todoId, updates);
  }

  async deleteTodo(eventId: string, todoId: string): Promise<void> {
    return apiService.deleteTodo(eventId, todoId);
  }

  // ===== Image Album Methods =====

  /**
   * Get all images from an event's album
   */
  async getAlbumImages(eventId: string): Promise<{ images: any[]; count: number }> {
    console.log('📸 EventService: Fetching album images for event:', eventId);
    return apiService.getAlbumImages(eventId);
  }

  /**
   * Upload a single image to event album
   */
  async uploadAlbumImage(
    eventId: string,
    image: { uri: string; name?: string; type?: string },
    description?: string
  ): Promise<any> {
    console.log('📸 EventService: Uploading single image to album for event:', eventId);

    const formData = new FormData();

    // Append the image file
    const imageFile = {
      uri: image.uri,
      name: image.name || 'photo.jpg',
      type: image.type || 'image/jpeg',
    };
    formData.append('image', imageFile as any);

    // Append description if provided
    if (description) {
      formData.append('description', description);
    }

    console.log('📸 Uploading image:', { name: imageFile.name, type: imageFile.type, hasDescription: !!description });
    return apiService.uploadAlbumImage(eventId, formData);
  }

  /**
   * Upload multiple images to event album
   */
  async uploadAlbumImagesMultiple(
    eventId: string,
    images: Array<{ uri: string; name?: string; type?: string }>
  ): Promise<{ images: any[]; count: number }> {
    console.log('📸 EventService: Uploading multiple images to album for event:', eventId, '- Count:', images.length);

    const formData = new FormData();

    // Append each image file
    images.forEach((image, index) => {
      const imageFile = {
        uri: image.uri,
        name: image.name || `photo${index + 1}.jpg`,
        type: image.type || 'image/jpeg',
      };
      formData.append('images', imageFile as any);
    });

    console.log('📸 Uploading', images.length, 'images');
    return apiService.uploadAlbumImagesMultiple(eventId, formData);
  }

  /**
   * Update image description
   */
  async updateAlbumImageDescription(
    eventId: string,
    imageId: string,
    description: string
  ): Promise<any> {
    console.log('📸 EventService: Updating image description:', { eventId, imageId, description });
    return apiService.updateAlbumImageDescription(eventId, imageId, description);
  }

  /**
   * Delete an image from event album
   */
  async deleteAlbumImage(eventId: string, imageId: string): Promise<void> {
    console.log('📸 EventService: Deleting image:', { eventId, imageId });
    return apiService.deleteAlbumImage(eventId, imageId);
  }
}

export default new EventService();
