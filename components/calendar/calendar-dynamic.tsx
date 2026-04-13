"use client";

import dynamic from "next/dynamic";

export const DynamicReservationCalendar = dynamic(
  () =>
    import("./reservation-calendar").then((m) => ({
      default: m.ReservationCalendar,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[560px] items-center justify-center rounded-xl border border-slate-200 bg-white text-sm text-slate-500 sm:min-h-[640px]">
        Loading schedule…
      </div>
    ),
  }
);
