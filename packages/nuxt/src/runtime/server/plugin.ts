import {
  applyCspPresets,
  cloudflare,
  cloudflareTurnstile,
  googleAnalytics,
  nuxt,
  nuxtSkewProtection,
  sentry,
} from '@dargmuesli/csp-presets'

import { useRuntimeConfig } from '#imports'

import type { CspPresetsRuntimeConfig } from '../../module'

type RouteRules = Record<
  string,
  { headers?: false | { contentSecurityPolicy?: false | object } } | undefined
>

export default (nitroApp: {
  hooks: {
    hook: (name: string, handler: (routeRules: RouteRules) => void) => void
  }
}) => {
  const config = useRuntimeConfig()
    .cspPresets as unknown as CspPresetsRuntimeConfig
  const siteUrl = config.siteUrl || undefined
  const available = {
    cloudflare: () => cloudflare({ siteUrl }),
    cloudflareTurnstile,
    googleAnalytics,
    nuxt: () => nuxt({ siteUrl }),
    nuxtSkewProtection,
    sentry: () => (config.sentry.dsn ? sentry(config.sentry) : {}),
  }
  const presets = config.presets.map((preset) => available[preset]())

  nitroApp.hooks.hook('nuxt-security:routeRules', (routeRules) => {
    const headers = routeRules['/**']?.headers

    if (!headers || !headers.contentSecurityPolicy) return

    headers.contentSecurityPolicy = applyCspPresets(
      headers.contentSecurityPolicy,
      ...presets,
    )
  })
}
