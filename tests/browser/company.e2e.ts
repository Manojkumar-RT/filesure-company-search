import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
test('aliases, filters, navigation and saved records', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Everline Foods Pvt Ltd' }).click()
  await expect(page.locator('li')).toHaveCount(1)
  await expect(page.locator('li')).toContainText('Quillon Agro India Private Limited')
  await page.getByLabel('State', { exact: true }).selectOption('Delhi')
  await expect(page.getByText('1 match is hidden by your filters.')).toBeVisible()
  await page.getByRole('button', { name: 'Show match' }).click()
  await page.reload()
  await expect(page.locator('li code')).toHaveText('U91543WB1991PTC100411')
  await page.locator('.bookmark').click()
  await page.locator('.saved').click()
  await page.reload()
  await expect(page.locator('li')).toHaveCount(1)
  await page.locator('.bookmark').click()
  await expect(page.getByText('No saved companies yet')).toBeVisible()
})
test('keyboard and adversarial inputs', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('/')
  const input = page.getByRole('textbox')
  await expect(input).toBeFocused()
  await input.fill('Z'.repeat(10000))
  await expect(page.locator('.note')).toBeVisible()
  await expect(page.locator('li')).toHaveCount(0)
  await input.fill('<img src=x onerror=alert(1)>')
  await expect(page.locator('main img')).toHaveCount(0)
  await input.press('Escape')
  await expect(page.locator('li')).toHaveCount(20)
  await page.getByText('Show more').click()
  await expect(page.locator('li')).toHaveCount(40)
})
for (const width of [360, 375, 390, 430, 768, 1024, 1280, 1440]) {
  test('reflow and search at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 })
    await page.goto('/')
    for (const q of [
      '',
      'Orchidale Electricals (India) Private Limited',
      'Manthan Logsitics',
      'T'.repeat(5000),
    ]) {
      await page.getByRole('textbox').fill(q)
      if (q.startsWith('Manthan'))
        await expect(page.locator('li').first()).toContainText('Manthan Logistics')
      if (q.startsWith('Orchidale'))
        await expect(page.locator('li').first()).toContainText('U21285UP1992PTC156855')
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      )
    }
  })
}
test('basic accessibility', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('li')).toHaveCount(20)
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze()
  expect(result.violations.map((v) => [v.id, v.nodes[0].target])).toEqual([])
})
