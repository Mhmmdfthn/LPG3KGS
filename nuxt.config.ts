export default defineNuxtConfig({
  compatibilityDate: '2026-01-01',
  devtools: { enabled: false },
  typescript: { strict: true },
  ignore: ['server/routes/index.get.ts'],
  app: {
    head: {
      title: 'Portal Mitra & Operasional Pangkalan LPG Kebakalan',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'Sistem Pemesanan dan Manajemen Pangkalan LPG Resmi Kebakalan' },
      ],
      link: [
        { rel: 'icon', type: 'image/jpeg', href: '/favicon.jpg' },
        { rel: 'shortcut icon', type: 'image/jpeg', href: '/favicon.jpg' },
        { rel: 'apple-touch-icon', href: '/favicon.jpg' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap' },
      ],
    },
  },
  components: [
    {
      path: '~/components',
      pathPrefix: false,
    },
  ],
  css: ['~/assets/css/main.css'],
  runtimeConfig: {
    appOrigin: 'http://localhost:3000',
    sessionHours: 12,
    // Aktif di mode dev secara default; di produksi dapat diaktifkan lewat NUXT_DEMO_LOGIN=true.
    demoLogin: process.env.NUXT_DEMO_LOGIN !== undefined
      ? process.env.NUXT_DEMO_LOGIN === 'true'
      : process.env.NODE_ENV !== 'production',
  },
  routeRules: { '/api/**': { headers: { 'Cache-Control': 'no-store' } } },
})
