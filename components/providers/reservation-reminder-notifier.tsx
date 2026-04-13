"use client";

import { useEffect } from "react";
import { useDashboardLanguage } from "@/components/providers/dashboard-language-provider";
import { useDashboard } from "@/components/providers/dashboard-provider";
import { useDashboardT } from "@/lib/use-dashboard-translation";
import type { Reservation } from "@/lib/types";
import { findDriverForReservation } from "@/lib/driver-whatsapp";

const POLL_MS = 30_000;
const FIRE_WINDOW_MS = 5 * 60_000;

function reminderStorageKey(
  reservationId: string,
  startMs: number,
  reminderMinutes: number
): string {
  return `em-reminder:${reservationId}:${startMs}:${reminderMinutes}`;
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
  return now >= notifyAt && now < notifyAt + FIRE_WINDOW_MS;
}

/**
 * Browser notifications when a reservation start is approaching (see Profile → reminder minutes).
 * Requires Notification permission; only runs while the dashboard tab is open.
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
        try {
          if (localStorage.getItem(key)) {
            continue;
          }
        } catch {
          continue;
        }

        const matched = findDriverForReservation(r, drivers);
        const driverLabel = matched?.name ?? r.driverName;
        const when = new Date(r.date).toLocaleString(
          language === "fr" ? "fr-FR" : language === "ar" ? "ar-MA" : "en-GB",
          { dateStyle: "medium", timeStyle: "short" }
        );
        const title = t("reminders.notifTitle");
        const body = tParams("reminders.notifBody", {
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
    return () => window.clearInterval(id);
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
