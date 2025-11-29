import * as Calendar from 'expo-calendar';
import { Platform, Alert } from 'react-native';
import { Event } from '../types/event';

class CalendarService {
  /**
   * Request calendar permissions from the user
   */
  async requestCalendarPermissions(): Promise<boolean> {
    try {
      const { status } = await Calendar.requestCalendarPermissionsAsync();

      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Calendar access is needed to add events to your device calendar.',
          [{ text: 'OK' }]
        );
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error requesting calendar permissions:', error);
      return false;
    }
  }

  /**
   * Get the default calendar for the device
   */
  async getDefaultCalendar(): Promise<string | null> {
    try {
      const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);

      // Find the primary calendar
      let defaultCalendar = calendars.find(cal => cal.isPrimary);

      // If no primary calendar, use the first calendar
      if (!defaultCalendar && calendars.length > 0) {
        defaultCalendar = calendars[0];
      }

      // If still no calendar (Android), create one
      if (!defaultCalendar && Platform.OS === 'android') {
        const newCalendarId = await this.createCalendar();
        return newCalendarId;
      }

      return defaultCalendar?.id || null;
    } catch (error) {
      console.error('Error getting default calendar:', error);
      return null;
    }
  }

  /**
   * Create a new calendar (Android only)
   */
  async createCalendar(): Promise<string | null> {
    try {
      if (Platform.OS === 'android') {
        const defaultCalendarSource = {
          isLocalAccount: true,
          name: 'Planzaa Events',
          type: Calendar.CalendarAccessLevel.OWNER,
        };

        const newCalendarId = await Calendar.createCalendarAsync({
          title: 'Planzaa Events',
          color: '#3b82f6',
          entityType: Calendar.EntityTypes.EVENT,
          sourceId: defaultCalendarSource.name,
          source: defaultCalendarSource as any,
          name: 'Planzaa Events',
          ownerAccount: 'personal',
          accessLevel: Calendar.CalendarAccessLevel.OWNER,
        });

        console.log('✅ Created new calendar:', newCalendarId);
        return newCalendarId;
      }
      return null;
    } catch (error) {
      console.error('Error creating calendar:', error);
      return null;
    }
  }

  /**
   * Parse time string to hours and minutes
   */
  parseTime(timeStr: string): { hours: number; minutes: number } {
    try {
      const [time, period] = timeStr.split(' ');
      let [hours, minutes] = time.split(':').map(Number);

      if (period?.toLowerCase() === 'pm' && hours !== 12) {
        hours += 12;
      } else if (period?.toLowerCase() === 'am' && hours === 12) {
        hours = 0;
      }

      return { hours, minutes };
    } catch (error) {
      console.error('Error parsing time:', timeStr, error);
      return { hours: 0, minutes: 0 };
    }
  }

  /**
   * Add an event to the device calendar
   */
  async addEventToCalendar(event: Event): Promise<boolean> {
    try {
      console.log('📅 Adding event to calendar:', event.title);

      // Request permissions
      const hasPermission = await this.requestCalendarPermissions();
      if (!hasPermission) {
        return false;
      }

      // Get default calendar
      const calendarId = await this.getDefaultCalendar();
      if (!calendarId) {
        Alert.alert('Error', 'No calendar found on your device.');
        return false;
      }

      // Parse start date and time
      const startDate = new Date(event.startDate);
      const startTime = this.parseTime(event.startTime);
      startDate.setHours(startTime.hours, startTime.minutes, 0, 0);

      // Parse end date and time
      let endDate: Date;
      if (event.endDate) {
        endDate = new Date(event.endDate);
        const endTime = this.parseTime(event.endTime);
        endDate.setHours(endTime.hours, endTime.minutes, 0, 0);
      } else {
        // Default to 1 hour after start time
        endDate = new Date(startDate);
        endDate.setHours(endDate.getHours() + 1);
      }

      // Create the calendar event
      const eventDetails = {
        title: event.title,
        startDate: startDate,
        endDate: endDate,
        location: event.location?.address || '',
        notes: event.description,
        timeZone: 'GMT', // You might want to use the device's timezone
        alarms: [
          { relativeOffset: -60 }, // 1 hour before
          { relativeOffset: -1440 }, // 1 day before
        ],
      };

      const calendarEventId = await Calendar.createEventAsync(calendarId, eventDetails);

      console.log('✅ Event added to calendar with ID:', calendarEventId);

      Alert.alert(
        'Success',
        'Event has been added to your calendar!',
        [{ text: 'OK' }]
      );

      return true;
    } catch (error) {
      console.error('❌ Error adding event to calendar:', error);
      Alert.alert(
        'Error',
        'Failed to add event to calendar. Please try again.',
        [{ text: 'OK' }]
      );
      return false;
    }
  }

  /**
   * Check if an event already exists in the calendar
   */
  async isEventInCalendar(eventTitle: string, startDate: Date): Promise<boolean> {
    try {
      const hasPermission = await this.requestCalendarPermissions();
      if (!hasPermission) {
        return false;
      }

      // Search for events in the next 7 days
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + 7);

      const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);

      for (const calendar of calendars) {
        const events = await Calendar.getEventsAsync(
          [calendar.id],
          startDate,
          endDate
        );

        const found = events.some(event =>
          event.title === eventTitle &&
          new Date(event.startDate).getTime() === startDate.getTime()
        );

        if (found) {
          return true;
        }
      }

      return false;
    } catch (error) {
      console.error('Error checking if event exists in calendar:', error);
      return false;
    }
  }
}

export const calendarService = new CalendarService();
