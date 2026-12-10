import { expect, test } from '@playwright/test'
import { latestCode, latestLink, uniqueEmail } from '../tests/integration/helpers'
import { en, fillAccount, secretarySubmits, typeCode } from './helpers'

const t = en.onboarding.mdConfirm
const LINK = /\/onboarding\/md\/confirm#token=[A-Za-z0-9_-]{43}/
const fill = (s: string) => s.replace('{secretary}', 'Test Person').replace('{company}', 'Browser Pack Test Limited')

test('the MD signs up from the link, checks a document and confirms', async ({ page, browser }) => {
  const mdEmail = uniqueEmail('e2e-md-confirm')
  const { secretaryEmail } = await secretarySubmits(page, mdEmail)

  const md = await (await browser.newContext()).newPage()
  await md.goto(await latestLink(mdEmail, LINK))
  await expect(md.getByRole('heading', { name: fill(t.title) })).toBeVisible()
  await expect(md).toHaveURL(/\/onboarding\/md\/confirm$/)
  // Signed out: the request, but no documents.
  await expect(md.getByRole('button', { name: t.view, exact: true })).toHaveCount(0)

  await md.getByRole('button', { name: t.createAccount }).click()
  await expect(md.getByLabel(en.onboarding.account.workEmail)).toHaveValue(mdEmail)
  await fillAccount(md, mdEmail, 'md')
  await md.getByRole('button', { name: en.onboarding.account.submit }).click()
  await typeCode(md, await latestCode(mdEmail))
  await md.getByRole('button', { name: en.onboarding.codes.submit }).click()

  // Back on the request, signed in: documents can be opened.
  await expect(md).toHaveURL(/\/onboarding\/md\/confirm$/)
  // The new tab fetches the file from a signed storage URL. (Headless Chrome
  // downloads PDFs, so check the request rather than the page.)
  const fileRequest = md.context().waitForEvent('request', (r) => /\/storage\/v1\/object\/sign\/documents\//.test(r.url()))
  await md.getByRole('button', { name: t.view, exact: true }).first().click()
  await fileRequest

  await md.getByRole('button', { name: fill(t.confirm) }).click()
  await expect(md.getByText(en.validation.mustConfirm)).toBeVisible()
  await md.getByText(fill(t.declaration)).click()
  await md.getByRole('button', { name: fill(t.confirm) }).click()
  await expect(md).toHaveURL(/\/onboarding\/md\/step5$/)

  // The Secretary is told by email, with a link to where things stand.
  expect(await latestLink(secretaryEmail, /\/onboarding\/secretary\/step5/)).toBeTruthy()
})

test('whoever holds the link can decline with a reason, without an account', async ({ page, browser }) => {
  const mdEmail = uniqueEmail('e2e-md-decline')
  await secretarySubmits(page, mdEmail)

  const md = await (await browser.newContext()).newPage()
  const link = await latestLink(mdEmail, LINK)
  await md.goto(link)
  await md.getByRole('button', { name: t.declineShow }).click()
  await md.getByRole('button', { name: t.decline }).click()
  await expect(md.getByText(en.validation.required)).toBeVisible()
  await md.getByLabel(t.reason).fill('This person is not our Company Secretary')
  await md.getByRole('button', { name: t.decline }).click()
  await expect(md.getByText(t.declinedTitle)).toBeVisible()

  // The link is used up.
  const again = await (await browser.newContext()).newPage()
  await again.goto(link)
  await expect(again.getByText(t.invalidTitle)).toBeVisible()
})
