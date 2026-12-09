import { CompanyStepPage } from '@/components/onboarding/CompanyStepPage'

// Reads the session, so this page renders per request.
export const instant = false

export default function Step3() {
  return <CompanyStepPage role="secretary" />
}
