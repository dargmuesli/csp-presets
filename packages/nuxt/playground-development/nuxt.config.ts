export default defineNuxtConfig({
  modules: [
    '../src/module',
    'nuxt-security',
    '@nuxt/content',
    '@nuxt/devtools',
  ],
  compatibilityDate: '2026-12-01',
  content: { experimental: { sqliteConnector: 'native' } },
  devtools: { disableAuthorization: true, enabled: true },
  security: {
    headers: {
      // as strict as possible, so everything the integrations need has to come from the presets
      contentSecurityPolicy: {
        'default-src': ["'none'"],
        'img-src': ["'none'"],
        'script-src': ["'none'"],
        'style-src': ["'self'", "'unsafe-inline'"],
        'upgrade-insecure-requests': false,
      },
      crossOriginEmbedderPolicy: false,
    },
  },
  telemetry: false,
})
