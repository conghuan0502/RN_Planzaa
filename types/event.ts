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
}

export type CreateEventData = Omit<Event, 'id' | 'createdAt' | 'createdBy'>; 