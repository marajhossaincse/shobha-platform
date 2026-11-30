import { InputHTMLAttributes, forwardRef } from 'react'
import { clsx } from 'clsx'

type FormInputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  error?: string
  helpText?: string
}

export const FormInput = forwardRef<HTMLInputElement, FormInputProps>(
  ({ label, error, helpText, className, ...props }, ref) => {
    return (
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-slate-700">
          {label}
        </label>
        <input
          ref={ref}
          className={clsx(
            'w-full px-4 py-2.5 text-base border rounded-lg transition-all',
            'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent',
            error
              ? 'border-red-300 bg-red-50'
              : 'border-slate-300 bg-white hover:border-slate-400',
            className
          )}
          {...props}
        />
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
