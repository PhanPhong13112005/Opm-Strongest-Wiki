import { expect, test } from '@playwright/test'

test.use({ storageState: { cookies: [], origins: [] } })

test('the Vietnamese notice explains the archive and can be closed for the visit', async ({ page }) => {
  await page.goto('/characters')
  const notice = page.getByRole('dialog', { name: 'Cảm ơn vì đã đồng hành cùng OpmWiki' })
  await expect(notice).toBeVisible()
  await expect(notice.locator('time')).toHaveAttribute('datetime', '2027-01-01')
  await expect(notice).toContainText('nhân vật, kỹ năng, sự kiện và lịch ra mắt')
  await expect(notice).toContainText('OpmWiki vẫn mở như một kho tra cứu.')
  await notice.getByRole('button', { name: 'Đóng thông báo' }).click()
  await expect(notice).toBeHidden()
  await expect(page.getByTestId('character-count')).toHaveText('181/181')
  const cards = page.getByTestId('character-grid').locator('a')
  await expect(cards.nth(0)).toHaveAttribute('href', '/character/100322-urplus')
  await expect(cards.nth(1)).toHaveAttribute('href', '/character/100321-urplus')

  await page.reload()
  await expect(notice).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(notice).toBeHidden()
})

test('the mobile English notice keeps the current page and remembers an explicit opt-out', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/character/100322-urplus')
  await page.getByRole('button', { name: 'Đổi sang tiếng Anh' }).click()
  const notice = page.getByRole('dialog', { name: 'Thank you for being part of OpmWiki' })
  await expect(notice.locator('time')).toHaveText('From January 1, 2027')
  await expect(notice).toContainText('OpmWiki will stay online as an archive.')
  const optOut = notice.getByRole('checkbox', { name: 'Don’t show again' })
  await expect(optOut).not.toBeChecked()
  await optOut.check()
  await notice.getByRole('button', { name: 'Continue browsing' }).click()
  await expect(notice).toBeHidden()
  await expect(page.getByRole('heading', { name: 'Phoenix Man', exact: true })).toBeVisible()

  await page.goto('/characters')
  await expect(page.getByTestId('character-count')).toHaveText('181/181')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
