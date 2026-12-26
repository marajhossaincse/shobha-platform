import type { ReactNode } from 'react'

/** Set NEXT_PUBLIC_SUPPORT_EMAIL to show the support links. */
export const supportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || null

/** Emails SHOBHA support. Shows nothing until a support address is set. */
export function SupportLink({ className, children }: { className?: string; children: ReactNode }) {
  if (!supportEmail) return null
  return (
    <a href={`mailto:${supportEmail}`} className={className}>
      {children}
    </a>
  )
}
