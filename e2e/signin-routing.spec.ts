import { expect, test, type Page } from '@playwright/test'
import { uniqueEmail } from '../tests/integration/helpers'
import { addCompany, en, secretarySubmits, signUpToStep3 } from './helpers'

// Signing in sends people to the page their application is at, and the
// dashboards open only once the company is live.

async function signIn(page: Page, email: string) {
  await page.goto('/auth/login')
  await page.getByLabel(en.auth.email).fill(email)
  await page.getByLabel(en.auth.password, { exact: true }).fill('Strong-Pass-2026')
  await page.getByRole('button', { name: en.common.signIn }).click()
}

test('signing in returns a Secretary to the step they are on', async ({ page }) => {
  // No company yet: step 3.
  const email = await signUpToStep3(page, 'secretary')
  await page.context().clearCookies()
  await signIn(page, email)
  await expect(page).toHaveURL(/\/onboarding\/secretary\/step3$/)

  // Company added, pack not submitted: step 4.
  await addCompany(page, 'secretary')
  await page.context().clearCookies()
  await signIn(page, email)
  await expect(page).toHaveURL(/\/onboarding\/secretary\/step4$/)

  // The dashboards stay closed until the company is live.
  await page.goto('/secretary')
  await expect(page).toHaveURL(/\/onboarding\/secretary\/step4$/)
  await page.goto('/md')
  await expect(page).toHaveURL(/\/onboarding\/secretary\/step4$/)
  // Sign-in is skipped while signed in.
  await page.goto('/auth/login')
  await expect(page).toHaveURL(/\/onboarding\/secretary\/step4$/)
})

test('signing in after submitting shows the status page', async ({ page }) => {
  const { secretaryEmail } = await secretarySubmits(page, uniqueEmail('e2e-routing-md'))
  await page.context().clearCookies()
  await signIn(page, secretaryEmail)
  await expect(page).toHaveURL(/\/onboarding\/secretary\/step5$/)
})

test('signing out ends the session', async ({ page }) => {
  await signUpToStep3(page, 'md')
  await page.evaluate(() => {
    const form = document.createElement('form')
    form.method = 'post'
    form.action = '/auth/signout'
    document.body.append(form)
    form.submit()
  })
  await expect(page).toHaveURL(/\/auth\/login$/)
  await page.goto('/onboarding/md/step3')
  await expect(page).toHaveURL(/\/onboarding\/md\/step1$/)
})

test('the old sign-up and invitation pages are gone, and the home page is ours', async ({ page }) => {
  for (const path of ['/auth/signup', '/auth/accept-invite']) {
    expect((await page.goto(path))?.status(), path).toBe(404)
  }
  await page.goto('/')
  await expect(page.getByRole('heading', { name: en.landing.title })).toBeVisible()
  await expect(page.locator('a[href="#"]')).toHaveCount(0)
})
