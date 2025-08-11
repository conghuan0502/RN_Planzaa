import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { Event, CreateEventData } from '../types/event';

interface EventContextType {
  events: Event[];
  addEvent: (eventData: CreateEventData) => Event;
  updateEvent: (eventId: string, updates: Partial<Event>) => Event | null;
  deleteEvent: (eventId: string) => boolean;
  getEvents: () => Event[];
  getRecentEvents: (limit?: number) => Event[];
  getUpcomingEvents: (limit?: number) => Event[];
  getEventsByUser: (userId: string) => Event[];
  getNewEvents: (limit?: number) => Event[];
  refreshEvents: () => void;
  isNewEvent: (event: Event) => boolean;
  hasNewEvents: () => boolean;
  markEventAsSeen: (eventId: string) => void;
}

const EventContext = createContext<EventContextType | undefined>(undefined);

// Utility function to check if an event is new (created within last 24 hours)
const isNewEvent = (event: Event): boolean => {
  const eventDate = new Date(event.createdAt);
  const now = new Date();
  const diffInHours = (now.getTime() - eventDate.getTime()) / (1000 * 60 * 60);
  return diffInHours < 24;
};

// Utility function to sort events by creation date (newest first)
const sortEventsByCreation = (events: Event[]): Event[] => {
  return [...events].sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
};

// Utility function to sort events by date (upcoming first)
const sortEventsByDate = (events: Event[]): Event[] => {
  return [...events].sort((a, b) => {
    const dateA = new Date(a.date);
    const dateB = new Date(b.date);
    return dateA.getTime() - dateB.getTime();
  });
};

export function EventProvider({ children }: { children: React.ReactNode }) {
  const [events, setEvents] = useState<Event[]>([
    // Sample events for demonstration
    {
      id: '1',
      title: 'Team Building Workshop',
      date: 'Mon, Dec 23, 2024',
      startTime: '9:00 AM',
      endTime: '5:00 PM',
      location: 'Conference Room A, Tech Hub',
      description: 'Join us for an exciting team building workshop where we\'ll strengthen collaboration, improve communication, and build lasting relationships. Activities include trust exercises, problem-solving challenges, and team games.',
      dressCode: 'Business Casual',
      rsvpOption: 'Yes',
      createdAt: new Date().toISOString(),
      createdBy: 'current-user',
      coverImage: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&h=600&fit=crop',
      rsvpRequired: true,
      isPublic: true,
      maxAttendees: 50,
    },
    {
      id: '2',
      title: 'Product Launch Party',
      date: 'Fri, Dec 27, 2024',
      startTime: '7:00 PM',
      endTime: '11:00 PM',
      location: 'Downtown Event Center',
      description: 'Celebrate the launch of our latest product with food, drinks, and networking. Meet industry leaders and potential partners while enjoying live music and entertainment.',
      dressCode: 'Cocktail Attire',
      rsvpOption: 'Maybe',
      createdAt: new Date().toISOString(),
      createdBy: 'current-user',
      coverImage: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=800&h=600&fit=crop',
      rsvpRequired: true,
      isPublic: true,
      maxAttendees: 100,
    },
    {
      id: '3',
      title: 'Holiday Networking Mixer',
      date: 'Wed, Dec 25, 2024',
      startTime: '6:00 PM',
      endTime: '9:00 PM',
      location: 'The Grand Hotel Ballroom',
      description: 'Connect with professionals in your industry during this festive holiday networking event. Enjoy holiday treats, warm beverages, and meaningful conversations.',
      dressCode: 'Holiday Festive',
      rsvpOption: null,
      createdAt: new Date().toISOString(),
      createdBy: 'current-user',
      coverImage: 'https://images.unsplash.com/photo-1540317580384-e5d43867caa6?w=800&h=600&fit=crop',
      rsvpRequired: false,
      isPublic: false,
      maxAttendees: 30,
    },
  ]);

  // Sort events by creation date (newest first) whenever events change
  useEffect(() => {
    setEvents(prevEvents => sortEventsByCreation(prevEvents));
  }, []);

  const addEvent = useCallback((eventData: CreateEventData): Event => {
    const newEvent: Event = {
      ...eventData,
      id: Math.random().toString(36).substring(7),
      createdAt: new Date().toISOString(),
      createdBy: 'current-user', // TODO: Replace with actual user ID from AuthContext
      coverImage: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30', // Default event image
      // Set default values for new fields if not provided
      rsvpRequired: eventData.rsvpRequired ?? true,
      isPublic: eventData.isPublic ?? true,
      maxAttendees: eventData.maxAttendees,
    };

    setEvents(prevEvents => {
      const updatedEvents = [newEvent, ...prevEvents];
      return sortEventsByCreation(updatedEvents);
    });
    
    // Trigger a refresh to update the UI immediately
    setTimeout(() => {
      setEvents(prevEvents => sortEventsByCreation(prevEvents));
    }, 100);
    
    return newEvent;
  }, []);

  const updateEvent = useCallback((eventId: string, updates: Partial<Event>): Event | null => {
    setEvents(prevEvents => 
      prevEvents.map(event => 
        event.id === eventId ? { ...event, ...updates } : event
      )
    );
    const updatedEvent = events.find(e => e.id === eventId);
    return updatedEvent ? { ...updatedEvent, ...updates } : null;
  }, [events]);

  const deleteEvent = useCallback((eventId: string) => {
    setEvents(prevEvents => prevEvents.filter(event => event.id !== eventId));
    return true;
  }, []);

  const getEvents = useCallback(() => {
    return events;
  }, [events]);

  const getRecentEvents = useCallback((limit: number = 10) => {
    return events.slice(0, limit);
  }, [events]);

  const getUpcomingEvents = useCallback((limit: number = 8) => {
    const now = new Date();
    const upcoming = events
      .filter(event => {
        const eventDate = new Date(event.date);
        return eventDate > now;
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    return upcoming.slice(0, limit);
  }, [events]);

  const getNewEvents = useCallback((limit: number = 5) => {
    return events
      .filter(isNewEvent)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, limit);
  }, [events]);

  const getEventsByUser = useCallback((userId: string) => {
    return events.filter(event => event.createdBy === userId);
  }, [events]);

  const hasNewEvents = useCallback(() => {
    return events.some(isNewEvent);
  }, [events]);

  const markEventAsSeen = useCallback((eventId: string) => {
    // This function can be used to mark events as seen in the future
    // For now, it just triggers a re-render
    setEvents(prevEvents => [...prevEvents]);
  }, []);

  const refreshEvents = useCallback(() => {
    // This function can be used to refresh events from an API in the future
    // For now, it just triggers a re-render and sorts events
    setEvents(prevEvents => sortEventsByCreation(prevEvents));
  }, []);

  return (
    <EventContext.Provider value={{ 
      events, 
      addEvent, 
      updateEvent, 
      deleteEvent, 
      getEvents, 
      getRecentEvents, 
      getUpcomingEvents,
      getEventsByUser,
      getNewEvents,
      refreshEvents,
      isNewEvent,
      hasNewEvents,
      markEventAsSeen
    }}>
      {children}
    </EventContext.Provider>
  );
}

export function useEvents() {
  const context = useContext(EventContext);
  if (context === undefined) {
    throw new Error('useEvents must be used within an EventProvider');
  }
  return context;
} 