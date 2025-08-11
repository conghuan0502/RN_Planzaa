# Event Configuration Screen

This screen allows event hosts to configure and modify their events. Only the event creator (host) can access this screen.

## Features

### 🔐 Access Control
- **Host-Only Access**: Only the user who created the event can access this screen
- **Authentication Check**: Verifies user ID against event creator ID
- **Access Denied**: Shows appropriate error message for unauthorized users

### ✏️ Event Editing
- **Inline Editing**: Toggle between view and edit modes
- **Form Validation**: Ensures all required fields are filled
- **Real-time Updates**: Changes are reflected immediately in the UI

### 📝 Editable Fields
- **Event Title**: Main event name
- **Date & Time**: Event date and start/end times
- **Location**: Event venue or location
- **Description**: Detailed event information
- **Dress Code**: Attire requirements
- **Cover Image**: Event banner image

### ⚙️ Event Settings
- **RSVP Required**: Toggle whether guests must RSVP
- **Public Event**: Control event visibility
- **Max Attendees**: Set capacity limits
- **RSVP Deadline**: Set cutoff date for responses

### 🗑️ Event Management
- **Delete Event**: Remove event permanently
- **Confirmation Dialog**: Prevents accidental deletion
- **Danger Zone**: Clearly marked destructive actions

## User Interface

### Header Actions
- **Edit Button**: Switch to editing mode
- **Save/Cancel**: Save changes or discard modifications
- **Back Navigation**: Return to previous screen

### Edit Mode
- **Input Fields**: Replace read-only text with editable inputs
- **Date Pickers**: Native date and time selection
- **Toggle Switches**: For boolean settings
- **Image Upload**: Change event cover image

### View Mode
- **Read-only Display**: Show current event configuration
- **Formatted Text**: Clean, readable presentation
- **Quick Actions**: Easy access to edit mode

## Navigation

### Route
```
/(app)/event-config/:eventId
```

### Parameters
- `eventId`: Unique identifier for the event

### Deep Linking
- Supports direct navigation to specific event configuration
- Maintains navigation state and history

## Security Features

### Authentication
- Requires valid user session
- Checks user permissions before access
- Secure route protection

### Authorization
- Host-only access control
- Event ownership verification
- Prevents unauthorized modifications

### Data Validation
- Input sanitization
- Type checking
- Required field validation

## State Management

### Local State
- `isEditing`: Toggle between view/edit modes
- `formData`: Current form values
- `selectedDate/Time`: Date picker state

### Context Integration
- Uses `EventContext` for event data
- Uses `AuthContext` for user authentication
- Real-time updates across components

## Error Handling

### Event Not Found
- Graceful error display
- Clear error messages
- Navigation options

### Access Denied
- Security-focused messaging
- User guidance
- Proper error states

### Validation Errors
- Field-level error display
- User-friendly messages
- Form submission prevention

## Future Enhancements

### Planned Features
- **Bulk Operations**: Manage multiple events
- **Event Templates**: Save and reuse configurations
- **Advanced Settings**: More granular controls
- **Analytics**: Event performance metrics

### Integration Points
- **Calendar Sync**: Export to external calendars
- **Social Media**: Auto-post event updates
- **Email Notifications**: Guest communication
- **Payment Processing**: Ticket sales integration

## Technical Implementation

### Components Used
- `DateTimePicker`: Native date/time selection
- `Switch`: Toggle controls for settings
- `TextInput`: Editable text fields
- `Image`: Cover image display

### Styling
- **Dark Theme**: Consistent with app design
- **Responsive Layout**: Works on all screen sizes
- **Accessibility**: Proper contrast and touch targets
- **Visual Feedback**: Clear state indicators

### Performance
- **Optimized Rendering**: Minimal re-renders
- **Efficient Updates**: Batch state changes
- **Memory Management**: Proper cleanup
- **Lazy Loading**: On-demand component loading
