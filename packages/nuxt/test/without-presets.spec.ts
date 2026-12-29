import { expect, test } from '@playwright/test'

import { observe } from './utils'

// proves that the other tests would notice a missing source
test('the policy blocks scripts without presets', async ({ page }) => {
  const { violations } = await observe(page)

  await page.goto('/')

  await expect
    .poll(() => violations.some((x) => x.startsWith('script-src-elem')))
    .toBe(true)
})
