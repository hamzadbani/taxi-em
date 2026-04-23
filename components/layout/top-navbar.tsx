"use client";

import { useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { Filter, Languages, Menu, Plus } from "lucide-react";
import { useDashboardLanguage } from "@/components/providers/dashboard-language-provider";
import { useDashboard } from "@/components/providers/dashboard-provider";
import type {
  DashboardLanguage,
  ReservationArchiveFilter,
  StatusFilter,
} from "@/lib/types";
import { cn } from "@/lib/cn";
import { useDashboardT } from "@/lib/use-dashboard-translation";

const LANG_OPTIONS: { id: DashboardLanguage; label: string }[] = [
  { id: "fr", label: "FR" },
  { id: "en", label: "EN" },
];

type TopNavbarProps = {
  title: string;
  subtitle?: string;
  onNewReservation: () => void;
  onOpenMenu?: () => void;
};

export function TopNavbar({
  title,
  subtitle,
  onNewReservation,
  onOpenMenu,
}: TopNavbarProps) {
  const pathname = usePathname() ?? "";
  const { language, setLanguage } = useDashboardLanguage();
  const { t } = useDashboardT();
  const filters = useMemo(
    () =>
      [
        { id: "all" as const, label: t("top.filter.all") },
        { id: "planned" as const, label: t("top.filter.planned") },
        { id: "confirmed" as const, label: t("top.filter.confirmed") },
        { id: "cancelled" as const, label: t("top.filter.cancelled") },
      ] satisfies { id: StatusFilter; label: string }[],
    [t]
  );
  const showScheduleTools =
    !pathname.includes("/drivers") &&
    !pathname.includes("/profile") &&
    !pathname.includes("/facture") &&
    !pathname.includes("/organizations");
  const {
    rangeLabel,
    statusFilter,
    setStatusFilter,
    archiveFilter,
    setArchiveFilter,
    requestGotoDate,
  } = useDashboard();
  const archiveOptions = useMemo(
    () =>
      [
        { id: "active" as const, label: t("top.archive.active") },
        { id: "archive" as const, label: t("top.archive.archive") },
        { id: "all" as const, label: t("top.archive.all") },
      ] satisfies { id: ReservationArchiveFilter; label: string }[],
    [t]
  );
  const [dateInput, setDateInput] = useState(() => formatInputDate(new Date()));

  return (
    <header className="sticky top-0 z-30 flex flex-col gap-4 border-b border-slate-200 bg-white/90 px-4 py-4 backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-start gap-3">
        {onOpenMenu ? (
          <button
            type="button"
            onClick={onOpenMenu}
            className="mt-0.5 shrink-0 rounded-lg border border-slate-200 bg-white p-2 text-slate-700 shadow-sm transition hover:bg-slate-50 lg:hidden"
            aria-label={t("top.openMenu")}
          >
            <Menu className="h-5 w-5" aria-hidden />
          </button>
        ) : null}
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-semibold text-slate-900 sm:text-xl">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>
          ) : null}
          {rangeLabel ? (
            <p className="mt-1 text-xs font-medium text-slate-400">{rangeLabel}</p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col items-stretch gap-3 sm:items-end">
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Languages className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="hidden sm:inline">{t("top.language")}</span>
          </span>
          <div
            className="flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 shadow-sm"
            role="group"
            aria-label={t("top.languageAria")}
          >
            {LANG_OPTIONS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => setLanguage(id)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                  language === id
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-white"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {showScheduleTools ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <span className="hidden sm:inline">{t("top.jumpTo")}</span>
                <input
                  type="date"
                  value={dateInput}
                  onChange={(e) => {
                    const v = e.target.value;
                    setDateInput(v);
                    if (v) requestGotoDate(new Date(`${v}T12:00:00`));
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm text-slate-800 shadow-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500">
                {t("top.archiveLabel")}
              </span>
              <div
                className="flex flex-wrap gap-1"
                role="group"
                aria-label={t("top.archiveLabel")}
              >
                {archiveOptions.map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setArchiveFilter(id)}
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                      archiveFilter === id
                        ? "bg-emerald-700 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1 text-xs font-medium text-slate-500">
                <Filter className="h-3.5 w-3.5" aria-hidden />
                {t("top.status")}
              </span>
              <div className="flex flex-wrap gap-1">
                {filters.map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setStatusFilter(id)}
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                      statusFilter === id
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onNewReservation}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" aria-hidden />
              {t("top.newReservation")}
            </button>
          </div>
        ) : null}
      </div>
    </header>
  );
}

function formatInputDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
