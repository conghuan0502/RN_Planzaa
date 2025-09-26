# Components

This directory contains reusable React Native components for the Planzaa app.

## EventCreationSuccess

A success screen component that displays when an event is successfully created. It shows:

- Success message with event title
- Invite link for sharing
- Event details preview (date, time, location)
- Action buttons to view the event or create another

### Props

- `event: Event` - The created event object
- `onClose?: () => void` - Optional callback when the component is closed

### Usage

```tsx
import { EventCreationSuccess } from '../components/EventCreationSuccess';

// In your component
{showSuccess && createdEvent && (
  <EventCreationSuccess
    event={createdEvent}
    onClose={() => {
      setShowSuccess(false);
      setCreatedEvent(null);
    }}
  />
)}
```

### Features

- **Invite Link Display**: Shows the auto-generated invite link from the API
- **Copy Functionality**: Copy button to copy the invite link (uses native share on mobile)
- **Share Integration**: Native share functionality for mobile platforms
- **Event Preview**: Shows key event details like date, time, and location
- **Action Buttons**: 
  - View Event: Navigate to the created event
  - Create Another: Reset form and create another event
- **Responsive Design**: Adapts to different screen sizes
- **Loading States**: Handles cases where invite link might still be generating

### Styling

The component follows the app's dark theme with:
- Dark background (`#18181b`)
- Green success icon (`#22c55e`)
- Blue accent colors (`#3b82f6`)
- Consistent spacing and typography

## Other Components

- `DateTimeSelector` - Date and time selection component
- `EventCard` - Event display card
- `EventDetail` - Detailed event view
- `EventPosterSelector` - Image selection for event posters
- `MapPicker` - Location selection with map integration
- `SpotifyLoginButton` - Spotify authentication button
- `SpotifyPlaylistSelector` - Spotify playlist selection
