# JobTailor Mobile App

React Native mobile application for JobTailor, built with Expo.

## Tech Stack

- **Framework:** React Native with Expo
- **Navigation:** React Navigation
- **UI Library:** React Native Paper
- **State Management:** React Context API
- **API Client:** Axios
- **Storage:** AsyncStorage

## Project Structure

```
mobile/
├── src/
│   ├── components/       # Reusable components
│   ├── contexts/         # React contexts
│   │   └── AuthContext.tsx
│   ├── navigation/       # Navigation configuration
│   │   └── AppNavigator.tsx
│   ├── screens/          # Screen components
│   │   ├── auth/         # Authentication screens
│   │   ├── home/         # Home/Dashboard
│   │   ├── jobs/         # Job search
│   │   ├── applications/ # Application tracking
│   │   └── profile/      # User profile
│   ├── services/         # API services
│   │   └── api.ts
│   ├── types/            # TypeScript types
│   └── utils/            # Utilities
│       └── theme.ts      # Theme configuration
├── assets/               # Images, fonts, etc.
├── App.tsx              # Root component
├── app.json             # Expo configuration
└── package.json         # Dependencies
```

## Setup Instructions

### Prerequisites

- **Node.js:** 18.x or higher
- **npm or yarn:** Latest version
- **Expo CLI:** `npm install -g expo-cli`
- **Expo Go app:** Install on your iOS/Android device for testing

### Installation

1. **Install Node.js** (if not already installed):
   - Download from: https://nodejs.org/
   - Verify: `node --version` and `npm --version`

2. **Navigate to mobile directory:**
   ```bash
   cd jobtailor/mobile
   ```

3. **Install dependencies:**
   ```bash
   npm install
   ```

4. **Start the development server:**
   ```bash
   npm start
   ```

   This will open Expo DevTools in your browser.

5. **Run on device:**
   - Install "Expo Go" app on your phone (iOS/Android)
   - Scan the QR code shown in terminal/browser
   - The app will load on your device

### Running on Simulators/Emulators

**iOS Simulator (Mac only):**
```bash
npm run ios
```

**Android Emulator:**
```bash
npm run android
```

**Web Browser:**
```bash
npm run web
```

## API Configuration

The app connects to the FastAPI backend. Update the API URL in `src/services/api.ts`:

```typescript
const API_URL = 'http://localhost:8000/api/v1';
```

For testing on a physical device, use your computer's local IP:
```typescript
const API_URL = 'http://192.168.x.x:8000/api/v1';
```

## Features

### Implemented
- ✅ User authentication (login/register)
- ✅ Protected routes
- ✅ Bottom tab navigation
- ✅ Basic UI/UX with Material Design
- ✅ API integration setup

### TODO
- [ ] Resume upload and parsing
- [ ] AI resume tailoring
- [ ] Job search and filtering
- [ ] Job detail view
- [ ] Card stack discovery (swipe)
- [ ] Application tracking
- [ ] Analytics dashboard
- [ ] Push notifications
- [ ] Offline support
- [ ] Premium subscription flow

## Screens

1. **Authentication**
   - Login Screen
   - Register Screen

2. **Main Tabs**
   - Home/Dashboard
   - Job Search
   - Applications Tracker
   - Profile Settings

## Development Tips

### Hot Reload
Expo provides hot reloading. Save any file and changes appear instantly.

### Debugging
- Shake your device to open developer menu
- Enable "Debug Remote JS" to use Chrome DevTools
- Use `console.log()` for quick debugging

### Testing on Device
1. Ensure your phone and computer are on the same WiFi
2. Update API_URL to use your local IP instead of localhost
3. Make sure backend is running and accessible

### Common Issues

**Metro bundler errors:**
```bash
# Clear cache
expo start -c
```

**Package installation issues:**
```bash
# Delete node_modules and reinstall
rm -rf node_modules
npm install
```

**iOS build errors:**
```bash
cd ios && pod install && cd ..
```

## Environment Variables

Create `.env` file (currently configured in `app.json`):
```
API_URL=http://localhost:8000/api/v1
```

## Build for Production

### Android APK
```bash
expo build:android
```

### iOS App
```bash
expo build:ios
```

### Using EAS Build (Recommended)
```bash
npm install -g eas-cli
eas build --platform android
eas build --platform ios
```

## App Store Deployment

1. **Configure app.json** with proper metadata
2. **Add app icons and splash screens** to assets/
3. **Build production version** with EAS
4. **Submit to stores:**
   ```bash
   eas submit --platform ios
   eas submit --platform android
   ```

## Design System

**Colors:**
- Primary: #1E40AF (Deep Blue)
- Secondary: #0D9488 (Teal)
- Background: #F8FAFC (Off-white)
- Text: #1E293B (Dark gray)

**Spacing:**
- xs: 4px
- sm: 8px
- md: 16px
- lg: 24px
- xl: 32px

## Contributing

This is a solo project, but the structure is ready for collaboration:
1. Create feature branches
2. Follow existing code style
3. Test on both iOS and Android
4. Update this README for significant changes

## Resources

- [Expo Documentation](https://docs.expo.dev/)
- [React Native Documentation](https://reactnative.dev/)
- [React Navigation](https://reactnavigation.org/)
- [React Native Paper](https://callstack.github.io/react-native-paper/)

## License

Proprietary - JobTailor
