import { expect, test } from '@playwright/test'
import { en, signUpToStep3, uniqueRjsc } from './helpers'

const c = en.onboarding.company

for (const role of ['secretary', 'md'] as const) {
  test(`${role}: search, add the company, come back and edit it`, async ({ page }) => {
    await signUpToStep3(page, role)
    const number = uniqueRjsc()

    await page.getByLabel(c.searchLabel).fill(number)
    await page.getByRole('button', { name: c.search, exact: true }).click()
    await expect(page.getByText(c.noMatch.replace('{query}', number))).toBeVisible()

    // The search is carried into the form.
    await expect(page.getByLabel(c.rjscNumber, { exact: true })).toHaveValue(number)
    await page.getByLabel(c.nameExact).fill('Browser Test Limited')
    await page.getByLabel(c.incorporationDate).fill('2021-03-15')
    await page.getByLabel(c.registeredOffice).fill('House 1, Road 2, Dhaka 1212')
    await page.getByRole('button', { name: role === 'secretary' ? c.secretarySubmit : c.mdSubmit }).click()
    await expect(page).toHaveURL(new RegExp(`/onboarding/${role}/step4$`))

    // Back on step 3: no search, the saved details are ready to edit.
    await page.goto(`/onboarding/${role}/step3`)
    await expect(page.getByText(c.editing)).toBeVisible()
    await expect(page.getByLabel(c.searchLabel)).toHaveCount(0)
    await expect(page.getByLabel(c.nameExact)).toHaveValue('Browser Test Limited')
    await expect(page.getByLabel(c.rjscNumber, { exact: true })).toHaveValue(number)
    await expect(page.getByLabel(c.incorporationDate)).toHaveValue('2021-03-15')
  })
}

test('a company already on SHOBHA cannot be added again', async ({ page, browser }) => {
  await signUpToStep3(page, 'secretary')
  const number = uniqueRjsc()
  await page.getByLabel(c.searchLabel).fill(number)
  await page.getByRole('button', { name: c.search, exact: true }).click()
  await page.getByLabel(c.nameExact).fill('Taken Company Limited')
  await page.getByLabel(c.incorporationDate).fill('2020-01-01')
  await page.getByLabel(c.registeredOffice).fill('Dhaka')
  await page.getByRole('button', { name: c.secretarySubmit }).click()
  await expect(page).toHaveURL(/step4$/)

  // Someone else, in a separate browser session, searches for it.
  const other = await (await browser.newContext()).newPage()
  await signUpToStep3(other, 'md')
  await other.getByLabel(c.searchLabel).fill(number.toLowerCase())
  await other.getByRole('button', { name: c.search, exact: true }).click()
  await expect(other.getByText(c.found)).toBeVisible()
  await expect(other.getByLabel(c.nameExact)).toHaveCount(0)
})

test('shows field errors and refuses future dates', async ({ page }) => {
  await signUpToStep3(page, 'md')
  await page.getByLabel(c.searchLabel).fill('Nothing Like This Limited')
  await page.getByRole('button', { name: c.search, exact: true }).click()
  await expect(page.getByLabel(c.nameExact)).toHaveValue('Nothing Like This Limited')

  await page.getByLabel(c.incorporationDate).fill('2999-01-01')
  await page.getByRole('button', { name: c.mdSubmit }).click()
  await expect(page.getByText(en.validation.rjscInvalid)).toBeVisible()
  await expect(page.getByText(en.validation.dateInFuture)).toBeVisible()
  await expect(page.getByText(en.validation.required)).toBeVisible()
  await expect(page).toHaveURL(/step3$/)
})
