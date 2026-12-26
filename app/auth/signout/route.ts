import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// POST only, so a link or a prefetch cannot sign someone out.
export async function POST(request: Request) {
  const supabase = await createClient()
  await supabase.auth.signOut()
  // 303: the browser follows with GET, not another POST.
  return NextResponse.redirect(new URL('/auth/login', request.url), 303)
}
