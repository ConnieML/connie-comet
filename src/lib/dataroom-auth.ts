/**
 * Data room lock — one shared user name and password (HTTP Basic auth).
 *
 * Runs in middleware (edge) and in server code, so it uses no Node-only APIs.
 * Credentials come from DATAROOM_USER / DATAROOM_PASS (set in the Amplify
 * console, written to .env.production by amplify.yml). If either is missing
 * or the password is short, NOTHING authenticates: the lock fails closed.
 */

export const DATAROOM_REALM = 'ThreadConnect Data Room'

// Partner-facing pages that live under /dataroom but must stay public:
// the testing-partner (UAT) pages and the legal documents the intake form links to.
const PUBLIC_PREFIXES = ['/dataroom/user-acceptance-testing', '/dataroom/legal']

const PROTECTED_ROOTS = ['/dataroom', '/dataroom-portal']

const under = (path: string, prefix: string) => path === prefix || path.startsWith(prefix + '/')

export function isProtectedPath(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (!PROTECTED_ROOTS.some((root) => under(path, root))) return false
  return !PUBLIC_PREFIXES.some((prefix) => under(path, prefix))
}

function safeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length
  const len = Math.max(a.length, b.length)
  for (let i = 0; i < len; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0)
  }
  return diff === 0
}

export function isAuthorized(authorizationHeader: string | null | undefined): boolean {
  const user = process.env.DATAROOM_USER
  const pass = process.env.DATAROOM_PASS
  if (!user || !pass || pass.length < 12) return false
  if (!authorizationHeader || !authorizationHeader.startsWith('Basic ')) return false

  let decoded: string
  try {
    decoded = atob(authorizationHeader.slice(6).trim())
  } catch {
    return false
  }
  const sep = decoded.indexOf(':')
  if (sep < 0) return false
  // Evaluate both comparisons so timing does not reveal which one failed.
  const userOk = safeEqual(decoded.slice(0, sep), user)
  const passOk = safeEqual(decoded.slice(sep + 1), pass)
  return userOk && passOk
}
