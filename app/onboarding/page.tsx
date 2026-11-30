import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, Shield, Users, FileText } from 'lucide-react'

export default function OnboardingLanding() {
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
              How it works
            </Link>
            <Link href="/" className="text-sm text-slate-600 hover:text-slate-900 font-medium">
              Who it's for
            </Link>
            <Link href="/" className="text-sm text-slate-600 hover:text-slate-900 font-medium">
              Security
            </Link>
            <div className="flex items-center gap-3 ml-4">
              <button className="text-sm text-slate-600 hover:text-slate-900 font-medium px-3 py-1.5 rounded-lg hover:bg-slate-100">
                EN
              </button>
              <button className="text-sm text-slate-600 hover:text-slate-900 font-medium px-3 py-1.5 rounded-lg hover:bg-slate-100">
                বাংলা
              </button>
            </div>
            <Link
              href="/auth/login"
              className="text-sm text-blue-600 hover:text-blue-700 font-semibold"
            >
              Sign in
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <div className="max-w-6xl mx-auto px-6 py-16">
        <div className="text-center mb-16">
          <div className="inline-block bg-orange-100 text-orange-800 px-4 py-2 rounded-full text-sm font-semibold mb-6">
            Corporate governance for Bangladeshi limited companies
          </div>
          <h1 className="text-5xl font-bold text-slate-900 mb-6 leading-tight">
            The board, in order.
          </h1>
          <p className="text-xl text-slate-600 max-w-3xl mx-auto leading-relaxed">
            SHOBHA keeps your company's RJSC records, board meetings, resolutions and compliance
            dates in one verified place. Your Company Secretary runs it. Your directors see it.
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
                Runs it
              </div>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">Company Secretary</h2>
            <p className="text-slate-600 mb-6 leading-relaxed">
              Runs SHOBHA for the company: records, letters, resolutions and the compliance
              calendar.
            </p>
            <div className="flex items-center gap-2 text-blue-600 font-semibold group-hover:gap-3 transition-all">
              Create Secretary account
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
                Approves
              </div>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">Managing Director</h2>
            <p className="text-slate-600 mb-6 leading-relaxed">
              Confirms the Secretary once, then approves letters and resolutions from a phone.
            </p>
            <div className="flex items-center gap-2 text-green-600 font-semibold group-hover:gap-3 transition-all">
              Create MD account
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
                Invited by your Company Secretary?
              </h3>
              <p className="text-slate-700 mb-4">
                Use the link in your SMS or email to accept the invitation.
              </p>
              <div className="flex flex-wrap gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full" />
                  <span className="text-slate-700">Built for the Companies Act 1994</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full" />
                  <span className="text-slate-700">Schedule X and Form XII ready</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full" />
                  <span className="text-slate-700">English and বাংলা</span>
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
              alt="Security"
              width={40}
              height={40}
              className="w-10 h-10"
            />
            <h3 className="text-xl font-bold text-slate-900">
              Nothing is shown until it's verified
            </h3>
          </div>
          <div className="grid md:grid-cols-3 gap-6 text-sm text-slate-700">
            <div>
              <h4 className="font-semibold text-slate-900 mb-2">
                Board-approved Secretaries only
              </h4>
              <p>
                Every Secretary needs a board resolution, the certified Form XII and the MD's
                confirmation.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 mb-2">Every director is told</h4>
              <p>
                When a Secretary is set for a company, every director on Form XII gets a message.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 mb-2">A record of every action</h4>
              <p>
                Who uploaded, approved or changed anything, and when. Nothing is silently deleted.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-200 mt-16">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex items-center justify-between text-sm text-slate-600">
            <div>© 2026 SHOBHA · Made in Bangladesh</div>
            <div className="flex gap-6">
              <a href="#" className="hover:text-slate-900">
                About
              </a>
              <a href="#" className="hover:text-slate-900">
                Contact
              </a>
              <a href="#" className="hover:text-slate-900">
                Terms
              </a>
              <a href="#" className="hover:text-slate-900">
                Privacy
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
