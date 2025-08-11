export interface SpotifyPlaylist {
  id: string;
  name: string;
  description: string;
  imageUrl?: string;
  trackCount: number;
  owner: string;
}

export interface Event {
  id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  description: string;
  dressCode: string;
  rsvpOption: 'Yes' | 'No' | 'Maybe' | null;
  createdAt: string;
  createdBy: string;
  coverImage?: string;
  // Event configuration fields
  rsvpRequired?: boolean;
  isPublic?: boolean;
  maxAttendees?: number;
  // RSVP management
  attendees?: Attendee[];
  rsvpDeadline?: string;
  // Spotify integration
  spotifyPlaylist?: SpotifyPlaylist;
}

export interface Attendee {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  rsvpStatus: 'Yes' | 'No' | 'Maybe' | 'Pending';
  rsvpDate: string;
  dietaryRestrictions?: string;
  plusOne?: boolean;
}

export type CreateEventData = Omit<Event, 'id' | 'createdAt' | 'createdBy'>; 