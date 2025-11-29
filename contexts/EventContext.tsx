import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { Event, CreateEventData } from '../types/event';

interface EventContextType {
  events: Event[];
  userEvents: Event[];
  addEvent: (eventData: CreateEventData) => Event;
  updateEvent: (eventId: string, updates: Partial<Event>) => Event | null;
  deleteEvent: (eventId: string) => boolean;
  getEvents: () => Event[];
  getRecentEvents: (limit?: number) => Event[];
  getUpcomingEvents: (limit?: number) => Event[];
  getPastEvents: (limit?: number) => Event[];
  getJoinedEvents: (limit?: number) => Event[];
  getEventsByUser: (userId: string) => Event[];
  getNewEvents: (limit?: number) => Event[];
  refreshEvents: (force?: boolean) => Promise<void>;
  refreshUserEvents: () => Promise<void>;
  loadMoreEvents: () => Promise<void>;
  loadMoreUserEvents: () => Promise<void>;
  joinEventByInviteLink: (inviteLink: string, status?: 'yes' | 'no' | 'maybe') => Promise<Event>;
  isNewEvent: (event: Event) => boolean;
  hasNewEvents: () => boolean;
  markEventAsSeen: (eventId: string) => void;
  hasMoreEvents: boolean;
  hasMoreUserEvents: boolean;
  loading: boolean;
  loadingMore: boolean;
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
    const dateA = new Date(a.startDate);
    const dateB = new Date(b.startDate);
    return dateA.getTime() - dateB.getTime();
  });
};

// Utility function to transform API event to frontend format
const transformApiEvent = (apiEvent: any): Event => {
  console.log('🔄 Transforming API Event:', apiEvent._id || apiEvent.id);
  console.log('📋 Raw API Event Data - Event ID:', apiEvent._id || apiEvent.id);
  
  // Debug: Log raw participants data
  if (Array.isArray(apiEvent.participants) && apiEvent.participants.length > 0) {
    console.log('🔍 transformApiEvent - Raw participants for event', apiEvent._id || apiEvent.id);
    console.log('📊 Raw participants:', JSON.stringify(apiEvent.participants, null, 2));
  }

  const transformedEvent = {
    _id: apiEvent._id,
    id: apiEvent._id || apiEvent.id,
    title: apiEvent.title,
    description: apiEvent.description,
    startDate: apiEvent.startDate,
    endDate: apiEvent.endDate,
    startTime: apiEvent.startTime,
    endTime: apiEvent.endTime,
    location: apiEvent.location,
    creator: typeof apiEvent.creator === 'string' ? { _id: apiEvent.creator, name: 'Unknown', email: '' } : apiEvent.creator,
    organizer: typeof apiEvent.creator === 'string' ? apiEvent.creator : (apiEvent.creator?._id || 'Unknown'),
    participants: Array.isArray(apiEvent.participants) ? apiEvent.participants.map((p: any) => {
      // Preserve the actual RSVP status from the API
      const participant = {
        user: typeof p === 'string' ? { _id: p, name: 'Unknown', email: '' } : (p.user || p),
        status: p.status || 'yes' as const,
        joinedAt: p.joinedAt || new Date().toISOString()
      };
      console.log('👤 Transformed participant:', {
        userId: typeof participant.user === 'string' ? participant.user : (participant.user?._id || participant.user?.id),
        status: participant.status,
        originalStatus: p.status
      });
      return participant;
    }) : [],
    maxParticipants: apiEvent.maxParticipants,
    maxAttendees: apiEvent.maxParticipants,
    poster: apiEvent.poster,
    category: apiEvent.category,
    tags: apiEvent.tags || [],
    isPublic: apiEvent.isPublic,
    rsvpRequired: apiEvent.rsvpRequired,
    rsvpOption: apiEvent.userParticipantStatus || null,
    dressCode: apiEvent.dressCode,
    hasImageAlbum: apiEvent.isAlbumImageEnable !== undefined ? apiEvent.isAlbumImageEnable : (apiEvent.hasImageAlbum !== undefined ? apiEvent.hasImageAlbum : (apiEvent.imageAlbum && apiEvent.imageAlbum.length > 0)),
    hasWeather: apiEvent.hasWeather !== undefined ? apiEvent.hasWeather : !!apiEvent.weather,
    hasTodoList: apiEvent.hasTodoList !== undefined ? apiEvent.hasTodoList : (apiEvent.todoList && apiEvent.todoList.length > 0),
    todoItems: apiEvent.todoList || [],
    todoList: apiEvent.todoList || [],
    spotifyPlaylist: apiEvent.spotifyPlaylist,
    attendees: Array.isArray(apiEvent.participants) ? apiEvent.participants.map((p: any) => ({
      id: typeof p === 'string' ? p : p._id || p.id,
      userId: typeof p === 'string' ? p : (p._id || p.id),
      userName: typeof p === 'string' ? 'Unknown' : (p.name || 'Unknown'),
      userEmail: typeof p === 'string' ? '' : (p.email || ''),
      rsvpStatus: 'Yes' as const,
      rsvpDate: new Date().toISOString()
    })) : [],
    inviteLink: apiEvent.inviteLink,
    weather: apiEvent.weather,
    imageAlbum: apiEvent.imageAlbum,
    status: apiEvent.status,
    confirmedParticipantsCount: apiEvent.confirmedParticipantsCount,
    formattedStartDateTime: apiEvent.formattedStartDateTime,
    formattedEndDateTime: apiEvent.formattedEndDateTime,
    durationMinutes: apiEvent.durationMinutes,
    todoStats: apiEvent.todoStats,
    overdueTodos: apiEvent.overdueTodos,
    userParticipantStatus: apiEvent.userParticipantStatus,
    userJoinedAt: apiEvent.userJoinedAt,
    createdAt: apiEvent.createdAt,
    updatedAt: apiEvent.updatedAt
  };
  
  console.log('✅ Transformed Event - ID:', transformedEvent.id, 'Title:', transformedEvent.title);
  return transformedEvent;
};

export function EventProvider({ children }: { children: React.ReactNode }) {
  const [events, setEvents] = useState<Event[]>([]);
  const [userEvents, setUserEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMoreEvents, setHasMoreEvents] = useState(true);
  const [hasMoreUserEvents, setHasMoreUserEvents] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [currentUserPage, setCurrentUserPage] = useState(1);
  const [lastFetchTime, setLastFetchTime] = useState<number>(0);
  const [lastUserFetchTime, setLastUserFetchTime] = useState<number>(0);

  // Sort events by creation date (newest first) whenever events change
  useEffect(() => {
    setEvents(prevEvents => sortEventsByCreation(prevEvents));
  }, []);

  const addEvent = useCallback((eventData: CreateEventData): Event => {
    const { poster, ...eventDetails } = eventData;
    const newEvent: Event = {
      ...eventDetails,
      id: Math.random().toString(36).substring(7),
      createdAt: new Date().toISOString(),
      creator: {
        _id: 'current-user',
        name: 'Current User',
        email: 'user@example.com'
      }, // TODO: Replace with actual user data from AuthContext
      // Set default values for new fields if not provided
      rsvpRequired: eventData.rsvpRequired ?? true,
      isPublic: eventData.isPublic ?? true,
      maxParticipants: eventData.maxAttendees,
      hasImageAlbum: eventData.hasImageAlbum ?? false,
      hasWeather: eventData.hasWeather ?? false,
      hasTodoList: (eventData as any).hasTodoList ?? false,
      todoItems: (eventData as any).todoItems ?? [],
      participants: [],
      tags: [],
      category: '',
      updatedAt: new Date().toISOString()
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
        const eventDate = new Date(event.startDate);
        return eventDate > now;
      })
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());

    return upcoming.slice(0, limit);
  }, [events]);

  const getPastEvents = useCallback((limit: number = 8) => {
    const now = new Date();
    const past = events
      .filter(event => {
        const eventDate = new Date(event.startDate);
        return eventDate <= now;
      })
      .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());

    return past.slice(0, limit);
  }, [events]);

  const getNewEvents = useCallback((limit: number = 5) => {
    return events
      .filter(isNewEvent)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, limit);
  }, [events]);

  const getJoinedEvents = useCallback((limit: number = 8) => {
    // Joined events are those where current user has a participant status exposed by the API
    const joined = events.filter(e => typeof e.userParticipantStatus === 'string' && e.userParticipantStatus.length > 0);
    return sortEventsByDate(joined).slice(0, limit);
  }, [events]);

  const getEventsByUser = useCallback((userId: string) => {
    return events.filter(event => event.creator?._id === userId);
  }, [events]);

  const hasNewEvents = useCallback(() => {
    return events.some(isNewEvent);
  }, [events]);

  const markEventAsSeen = useCallback((eventId: string) => {
    // This function can be used to mark events as seen in the future
    // For now, it just triggers a re-render
    setEvents(prevEvents => [...prevEvents]);
  }, []);

  const refreshEvents = useCallback(async (force: boolean = false) => {
    // Throttle API calls - only allow one call per 5 seconds (unless forced)
    const now = Date.now();
    if (!force && now - lastFetchTime < 5000) {
      console.log('🚫 Throttled: Events refresh called too soon, skipping');
      return;
    }

    setLoading(true);
    setCurrentPage(1);
    setLastFetchTime(now);
    
    try {
      console.log('🔄 Fetching events from API...');
      // Import the API service dynamically to avoid circular dependencies
      const { apiService } = await import('../services/api');
      
      // Fetch both created and joined events
      const [myEventsResponse, joinedEventsResponse] = await Promise.all([
        apiService.getMyEvents({ page: 1, limit: 20 }),
        apiService.getJoinedEvents({ page: 1, limit: 20 })
      ]);

      // Transform and combine events
      const myEvents = (myEventsResponse.events || []).map(transformApiEvent);
      const joinedEvents = (joinedEventsResponse.events || []).map(transformApiEvent);
      
      // Debug: Log API responses
      console.log('🔄 EventContext - API Response Debug:');
      console.log('📊 My Events Count:', myEventsResponse.events?.length || 0);
      console.log('📊 Joined Events Count:', joinedEventsResponse.events?.length || 0);
      console.log('🔄 Transformed My Events:', myEvents.length);
      console.log('🔄 Transformed Joined Events:', joinedEvents.length);
      
      // Combine events and remove duplicates
      const allEvents = [...myEvents, ...joinedEvents];
      const uniqueEvents = allEvents.filter((event, index, self) => 
        index === self.findIndex(e => e._id === event._id)
      );

      console.log('🔄 Final unique events:', uniqueEvents.length);
      setEvents(uniqueEvents);
      setHasMoreEvents(myEventsResponse.pagination?.hasNextPage || joinedEventsResponse.pagination?.hasNextPage || false);
    } catch (error) {
      console.error('Failed to fetch events:', error);
      // Keep existing events if fetch fails
    } finally {
      setLoading(false);
    }
  }, [lastFetchTime]);

  const refreshUserEvents = useCallback(async () => {
    // Throttle API calls - only allow one call per 5 seconds
    const now = Date.now();
    if (now - lastUserFetchTime < 5000) {
      console.log('🚫 Throttled: User events refresh called too soon, skipping');
      return;
    }

    setCurrentUserPage(1);
    setLastUserFetchTime(now);
    
    try {
      console.log('🔄 Fetching user events from API...');
      // Import the API service dynamically to avoid circular dependencies
      const { apiService } = await import('../services/api');
      const response = await apiService.getMyEvents({ page: 1, limit: 20 });

      const transformedEvents = (response.events || []).map(transformApiEvent);
      
      // Debug: Log user events response
      console.log('👤 EventContext - User Events Response:');
      console.log('📊 User Events Count:', response.events?.length || 0);
      console.log('🔄 Transformed User Events:', transformedEvents.length);
      
      setUserEvents(transformedEvents);
      setHasMoreUserEvents(response.pagination?.hasNextPage || false);
    } catch (error) {
      console.error('Failed to fetch user events:', error);
      // Keep existing user events if fetch fails
    }
  }, [lastUserFetchTime]);

  const loadMoreEvents = useCallback(async () => {
    if (loadingMore || !hasMoreEvents) return;
    
    setLoadingMore(true);
    try {
      const { apiService } = await import('../services/api');
      const nextPage = currentPage + 1;
      
      const [myEventsResponse, joinedEventsResponse] = await Promise.all([
        apiService.getMyEvents({ page: nextPage, limit: 20 }),
        apiService.getJoinedEvents({ page: nextPage, limit: 20 })
      ]);

      const myEvents = (myEventsResponse.events || []).map(transformApiEvent);
      const joinedEvents = (joinedEventsResponse.events || []).map(transformApiEvent);
      
      const newEvents = [...myEvents, ...joinedEvents];
      const uniqueNewEvents = newEvents.filter((event, index, self) => 
        index === self.findIndex(e => e._id === event._id)
      );

      setEvents(prevEvents => {
        const combined = [...prevEvents, ...uniqueNewEvents];
        return combined.filter((event, index, self) => 
          index === self.findIndex(e => e._id === event._id)
        );
      });
      
      setCurrentPage(nextPage);
      setHasMoreEvents(myEventsResponse.pagination?.hasNextPage || joinedEventsResponse.pagination?.hasNextPage || false);
    } catch (error) {
      console.error('Failed to load more events:', error);
    } finally {
      setLoadingMore(false);
    }
  }, [currentPage, hasMoreEvents, loadingMore]);

  const loadMoreUserEvents = useCallback(async () => {
    if (loadingMore || !hasMoreUserEvents) return;
    
    setLoadingMore(true);
    try {
      const { apiService } = await import('../services/api');
      const nextPage = currentUserPage + 1;
      
      const response = await apiService.getMyEvents({ page: nextPage, limit: 20 });
      const newEvents = (response.events || []).map(transformApiEvent);
      
      setUserEvents(prevEvents => [...prevEvents, ...newEvents]);
      setCurrentUserPage(nextPage);
      setHasMoreUserEvents(response.pagination?.hasNextPage || false);
    } catch (error) {
      console.error('Failed to load more user events:', error);
    } finally {
      setLoadingMore(false);
    }
  }, [currentUserPage, hasMoreUserEvents, loadingMore]);

  const joinEventByInviteLink = useCallback(async (inviteLink: string, status?: 'yes' | 'no' | 'maybe'): Promise<Event> => {
    try {
      console.log('🔗 Joining event via invite link:', inviteLink);
      const eventService = (await import('../services/eventService')).default;
      const joinedEvent = await eventService.joinEventByInviteLink(inviteLink, status);

      console.log('📥 Raw joined event response:', JSON.stringify(joinedEvent, null, 2));

      // Transform the API response to frontend format
      const transformedEvent = transformApiEvent(joinedEvent);

      console.log('✨ Transformed event:', JSON.stringify(transformedEvent, null, 2));
      console.log('📋 Event title:', transformedEvent?.title);

      // Add the joined event to the events list
      setEvents(prevEvents => {
        const existingIndex = prevEvents.findIndex(e => e._id === transformedEvent._id);
        if (existingIndex >= 0) {
          // Update existing event
          const updatedEvents = [...prevEvents];
          updatedEvents[existingIndex] = transformedEvent;
          return updatedEvents;
        } else {
          // Add new event
          return [transformedEvent, ...prevEvents];
        }
      });

      // Also add to user events if it's not already there
      setUserEvents(prevUserEvents => {
        const existingIndex = prevUserEvents.findIndex(e => e._id === transformedEvent._id);
        if (existingIndex >= 0) {
          // Update existing event
          const updatedEvents = [...prevUserEvents];
          updatedEvents[existingIndex] = transformedEvent;
          return updatedEvents;
        } else {
          // Add new event
          return [transformedEvent, ...prevUserEvents];
        }
      });

      console.log('✅ Successfully joined event via invite link:', transformedEvent.title);
      return transformedEvent;
    } catch (error) {
      console.error('❌ Failed to join event via invite link:', error);
      throw error;
    }
  }, []);

  return (
    <EventContext.Provider value={{ 
      events, 
      userEvents,
      addEvent, 
      updateEvent, 
      deleteEvent,
      getEvents,
      getRecentEvents,
      getUpcomingEvents,
      getPastEvents,
      getJoinedEvents,
      getEventsByUser,
      getNewEvents,
      refreshEvents,
      refreshUserEvents,
      loadMoreEvents,
      loadMoreUserEvents,
      joinEventByInviteLink,
      isNewEvent,
      hasNewEvents,
      markEventAsSeen,
      hasMoreEvents,
      hasMoreUserEvents,
      loading,
      loadingMore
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