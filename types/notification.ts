// Notification types and interfaces based on FCM integration guide

export interface NotificationData {
  eventId?: string;
  notificationType?: string;
  priority?: 'low' | 'normal' | 'high';
  actionUrl?: string;
  [key: string]: any;
}

export interface ApiNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: NotificationData;
  imageUrl?: string;
  createdAt: string;
  isRead: boolean;
  readAt?: string;
}

export type NotificationType = 
  | 'event_created'
  | 'event_updated'
  | 'event_cancelled'
  | 'event_reminder_24h'
  | 'event_reminder_2h'
  | 'event_reminder_30m'
  | 'host_announcement'
  | 'weather_alert'
  | 'rsvp_confirmed'
  | 'rsvp_declined'
  | 'rsvp_maybe'
  | 'system';

export interface NotificationSettings {
  pushNotifications: boolean;
  eventUpdates: boolean;
  eventReminders: boolean;
  weatherAlerts: boolean;
}

export interface NotificationStats {
  totalCount: number;
  unreadCount: number;
  readCount: number;
}

export interface NotificationResponse {
  notifications: ApiNotification[];
  totalCount: number;
  unreadCount: number;
  hasMore: boolean;
  currentPage: number;
  totalPages: number;
}

// FCM-specific interfaces
export interface FCMNotificationPayload {
  title: string;
  body: string;
  data?: NotificationData;
  imageUrl?: string;
}

export interface HostAnnouncementPayload {
  message: string;
  title?: string;
  priority?: 'low' | 'normal' | 'high';
}

export interface HostAnnouncementResponse {
  eventId: string;
  eventTitle: string;
  hostName: string;
  participantCount: number;
  eligibleParticipants: number;
  successCount: number;
  failureCount: number;
  message: string;
}

// Notification type mapping for UI
export const NOTIFICATION_TYPE_MAP = {
  event_created: {
    icon: 'calendar-plus',
    color: '#3b82f6',
    background: '#1e3a8a',
    label: 'Event Created'
  },
  event_updated: {
    icon: 'edit',
    color: '#3b82f6',
    background: '#1e3a8a',
    label: 'Event Updated'
  },
  event_cancelled: {
    icon: 'times-circle',
    color: '#ef4444',
    background: '#7f1d1d',
    label: 'Event Cancelled'
  },
  event_reminder_24h: {
    icon: 'bell',
    color: '#f59e0b',
    background: '#78350f',
    label: '24h Reminder'
  },
  event_reminder_2h: {
    icon: 'bell',
    color: '#f59e0b',
    background: '#78350f',
    label: '2h Reminder'
  },
  event_reminder_30m: {
    icon: 'bell',
    color: '#f59e0b',
    background: '#78350f',
    label: '30m Reminder'
  },
  host_announcement: {
    icon: 'bullhorn',
    color: '#8b5cf6',
    background: '#581c87',
    label: 'Host Announcement'
  },
  weather_alert: {
    icon: 'cloud-rain',
    color: '#06b6d4',
    background: '#164e63',
    label: 'Weather Alert'
  },
  rsvp_confirmed: {
    icon: 'check-circle',
    color: '#10b981',
    background: '#064e3b',
    label: 'RSVP Confirmed'
  },
  rsvp_declined: {
    icon: 'times-circle',
    color: '#ef4444',
    background: '#7f1d1d',
    label: 'RSVP Declined'
  },
  rsvp_maybe: {
    icon: 'question-circle',
    color: '#f59e0b',
    background: '#78350f',
    label: 'RSVP Maybe'
  },
  system: {
    icon: 'info-circle',
    color: '#8b5cf6',
    background: '#581c87',
    label: 'System'
  }
} as const;

export type NotificationTypeKey = keyof typeof NOTIFICATION_TYPE_MAP;
