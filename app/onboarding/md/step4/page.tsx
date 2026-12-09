import { InviteSecretaryStepPage } from '@/components/onboarding/InviteSecretaryStepPage'

// Reads the session, so this page renders per request.
export const instant = false

export default function MdStep4() {
  return <InviteSecretaryStepPage />
}
