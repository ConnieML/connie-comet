import { createDecipheriv } from 'node:crypto'
import { NextRequest } from 'next/server'

import { isAuthorized } from '@/lib/dataroom-auth'
import { SEALED } from '@/dataroom-sealed/bundle'

// Private data room files. Middleware already requires the data room sign-in;
// this route checks again and only then decrypts. See scripts/dataroom-seal.mjs.
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const NO_STORE = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' }

export async function GET(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  if (!isAuthorized(request.headers.get('authorization'))) {
    return new Response('Not found', { status: 404, headers: NO_STORE })
  }
  const { path } = await params
  const rel = path.map((p) => decodeURIComponent(p)).join('/')
  const entry = SEALED[rel]
  const keyB64 = process.env.DATAROOM_CONTENT_KEY
  if (!entry || !keyB64) return new Response('Not found', { status: 404, headers: NO_STORE })

  try {
    const decipher = createDecipheriv('aes-256-gcm', Buffer.from(keyB64, 'base64'), Buffer.from(entry.iv, 'base64'))
    decipher.setAAD(Buffer.from(rel))
    decipher.setAuthTag(Buffer.from(entry.tag, 'base64'))
    const body = Buffer.concat([decipher.update(Buffer.from(entry.data, 'base64')), decipher.final()])
    const filename = rel.split('/').pop() || 'file'
    const headers: Record<string, string> = { ...NO_STORE, 'Content-Type': entry.type }
    if (!entry.type.startsWith('text/') && !entry.type.startsWith('image/') && entry.type !== 'application/pdf') {
      headers['Content-Disposition'] = `attachment; filename="${filename}"`
    }
    return new Response(new Uint8Array(body), { status: 200, headers })
  } catch {
    return new Response('Not found', { status: 404, headers: NO_STORE })
  }
}
