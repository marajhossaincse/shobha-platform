import { redirect } from 'next/navigation'

// Only redirects, so there is no page to show instantly.
export const instant = false

export default function Home() {
  redirect('/onboarding')
}
