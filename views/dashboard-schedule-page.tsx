"use client";

import { useMemo } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { DynamicReservationCalendar } from "@/components/calendar/calendar-dynamic";
import { useDashboard } from "@/components/providers/dashboard-provider";
import { filterReservationsByArchive } from "@/lib/reservation-archive";
import { useDashboardT } from "@/lib/use-dashboard-translation";

export function DashboardSchedulePage() {
  const { t, tParams } = useDashboardT();
  const { reservations, drivers, archiveFilter } = useDashboard();

  const visible = useMemo(
    () => filterReservationsByArchive(reservations, archiveFilter),
    [reservations, archiveFilter]
  );

  const total = visible.length;
  const confirmed = visible.filter((r) => r.status === "confirmed").length;
  const planned = visible.filter((r) => r.status === "planned").length;
  const cancelled = visible.filter((r) => r.status === "cancelled").length;

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayCount = visible.filter((r) => String(r.date).slice(0, 10) === todayKey)
    .length;

  const driverCount = drivers.length;
  const topDrivers = (() => {
    const counts = new Map<string, number>();
    for (const r of visible) {
      const name = (r.driverName ?? "").trim() || t("stats.unassigned");
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 5);
  })();

  return (
    <DashboardShell title={t("schedule.title")} subtitle={t("schedule.subtitle")}>
      <section className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title={t("stats.totalReservations")} value={String(total)} />
        <StatCard
          title={t("stats.todayReservations")}
          value={String(todayCount)}
        />
        <StatCard title={t("stats.totalDrivers")} value={String(driverCount)} />
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm font-semibold text-slate-900">
            {t("stats.byStatus")}
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <MiniStat label={t("status.planned")} value={planned} />
            <MiniStat label={t("status.confirmed")} value={confirmed} />
            <MiniStat label={t("status.cancelled")} value={cancelled} />
          </div>
        </div>
      </section>

      <section className="mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            {t("stats.topDrivers")}
          </h2>
          <p className="text-xs text-slate-500">
            {tParams("stats.topDriversHint", { n: 5 })}
          </p>
        </div>
        {topDrivers.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">{t("stats.noData")}</p>
        ) : (
          <ol className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {topDrivers.map(([name, c]) => (
              <li
                key={name}
                className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"
              >
                <span className="font-medium text-slate-900">{name}</span>
                <span className="text-slate-600">
                  {tParams("stats.reservationsCount", { n: c })}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <DynamicReservationCalendar />
    </DashboardShell>
  );
}

function StatCard({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {title}
      </p>
      <p className="mt-2 text-2xl font-semibold text-slate-900">{value}</p>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-2 py-2">
      <p className="text-[11px] font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-semibold text-slate-900">{value}</p>
    </div>
  );
}
