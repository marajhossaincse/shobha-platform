import { ReactNode } from 'react'
import { OnboardingStep, UserRole } from '@/lib/types/onboarding'
import { ProgressTracker } from './ProgressTracker'
import Image from 'next/image'

type OnboardingLayoutProps = {
  children: ReactNode
  steps: OnboardingStep[]
  currentStep: number
  role: UserRole
  showSidebar?: boolean
}

export function OnboardingLayout({
  children,
  steps,
  currentStep,
  role,
  showSidebar = true,
}: OnboardingLayoutProps) {
  const roleLabels = {
    secretary: 'Company Secretary · Private limited',
    md: 'Managing Director · Private limited',
    director: 'Director · Private limited',
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Image
              src="/shobha-logo.svg"
              alt="SHOBHA"
              width={40}
              height={40}
              className="w-10 h-10"
            />
            <div className="flex items-center gap-3">
              <span className="text-2xl font-bold text-slate-800 tracking-tight">
                SHOBHA
              </span>
              <span className="text-2xl font-bold text-red-800">সভা</span>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <button className="text-sm text-slate-600 hover:text-slate-900 font-medium">
              EN
            </button>
            <button className="text-sm text-slate-600 hover:text-slate-900 font-medium">
              বাংলা
            </button>
            <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
              Need help?
            </button>
          </div>
        </div>
      </header>

      {/* Progress Tracker */}
      <ProgressTracker steps={steps} />

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="flex gap-8">
          {/* Main Form Area */}
          <div className="flex-1 max-w-3xl">
            {children}
          </div>

          {/* Sidebar */}
          {showSidebar && (
            <div className="w-80 flex-shrink-0">
              <div className="sticky top-6 bg-blue-50 rounded-xl p-6 border border-blue-100">
                <div className="flex justify-center mb-4">
                  <Image
                    src="/shobha-logo.svg"
                    alt="SHOBHA"
                    width={60}
                    height={60}
                    className="w-15 h-15"
                  />
                </div>
                <div className="text-center mb-4">
                  <div className="text-xs font-semibold text-blue-700 uppercase tracking-wide">
                    {roleLabels[role]}
                  </div>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-3 leading-tight">
                  Five steps to bring your company onto SHOBHA
                </h3>
                <div className="bg-white rounded-lg p-4 border border-blue-200">
                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full border-2 border-blue-500 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-slate-700 leading-relaxed">
                      Nothing about your company is visible to anyone until you are
                      verified.
                    </p>
                  </div>
                </div>
                <div className="mt-6 pt-6 border-t border-blue-200">
                  <a
                    href="#"
                    className="text-sm text-blue-600 hover:text-blue-700 font-semibold hover:underline"
                  >
                    Contact SHOBHA support
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
