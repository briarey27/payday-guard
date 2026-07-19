import path from 'node:path'

import { configDefaults, defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const PWA_COLORS = {
  background: '#f6f3ec',
  theme: '#17221e',
} as const

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['assets/icons/favicon.svg'],
      manifest: {
        name: 'Payday Guard',
        short_name: 'Payday Guard',
        description: 'Offline-first paycheck budgeting focused on safe-to-spend today.',
        theme_color: PWA_COLORS.theme,
        background_color: PWA_COLORS.background,
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: '/assets/icons/app-icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/assets/icons/app-icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/assets/icons/app-icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
    }),
  ],
  preview: {
    allowedHosts: ['.trycloudflare.com'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
    css: true,
    exclude: [...configDefaults.exclude, 'tests/e2e/**'],
  },
})
