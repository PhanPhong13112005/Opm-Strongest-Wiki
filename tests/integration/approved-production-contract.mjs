import { expect } from '@playwright/test'

export const catalogCount = '181/181'

export const childHistory = [
  { month: 10, date: '01/10/2026', server: 'CN', returning: false },
  { month: 12, date: '15/12/2026', server: 'CN', returning: true },
  { month: 14, date: '01/02/2027', server: 'SEA', returning: false },
  { month: 16, date: '15/04/2027', server: 'SEA', returning: true },
]

export async function expectChildPartArtwork(page) {
  const parts = page.locator('[data-core-part]')
  await expect(parts).toHaveCount(6)
  const images = parts.locator('img')
  await expect(images).toHaveCount(6)
  for (let id = 215091; id <= 215096; id++) {
    const path = '/Core_Skill/Child_Emperor_URPlus/Item_' + id + '.png'
    const image = images.and(page.locator('img[src="' + path + '"]'))
    await expect(image).toHaveCount(1)
    await expect.poll(() => image.evaluate(el => el.complete && el.naturalWidth > 0)).toBe(true)
    await expect(page.locator('[data-material-id="it_' + id + '"] [data-material-image-status]')).toHaveCount(0)
  }
}
