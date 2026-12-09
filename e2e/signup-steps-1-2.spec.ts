import { expect, test } from '@playwright/test'
import { latestCode, uniqueEmail } from '../tests/integration/helpers'
import { bn, en, fillAccount, typeCode } from './helpers'

// Steps 1-2 in a real browser against the local stack (npm run dev with
// .env.development.local, plus `supabase start`).

for (const role of ['secretary', 'md'] as const) {
  test(`${role}: create account, confirm email, land on step 3`, async ({ page }) => {
    const email = uniqueEmail(`e2e-${role}`)
    await page.goto(`/onboarding/${role}/step1`)

    await fillAccount(page, email, role)
    await page.getByRole('button', { name: en.onboarding.account.submit }).click()

    await expect(page).toHaveURL(new RegExp(`/onboarding/${role}/step2$`))
    await expect(page.getByText(email)).toBeVisible()
    await expect(page.getByText(en.onboarding.codes.phoneLater)).toBeVisible()

    const code = await latestCode(email)
    const wrong = code === '000000' ? '111111' : '000000'
    await typeCode(page, wrong)
    await page.getByRole('button', { name: en.onboarding.codes.submit }).click()
    await expect(page.getByText(en.validation.codeWrong)).toBeVisible()

    await typeCode(page, code)
    await page.getByRole('button', { name: en.onboarding.codes.submit }).click()
    await expect(page).toHaveURL(new RegExp(`/onboarding/${role}/step3$`))

    // Signed in: the account steps are skipped, and the other role's pages
    // send you back to your own.
    await page.goto(`/onboarding/${role}/step1`)
    await expect(page).toHaveURL(new RegExp(`/onboarding/${role}/step3$`))
    const other = role === 'secretary' ? 'md' : 'secretary'
    await page.goto(`/onboarding/${other}/step3`)
    await expect(page).toHaveURL(new RegExp(`/onboarding/${role}/step3$`))
  })
}

test('shows every problem at once, in the chosen language', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'NEXT_LOCALE', value: 'bn', url: baseURL! }])
  await page.goto('/onboarding/secretary/step1')

  await page.getByLabel(bn.onboarding.account.password, { exact: true }).fill('weak')
  await page.getByRole('button', { name: bn.onboarding.account.submit }).click()

  await expect(page.getByText(bn.validation.required)).toBeVisible()
  await expect(page.getByText(bn.validation.emailInvalid)).toBeVisible()
  await expect(page.getByText(bn.validation.mobileInvalid)).toBeVisible()
  await expect(page.getByText(bn.validation.passwordsMismatch)).toBeVisible()
  await expect(page.getByText(bn.validation.mustAgree)).toBeVisible()
  await expect(page.getByText(bn.validation.mustConfirm)).toBeVisible()
  await expect(page).toHaveURL(/\/onboarding\/secretary\/step1$/)
})

test('an email that already has an account offers sign-in', async ({ page }) => {
  const email = uniqueEmail('e2e-dup')
  await page.goto('/onboarding/secretary/step1')
  await fillAccount(page, email, 'secretary')
  await page.getByRole('button', { name: en.onboarding.account.submit }).click()
  await expect(page).toHaveURL(/step2$/)
  await typeCode(page, await latestCode(email))
  await page.getByRole('button', { name: en.onboarding.codes.submit }).click()
  await expect(page).toHaveURL(/step3$/)

  await page.context().clearCookies()
  await page.goto('/onboarding/md/step1')
  await fillAccount(page, email, 'md')
  await page.getByRole('button', { name: en.onboarding.account.submit }).click()
  // Our form alert, not Next.js's hidden route announcer (also role=alert).
  const alert = page.locator('form').getByRole('alert')
  await expect(alert).toContainText(en.errors.email_exists)
  await expect(alert.getByRole('link', { name: en.common.signIn })).toBeVisible()
})
