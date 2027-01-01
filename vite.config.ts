import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['Icono1.png', 'Icono2.png'],
      manifest: {
        name: 'Transcriptor',
        short_name: 'Transcriptor',
        lang: 'es-AR',
        display: 'standalone',
        start_url: '/',
        background_color: '#f8fafc',
        theme_color: '#0f172a',
        icons: [
          {
            src: '/Icono1.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/Icono2.png',
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      },
    }),
  ],
})
