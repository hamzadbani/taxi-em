import type { EventInput } from "@fullcalendar/core";
import type { Reservation, StatusFilter } from "./types";

const STATUS_CLASS: Record<Reservation["status"], string> = {
  confirmed: "fc-res-confirmed",
  planned: "fc-res-planned",
  cancelled: "fc-res-cancelled",
};

export function reservationsToEvents(
  reservations: Reservation[],
  statusFilter: StatusFilter
): EventInput[] {
  return reservations
    .filter((r) => statusFilter === "all" || r.status === statusFilter)
    .map((r) => ({
      id: r.id,
      title: `${r.clientName} · ${shortPlace(r.dropoffLocation)}`,
      start: r.date,
      ...(r.end != null && String(r.end).trim() !== "" ? { end: r.end } : {}),
      classNames: [STATUS_CLASS[r.status]],
    }));
}

function shortPlace(s: string): string {
  const t = s.split(",")[0]?.trim() ?? s;
  return t.length > 28 ? `${t.slice(0, 26)}…` : t;
}

export function msBetween(startIso: string, endIso: string): number {
  return new Date(endIso).getTime() - new Date(startIso).getTime();
}
