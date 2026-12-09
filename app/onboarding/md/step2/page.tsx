import { redirect } from 'next/navigation'
import { VerifyEmailStep } from '@/components/onboarding/VerifyEmailStep'
import { getPendingSignup } from '@/lib/server/onboarding/pending-signup'

// Reads the pending sign-up cookie, so this page renders per request.
export const instant = false

export default async function Step2() {
  const pending = await getPendingSignup()
  if (!pending) redirect('/onboarding/md/step1')
  // The cookie says which role this account was created for.
  if (pending.role !== 'md') redirect(`/onboarding/${pending.role}/step2`)

  return <VerifyEmailStep role="md" email={pending.email} />
}
