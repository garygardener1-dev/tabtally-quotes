import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tabtallystudio.quotes',
  appName: 'TabTally Quotes',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#0f2342',
    allowMixedContent: false,
  },
};

export default config;
