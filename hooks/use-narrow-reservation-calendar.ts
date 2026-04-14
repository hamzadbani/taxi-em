import { useEffect, useState } from "react";

/** Matches Tailwind `sm` (640px): phones and narrow side-by-side layouts. */
const NARROW_QUERY = "(max-width: 639px)";

export function useNarrowReservationCalendar(): boolean {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(NARROW_QUERY);
    setNarrow(mq.matches);
    const onChange = () => setNarrow(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return narrow;
}

/** Local midnight, then add `dayOffset` days (e.g. -1 = start of yesterday). */
export function startOfLocalDay(dayOffset: number, from: Date = new Date()): Date {
  const d = new Date(from);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + dayOffset);
  return d;
}
