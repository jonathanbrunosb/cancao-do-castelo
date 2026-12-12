import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  build: { target: 'es2020', chunkSizeWarningLimit: 2000 },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null,
      manifest: {
        name: 'A Canção do Castelo',
        short_name: 'Canção do Castelo',
        lang: 'pt-BR',
        display: 'fullscreen',
        orientation: 'any',
        background_color: '#f3c98b',
        theme_color: '#f6b26b',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,jpg,mp3,json,webmanifest}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallback: 'index.html',
        // Runtime embutido no sw.js: os ouvintes de install/fetch ficam na avaliação inicial do worker.
        inlineWorkboxRuntime: true
      }
    })
  ],
});
