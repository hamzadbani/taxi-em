"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { NewReservationModal } from "@/components/modals/new-reservation-modal";
import { ReservationDetailModal } from "@/components/modals/reservation-detail-modal";
import { useDashboardLanguage } from "@/components/providers/dashboard-language-provider";
import { useDashboard } from "@/components/providers/dashboard-provider";
import { calendarConfigForDashboardLang } from "@/lib/calendar-i18n";
import { cn } from "@/lib/cn";
import type { Reservation } from "@/lib/types";
import { stashReservationFacturePrefill } from "@/lib/facture-prefill-from-reservation";
import { useDashboardT } from "@/lib/use-dashboard-translation";
import { Pencil, Trash2, Eye, FileText, ScrollText } from "lucide-react";

export function ReservationsListPage() {
  const { t } = useDashboardT();
  const { reservations, statusFilter, removeReservation } = useDashboard();
  const [detailId, setDetailId] = useState<string | null>(null);
  const [editRow, setEditRow] = useState<Reservation | null>(null);

  const rows =
    statusFilter === "all"
      ? reservations
      : reservations.filter((r) => r.status === statusFilter);

  return (
    <DashboardShell title={t("reservations.title")} subtitle={t("reservations.subtitle")}>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">{t("reservations.colClient")}</th>
                <th className="px-4 py-3">{t("reservations.colRoute")}</th>
                <th className="px-4 py-3">{t("reservations.colWhen")}</th>
                <th className="px-4 py-3">{t("reservations.colDriver")}</th>
                <th className="px-4 py-3 text-right">{t("reservations.colPrice")}</th>
                <th className="px-4 py-3">{t("reservations.colStatus")}</th>
                <th className="px-4 py-3 text-right">{t("reservations.colActions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <Row
                  key={r.id}
                  r={r}
                  onView={() => setDetailId(r.id)}
                  onEdit={() => setEditRow(r)}
                  onDelete={async () => {
                    if (!window.confirm(t("reservations.confirmDelete"))) {
                      return;
                    }
                    try {
                      await removeReservation(r.id);
                    } catch {
                      window.alert(t("reservations.errorDelete"));
                    }
                  }}
                />
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-slate-500">
            {t("reservations.empty")}
          </p>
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
      />
    </DashboardShell>
  );
}

function Row({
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
      <td className="max-w-xs px-4 py-3 text-slate-600">
        <span className="line-clamp-2">
          {r.pickupLocation} → {r.dropoffLocation}
        </span>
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
            {t("reservations.view")}
          </button>
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden />
            {t("reservations.edit")}
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden />
            {t("reservations.delete")}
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
