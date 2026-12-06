import type { Dictionary } from '@/lib/i18n/dictionaries'
import type { OnboardingStep } from '@/lib/types/onboarding'

export const ONBOARDING_TOTAL_STEPS = 5

/**
 * The five onboarding steps for a role, translated. Steps before `current`
 * are completed (subtitle "Done"), `current` is active, later steps pending.
 */
export function buildOnboardingSteps(
  role: 'secretary' | 'md',
  current: number,
  dict: Dictionary
): OnboardingStep[] {
  return dict.onboarding.steps[role].map((step, index) => {
    const number = index + 1
    const status: OnboardingStep['status'] =
      number < current ? 'completed' : number === current ? 'active' : 'pending'
    return {
      number,
      title: step.title,
      subtitle: status === 'completed' ? dict.common.done : step.subtitle,
      status,
    }
  })
}
