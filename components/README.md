# Event Viewing Components

This folder contains the components for viewing and interacting with events in the Planzaa app.

## Components

### EventCard.tsx
A compact, reusable card component for displaying event information in different sizes.

**Features:**
- Three size variants: `small`, `medium`, `large`
- Responsive design that adapts to different screen sizes
- Shows essential event information: title, date, time, location
- RSVP status display for medium and large cards
- Touch interaction for navigation to event details

**Props:**
```typescript
interface EventCardProps {
  event: Event;                    // Event data to display
  size?: 'small' | 'medium' | 'large'; // Card size variant
  onPress?: () => void;            // Custom press handler
}
```

**Usage:**
```tsx
import EventCard from '../components/EventCard';

// Small card for grid layouts
<EventCard event={event} size="small" />

// Medium card for standard layouts
<EventCard event={event} size="medium" />

// Large card for featured events
<EventCard event={event} size="large" />
```

### EventDetail.tsx
A comprehensive component for displaying full event details with interactive features.

**Features:**
- Full event information display
- Interactive RSVP buttons
- Share functionality
- Action buttons (Add to Calendar, Set Reminder)
- Responsive design with proper spacing

**Props:**
```typescript
interface EventDetailProps {
  event: Event;                    // Event data to display
  onPress?: () => void;            // Custom press handler
  showFullDetails?: boolean;       // Whether to show all details
}
```

**Usage:**
```tsx
import EventDetail from '../components/EventDetail';

// Show full event details
<EventDetail event={event} showFullDetails={true} />

// Show compact version
<EventDetail event={event} showFullDetails={false} />
```

## Event Display System

### Home Screen Integration
The home screen uses `EventCard` components to display events in a grid layout:
- First 2 events: Small cards in a row
- Third event (if exists): Large featured card
- Responsive design that works on different screen sizes

### Event Detail Navigation
Users can tap on any event card to navigate to the full event detail screen:
- Route: `/(app)/event-detail`
- Parameter: `eventId` for identifying the specific event
- Full event information with interactive features

### Navigation Flow
1. **Home Screen** → Shows event cards in grid layout
2. **Event Card Tap** → Navigates to event detail screen
3. **Event Detail Screen** → Shows comprehensive event information
4. **Back Navigation** → Returns to previous screen

## Styling and Design

### Color Scheme
- **Primary**: `#3b82f6` (Blue) - Buttons and links
- **Success**: `#10b981` (Green) - RSVP Yes, confirmations
- **Warning**: `#f59e0b` (Yellow) - RSVP Maybe
- **Error**: `#ef4444` (Red) - RSVP No, errors
- **Background**: `#18181b` (Dark) - Main background
- **Surface**: `#27272a` (Dark Gray) - Cards and surfaces
- **Text**: `#ffffff` (White) - Primary text
- **Secondary Text**: `#71717a` (Gray) - Secondary information

### Typography
- **Titles**: 20-28px, Bold (700)
- **Section Headers**: 18px, Semi-bold (600)
- **Body Text**: 16px, Regular (400)
- **Details**: 14-12px, Medium (500)

### Spacing
- **Container Padding**: 20px
- **Section Gaps**: 24px
- **Element Gaps**: 12-16px
- **Card Padding**: 16-20px

## Interactive Features

### RSVP System
- Three RSVP options: Yes, Maybe, No
- Color-coded buttons for easy identification
- Visual feedback when selection is made
- State management for user responses

### Sharing
- Native share functionality
- Formatted event information for sharing
- Error handling for failed share attempts

### Navigation
- Seamless navigation between screens
- Proper back button handling
- Deep linking support for event details

## Performance Considerations

### Image Optimization
- High-quality cover images for events
- Proper aspect ratios for different card sizes
- Lazy loading support for better performance

### Component Reusability
- Modular design for easy maintenance
- Consistent styling across components
- Type-safe props for better development experience

## Future Enhancements

### Planned Features
- Event search and filtering
- Event categories and tags
- Calendar integration
- Push notifications for event reminders
- Social features (comments, likes)
- Event analytics and insights

### Accessibility
- Screen reader support
- High contrast mode
- Keyboard navigation
- Voice control compatibility
