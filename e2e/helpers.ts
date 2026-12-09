import { expect, type Page } from '@playwright/test'
import { dictionaries } from '@/lib/i18n/dictionaries'
import { latestCode, uniqueEmail } from '../tests/integration/helpers'

export const en = dictionaries.en
export const bn = dictionaries.bn

export async function fillAccount(page: Page, email: string, role: 'secretary' | 'md') {
  const a = en.onboarding.account
  await page.getByLabel(a.fullName).fill('Test Person')
  await page.getByLabel(a.workEmail).fill(email)
  await page.getByLabel(a.mobileNumber).fill('1712-345678')
  await page.getByLabel(a.password, { exact: true }).fill('Strong-Pass-2026')
  await page.getByLabel(a.confirmPassword).fill('Strong-Pass-2026')
  await page.getByRole('checkbox').nth(0).check()
  if (role === 'secretary') await page.getByRole('checkbox').nth(1).check()
}

export async function typeCode(page: Page, code: string) {
  await page.getByRole('textbox', { name: '1', exact: true }).click()
  await page.keyboard.type(code)
}

/** Steps 1-2 through the UI; ends signed in on step 3. */
export async function signUpToStep3(page: Page, role: 'secretary' | 'md') {
  const email = uniqueEmail(`e2e-${role}`)
  await page.goto(`/onboarding/${role}/step1`)
  await fillAccount(page, email, role)
  await page.getByRole('button', { name: en.onboarding.account.submit }).click()
  await expect(page).toHaveURL(new RegExp(`/onboarding/${role}/step2$`))
  await typeCode(page, await latestCode(email))
  await page.getByRole('button', { name: en.onboarding.codes.submit }).click()
  await expect(page).toHaveURL(new RegExp(`/onboarding/${role}/step3$`))
  return email
}

export function uniqueRjsc() {
  return `C-${Date.now()}${Math.floor(Math.random() * 1000)}/2021`
}
