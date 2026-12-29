export default defineNuxtConfig({
  modules: [
    '../src/module',
    'nuxt-security',
    '@nuxtjs/i18n',
    '@nuxtjs/turnstile',
    '@sentry/nuxt/module',
    'nuxt-gtag',
    'nuxt-skew-protection',
  ],
  compatibilityDate: '2026-12-01',
  cspPresets: {
    presets: { cloudflare: true },
    sentry: { dsn: 'https://public@o0.ingest.de.sentry.io/1', replay: true },
  },
  gtag: { id: 'G-XXXXXXXXXX' },
  i18n: { defaultLocale: 'en', locales: ['en'] },
  security: {
    headers: {
      // as strict as possible, so everything the integrations need has to come from the presets
      contentSecurityPolicy: {
        'default-src': ["'none'"],
        'img-src': ["'none'"],
        'script-src': ["'none'"],
        'script-src-elem': ["'none'"],
        'style-src': ["'self'", "'unsafe-inline'"],
        'upgrade-insecure-requests': false,
      },
      crossOriginEmbedderPolicy: false,
    },
  },
  telemetry: false,
  turnstile: { siteKey: '1x00000000000000000000AA' }, // Cloudflare's test key that always passes
})
