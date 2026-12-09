import { expect, test } from '@playwright/test'
import { PACK_DOCUMENT_TYPES } from '@/lib/onboarding/pack'
import { latestCode, latestLink, uniqueEmail } from '../tests/integration/helpers'
import { addCompany, en, fillAccount, signUpToStep3, testFiles, typeCode } from './helpers'

const s = en.onboarding.secretaryDetails
const inv = en.onboarding.invitation
const p = en.onboarding.pack

test('MD invites the Secretary, who signs up, accepts and submits the pack', async ({ page, browser }) => {
  // The MD: account, company, invitation.
  await signUpToStep3(page, 'md')
  await addCompany(page, 'md')
  const secretaryEmail = uniqueEmail('e2e-invited')
  await page.getByLabel(s.fullName).fill('Invited Secretary')
  await page.getByLabel(s.workEmail).fill(secretaryEmail)
  await page.getByLabel(s.mobile).fill('1912-345678')
  await page.getByRole('button', { name: s.submit }).click()
  await expect(page).toHaveURL(/\/onboarding\/md\/step5$/)

  // Back on step 4, the MD sees the invitation is out.
  await page.goto('/onboarding/md/step4')
  await expect(page.getByText(inv.sentTitle)).toBeVisible()
  await expect(page.getByLabel(s.workEmail)).toHaveValue(secretaryEmail)

  // The Secretary, in another browser, opens the emailed link.
  // Only the path: the link's host comes from NEXT_PUBLIC_APP_URL.
  const link = await latestLink(secretaryEmail, /\/onboarding\/invite#token=[A-Za-z0-9_-]{43}/)
  const sec = await (await browser.newContext()).newPage()
  await sec.goto(link)
  await expect(sec.getByRole('heading', { name: 'Set up Browser Pack Test Limited on SHOBHA' })).toBeVisible()
  // The token leaves the address bar once the server has it.
  await expect(sec).toHaveURL(/\/onboarding\/invite$/)

  await sec.getByRole('button', { name: inv.createAccount }).click()
  await expect(sec).toHaveURL(/\/onboarding\/secretary\/step1$/)
  await expect(sec.getByLabel(en.onboarding.account.workEmail)).toHaveValue(secretaryEmail)
  await fillAccount(sec, secretaryEmail, 'secretary')
  await sec.getByRole('button', { name: en.onboarding.account.submit }).click()
  await typeCode(sec, await latestCode(secretaryEmail))
  await sec.getByRole('button', { name: en.onboarding.codes.submit }).click()

  // Back to the invitation, now signed in: accept.
  await expect(sec).toHaveURL(/\/onboarding\/invite$/)
  await sec.getByRole('button', { name: inv.accept }).click()
  await expect(sec).toHaveURL(/\/onboarding\/secretary\/step4$/)

  for (const type of PACK_DOCUMENT_TYPES) {
    const slot = sec.getByTestId(`slot-${type}`)
    await slot.locator('input[type=file]').setInputFiles(testFiles.pdf)
    await expect(slot.getByText(testFiles.pdf.name)).toBeVisible()
  }
  await sec.getByRole('button', { name: p.docsSubmit }).click()

  // The MD's details come from the MD's account and cannot be edited.
  await expect(sec.getByText(p.mdChoseYou)).toBeVisible()
  await expect(sec.getByLabel(p.mdEmail)).toHaveCount(0)
  await sec.getByText(p.mdConfirm).click()
  await sec.getByRole('button', { name: p.mdSubmit }).click()
  await sec.getByText(p.declaration).click()
  await sec.getByRole('button', { name: p.reviewSubmit }).click()
  await expect(sec).toHaveURL(/\/onboarding\/secretary\/step5$/)

  // The MD's step 4 is closed now that the Secretary has joined.
  await page.goto('/onboarding/md/step4')
  await expect(page).toHaveURL(/\/onboarding\/md\/step5$/)
})

test('a broken or used invitation link says so', async ({ page }) => {
  await page.goto('/onboarding/invite#token=' + 'x'.repeat(43))
  await expect(page.getByText(inv.invalidTitle)).toBeVisible()
  await page.goto('/onboarding/invite')
  await expect(page.getByText(inv.invalidTitle)).toBeVisible()
})
