import { apiFetch } from "@/lib/api-client";
import { setStoredJwt } from "@/lib/auth-token";

export type Me = {
  id: number;
  email: string;
  role: string;
};

export async function fetchMe(): Promise<Me> {
  const res = await apiFetch<{ data: Me }>("/api/me", { method: "GET" });
  return res.data;
}

export async function updateMe(input: {
  email?: string;
  newPassword?: string;
  currentPassword: string;
}): Promise<Me> {
  const json: Record<string, string> = {
    currentPassword: input.currentPassword,
  };
  if (input.email !== undefined && input.email.trim() !== "") {
    json.email = input.email.trim();
  }
  if (input.newPassword !== undefined && input.newPassword !== "") {
    json.newPassword = input.newPassword;
  }
  const res = await apiFetch<{ data: Me; token?: string }>("/api/me", {
    method: "PUT",
    json,
  });
  if (typeof res.token === "string" && res.token !== "") {
    setStoredJwt(res.token);
  }
  return res.data;
}
