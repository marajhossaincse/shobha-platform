import { expect, type Page } from '@playwright/test'
import { dictionaries } from '@/lib/i18n/dictionaries'
import { PACK_DOCUMENT_TYPES as PACK_TYPES } from '@/lib/onboarding/pack'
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

/** Step 3 through the UI with a fresh company; ends on step 4. */
export async function addCompany(page: Page, role: 'secretary' | 'md') {
  const c = en.onboarding.company
  const number = uniqueRjsc()
  await page.getByLabel(c.searchLabel).fill(number)
  await page.getByRole('button', { name: c.search, exact: true }).click()
  await page.getByLabel(c.nameExact).fill('Browser Pack Test Limited')
  await page.getByLabel(c.incorporationDate).fill('2021-03-15')
  await page.getByLabel(c.registeredOffice).fill('House 1, Road 2, Dhaka 1212')
  await page.getByRole('button', { name: role === 'secretary' ? c.secretarySubmit : c.mdSubmit }).click()
  await expect(page).toHaveURL(new RegExp(`/onboarding/${role}/step4$`))
  return number
}

export const testFiles = {
  pdf: { name: 'scan.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7\n% e2e\n') },
  png: {
    name: 'photo.png',
    mimeType: 'image/png',
    buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]),
  },
  fakePdf: { name: 'not-really.pdf', mimeType: 'application/pdf', buffer: Buffer.from('<html></html>') },
}

/** Secretary-first, steps 1-4 through the UI, naming `mdEmail` as MD; ends on step 5. */
export async function secretarySubmits(page: Page, mdEmail: string) {
  const p = en.onboarding.pack
  const secretaryEmail = await signUpToStep3(page, 'secretary')
  const rjsc = await addCompany(page, 'secretary')
  for (const type of PACK_TYPES) {
    const slot = page.getByTestId(`slot-${type}`)
    await slot.locator('input[type=file]').setInputFiles(testFiles.pdf)
    await expect(slot.getByText(testFiles.pdf.name)).toBeVisible()
  }
  await page.getByRole('button', { name: p.docsSubmit }).click()
  await page.getByLabel(p.mdName).fill('Confirming Director')
  await page.getByLabel(p.mdMobile).fill('1812-345678')
  await page.getByLabel(p.mdEmail).fill(mdEmail)
  await page.getByText(p.mdConfirm).click()
  await page.getByRole('button', { name: p.mdSubmit }).click()
  await page.getByText(p.declaration).click()
  await page.getByRole('button', { name: p.reviewSubmit }).click()
  await expect(page).toHaveURL(/\/onboarding\/secretary\/step5$/)
  return { secretaryEmail, rjsc }
}
