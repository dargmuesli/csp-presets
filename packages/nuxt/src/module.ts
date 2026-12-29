import {
  addServerPlugin,
  createResolver,
  defineNuxtModule,
  hasNuxtModule,
  useLogger,
} from '@nuxt/kit'
import type { Nuxt } from '@nuxt/schema'

/** Integrations that are detected by the module they are installed with. */
const DETECTABLE = {
  cloudflareTurnstile: '@nuxtjs/turnstile',
  nuxtContent: '@nuxt/content',
  nuxtSkewProtection: 'nuxt-skew-protection',
  pwa: '@vite-pwa/nuxt',
  sentry: '@sentry/nuxt/module',
} as const

export type PresetName =
  | 'cloudflare'
  | 'firebaseCloudMessaging'
  | 'googleAnalytics'
  | 'nuxt'
  | 'nuxtDevtools'
  | keyof typeof DETECTABLE

/** Google Analytics is loaded by a module of its own or as one of the scripts of `@nuxt/scripts`. */
const hasGoogleAnalytics = (nuxt: Nuxt) =>
  hasNuxtModule('nuxt-gtag', nuxt) ||
  (hasNuxtModule('@nuxt/scripts', nuxt) &&
    !!(
      nuxt.options as { scripts?: { registry?: { googleAnalytics?: unknown } } }
    ).scripts?.registry?.googleAnalytics)

export interface ModuleOptions {
  /** Turns presets on or off, regardless of which modules are installed. */
  presets: Partial<Record<PresetName, boolean>>
  /** The Sentry preset only applies when a DSN is set, here or as `NUXT_CSP_PRESETS_SENTRY_DSN`. */
  sentry: { dsn: string; replay: boolean }
  /**
   * Limits sources on the own site to the paths in use. Can be set as `NUXT_CSP_PRESETS_SITE_URL`.
   *
   * Defaults to the `baseUrl` of `@nuxtjs/i18n` in production, `false` turns that off.
   */
  siteUrl: string | false
}

export interface CspPresetsRuntimeConfig extends Pick<
  ModuleOptions,
  'sentry' | 'siteUrl'
> {
  presets: PresetName[]
}

export default defineNuxtModule<ModuleOptions>({
  meta: {
    compatibility: { nuxt: '>=4.0.0' },
    configKey: 'cspPresets',
    name: '@dargmuesli/nuxt-csp-presets',
  },
  defaults: {
    presets: {},
    sentry: { dsn: '', replay: false },
    siteUrl: '',
  },
  setup(options, nuxt) {
    // modules can be listed in any order and install others, so look only once all are set up
    nuxt.hook('modules:done', () => {
      if (!hasNuxtModule('nuxt-security', nuxt)) {
        useLogger('csp-presets').warn(
          'No presets are applied, as `nuxt-security` is not installed.',
        )
        return
      }

      const isEnabled: Record<PresetName, boolean> = {
        cloudflare: false, // a proxy in front of the site cannot be detected
        firebaseCloudMessaging: false, // the SDK is no Nuxt module
        googleAnalytics: hasGoogleAnalytics(nuxt),
        nuxt: true,
        nuxtDevtools: nuxt.options.dev && hasNuxtModule('@nuxt/devtools', nuxt),
        ...(Object.fromEntries(
          Object.entries(DETECTABLE).map(([preset, module]) => [
            preset,
            hasNuxtModule(module, nuxt),
          ]),
        ) as Record<keyof typeof DETECTABLE, boolean>),
        // it leaves out its own service worker next to this module's, and `nuxt` covers its connection
        ...(hasNuxtModule('@vite-pwa/nuxt', nuxt) && {
          nuxtSkewProtection: false,
        }),
        ...options.presets,
      }

      nuxt.options.runtimeConfig.cspPresets = {
        presets: (Object.keys(isEnabled) as PresetName[]).filter(
          (preset) => isEnabled[preset],
        ),
        sentry: options.sentry,
        siteUrl: options.siteUrl,
      } satisfies CspPresetsRuntimeConfig
      addServerPlugin(
        createResolver(import.meta.url).resolve('./runtime/server/plugin'),
      )
    })
  },
})
