/**
 * The session token from `POST /auth/login` or `/auth/register`, kept in localStorage so a
 * reload stays signed in. It is valid for 30 days; any 401 means sign in again.
 *
 * Storage can be unavailable (private mode, blocked site data), so every access is guarded and a
 * failure just means "no saved session". The in-memory copy is the one requests use, so a session
 * still works for the life of the tab when it couldn't be saved.
 */

const TOKEN_KEY = "triptribe.session-token"

function load(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

let current: string | null = load()

export function getToken(): string | null {
  return current
}

export function saveToken(token: string): void {
  current = token
  try {
    window.localStorage.setItem(TOKEN_KEY, token)
  } catch {
    // Not persisted: the session lasts until the tab is reloaded.
  }
}

export function clearToken(): void {
  current = null
  try {
    window.localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Nothing saved to remove.
  }
}
