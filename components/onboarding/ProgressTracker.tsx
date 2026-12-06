'use client'

import { useI18n } from '@/lib/i18n/I18nProvider'
import { OnboardingStep } from '@/lib/types/onboarding'
import { Check } from 'lucide-react'

type ProgressTrackerProps = {
  steps: OnboardingStep[]
}

export function ProgressTracker({ steps }: ProgressTrackerProps) {
  const { number } = useI18n()

  return (
    <div className="bg-gradient-to-b from-slate-50 to-white border-b border-slate-200">
      <div className="max-w-5xl mx-auto px-6 py-6">
        <div className="flex items-center justify-between gap-2">
          {steps.map((step, index) => (
            <div key={step.number} className="flex items-center flex-1">
              <div className="flex flex-col items-center flex-1">
                <div
                  className={`
                    w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm transition-all
                    ${
                      step.status === 'completed'
                        ? 'bg-green-500 text-white'
                        : step.status === 'active'
                        ? 'bg-blue-600 text-white ring-4 ring-blue-100'
                        : 'bg-slate-200 text-slate-500'
                    }
                  `}
                >
                  {step.status === 'completed' ? (
                    <Check className="w-5 h-5" />
                  ) : (
                    number(step.number)
                  )}
                </div>
                <div className="mt-2 text-center">
                  <div
                    className={`text-xs font-medium ${
                      step.status === 'active'
                        ? 'text-blue-700'
                        : step.status === 'completed'
                        ? 'text-green-700'
                        : 'text-slate-500'
                    }`}
                  >
                    {step.title}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5 max-w-[100px] truncate">
                    {step.subtitle}
                  </div>
                </div>
              </div>
              {index < steps.length - 1 && (
                <div className="flex-1 h-px bg-slate-200 -mx-2 mb-10" />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
