import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script',
      manifest: {
        name: 'BioMate — SHS Biology',
        short_name: 'BioMate',
        description: 'Ghana SHS Biology: curriculum topics, interactive labs and an AI tutor that works on any phone.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#f4f8f4',
        theme_color: '#1b5e20',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        clientsClaim: true,
        skipWaiting: true,
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest,md}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/v1\//, /^\/sims\//, /^\/health/],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  server: { proxy: { '/v1': 'http://localhost:3000', '/health': 'http://localhost:3000' } },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
