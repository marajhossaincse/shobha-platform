import { expect, test } from '@playwright/test'
import { en } from './helpers'

test('passwords are hidden until the person chooses to see them', async ({ page }) => {
  await page.goto('/onboarding/secretary/step1')
  const a = en.onboarding.account
  const password = page.getByLabel(a.password, { exact: true })
  const confirm = page.getByLabel(a.confirmPassword)
  await password.fill('Typed-Value-1')
  await expect(password).toHaveAttribute('type', 'password')

  // Each field has its own button, and showing keeps what was typed.
  await page.getByRole('button', { name: en.common.showPassword }).first().click()
  await expect(password).toHaveAttribute('type', 'text')
  await expect(password).toHaveValue('Typed-Value-1')
  await expect(confirm).toHaveAttribute('type', 'password')
  await page.getByRole('button', { name: en.common.hidePassword }).click()
  await expect(password).toHaveAttribute('type', 'password')

  await page.goto('/auth/login')
  await page.getByRole('button', { name: en.common.showPassword }).click()
  await expect(page.getByLabel(en.auth.password, { exact: true })).toHaveAttribute('type', 'text')
})
