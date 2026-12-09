import { SecretaryPackStepPage } from '@/components/onboarding/SecretaryPackStepPage'

// Reads the session, so this page renders per request.
export const instant = false

export default function SecretaryStep4() {
  return <SecretaryPackStepPage />
}
