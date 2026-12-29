import { expect, test } from '@playwright/test'

import { observe } from './utils'

// the development server compiles the page on first load, which can take a while and reloads it
test.describe.configure({ timeout: 90_000 })

// zod tries whether `eval` works and does without it otherwise, so allowing it would only weaken the policy
const withoutZodProbe = (violations: string[]) =>
  violations.filter((x) => x !== 'script-src eval')

test('nuxt content answers queries in the browser', async ({ page }) => {
  const { violations } = await observe(page)

  await page.goto('/')
  await expect(async () => {
    await page.getByRole('button', { name: 'Query' }).click()
    await expect(page.locator('output')).toHaveText('Hello', { timeout: 5_000 })
  }).toPass({ timeout: 60_000 })

  expect(withoutZodProbe(violations)).toEqual([])
})

test('nuxt devtools opens its panels', async ({ page }) => {
  const { violations } = await observe(page)

  await page.goto('/')
  await page
    .locator('devframes-dock-embedded button[aria-label="Nuxt"]')
    .dispatchEvent('click', undefined, { timeout: 60_000 }) // the dock hides until the pointer is near
  await expect
    .poll(() => page.frames().map((x) => x.url()), { timeout: 20_000 })
    .toContainEqual(expect.stringContaining('/__nuxt_devtools__/client/'))

  expect(withoutZodProbe(violations)).toEqual([])
})
