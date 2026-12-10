import 'server-only'

import { redirect } from 'next/navigation'
import { SecretaryPackStep, type PackMd } from '@/components/onboarding/SecretaryPackStep'
import { getCaller } from '@/lib/server/caller'
import { getCurrentApplication } from '@/lib/server/onboarding/application'
import { listPackDocuments } from '@/lib/server/onboarding/documents'
import { EDITABLE_STATES } from '@/lib/server/onboarding/state'
import { getAdminClient } from '@/lib/server/supabase/admin'
import { connection } from 'next/server'

/** Server part of the Secretary's step 4: the pack as saved so far. */
export async function SecretaryPackStepPage() {
  // Per request: reads the session (cacheComponents needs this said first).
  await connection()
  const db = getAdminClient()
  const caller = await getCaller(db)
  if (!caller?.emailConfirmed) redirect('/onboarding/secretary/step1')

  const current = await getCurrentApplication(db, caller.userId)
  if (!current) redirect('/onboarding/secretary/step3')
  if (current.role !== 'secretary') redirect(`/onboarding/${current.role}/step4`)
  if (!EDITABLE_STATES.includes(current.application.state)) redirect('/onboarding/secretary/step5')

  const { application: a, company: c } = current
  const md: PackMd | null =
    a.md_full_name && a.md_email && a.md_phone
      ? { fullName: a.md_full_name, email: a.md_email, mobile: a.md_phone, namedInFormXii: a.md_named_in_form_xii }
      : null

  return (
    <SecretaryPackStep
      company={{
        name: c.name,
        registrationNumber: c.registration_number,
        companyType: c.company_type === 'public' ? 'public' : 'private',
      }}
      initialDocuments={await listPackDocuments(db, a.id)}
      initialMd={md}
      mdChoseSecretary={a.md_confirmed_at !== null}
    />
  )
}
