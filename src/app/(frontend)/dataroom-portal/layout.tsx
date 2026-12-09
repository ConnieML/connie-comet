import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import React from 'react'

import { isAuthorized, isProtectedPath } from '@/lib/dataroom-auth'

// Second line of defence behind middleware.ts: never render a locked data room
// page without valid credentials, and never let it be cached or prerendered.
export const dynamic = 'force-dynamic'

export const metadata = {
  robots: { index: false, follow: false },
}

export default async function DataroomLockLayout({ children }: { children: React.ReactNode }) {
  const h = await headers()
  // x-pathname is set by middleware. If it is missing, assume the page is locked.
  const pathname = h.get('x-pathname')
  const locked = pathname === null ? true : isProtectedPath(pathname)
  if (locked && !isAuthorized(h.get('authorization'))) notFound()
  return <>{children}</>
}
