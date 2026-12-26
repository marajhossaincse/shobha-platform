// Stop before any test can reach a hosted Supabase project.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
const host = (() => {
  try {
    return new URL(url).hostname
  } catch {
    return ''
  }
})()
if (!['127.0.0.1', 'localhost'].includes(host)) {
  throw new Error(
    'Integration tests only run against the local Supabase stack. ' +
      'Create .env.development.local from `supabase status` and run `supabase start`.'
  )
}
