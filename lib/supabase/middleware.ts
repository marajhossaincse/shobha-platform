import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Refreshing the auth token
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Onboarding steps. Optimistic redirects only: the services check every
  // action again on the server.
  const onboarding = request.nextUrl.pathname.match(/^\/onboarding\/(secretary|md)\/step([1-5])$/)
  if (onboarding) {
    const role = onboarding[1]
    const step = Number(onboarding[2])
    const to = (path: string) => {
      const url = request.nextUrl.clone()
      url.pathname = path
      url.search = ''
      return NextResponse.redirect(url)
    }

    // Steps 3-5 need an account with a confirmed email.
    if (!user || !user.email_confirmed_at) {
      return step >= 3 ? to(`/onboarding/${role}/step1`) : supabaseResponse
    }

    const { data: profile } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .maybeSingle()
    const ownRole = profile?.role === 'md' || profile?.role === 'secretary' ? profile.role : null

    // Signed in: the account and code steps are done.
    if (step <= 2) return to(`/onboarding/${ownRole ?? role}/step3`)
    // Keep people on their own role's pages.
    if (ownRole && ownRole !== role) return to(`/onboarding/${ownRole}/step${step}`)
    return supabaseResponse
  }

  // Protected routes
  // Signing out must reach its route handler while still signed in.
  const isAuthRoute =
    request.nextUrl.pathname.startsWith('/auth') && request.nextUrl.pathname !== '/auth/signout'
  const isProtectedRoute =
    request.nextUrl.pathname.startsWith('/dashboard') ||
    request.nextUrl.pathname.startsWith('/md') ||
    request.nextUrl.pathname.startsWith('/secretary') ||
    request.nextUrl.pathname.startsWith('/director')

  // Redirect logic
  if (!user && isProtectedRoute) {
    const url = request.nextUrl.clone()
    url.pathname = '/auth/login'
    return NextResponse.redirect(url)
  }

  if (user && isAuthRoute) {
    // /dashboard works out where this person belongs.
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    url.search = ''
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
