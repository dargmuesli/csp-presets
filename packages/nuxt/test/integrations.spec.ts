import { expect, test } from '@playwright/test'

import { observe } from './utils'

test('integrations work under a policy that allows nothing else', async ({
  page,
}) => {
  const { sent, violations } = await observe(page)

  await page.goto('/')

  await test.step('turnstile', () =>
    expect(page.locator('output')).toHaveText(/.+/, { timeout: 20_000 }))

  await test.step('google analytics', () =>
    expect
      .poll(() => sent.some((x) => x.includes('/g/collect')), {
        timeout: 20_000,
      })
      .toBe(true))

  await test.step('skew protection', () =>
    expect
      .poll(() =>
        page.evaluate(
          async () =>
            (await navigator.serviceWorker.getRegistration())?.active?.state,
        ),
      )
      .toBe('activated'))

  await test.step('sentry', async () => {
    await page.evaluate(() => {
      setTimeout(() => {
        throw new Error('test-error')
      })
    })
    await expect
      .poll(() => sent.some((x) => x.includes('test-error')))
      .toBe(true)
    await expect
      .poll(() => sent.some((x) => x.includes('replay_event')), {
        timeout: 20_000,
      })
      .toBe(true)
  })

  expect(violations).toEqual([])
})

test('scripts cloudflare injects are allowed', async ({ page }) => {
  const { violations } = await observe(page)
  await page.route('**/cdn-cgi/challenge-platform/**', (route) =>
    route.fulfill({ body: '', contentType: 'text/javascript' }),
  )

  const response = await page.goto('/')

  // JavaScript detections read the nonce from this directive only
  expect(response?.headers()['content-security-policy']).toMatch(
    /script-src [^;]*'nonce-[^{']+'/,
  )

  const load = (src: string) =>
    page.evaluate(
      (src) =>
        new Promise<string>((resolve) => {
          const script = document.createElement('script')
          script.onerror = () => resolve('blocked')
          script.onload = () => resolve('loaded')
          script.src = src
          document.head.append(script)
        }),
      src,
    )

  expect(
    await load('https://static.cloudflareinsights.com/beacon.min.js'),
  ).toBe('loaded')
  expect(await load('/cdn-cgi/challenge-platform/scripts/jsd/main.js')).toBe(
    'loaded',
  )
  expect(violations).toEqual([])
})

test('own scripts are limited to the paths in use', async ({ page }) => {
  const response = await page.goto('/')
  const scriptSrc = response
    ?.headers()
    ['content-security-policy']?.match(/script-src ([^;]*)/)?.[1]
    ?.split(' ')

  expect(scriptSrc).toContain(new URL('/_nuxt/', page.url()).href)
  expect(scriptSrc).not.toContain("'self'")
})
