'use client'

import { InputHTMLAttributes, forwardRef, useId, useState } from 'react'
import { clsx } from 'clsx'
import { Eye, EyeOff } from 'lucide-react'
import { useI18n } from '@/lib/i18n/I18nProvider'

type FormInputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  error?: string
  helpText?: string
}

export const FormInput = forwardRef<HTMLInputElement, FormInputProps>(
  ({ label, error, helpText, className, id, type, ...props }, ref) => {
    // Link the label to the input so clicking it focuses the field and screen
    // readers announce it.
    const generatedId = useId()
    const inputId = id ?? generatedId
    const { dict } = useI18n()
    // Password fields get a button to show what was typed. Hidden to start with.
    const isPassword = type === 'password'
    const [shown, setShown] = useState(false)
    const ToggleIcon = shown ? EyeOff : Eye

    return (
      <div className="space-y-1.5">
        <label htmlFor={inputId} className="block text-sm font-medium text-slate-700">
          {label}
        </label>
        <div className="relative">
          <input
            ref={ref}
            id={inputId}
            type={isPassword && shown ? 'text' : type}
            className={clsx(
              'w-full px-4 py-2.5 text-base border rounded-lg transition-all',
              'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent',
              // Room for the button; Edge's own reveal button would double up.
              isPassword && 'pr-12 [&::-ms-reveal]:hidden',
              error
                ? 'border-red-300 bg-red-50'
                : 'border-slate-300 bg-white hover:border-slate-400',
              className
            )}
            {...props}
            {...(isPassword && { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false })}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setShown((v) => !v)}
              aria-label={shown ? dict.common.hidePassword : dict.common.showPassword}
              aria-controls={inputId}
              className="absolute inset-y-0 right-0 flex items-center px-3.5 rounded-lg text-slate-500 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <ToggleIcon className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
        </div>
        {helpText && !error && (
          <p className="text-xs text-slate-500">{helpText}</p>
        )}
        {error && (
          <p className="text-xs text-red-600">{error}</p>
        )}
      </div>
    )
  }
)

FormInput.displayName = 'FormInput'
