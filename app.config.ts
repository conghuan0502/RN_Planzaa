import { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'planzaa',
  slug: 'planzaa',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: ['planzaa', 'exp'],
  userInterfaceStyle: 'automatic',
  splash: {
    image: './assets/images/splash-icon.png',
    resizeMode: 'contain',
    backgroundColor: '#ffffff'
  },
  assetBundlePatterns: [
    '**/*'
  ],
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.planzaa.app',
    infoPlist: {
      CFBundleURLTypes: [
        {
          CFBundleURLName: 'planzaa',
          CFBundleURLSchemes: ['planzaa', 'exp']
        }
      ],
      NSCalendarsUsageDescription: 'This app needs access to your calendar to add events.',
      NSCalendarsWriteOnlyAccessUsageDescription: 'This app needs access to add events to your calendar.',
    },

  },
  android: {
    edgeToEdgeEnabled: true,
    adaptiveIcon: {
      foregroundImage: './assets/images/adaptive-icon.png',
      backgroundColor: '#ffffff'
    },
    package: 'com.planzaa.app',
    permissions: [
      'READ_CALENDAR',
      'WRITE_CALENDAR'
    ],
    googleServicesFile: './google-services.json',

    intentFilters: [
      {
        action: 'VIEW',
        autoVerify: true,
        data: [
          {
            scheme: 'planzaa'
          },
          {
            scheme: 'exp'
          }
        ],
        category: ['BROWSABLE', 'DEFAULT']
      }
    ]
  },
  web: {
    bundler: 'metro',
    output: 'static',
    favicon: './assets/images/favicon.png'
  },
  plugins: [
    'expo-router',
    [
      'expo-font',
      {
        fonts: ['./assets/fonts/SpaceMono-Regular.ttf']
      }
    ],
    [
      'expo-calendar',
      {
        calendarPermission: 'The app needs to access your calendar to add events.',
      }
    ],
    '@react-native-firebase/app',
    '@react-native-firebase/messaging',
  ],
    experiments: {
    typedRoutes: true,
    tsconfigPaths: true
  },
  extra: {
    clerkPublishableKey: process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? '',
    eas: {
      projectId: process.env.EXPO_PUBLIC_EAS_PROJECT_ID ?? ''
    },
    apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://192.168.2.113:3000/api'
  }
}); 