# Nuxt CSP Presets

Content security policy sources for the integrations a Nuxt project uses, from [`@dargmuesli/csp-presets`](https://github.com/dargmuesli/csp-presets/tree/main/packages/csp-presets).
Projects then list only their own hosts.

The module adds the presets to the policy of [nuxt-security](https://nuxt-security.vercel.app/), which needs to be installed too.

```sh
pnpm add @dargmuesli/nuxt-csp-presets nuxt-security
```

```ts
export default defineNuxtConfig({
  modules: ['@dargmuesli/nuxt-csp-presets', 'nuxt-security'],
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

| Preset                   | Applied when                                                                                               |
| ------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `cloudflare`             | turned on, as a proxy in front of the site cannot be detected                                              |
| `cloudflareTurnstile`    | `@nuxtjs/turnstile` is installed                                                                           |
| `firebaseCloudMessaging` | turned on, as the SDK is no Nuxt module                                                                    |
| `googleAnalytics`        | `nuxt-gtag` is installed, or `@nuxt/scripts` with `googleAnalytics` in its `registry`                      |
| `nuxt`                   | always                                                                                                     |
| `nuxtContent`            | `@nuxt/content` is installed                                                                               |
| `nuxtDevtools`           | `@nuxt/devtools` is installed, in development only                                                         |
| `nuxtSkewProtection`     | `nuxt-skew-protection` is installed without `@vite-pwa/nuxt`, next to which it registers no service worker |
| `pwa`                    | `@vite-pwa/nuxt` is installed                                                                              |
| `sentry`                 | `@sentry/nuxt` is installed and a DSN is set                                                               |

`presets` turns each of them on or off regardless of that.

`siteUrl` limits sources on the own site to the paths in use, instead of allowing all of `'self'`.
In production it defaults to the `baseUrl` of `@nuxtjs/i18n`, unless locales have their own domains.
Set it to `false` if the site is also reached under other addresses, such as previews, as the policy would block its scripts there.
`sentry.dsn` is the DSN the browser reports to, and `sentry.replay` allows the worker that session replays need.
The site URL and the DSN can be set at runtime, as `NUXT_CSP_PRESETS_SITE_URL` and `NUXT_CSP_PRESETS_SENTRY_DSN`.
