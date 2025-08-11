import React, { createContext, useContext, useState, useCallback } from 'react';
import { Event, CreateEventData } from '../types/event';

interface EventContextType {
  events: Event[];
  addEvent: (eventData: CreateEventData) => Event;
  getEvents: () => Event[];
}

const EventContext = createContext<EventContextType | undefined>(undefined);

export function EventProvider({ children }: { children: React.ReactNode }) {
  const [events, setEvents] = useState<Event[]>([]);

  const addEvent = useCallback((eventData: CreateEventData): Event => {
    const newEvent: Event = {
      ...eventData,
      id: Math.random().toString(36).substring(7),
      createdAt: new Date().toISOString(),
      createdBy: 'current-user', // TODO: Replace with actual user ID
      coverImage: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30', // Default event image
    };

    setEvents(prevEvents => [...prevEvents, newEvent]);
    return newEvent;
  }, []);

  const getEvents = useCallback(() => {
    return events;
  }, [events]);

  return (
    <EventContext.Provider value={{ events, addEvent, getEvents }}>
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