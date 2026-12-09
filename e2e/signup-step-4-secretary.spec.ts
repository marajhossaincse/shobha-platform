import { expect, test } from '@playwright/test'
import { PACK_DOCUMENT_TYPES } from '@/lib/onboarding/pack'
import { addCompany, en, signUpToStep3, testFiles } from './helpers'

const p = en.onboarding.pack

test('Secretary uploads the pack, names the MD and submits', async ({ page }) => {
  await signUpToStep3(page, 'secretary')
  await addCompany(page, 'secretary')

  const next = page.getByRole('button', { name: p.docsSubmit })
  await expect(next).toBeDisabled()

  // A file that only pretends to be a PDF is refused.
  await page.getByTestId('slot-form_xii').locator('input[type=file]').setInputFiles(testFiles.fakePdf)
  await expect(page.getByTestId('slot-form_xii').getByText(en.validation.fileTypeWrong)).toBeVisible()

  for (const type of PACK_DOCUMENT_TYPES) {
    const file = type.startsWith('nid') ? testFiles.png : testFiles.pdf
    const slot = page.getByTestId(`slot-${type}`)
    await slot.locator('input[type=file]').setInputFiles(file)
    await expect(slot.getByText(file.name)).toBeVisible()
  }
  await expect(page.getByText(p.progress.replace('{uploaded}', '7').replace('{total}', '7'))).toBeVisible()

  // Uploads survive a reload: they are on the server, not in the browser.
  await page.reload()
  await expect(page.getByTestId('slot-board_resolution').getByText('scan.pdf')).toBeVisible()
  await page.getByRole('button', { name: p.docsSubmit }).click()

  // The MD cannot be the Secretary.
  await page.getByLabel(p.mdName).fill('Managing Director')
  await page.getByLabel(p.mdMobile).fill('1812-345678')
  await page.getByLabel(p.mdEmail).fill('md-e2e@example.test')
  await page.getByRole('button', { name: p.mdSubmit }).click()
  await expect(page.getByText(en.validation.mustConfirm)).toBeVisible()
  await page.getByText(p.mdConfirm).click()
  await page.getByRole('button', { name: p.mdSubmit }).click()

  await expect(page.getByRole('heading', { name: p.reviewTitle })).toBeVisible()
  await expect(page.getByText('+880 1812-345678')).toBeVisible()
  await page.getByRole('button', { name: p.reviewSubmit }).click()
  await expect(page.getByText(en.validation.mustConfirm)).toBeVisible()
  await page.getByText(p.declaration).click()
  await page.getByRole('button', { name: p.reviewSubmit }).click()
  await expect(page).toHaveURL(/\/onboarding\/secretary\/step5$/)

  // Once submitted, step 4 cannot be opened again.
  await page.goto('/onboarding/secretary/step4')
  await expect(page).toHaveURL(/\/onboarding\/secretary\/step5$/)
})
