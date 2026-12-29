# CSP Presets

Content security policy sources for common integrations, maintained in one place.
Projects then list only their own hosts.

Nuxt projects use [`@dargmuesli/nuxt-csp-presets`](https://github.com/dargmuesli/csp-presets/tree/main/packages/nuxt), which applies them automatically.

```sh
pnpm add @dargmuesli/csp-presets
```

The presets are plain functions without dependencies.

```ts
import {
  applyCspPresets,
  sentry,
  cloudflareTurnstile,
} from '@dargmuesli/csp-presets'

const policy = applyCspPresets(
  { 'default-src': ["'self'"] },
  sentry({ dsn: 'https://key@o0.ingest.de.sentry.io/1' }),
  cloudflareTurnstile(),
)
```

A directive the policy lacks starts out with the sources of the one browsers fall back to, like `default-src`.
Without a fallback the directive stays absent, as the policy does not restrict the resource then.
