import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig(({ mode, command }) => {
  // Dev / prod separation: a production build must target the live HTTP API
  // (never mock mode or localhost) and must not be built with a dev env flag.
  if (command === 'build' && mode === 'production') {
    const env = loadEnv(mode, process.cwd(), 'VITE_')
    const appEnv = (process.env.VITE_APP_ENV ?? env.VITE_APP_ENV ?? '').trim().toLowerCase()
    const apiMode = (process.env.VITE_API_MODE ?? env.VITE_API_MODE ?? '').trim().toLowerCase()
    const apiUrl = (process.env.VITE_API_URL ?? env.VITE_API_URL ?? '').trim()

    if (appEnv && appEnv !== 'production' && appEnv !== 'prod') {
      throw new Error(`Production build has VITE_APP_ENV="${appEnv}". Use "npm run build:dev" for non-production builds.`)
    }
    if (apiMode !== 'http') {
      throw new Error(`Production build requires VITE_API_MODE="http" (got "${apiMode || 'unset'}").`)
    }
    if (!apiUrl || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(apiUrl)) {
      throw new Error(`Production build requires a non-localhost VITE_API_URL (got "${apiUrl || 'unset'}").`)
    }
  }

  return {
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    plugins: [react(), tailwindcss(), VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      pwaAssets: { config: true, overrideManifestIcons: true },
      manifest: {
        id: '/',
        name: 'AZONE — Aznar Employee Platform',
        short_name: 'AZONE',
        description: 'Your payslips, attendance, leaves and company news in one place.',
        start_url: '/app',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F5F8FE',
        theme_color: '#1557E0',
        categories: ['business', 'productivity'],
        shortcuts: [
          { name: 'Payslip', url: '/app/payslips' },
          { name: 'DTR', url: '/app/dtr' },
          { name: 'File a leave', url: '/app/leaves' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            // Employee data: show the last copy when offline
            urlPattern: ({ url }) => url.pathname.startsWith('/azone/'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'azone-api',
              networkTimeoutSeconds: 5,
              expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 7 },
            },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.gstatic.com' || url.origin === 'https://fonts.googleapis.com',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts' },
          },
        ],
      },
      devOptions: { enabled: false },
    }), cloudflare()],
  }
})