/** Must match `lib/auth-token.ts` (Next dashboard). */
export const AUTH_TOKEN_STORAGE_KEY = 'em_taxi_jwt'

export function setStoredJwt(token: string): void {
  window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token)
}
