import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'mw.kwachagrow.app',
  appName: 'KwachaGrow',
  webDir: 'www',
  bundledWebRuntime: false,
  server: {
    // Remove this block when going to production
    // androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: '#1D9E75',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#1D9E75',
    },
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_icon_config_sample',
      iconColor: '#1D9E75',
      sound: 'beep.wav',
    },
  },
  android: {
    buildOptions: {
      keystorePath: 'kwachagrow-release.keystore',
      keystorePassword: 'kwg2025release',
      keystoreAlias: 'kwachagrow',
      keystoreAliasPassword: 'kwg2025release',
      releaseType: 'APK',
    },
  },
  ios: {
    scheme: 'KwachaGrow',
    contentInset: 'automatic',
    backgroundColor: '#1D9E75',
  },
};

export default config;
