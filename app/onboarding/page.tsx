import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, Shield, Users, FileText } from 'lucide-react'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { getTranslator } from '@/lib/i18n/server'

export default async function OnboardingLanding() {
  const { dict } = await getTranslator()
  const t = dict.landing

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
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
            <Link href="/" className="text-sm text-slate-600 hover:text-slate-900 font-medium">
              {t.nav.howItWorks}
            </Link>
            <Link href="/" className="text-sm text-slate-600 hover:text-slate-900 font-medium">
              {t.nav.whoItsFor}
            </Link>
            <Link href="/" className="text-sm text-slate-600 hover:text-slate-900 font-medium">
              {t.nav.security}
            </Link>
            <LanguageSwitcher
              className="ml-4"
              buttonClassName="px-3 py-1.5 rounded-lg hover:bg-slate-100"
            />
            <Link
              href="/auth/login"
              className="text-sm text-blue-600 hover:text-blue-700 font-semibold"
            >
              {dict.common.signIn}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <div className="max-w-6xl mx-auto px-6 py-16">
        <div className="text-center mb-16">
          <div className="inline-block bg-orange-100 text-orange-800 px-4 py-2 rounded-full text-sm font-semibold mb-6">
            {t.badge}
          </div>
          <h1 className="text-5xl font-bold text-slate-900 mb-6 leading-tight">
            {t.title}
          </h1>
          <p className="text-xl text-slate-600 max-w-3xl mx-auto leading-relaxed">
            {t.subtitle}
          </p>
        </div>

        {/* Role Selection Cards */}
        <div className="grid md:grid-cols-2 gap-8 mb-16">
          {/* Secretary Card */}
          <Link
            href="/onboarding/secretary/step1"
            className="group bg-white border-2 border-blue-200 rounded-2xl p-8 hover:border-blue-500 hover:shadow-xl transition-all"
          >
            <div className="flex items-start justify-between mb-6">
              <div className="w-14 h-14 bg-blue-100 rounded-full flex items-center justify-center group-hover:bg-blue-500 transition-colors">
                <FileText className="w-7 h-7 text-blue-600 group-hover:text-white" />
              </div>
              <div className="text-xs font-semibold text-blue-700 bg-blue-100 px-3 py-1.5 rounded-full">
                {t.secretaryCard.badge}
              </div>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">{dict.roles.secretary}</h2>
            <p className="text-slate-600 mb-6 leading-relaxed">
              {t.secretaryCard.body}
            </p>
            <div className="flex items-center gap-2 text-blue-600 font-semibold group-hover:gap-3 transition-all">
              {t.secretaryCard.cta}
              <ArrowRight className="w-5 h-5" />
            </div>
          </Link>

          {/* MD Card */}
          <Link
            href="/onboarding/md/step1"
            className="group bg-white border-2 border-green-200 rounded-2xl p-8 hover:border-green-500 hover:shadow-xl transition-all"
          >
            <div className="flex items-start justify-between mb-6">
              <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center group-hover:bg-green-500 transition-colors">
                <Shield className="w-7 h-7 text-green-600 group-hover:text-white" />
              </div>
              <div className="text-xs font-semibold text-green-700 bg-green-100 px-3 py-1.5 rounded-full">
                {t.mdCard.badge}
              </div>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">{dict.roles.md}</h2>
            <p className="text-slate-600 mb-6 leading-relaxed">
              {t.mdCard.body}
            </p>
            <div className="flex items-center gap-2 text-green-600 font-semibold group-hover:gap-3 transition-all">
              {t.mdCard.cta}
              <ArrowRight className="w-5 h-5" />
            </div>
          </Link>
        </div>

        {/* Info Section */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-8 mb-8">
          <div className="flex items-start gap-4">
            <div className="w-8 h-8 rounded-full border-2 border-blue-500 flex-shrink-0 mt-1" />
            <div>
              <h3 className="font-semibold text-slate-900 mb-2">
                {t.invited.title}
              </h3>
              <p className="text-slate-700 mb-4">
                {t.invited.body}
              </p>
              <div className="flex flex-wrap gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full" />
                  <span className="text-slate-700">{t.invited.companiesAct}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full" />
                  <span className="text-slate-700">{t.invited.formsReady}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full" />
                  <span className="text-slate-700">{t.invited.bilingual}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Security Section */}
        <div className="bg-white border border-slate-200 rounded-xl p-8">
          <div className="flex items-center gap-3 mb-6">
            <Image
              src="/shobha-logo.svg"
              alt={t.security.logoAlt}
              width={40}
              height={40}
              className="w-10 h-10"
            />
            <h3 className="text-xl font-bold text-slate-900">
              {t.security.title}
            </h3>
          </div>
          <div className="grid md:grid-cols-3 gap-6 text-sm text-slate-700">
            <div>
              <h4 className="font-semibold text-slate-900 mb-2">
                {t.security.secretariesTitle}
              </h4>
              <p>
                {t.security.secretariesBody}
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 mb-2">{t.security.directorsTitle}</h4>
              <p>
                {t.security.directorsBody}
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 mb-2">{t.security.recordTitle}</h4>
              <p>
                {t.security.recordBody}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-200 mt-16">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex items-center justify-between text-sm text-slate-600">
            <div>{t.footer.copyright}</div>
            <div className="flex gap-6">
              <a href="#" className="hover:text-slate-900">
                {t.footer.about}
              </a>
              <a href="#" className="hover:text-slate-900">
                {t.footer.contact}
              </a>
              <a href="#" className="hover:text-slate-900">
                {t.footer.terms}
              </a>
              <a href="#" className="hover:text-slate-900">
                {t.footer.privacy}
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
