import { describe, expect, it } from 'vitest'
import { buildOnboardingSteps, ONBOARDING_TOTAL_STEPS } from '@/components/onboarding/steps'
import { dictionaries } from '@/lib/i18n/dictionaries'

describe('buildOnboardingSteps', () => {
  for (const locale of ['en', 'bn'] as const) {
    for (const role of ['secretary', 'md'] as const) {
      it(`marks earlier steps done and the current step active (${role}, ${locale})`, () => {
        const dict = dictionaries[locale]
        const steps = buildOnboardingSteps(role, 3, dict)

        expect(steps).toHaveLength(ONBOARDING_TOTAL_STEPS)
        expect(steps.map((s) => s.status)).toEqual([
          'completed',
          'completed',
          'active',
          'pending',
          'pending',
        ])
        expect(steps[0].subtitle).toBe(dict.common.done)
        expect(steps[2].subtitle).toBe(dict.onboarding.steps[role][2].subtitle)
      })
    }
  }
})
