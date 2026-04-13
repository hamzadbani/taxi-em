import { clearStoredJwt, getStoredJwt } from "@/lib/auth-token";
import { getApiRequestUrl } from "@/lib/api-config";
import { getDispatchLoginPageUrl } from "@/lib/login-url";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function loginPageUrl(): string {
  return getDispatchLoginPageUrl();
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit & { json?: unknown } = {}
): Promise<T> {
  const url = getApiRequestUrl(path.startsWith("/") ? path : `/${path}`);

  const headers = new Headers(init.headers);
  const { json, ...rest } = init;
  const body =
    json !== undefined ? JSON.stringify(json) : (rest.body as BodyInit | undefined);
  const isFormData = body instanceof FormData;
  if (!headers.has("Content-Type") && body !== undefined && !isFormData) {
    headers.set("Content-Type", "application/json");
  }
  const token = getStoredJwt();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(url, { ...rest, headers, body });

  if (res.status === 401) {
    clearStoredJwt();
    if (typeof window !== "undefined") {
      window.location.assign(loginPageUrl());
    }
    throw new ApiError("Unauthorized", 401, "unauthorized");
  }

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text) as unknown;
    } catch {
      const hint = text.replace(/\s+/g, " ").trim().slice(0, 160);
      throw new ApiError(
        hint.startsWith("<")
          ? `API returned HTML (${res.status}) instead of JSON — check /api URL and PHP logs.`
          : hint
            ? `Invalid JSON from API (${res.status}): ${hint}${text.length > 160 ? "…" : ""}`
            : `Invalid JSON from API (${res.status})`,
        res.status,
        "invalid_json"
      );
    }
  }

  if (res.status === 204) {
    return undefined as T;
  }

  if (!res.ok) {
    const msg =
      data &&
      typeof data === "object" &&
      "message" in data &&
      typeof (data as { message: unknown }).message === "string"
        ? (data as { message: string }).message
        : res.statusText;
    const code =
      data &&
      typeof data === "object" &&
      "code" in data &&
      typeof (data as { code: unknown }).code === "string"
        ? (data as { code: string }).code
        : undefined;
    throw new ApiError(msg, res.status, code);
  }

  return data as T;
}

/** Authenticated GET returning a binary body (e.g. driver photo). */
export async function apiFetchBlob(path: string): Promise<Blob | null> {
  const url = getApiRequestUrl(path.startsWith("/") ? path : `/${path}`);
  const headers = new Headers();
  const token = getStoredJwt();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const res = await fetch(url, { method: "GET", headers });
  if (res.status === 401) {
    clearStoredJwt();
    if (typeof window !== "undefined") {
      window.location.assign(loginPageUrl());
    }
    throw new ApiError("Unauthorized", 401, "unauthorized");
  }
  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new ApiError(text || res.statusText, res.status);
  }
  return res.blob();
}
