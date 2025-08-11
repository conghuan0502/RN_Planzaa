# Planzaa - Event Planning Made Simple 📅

A modern React Native mobile application built with Expo and TypeScript for seamless event planning and management.

## Features 🌟

- **User Authentication**
  - Secure signup/login system
  - Form validation with regex patterns
  - Password strength requirements
  - Forgot password functionality

- **Profile Management**
  - User profile customization
  - Personal information management
  - Account settings

- **Event Management**
  - Create and manage events
  - View upcoming events
  - Event details and scheduling

## Tech Stack 💻

- [Expo](https://expo.dev) - React Native development platform
- [TypeScript](https://www.typescriptlang.org/) - Type-safe JavaScript
- [Expo Router](https://docs.expo.dev/router/introduction/) - File-based routing
- [@clerk/clerk-expo](https://clerk.com/) - Authentication and user management
- [@react-native-community/datetimepicker](https://github.com/react-native-community/datetimepicker) - Native date picker
- [React Native Safe Area Context](https://github.com/th3rdwave/react-native-safe-area-context) - Safe area handling

## Getting Started 🚀

### Prerequisites

- Node.js (v16 or newer)
- npm or yarn
- iOS Simulator (for iOS development)
- Android Studio & Android SDK (for Android development)
- Expo CLI

### Installation

1. Clone the repository:
   ```bash
   git clone [your-repo-url]
   cd planzaa
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npx expo start
   ```

4. Run on your preferred platform:
   - Press `i` for iOS simulator
   - Press `a` for Android emulator
   - Scan QR code with Expo Go app for physical device

## Development Guidelines 📝

### Code Style

- Use functional components with TypeScript
- Follow the project's established naming conventions:
  - Lowercase with dashes for directories
  - PascalCase for components
  - camelCase for functions and variables

### Form Validation Rules

- **Name**: Letters, spaces, apostrophes, and hyphens (2+ characters)
- **Email**: Standard email format (username@domain.tld)
- **Phone**: 10-15 digits, allows formatting characters
- **Password**: 8-16 characters, requires:
  - At least one uppercase letter
  - At least one lowercase letter
  - At least one number
  - At least one special character

### File Structure

```
planzaa/
├── app/                 # Main application code
│   ├── (app)/          # Protected routes
│   ├── (auth)/         # Authentication routes
│   └── (tabs)/         # Tab navigation routes
├── assets/             # Static assets
├── constants/          # App constants
├── contexts/           # React contexts
├── navigation/         # Navigation configuration
└── types/              # TypeScript type definitions
```

## Available Scripts 📜

- `npx expo start` - Start the development server
- `npm run android` - Run on Android emulator
- `npm run ios` - Run on iOS simulator
- `npm run web` - Run in web browser
- `npm run lint` - Run ESLint
- `npm run reset-project` - Reset to a fresh project state

## Contributing 🤝

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## Environment Setup 🔧

The app requires certain environment variables to function properly. Create a `.env` file in the root directory with the following variables:

```env
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_key_here
```

## Troubleshooting 🔍

Common issues and their solutions:

1. **Build fails on iOS/Android**
   - Ensure all dependencies are installed
   - Clear Metro bundler cache: `npx expo start -c`

2. **TypeScript errors**
   - Run `npm install` to ensure all types are installed
   - Check `tsconfig.json` for proper configuration

3. **Expo CLI issues**
   - Update Expo CLI: `npm install -g expo-cli`
   - Clear npm cache: `npm cache clean --force`

## Learn More 📚

- [Expo Documentation](https://docs.expo.dev/)
- [React Native Documentation](https://reactnative.dev/)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)
- [Expo Router Documentation](https://docs.expo.dev/router/introduction/)

## License 📄

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.