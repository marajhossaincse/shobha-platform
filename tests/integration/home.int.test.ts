import { describe, expect, it } from 'vitest'
import { homePath } from '@/lib/server/onboarding/home'
import { confirmMd } from '@/lib/server/onboarding/md-confirmation'
import { transition } from '@/lib/server/onboarding/state'
import { withdrawApplication } from '@/lib/server/onboarding/status'
import { getAdminClient } from '@/lib/server/supabase/admin'
import { deps, waitingForMd } from './flows'
import { confirmedUser } from './users'

const db = getAdminClient()
const invited = async () => '/onboarding/invite'

describe('where a signed-in person belongs (local Supabase)', () => {
  it('someone without a company starts at step 3, or answers their emailed link', async () => {
    const secretary = await confirmedUser('secretary')
    expect(await homePath(db, secretary.userId)).toBe('/onboarding/secretary/step3')
    expect(await homePath(db, secretary.userId, invited)).toBe('/onboarding/invite')
    expect(await homePath(db, (await confirmedUser('md')).userId)).toBe('/onboarding/md/step3')
  })

  it('an open application goes to its status, whatever links are around', async () => {
    const { secretary } = await waitingForMd()
    expect(await homePath(db, secretary.userId, invited)).toBe('/onboarding/secretary/step5')
  })

  it('a withdrawn application shows its status, unless a new link is waiting', async () => {
    const { secretary, mailer } = await waitingForMd()
    expect(await withdrawApplication(deps(mailer), secretary)).toEqual({ ok: true, data: undefined })
    expect(await homePath(db, secretary.userId)).toBe('/onboarding/secretary/step5')
    expect(await homePath(db, secretary.userId, invited)).toBe('/onboarding/invite')
  })

  it('the dashboards open once the company is live', async () => {
    const { secretary, md, mailer, token, applicationId } = await waitingForMd()
    expect(await confirmMd(deps(mailer), md, token)).toMatchObject({ ok: true })
    expect(await homePath(db, md.userId)).toBe('/onboarding/md/step5')

    const staff = await confirmedUser('secretary')
    const { data: application } = await db.from('onboarding_applications').select('*').eq('id', applicationId).single()
    const approved = transition({ application: application!, event: 'approve', actorId: staff.userId, now: new Date() })
    if (!approved.ok) throw new Error(approved.code)
    const { error } = await db.from('onboarding_applications').update(approved.patch).eq('id', applicationId)
    expect(error).toBeNull()

    expect(await homePath(db, secretary.userId)).toBe('/secretary')
    expect(await homePath(db, md.userId)).toBe('/md')
  })
})
