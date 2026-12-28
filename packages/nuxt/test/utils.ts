import type { Page } from '@playwright/test'

/** Collects what the policy blocks and keeps test data from reaching the providers. */
export const observe = async (page: Page) => {
  const sent: string[] = []
  const violations: string[] = []

  await page.exposeFunction('reportViolation', (violation: string) =>
    violations.push(violation),
  )
  await page.addInitScript(() =>
    document.addEventListener('securitypolicyviolation', (event) =>
      (
        window as unknown as { reportViolation: (x: string) => void }
      ).reportViolation(`${event.effectiveDirective} ${event.blockedURI}`),
    ),
  )

  for (const pattern of [
    /\/g\/collect/,
    /ingest\.de\.sentry\.io/,
    /\/cdn-cgi\/rum/,
  ]) {
    await page.route(pattern, async (route) => {
      sent.push(`${route.request().url()} ${route.request().postData()}`)
      await route.fulfill({
        body: '{}',
        headers: { 'access-control-allow-origin': '*' },
      })
    })
  }

  return { sent, violations }
}
