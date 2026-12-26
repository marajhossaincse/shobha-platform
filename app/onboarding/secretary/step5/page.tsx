import { StatusStepPage } from '@/components/onboarding/StatusStepPage'

// Reads the session, so this page renders per request.
export const instant = false

export default function Step5() {
  return <StatusStepPage role="secretary" />
}
