import type { Reservation, ReservationArchiveFilter } from "@/lib/types";

/**
 * UI-only archive: "past" when the trip end (if set) is before now, otherwise when start is before now.
 */
export function isReservationPast(
  r: Reservation,
  now: Date = new Date()
): boolean {
  const nowMs = now.getTime();
  const endRaw = r.end;
  if (endRaw != null && String(endRaw).trim() !== "") {
    const endMs = new Date(endRaw).getTime();
    if (!Number.isNaN(endMs)) {
      return endMs < nowMs;
    }
  }
  const startMs = new Date(r.date).getTime();
  if (Number.isNaN(startMs)) {
    return false;
  }
  return startMs < nowMs;
}

export function filterReservationsByArchive(
  list: Reservation[],
  filter: ReservationArchiveFilter,
  now: Date = new Date()
): Reservation[] {
  if (filter === "all") {
    return list;
  }
  return list.filter((r) =>
    filter === "archive"
      ? isReservationPast(r, now)
      : !isReservationPast(r, now)
  );
}
