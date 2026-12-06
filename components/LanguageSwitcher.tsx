'use client'

import { useTransition } from 'react'
import { cn } from '@/lib/utils/cn'
import { locales, localeLabels, type Locale } from '@/lib/i18n/config'
import { setLocale } from '@/lib/i18n/actions'
import { useI18n } from '@/lib/i18n/I18nProvider'

type LanguageSwitcherProps = {
  className?: string
  buttonClassName?: string
}

export function LanguageSwitcher({ className, buttonClassName }: LanguageSwitcherProps) {
  const { locale, dict } = useI18n()
  const [isPending, startTransition] = useTransition()

  const choose = (next: Locale) => {
    if (next === locale || isPending) return
    startTransition(async () => {
      await setLocale(next)
    })
  }

  return (
    <div
      role="group"
      aria-label={dict.language.switcherLabel}
      aria-busy={isPending}
      className={cn('flex items-center gap-3', className)}
    >
      {locales.map((option) => {
        const active = option === locale
        return (
          <button
            key={option}
            type="button"
            lang={option}
            aria-pressed={active}
            disabled={isPending}
            onClick={() => choose(option)}
            className={cn(
              'text-sm font-medium text-slate-600 hover:text-slate-900 disabled:cursor-wait',
              buttonClassName,
              active && 'font-semibold text-slate-900'
            )}
          >
            {localeLabels[option]}
          </button>
        )
      })}
    </div>
  )
}
