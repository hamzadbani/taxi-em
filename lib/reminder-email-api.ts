import { apiFetch } from "@/lib/api-client";

export type ReminderEmailResult = {
  sent: boolean;
  skipped?: string;
};

/** Triggers server-side reminder e-mail (same window as browser notification). */
export async function postReservationReminderEmail(
  reservationId: string,
  reminderMinutes: number
): Promise<ReminderEmailResult> {
  return apiFetch<ReminderEmailResult>(
    `/api/reservations/${reservationId}/reminder-email`,
    {
      method: "POST",
      json: { reminderMinutes },
    }
  );
}
