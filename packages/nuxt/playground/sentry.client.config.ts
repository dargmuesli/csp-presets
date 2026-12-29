import * as Sentry from '@sentry/nuxt'

Sentry.init({
  dsn: 'https://public@o0.ingest.de.sentry.io/1',
  integrations: [Sentry.replayIntegration()],
  replaysOnErrorSampleRate: 1,
})
