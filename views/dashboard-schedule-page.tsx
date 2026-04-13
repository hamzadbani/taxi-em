"use client";

import { DashboardShell } from "@/components/layout/dashboard-shell";
import { DynamicReservationCalendar } from "@/components/calendar/calendar-dynamic";
import { useDashboardT } from "@/lib/use-dashboard-translation";

export function DashboardSchedulePage() {
  const { t } = useDashboardT();
  return (
    <DashboardShell title={t("schedule.title")} subtitle={t("schedule.subtitle")}>
      <DynamicReservationCalendar />
    </DashboardShell>
  );
}
