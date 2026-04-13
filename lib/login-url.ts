import { clearStoredJwt } from "@/lib/auth-token";

/** Marketing login route (Vite on same origin in dev). */
export function getDispatchLoginPageUrl(): string {
  if (typeof window !== "undefined") {
    const fromEnv = process.env.NEXT_PUBLIC_LOGIN_URL?.trim();
    if (fromEnv) return fromEnv;
    return `${window.location.origin}/login`;
  }
  return (
    process.env.NEXT_PUBLIC_LOGIN_URL?.trim() || "http://localhost:3000/login"
  );
}

export function logoutDispatch(): void {
  clearStoredJwt();
  if (typeof window !== "undefined") {
    window.location.assign(getDispatchLoginPageUrl());
  }
}
