import {
  applyCspPresets,
  cloudflare,
  cloudflareTurnstile,
  firebaseCloudMessaging,
  googleAnalytics,
  nuxt,
  nuxtContent,
  nuxtDevtools,
  nuxtSkewProtection,
  pwa,
  sentry,
} from '@dargmuesli/csp-presets'

import { useRuntimeConfig } from '#imports'

import type { CspPresetsRuntimeConfig } from '../../module'

type RouteRules = Record<
  string,
  { headers?: false | { contentSecurityPolicy?: false | object } } | undefined
>

/** The address set for `@nuxtjs/i18n`, unless the site is reached under others. */
const getI18nUrl = (i18n: unknown) => {
  const { baseUrl, domainLocales = {} } = (i18n ?? {}) as {
    baseUrl?: unknown
    domainLocales?: Record<string, { domain?: string }>
  }

  if (
    import.meta.dev ||
    typeof baseUrl !== 'string' ||
    !URL.canParse(baseUrl) ||
    Object.values(domainLocales).some(({ domain }) => domain)
  )
    return

  return baseUrl
}

export default (nitroApp: {
  hooks: {
    hook: (name: string, handler: (routeRules: RouteRules) => void) => void
  }
}) => {
  const runtimeConfig = useRuntimeConfig()
  const config = runtimeConfig.cspPresets as unknown as CspPresetsRuntimeConfig
  const siteUrl =
    config.siteUrl === false
      ? undefined
      : config.siteUrl || getI18nUrl(runtimeConfig.public.i18n)
  const available = {
    cloudflare: () => cloudflare({ siteUrl }),
    cloudflareTurnstile,
    firebaseCloudMessaging,
    googleAnalytics,
    nuxt: () => nuxt({ siteUrl }),
    nuxtContent,
    nuxtDevtools,
    nuxtSkewProtection,
    pwa: () => pwa({ siteUrl }),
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
