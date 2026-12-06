import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import DocumentUploadForm from '@/components/DocumentUploadForm'
import { FileText } from 'lucide-react'
import { CompanyInfo, DashboardCard, DashboardShell } from '@/components/dashboard/DashboardShell'
import { getTranslator } from '@/lib/i18n/server'
import { labelFor } from '@/lib/i18n/format'

export const instant = false

export default async function SecretaryDashboard() {
  const supabase = await createClient()
  const { dict, format, date } = await getTranslator()
  const d = dict.dashboard
  // Labels for stored document types; covers both the schema enum and the
  // values the upload form currently sends.
  const documentTypeLabels: Record<string, string> = { ...dict.uploadForm.types, ...dict.documentTypes }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  // Get user profile and company data
  const { data: userProfile } = (await supabase
    .from('users')
    .select(`
      *,
      company:companies(*)
    `)
    .eq('id', user.id)
    .single()) as any

  // Get uploaded documents for this company
  const { data: documents } = await supabase
    .from('documents')
    .select('*')
    .eq('company_id', userProfile?.company_id)
    .order('created_at', { ascending: false })

  const statusClasses: Record<string, string> = {
    completed: 'bg-green-100 text-green-700',
    processing: 'bg-blue-100 text-blue-700',
    failed: 'bg-red-100 text-red-700',
  }

  return (
    <DashboardShell role="secretary" userName={userProfile?.full_name} dict={dict}>
      <DashboardCard>
        <h1 className="text-3xl font-bold text-slate-900 mb-6">
          {format(d.welcomeName, { name: userProfile?.full_name ?? '' })}
        </h1>
        <CompanyInfo company={userProfile?.company} dict={dict} />
      </DashboardCard>

      <DashboardCard title={d.secretary.uploadTitle}>
        <p className="text-sm text-slate-600 mb-4">{d.secretary.uploadIntro}</p>
        <DocumentUploadForm
          companyId={userProfile?.company_id || ''}
          uploadedBy={user.id}
        />
      </DashboardCard>

      <DashboardCard title={d.secretary.uploadedTitle}>
        {documents && documents.length > 0 ? (
          <div className="space-y-3">
            {documents.map((doc: any) => (
              <div
                key={doc.id}
                className="flex items-center justify-between gap-4 border border-slate-200 rounded-lg p-4 hover:border-blue-300 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="w-8 h-8 flex-shrink-0 text-slate-400" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{doc.file_name}</p>
                    <p className="text-sm text-slate-600">
                      {format(d.secretary.uploadedOn, {
                        type: labelFor(documentTypeLabels, doc.document_type, ''),
                        date: date(doc.created_at),
                      })}
                    </p>
                  </div>
                </div>
                <span
                  className={`flex-shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${
                    statusClasses[doc.extraction_status] ?? 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {labelFor(dict.extractionStatus, doc.extraction_status, dict.extractionStatus.pending)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <FileText className="mx-auto w-12 h-12 text-slate-300" aria-hidden="true" />
            <p className="mt-2 text-sm text-slate-500">{d.secretary.empty}</p>
          </div>
        )}
      </DashboardCard>
    </DashboardShell>
  )
}
