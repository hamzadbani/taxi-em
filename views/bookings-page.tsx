"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { NewReservationModal } from "@/components/modals/new-reservation-modal";
import { ReservationDetailModal } from "@/components/modals/reservation-detail-modal";
import { useDashboardLanguage } from "@/components/providers/dashboard-language-provider";
import { useDashboard } from "@/components/providers/dashboard-provider";
import { ApiError } from "@/lib/api-client";
import { calendarConfigForDashboardLang } from "@/lib/calendar-i18n";
import { cn } from "@/lib/cn";
import {
  fetchPartnerStatsDashboard,
  type PartnerStatsDashboard,
} from "@/lib/organizations-api";
import type { Reservation } from "@/lib/types";
import { stashReservationFacturePrefill } from "@/lib/facture-prefill-from-reservation";
import { useDashboardT } from "@/lib/use-dashboard-translation";
import { BarChart3, Eye, FileText, Pencil, ScrollText, Trash2 } from "lucide-react";

const PAGE_SIZE = 10;

const filterInputClass =
  "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200";

function localYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Default period: full history to today (totaux auto au chargement ; l’utilisateur peut rétrécir les dates). */
function defaultStatsStartYmd(): string {
  return "2000-01-01";
}

function formatMadAmount(n: number, intlLocale: string): string {
  return n.toLocaleString(intlLocale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

export function BookingsPage() {
  const { t, tParams } = useDashboardT();
  const { language } = useDashboardLanguage();
  const { intlLocale } = calendarConfigForDashboardLang(language);
  const {
    reservations,
    statusFilter,
    removeReservation,
    organizations,
    organizationsLoaded,
  } = useDashboard();
  const [detailId, setDetailId] = useState<string | null>(null);
  const [editRow, setEditRow] = useState<Reservation | null>(null);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);

  const [statsStart, setStatsStart] = useState(defaultStatsStartYmd);
  const [statsEnd, setStatsEnd] = useState(() => localYmd(new Date()));
  const [statsOrgFilter, setStatsOrgFilter] = useState("");
  const [statsDashboard, setStatsDashboard] = useState<PartnerStatsDashboard | null>(
    null
  );
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);

  useEffect(() => {
    if (!organizationsLoaded) {
      return;
    }
    let start = statsStart;
    let end = statsEnd;
    if (start > end) {
      setStatsEnd(start);
      return;
    }
    let cancelled = false;
    setStatsLoading(true);
    setStatsError(null);
    void fetchPartnerStatsDashboard({
      startDate: start,
      endDate: end,
      organizationId: statsOrgFilter.trim() === "" ? null : statsOrgFilter,
    })
      .then((data) => {
        if (!cancelled) {
          setStatsDashboard(data);
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setStatsDashboard(null);
          setStatsError(e instanceof ApiError ? e.message : t("bookings.statsError"));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setStatsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [statsStart, statsEnd, statsOrgFilter, organizationsLoaded, t]);

  /**
   * Partner list: ignore archive (Actives / Passées) so past partner trips stay visible — billing
   * history is often in the past. Status filter from the header still applies.
   */
  const partnerOnly = reservations.filter((r) => r.organization != null);
  const baseRows =
    statusFilter === "all"
      ? partnerOnly
      : partnerOnly.filter((r) => r.status === statusFilter);

  const query = q.trim().toLowerCase();
  const rows =
    query === ""
      ? baseRows
      : baseRows.filter((r) => {
          const hay = [
            r.clientName,
            r.phone,
            r.pickupLocation,
            r.dropoffLocation,
            r.driverName,
            r.flightNumber,
            r.organization?.name ?? "",
          ]
            .filter(Boolean)
            .join(" · ")
            .toLowerCase();
          return hay.includes(query);
        });

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const pageRows = rows.slice(start, start + PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [statusFilter]);

  return (
    <DashboardShell
      title={t("bookings.title")}
      subtitle={t("bookings.subtitle")}
      partnerBookingMode
    >
      <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <BarChart3 className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" aria-hidden />
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold text-slate-900">{t("bookings.statsTitle")}</h2>
            <p className="mt-1 text-sm text-slate-600">{t("bookings.statsSubtitle")}</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="block text-sm font-medium text-slate-700">
                {t("bookings.statsDateFrom")}
                <input
                  type="date"
                  className={filterInputClass}
                  value={statsStart}
                  onChange={(e) => setStatsStart(e.target.value)}
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                {t("bookings.statsDateTo")}
                <input
                  type="date"
                  className={filterInputClass}
                  value={statsEnd}
                  onChange={(e) => setStatsEnd(e.target.value)}
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                {t("bookings.statsCompanyFilter")}
                <select
                  className={filterInputClass}
                  value={statsOrgFilter}
                  onChange={(e) => setStatsOrgFilter(e.target.value)}
                >
                  <option value="">{t("bookings.statsCompanyAll")}</option>
                  {organizations.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {statsError ? <p className="mt-3 text-sm text-red-700">{statsError}</p> : null}
            {!organizationsLoaded || statsLoading ? (
              <p className="mt-4 text-sm text-slate-500">{t("bookings.statsLoading")}</p>
            ) : organizations.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">{t("bookings.statsEmptyOrgs")}</p>
            ) : statsDashboard ? (
              <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-4 py-3">{t("bookings.statsColCompany")}</th>
                        <th className="px-4 py-3 text-right">{t("bookings.statsColTrips")}</th>
                        <th className="px-4 py-3 text-right">{t("bookings.statsColTotal")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {statsDashboard.rows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={3}
                            className="px-4 py-8 text-center text-sm text-slate-500"
                          >
                            {t("bookings.statsEmptyRows")}
                          </td>
                        </tr>
                      ) : (
                        statsDashboard.rows.map((row) => (
                          <tr key={row.organizationId} className="hover:bg-slate-50/80">
                            <td className="px-4 py-3 font-medium text-slate-900">
                              {row.organizationName}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                              {row.reservationCount}
                            </td>
                            <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-900">
                              {formatMadAmount(row.totalPrice, intlLocale)} MAD
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                    {statsDashboard.rows.length > 0 ? (
                      <tfoot className="border-t-2 border-slate-200 bg-slate-50/90">
                        <tr>
                          <td className="px-4 py-3 text-sm font-semibold text-slate-900">
                            {t("bookings.statsGrandTotal")}
                          </td>
                          <td className="px-4 py-3 text-right text-sm font-semibold tabular-nums text-slate-900">
                            {statsDashboard.totals.reservationCount}
                          </td>
                          <td className="px-4 py-3 text-right text-sm font-semibold tabular-nums text-slate-900">
                            {formatMadAmount(statsDashboard.totals.totalPrice, intlLocale)} MAD
                          </td>
                        </tr>
                      </tfoot>
                    ) : null}
                  </table>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <label className="block w-full sm:max-w-md">
          <span className="text-sm font-medium text-slate-700">
            {t("bookings.searchLabel")}
          </span>
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
            placeholder={t("bookings.searchPlaceholder")}
          />
        </label>
        {q.trim() !== "" ? (
          <button
            type="button"
            onClick={() => {
              setQ("");
              setPage(1);
            }}
            className="inline-flex w-fit items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
          >
            {t("bookings.searchClear")}
          </button>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">{t("bookings.colClient")}</th>
                <th className="px-4 py-3">{t("bookings.colCompany")}</th>
                <th className="px-4 py-3">{t("bookings.colRoute")}</th>
                <th className="px-4 py-3">{t("bookings.colFlight")}</th>
                <th className="px-4 py-3">{t("bookings.colWhen")}</th>
                <th className="px-4 py-3">{t("bookings.colDriver")}</th>
                <th className="px-4 py-3 text-right">{t("bookings.colPrice")}</th>
                <th className="px-4 py-3">{t("bookings.colStatus")}</th>
                <th className="px-4 py-3 text-right">{t("bookings.colActions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.map((r) => (
                <BookingRow
                  key={r.id}
                  r={r}
                  onView={() => setDetailId(r.id)}
                  onEdit={() => setEditRow(r)}
                  onDelete={async () => {
                    if (!window.confirm(t("bookings.confirmDelete"))) {
                      return;
                    }
                    try {
                      await removeReservation(r.id);
                    } catch {
                      window.alert(t("bookings.errorDelete"));
                    }
                  }}
                />
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-slate-500">
            {q.trim() !== "" ? t("bookings.emptySearch") : t("bookings.empty")}
          </p>
        ) : null}
        {rows.length > 0 ? (
          <div className="flex flex-col gap-2 border-t border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-600">
              {tParams("bookings.paginationLabel", {
                page: safePage,
                pages: totalPages,
              })}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t("bookings.paginationPrev")}
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t("bookings.paginationNext")}
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <ReservationDetailModal
        open={detailId !== null}
        reservationId={detailId}
        onClose={() => setDetailId(null)}
      />
      <NewReservationModal
        open={editRow !== null}
        editReservation={editRow}
        onClose={() => setEditRow(null)}
        partnerBookingMode
      />
    </DashboardShell>
  );
}

function BookingRow({
  r,
  onView,
  onEdit,
  onDelete,
}: {
  r: Reservation;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const router = useRouter();
  const { language } = useDashboardLanguage();
  const { t } = useDashboardT();
  const { intlLocale } = calendarConfigForDashboardLang(language);
  const when = new Intl.DateTimeFormat(intlLocale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(r.date));

  const statusStyles: Record<Reservation["status"], string> = {
    confirmed: "bg-emerald-50 text-emerald-800 ring-emerald-600/15",
    planned: "bg-amber-50 text-amber-900 ring-amber-600/15",
    cancelled: "bg-red-50 text-red-800 ring-red-600/15",
  };

  const statusLabel = t(`status.${r.status}`);

  return (
    <tr className="hover:bg-slate-50/80">
      <td className="px-4 py-3 font-medium text-slate-900">{r.clientName}</td>
      <td className="max-w-[10rem] px-4 py-3 text-slate-600">
        <span className="line-clamp-2">{r.organization?.name ?? "—"}</span>
      </td>
      <td className="max-w-xs px-4 py-3 text-slate-600">
        <span className="line-clamp-2">
          {r.pickupLocation} → {r.dropoffLocation}
        </span>
      </td>
      <td className="max-w-[7rem] whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600">
        {r.flightNumber.trim() !== "" ? r.flightNumber.trim() : "—"}
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{when}</td>
      <td className="px-4 py-3 text-slate-600">{r.driverName}</td>
      <td className="px-4 py-3 text-right font-medium text-slate-900">
        {r.price.toLocaleString(intlLocale)} MAD
      </td>
      <td className="px-4 py-3">
        <span
          className={cn(
            "inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset",
            statusStyles[r.status]
          )}
        >
          {statusLabel}
        </span>
      </td>
      <td className="px-4 py-3 text-right">
        <div className="flex flex-wrap justify-end gap-1">
          <button
            type="button"
            onClick={onView}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden />
            {t("bookings.view")}
          </button>
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden />
            {t("bookings.edit")}
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden />
            {t("bookings.delete")}
          </button>
          <button
            type="button"
            title={t("modalDetail.generateInvoice")}
            aria-label={t("modalDetail.generateInvoice")}
            onClick={() => {
              stashReservationFacturePrefill(r);
              router.push("/facture/");
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-violet-200 bg-violet-50/80 px-2 py-1 text-xs font-medium text-violet-900 hover:bg-violet-100"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden />
            {t("modalDetail.generateInvoice")}
          </button>
          <button
            type="button"
            title={t("modalDetail.generateQuote")}
            aria-label={t("modalDetail.generateQuote")}
            onClick={() => {
              stashReservationFacturePrefill(r);
              router.push("/facture/?type=quote");
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-violet-200 bg-violet-50/80 px-2 py-1 text-xs font-medium text-violet-900 hover:bg-violet-100"
          >
            <ScrollText className="h-3.5 w-3.5" aria-hidden />
            {t("modalDetail.generateQuote")}
          </button>
        </div>
      </td>
    </tr>
  );
}
