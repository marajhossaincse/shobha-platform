import { ButtonHTMLAttributes, ReactNode } from 'react'
import { clsx } from 'clsx'
import { ArrowRight, Loader2 } from 'lucide-react'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  icon?: ReactNode
  fullWidth?: boolean
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  fullWidth = false,
  className,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={clsx(
        'inline-flex items-center justify-center gap-2 font-semibold rounded-full transition-all',
        'focus:outline-none focus:ring-4',
        // Variants
        variant === 'primary' && [
          'bg-blue-600 text-white hover:bg-blue-700',
          'focus:ring-blue-100 disabled:bg-blue-300',
        ],
        variant === 'secondary' && [
          'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50',
          'focus:ring-slate-100 disabled:bg-slate-100',
        ],
        variant === 'ghost' && [
          'text-blue-600 hover:bg-blue-50',
          'focus:ring-blue-100',
        ],
        // Sizes
        size === 'sm' && 'px-4 py-2 text-sm',
        size === 'md' && 'px-6 py-3 text-base',
        size === 'lg' && 'px-8 py-4 text-lg',
        // States
        (disabled || loading) && 'opacity-60 cursor-not-allowed',
        fullWidth && 'w-full',
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 className="w-5 h-5 animate-spin" />
          {children}
        </>
      ) : (
        <>
          {children}
          {icon || (variant === 'primary' && <ArrowRight className="w-5 h-5" />)}
        </>
      )}
    </button>
  )
}
