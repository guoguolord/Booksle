import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.booksle.digitalsanctuary',
  appName: 'Booksle',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
