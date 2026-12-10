import { expect, test } from '@playwright/test'
import { uniqueEmail } from '../tests/integration/helpers'
import { addCompany, en, secretarySubmits, signUpToStep3 } from './helpers'

const t = en.onboarding.status
const c = en.onboarding.company

test('Secretary: waiting for the MD, resend too soon, withdraw, and the company can start again', async ({ page }) => {
  const { rjsc } = await secretarySubmits(page, uniqueEmail('e2e-status-md'))
  await expect(page.getByRole('heading', { name: t.awaitingMd.replace('{md}', 'Confirming Director') })).toBeVisible()
  await expect(page.locator('[aria-current=step]')).toContainText('Confirming Director')

  // The link was just sent, so sending again must wait.
  await page.getByRole('button', { name: t.resendMd }).click()
  await expect(page.getByRole('status')).toContainText(t.resendAt.split('{time}')[0].trim())

  // Withdraw, with a second step to confirm.
  await page.getByRole('button', { name: t.withdraw }).click()
  await page.getByRole('button', { name: t.withdrawNo }).click()
  await expect(page.getByRole('button', { name: t.withdrawYes })).toHaveCount(0)
  await page.getByRole('button', { name: t.withdraw }).click()
  await page.getByRole('button', { name: t.withdrawYes }).click()
  await expect(page.getByRole('heading', { name: t.withdrawn })).toBeVisible()

  // Starting again: the released company is not "already on SHOBHA".
  await page.getByRole('button', { name: t.startAgain }).click()
  await expect(page).toHaveURL(/\/onboarding\/secretary\/step3$/)
  // A fresh form, not the earlier search and details.
  await expect(page.getByLabel(c.searchLabel)).toHaveValue('')
  await page.getByLabel(c.searchLabel).fill(rjsc)
  await page.getByRole('button', { name: c.search, exact: true }).click()
  await expect(page.getByText(c.found)).toHaveCount(0)
  await expect(page.getByLabel(c.rjscNumber, { exact: true })).toHaveValue(rjsc)
})

test('MD: waiting for the invited Secretary, with resend and invite someone else', async ({ page }) => {
  await signUpToStep3(page, 'md')
  await addCompany(page, 'md')
  const s = en.onboarding.secretaryDetails
  await page.getByLabel(s.fullName).fill('Awaited Secretary')
  await page.getByLabel(s.workEmail).fill(uniqueEmail('e2e-awaited'))
  await page.getByLabel(s.mobile).fill('1912-345678')
  await page.getByRole('button', { name: s.submit }).click()

  await expect(page).toHaveURL(/\/onboarding\/md\/step5$/)
  await expect(page.getByRole('heading', { name: t.awaitingSecretary.replace('{secretary}', 'Awaited Secretary') })).toBeVisible()
  await expect(page.getByRole('button', { name: t.resendSecretary })).toBeVisible()
  await page.getByRole('button', { name: t.changeSecretary }).click()
  await expect(page).toHaveURL(/\/onboarding\/md\/step4$/)
})
