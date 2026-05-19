import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:4200', '/health': 'http://localhost:4200' } },
  preview: { 
    port: 4201, 
    allowedHosts: ['careai.hattysites.com'],
    proxy: { '/api': 'http://localhost:4200', '/health': 'http://localhost:4200' }
  }
});
