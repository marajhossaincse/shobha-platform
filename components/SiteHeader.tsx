import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'

type SiteHeaderProps = {
  /** Extra items shown after the language switcher (e.g. user name, sign out). */
  children?: ReactNode
}

/**
 * The SHOBHA header used on the onboarding pages: logo, wordmark, language
 * switcher. Works in both Server and Client Components.
 */
export function SiteHeader({ children }: SiteHeaderProps) {
  return (
    <header className="bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link href="/onboarding" className="flex items-center gap-3">
          <Image
            src="/shobha-logo.svg"
            alt="SHOBHA"
            width={40}
            height={40}
            className="w-10 h-10"
          />
          <div className="flex items-center gap-3">
            <span className="text-2xl font-bold text-slate-800 tracking-tight">SHOBHA</span>
            <span className="text-2xl font-bold text-red-800" lang="bn">
              সভা
            </span>
          </div>
        </Link>
        <div className="flex items-center gap-6">
          <LanguageSwitcher className="gap-6" />
          {children}
        </div>
      </div>
    </header>
  )
}
