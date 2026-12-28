# CSP Presets

Content security policy sources for common integrations, maintained in one place.
Projects then list only their own hosts.

## Nuxt

The module adds the presets to the policy of [nuxt-security](https://nuxt-security.vercel.app/), which needs to be installed too.

```sh
pnpm add @dargmuesli/csp-presets nuxt-security
```

```ts
export default defineNuxtConfig({
  modules: ['@dargmuesli/csp-presets/nuxt', 'nuxt-security'],
  cspPresets: {
    presets: { cloudflare: true },
    siteUrl: 'https://example.com',
  },
  security: {
    headers: {
      contentSecurityPolicy: {
        'connect-src': ['https://api.example.com'], // only your own hosts
      },
    },
  },
})
```

| Preset            | Applied when                                                  |
| ----------------- | ------------------------------------------------------------- |
| `cloudflare`      | turned on, as a proxy in front of the site cannot be detected |
| `googleAnalytics` | `nuxt-gtag` is installed                                      |
| `nuxt`            | always                                                        |
| `sentry`          | `@sentry/nuxt` is installed and a DSN is set                  |
| `skewProtection`  | `nuxt-skew-protection` is installed                           |
| `turnstile`       | `@nuxtjs/turnstile` is installed                              |

`presets` turns each of them on or off regardless of that.

`siteUrl` limits sources on the own site to the paths in use, instead of allowing all of `'self'`.
`sentry.dsn` is the DSN the browser reports to, and `sentry.replay` allows the worker that session replays need.
Both can be set at runtime, as `NUXT_CSP_PRESETS_SITE_URL` and `NUXT_CSP_PRESETS_SENTRY_DSN`.

## Elsewhere

The presets are plain functions without dependencies.

```ts
import { applyCspPresets, sentry, turnstile } from '@dargmuesli/csp-presets'

const policy = applyCspPresets(
  { 'default-src': ["'self'"] },
  sentry({ dsn: 'https://key@o0.ingest.de.sentry.io/1' }),
  turnstile(),
)
```

A directive the policy lacks starts out with the sources of the one browsers fall back to, like `default-src`.
Without a fallback the directive stays absent, as the policy does not restrict the resource then.

## Tests

The tests open a page with all integrations in Chrome, under a policy that allows nothing but the presets.
They run weekly too, to notice when a provider changes its hosts.
What Cloudflare injects into proxied pages is only simulated, so check a live site after changing that preset.
