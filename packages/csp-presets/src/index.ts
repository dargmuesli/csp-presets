export type CspDirective =
  | 'base-uri'
  | 'child-src'
  | 'connect-src'
  | 'default-src'
  | 'font-src'
  | 'form-action'
  | 'frame-ancestors'
  | 'frame-src'
  | 'img-src'
  | 'manifest-src'
  | 'media-src'
  | 'object-src'
  | 'script-src'
  | 'script-src-attr'
  | 'script-src-elem'
  | 'style-src'
  | 'style-src-attr'
  | 'style-src-elem'
  | 'worker-src'

/** Sources by directive, either as a list or separated by spaces. */
export type CspPreset = Partial<Record<CspDirective, string | string[]>>

const FALLBACKS: Partial<Record<CspDirective, CspDirective[]>> = {
  'child-src': ['default-src'],
  'connect-src': ['default-src'],
  'font-src': ['default-src'],
  'frame-src': ['child-src', 'default-src'],
  'img-src': ['default-src'],
  'manifest-src': ['default-src'],
  'media-src': ['default-src'],
  'object-src': ['default-src'],
  'script-src': ['default-src'],
  'script-src-attr': ['script-src', 'default-src'],
  'script-src-elem': ['script-src', 'default-src'],
  'style-src': ['default-src'],
  'style-src-attr': ['style-src', 'default-src'],
  'style-src-elem': ['style-src', 'default-src'],
  'worker-src': ['child-src', 'script-src', 'default-src'],
}

const toSources = (value: unknown): string[] | undefined => {
  if (Array.isArray(value)) return value
  if (typeof value === 'string') return value.split(' ').filter(Boolean)
}

/**
 * Adds the sources of presets to a policy.
 *
 * A directive the policy lacks starts out with the sources of the directive browsers fall back to, as it replaces those.
 * If there is none either, the policy does not restrict the resource and the directive stays absent.
 */
export const applyCspPresets = <T extends object>(
  policy: T,
  ...presets: CspPreset[]
): T => {
  const original = policy as Record<string, unknown>
  const result: Record<string, unknown> = { ...original }

  const add = (directive: CspDirective, sources: string[]) => {
    const existing = toSources(result[directive])
    const fallback = FALLBACKS[directive]?.find((x) => toSources(original[x]))
    const base = existing ?? (fallback && toSources(original[fallback]))

    if (!base) return

    const inherited =
      !existing && directive === 'worker-src'
        ? // keywords such as `'strict-dynamic'` are about scripts and would make browsers ignore hosts
          base.filter((x) => !x.startsWith("'") || x === "'self'")
        : base

    result[directive] = [...new Set([...inherited, ...sources])].filter(
      (x, _index, all) => x !== "'none'" || all.length === 1,
    )
  }

  for (const preset of presets) {
    for (const [key, value] of Object.entries(preset)) {
      const directive = key as CspDirective
      const sources = toSources(value) ?? []

      add(directive, sources)

      // browsers ignore `script-src` for script elements once `script-src-elem` is set, same for styles
      if (
        (directive === 'script-src' || directive === 'style-src') &&
        toSources(original[`${directive}-elem`])
      ) {
        add(`${directive}-elem`, sources)
      }
    }
  }

  return result as T
}

const getSiteSource = (path: string, siteUrl?: string) =>
  siteUrl ? new URL(path, siteUrl).href : "'self'"

/**
 * Scripts Cloudflare injects into proxied pages: web analytics and JavaScript detections.
 *
 * JavaScript detections also need a nonce in `script-src`, as Cloudflare does not read the one in `script-src-elem`.
 *
 * @see https://developers.cloudflare.com/fundamentals/reference/policies-compliances/content-security-policies/
 * @see https://developers.cloudflare.com/cloudflare-challenges/challenge-types/javascript-detections/
 */
export const cloudflare = ({
  siteUrl,
}: { siteUrl?: string } = {}): CspPreset => ({
  'connect-src': [
    'https://cloudflareinsights.com',
    getSiteSource('/cdn-cgi/', siteUrl),
  ],
  'script-src': [
    'https://static.cloudflareinsights.com',
    getSiteSource('/cdn-cgi/', siteUrl),
  ],
})

/**
 * Firebase Cloud Messaging for the web, which registers the browser for push notifications.
 *
 * @see https://firebase.google.com/docs/cloud-messaging/network-configuration
 */
export const firebaseCloudMessaging = (): CspPreset => ({
  'connect-src': [
    'https://fcmregistrations.googleapis.com',
    'https://firebaseinstallations.googleapis.com',
  ],
})

/**
 * Google Analytics 4 without the features linked to Google Ads.
 *
 * @see https://developers.google.com/tag-platform/security/guides/csp#google_analytics_4_google_analytics
 */
export const googleAnalytics = (): CspPreset => ({
  'connect-src': [
    'https://*.google-analytics.com',
    'https://*.google.com',
    'https://www.googletagmanager.com',
  ],
  'img-src': [
    'https://*.google-analytics.com',
    'https://www.googletagmanager.com',
  ],
  'script-src': ['https://www.googletagmanager.com'],
})

/**
 * Nuxt's own scripts, payloads and build metadata.
 *
 * `{{nonce}}` is the placeholder nuxt-security replaces for each request.
 */
export const nuxt = ({ siteUrl }: { siteUrl?: string } = {}): CspPreset => ({
  'connect-src': ["'self'"],
  'script-src': ["'nonce-{{nonce}}'", getSiteSource('/_nuxt/', siteUrl)],
})

/**
 * The database `@nuxt/content` runs in the browser to answer queries after the first page load.
 *
 * @see https://content.nuxt.com/docs/advanced/database
 */
export const nuxtContent = (): CspPreset => ({
  'connect-src': ["'self'"],
  'script-src': ["'wasm-unsafe-eval'"],
})

/**
 * The panels and icons of Nuxt DevTools, which only exist in development.
 *
 * @see https://devtools.nuxt.com
 */
export const nuxtDevtools = (): CspPreset => ({
  'connect-src': ["'self'", 'https://api.iconify.design/'],
  'frame-src': ["'self'"],
  'img-src': ["'self'", 'data:'],
})

/**
 * The manifest and service worker of a progressive web app, by default as `@vite-pwa/nuxt` generates them.
 *
 * @see https://vite-pwa-org.netlify.app/frameworks/nuxt
 */
export const pwa = ({
  filename = 'sw.js',
  siteUrl,
}: { filename?: string; siteUrl?: string } = {}): CspPreset => ({
  'manifest-src': ["'self'"],
  'worker-src': [getSiteSource(`/${filename}`, siteUrl)],
})

/**
 * Sentry's browser SDK, bundled with the site.
 *
 * @see https://docs.sentry.io/platforms/javascript/session-replay/#content-security-policy-csp
 */
export const sentry = ({
  dsn,
  replay = false,
}: {
  dsn: string
  replay?: boolean
}): CspPreset => {
  const { host, pathname, protocol } = new URL(dsn)
  // self-hosted instances can live below a path, which precedes the project id
  const index = pathname.lastIndexOf('/')

  return {
    'connect-src': [
      `${protocol}//${host}${pathname.slice(0, index)}/api/${pathname.slice(index + 1)}/envelope/`,
    ],
    ...(replay && { 'worker-src': ['blob:'] }),
  }
}

/**
 * The service worker of nuxt-skew-protection and its connection for update notices.
 *
 * @see https://nuxtseo.com/docs/skew-protection
 */
export const nuxtSkewProtection = (): CspPreset => ({
  'connect-src': ["'self'"],
  'worker-src': ["'self'"],
})

/**
 * @see https://developers.cloudflare.com/turnstile/reference/content-security-policy/
 */
export const cloudflareTurnstile = (): CspPreset => ({
  'frame-src': ['https://challenges.cloudflare.com'],
  'script-src': ['https://challenges.cloudflare.com'],
})
