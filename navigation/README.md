# Navigation Structure

This folder contains the refactored navigation system for the Planzaa app, organized into 3 main files with React Context for state management.

## File Structure

```
/navigation
├── AuthStack.tsx         # Screens for unauthenticated users
├── AppStack.tsx          # Screens for authenticated users
├── RootNavigator.tsx     # Main navigator that decides which stack to show
├── navigation-utils.ts   # Navigation constants and utility functions
└── README.md            # This file
```

## Components

### AuthStack.tsx
- **Purpose**: Defines the navigation stack for unauthenticated users
- **Screens**: Login, Signup, Forgot Password
- **Usage**: Automatically shown when `isAuthenticated` is `false`

### AppStack.tsx
- **Purpose**: Defines the navigation stack for authenticated users
- **Screens**: Main app tabs, User Profile
- **Usage**: Automatically shown when `isAuthenticated` is `true`

### RootNavigator.tsx
- **Purpose**: Main navigation component that decides which stack to show
- **Logic**: Uses `useAuth()` hook to determine authentication state
- **Features**: Shows loading spinner while checking auth state

### navigation-utils.ts
- **Purpose**: Centralized navigation constants and utility functions
- **Exports**: 
  - `ROUTES`: Route constants for type-safe navigation
  - `navigationActions`: Helper functions for common navigation tasks
  - `linking`: Deep linking configuration

## Authentication Context

The navigation system integrates with `AuthContext` (`../contexts/AuthContext.tsx`) which provides:

- `isAuthenticated`: Boolean indicating user authentication status
- `isLoading`: Boolean indicating if auth state is being checked
- `user`: User object or null
- Authentication methods: `signIn`, `signUp`, `signOut`, `forgotPassword`

## Usage Examples

### Basic Navigation
```javascript
import { navigationActions } from '../navigation/navigation-utils';

// Navigate to different screens
navigationActions.navigateToHome();
navigationActions.navigateToCreate();
navigationActions.navigateToProfile();
```

### Authentication State
```javascript
import { useAuth } from '../contexts/AuthContext';

function MyComponent() {
  const { isAuthenticated, user, signOut } = useAuth();
  
  if (isAuthenticated) {
    return <AuthenticatedContent user={user} onSignOut={signOut} />;
  }
  
  return <UnauthenticatedContent />;
}
```

### Route Constants
```javascript
import { ROUTES } from '../navigation/navigation-utils';

// Use route constants for type-safe navigation
router.push(ROUTES.AUTH.LOGIN);
router.push(ROUTES.TABS.HOME);
```

## Benefits of This Structure

1. **Separation of Concerns**: Each file has a single responsibility
2. **Type Safety**: TypeScript interfaces ensure proper data flow
3. **State Management**: React Context provides centralized auth state
4. **Maintainability**: Easy to modify individual stacks without affecting others
5. **Scalability**: Simple to add new screens or modify navigation logic
6. **Testing**: Each component can be tested independently

## Adding New Screens

### To AuthStack
1. Add the screen to `AuthStack.tsx`
2. Add route constant to `ROUTES.AUTH` in `navigation-utils.ts`
3. Add navigation action if needed

### To AppStack
1. Add the screen to `AppStack.tsx`
2. Add route constant to `ROUTES.TABS` or `ROUTES.APP` in `navigation-utils.ts`
3. Add navigation action if needed

## Security Features

- **Route Protection**: Unauthenticated users can't access protected routes
- **Automatic Redirects**: Users are redirected based on their auth state
- **Secure Storage**: Authentication tokens are stored securely using `expo-secure-store`
- **Loading States**: Prevents flash of incorrect content during auth checks
