"use client";

import { useEffect } from "react";
import { useDashboardLanguage } from "@/components/providers/dashboard-language-provider";
import { useDashboard } from "@/components/providers/dashboard-provider";
import { useDashboardT } from "@/lib/use-dashboard-translation";
import { postReservationReminderEmail } from "@/lib/reminder-email-api";
import type { Reservation } from "@/lib/types";
import { findDriverForReservation } from "@/lib/driver-whatsapp";

const POLL_MS = 15_000;

function reminderStorageKey(
  reservationId: string,
  startMs: number,
  reminderMinutes: number
): string {
  // v3: widened fire window (was 5 min only — easy to miss with throttled timers in background tabs)
  return `em-reminder:v3:${reservationId}:${startMs}:${reminderMinutes}`;
}

function reminderMailStorageKey(
  reservationId: string,
  startMs: number,
  reminderMinutes: number
): string {
  return `em-reminder-mail:v3:${reservationId}:${startMs}:${reminderMinutes}`;
}

function shouldFireReminder(
  r: Reservation,
  now: number,
  reminderMinutes: number
): boolean {
  if (r.status === "cancelled") {
    return false;
  }
  const startMs = new Date(r.date).getTime();
  if (!Number.isFinite(startMs)) {
    return false;
  }
  const notifyAt = startMs - reminderMinutes * 60_000;
  // From first eligible moment until pickup (still only one shot thanks to localStorage)
  return now >= notifyAt && now < startMs;
}

/**
 * Browser notifications when a reservation start is approaching (see Profile → reminder minutes).
 * Requires Notification permission = "granted". Runs while this tab exists; timers are throttled in
 * background tabs — we poll every 15s and re-check when the tab becomes visible again.
 */
export function ReservationReminderNotifier() {
  const { language } = useDashboardLanguage();
  const { t, tParams } = useDashboardT();
  const {
    reservations,
    reservationsLoaded,
    reservationReminderMinutes,
    drivers,
  } = useDashboard();
  useEffect(() => {
    if (!reservationsLoaded || reservationReminderMinutes <= 0) {
      return;
    }
    if (typeof window === "undefined" || !("Notification" in window)) {
      return;
    }

    const tick = () => {
      if (Notification.permission !== "granted") {
        return;
      }

      const now = Date.now();
      for (const r of reservations) {
        if (!shouldFireReminder(r, now, reservationReminderMinutes)) {
          continue;
        }
        const startMs = new Date(r.date).getTime();
        const key = reminderStorageKey(
          r.id,
          startMs,
          reservationReminderMinutes
        );
        const mailKey = reminderMailStorageKey(
          r.id,
          startMs,
          reservationReminderMinutes
        );
        try {
          if (localStorage.getItem(key)) {
            continue;
          }
        } catch {
          continue;
        }

        try {
          if (!localStorage.getItem(mailKey)) {
            void postReservationReminderEmail(r.id, reservationReminderMinutes)
              .then((mailRes) => {
                if (
                  mailRes.sent ||
                  mailRes.skipped === "already_sent" ||
                  mailRes.skipped === "cancelled"
                ) {
                  try {
                    localStorage.setItem(mailKey, "1");
                  } catch {
                    // ignore
                  }
                }
              })
              .catch(() => {
                /* retry on next tick if mail_failed or network */
              });
          }
        } catch {
          // ignore
        }

        const matched = findDriverForReservation(r, drivers);
        const driverLabel = matched?.name ?? r.driverName;
        const when = new Date(r.date).toLocaleString(
          language === "fr" ? "fr-FR" : "en-GB",
          { dateStyle: "medium", timeStyle: "short" }
        );
        const title = t("reminders.notifTitle");
        const partnerDetail =
          r.organization != null
            ? tParams("reminders.notifPartnerDetail", {
                company:
                  r.organization.name.trim() !== ""
                    ? r.organization.name
                    : `#${r.organization.id}`,
              })
            : "";
        const body = tParams("reminders.notifBody", {
          partnerDetail,
          driver: driverLabel,
          client: r.clientName,
          when,
          pickup: r.pickupLocation,
          dropoff: r.dropoffLocation,
        });

        try {
          new Notification(title, { body, tag: `res-${r.id}`, lang: language });
        } catch {
          // ignore
        }
        try {
          localStorage.setItem(key, "1");
        } catch {
          // ignore
        }
      }
    };

    tick();
    const id = window.setInterval(tick, POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [
    reservations,
    reservationsLoaded,
    reservationReminderMinutes,
    drivers,
    language,
    t,
    tParams,
  ]);

  return null;
}
