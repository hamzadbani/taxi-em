import { apiFetch } from "@/lib/api-client";

export type DispatchSettingsDto = {
  reservationReminderMinutes: number;
};

export async function fetchDispatchSettings(): Promise<DispatchSettingsDto> {
  const res = await apiFetch<{ data: DispatchSettingsDto }>("/api/settings", {
    method: "GET",
  });
  return res.data;
}

export async function updateDispatchSettingsApi(
  patch: Partial<DispatchSettingsDto>
): Promise<DispatchSettingsDto> {
  const res = await apiFetch<{ data: DispatchSettingsDto }>("/api/settings", {
    method: "PUT",
    json: patch,
  });
  return res.data;
}
