import type { ReactNode } from 'react'
import { clsx } from 'clsx'

/** A message about the whole form, e.g. a server error. Announced to screen readers. */
export function FormAlert({
  children,
  tone = 'error',
}: {
  children: ReactNode
  tone?: 'error' | 'success'
}) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={clsx(
        'rounded-lg border p-4 text-sm',
        tone === 'error' ? 'border-red-200 bg-red-50 text-red-800' : 'border-green-200 bg-green-50 text-green-800'
      )}
    >
      {children}
    </div>
  )
}
