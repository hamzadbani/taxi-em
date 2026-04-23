"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Phone,
  Users,
  Baby,
  Luggage,
  Route,
  Plane,
  Clock,
  Banknote,
  Car,
  Building2,
  FileText,
  ScrollText,
  MessageCircle,
} from "lucide-react";
import { useDashboardLanguage } from "@/components/providers/dashboard-language-provider";
import { useDashboard } from "@/components/providers/dashboard-provider";
import { calendarConfigForDashboardLang } from "@/lib/calendar-i18n";
import { msBetween } from "@/lib/calendar-map";
import type { Reservation } from "@/lib/types";
import { stashReservationFacturePrefill } from "@/lib/facture-prefill-from-reservation";
import {
  findDriverForReservation,
  reservationWhatsAppPrefill,
  whatsAppLinkForPhone,
} from "@/lib/driver-whatsapp";
import { useDashboardT } from "@/lib/use-dashboard-translation";
import { cn } from "@/lib/cn";

type ReservationDetailModalProps = {
  open: boolean;
  reservationId: string | null;
  onClose: () => void;
};

export function ReservationDetailModal({
  open,
  reservationId,
  onClose,
}: ReservationDetailModalProps) {
  const router = useRouter();
  const { language } = useDashboardLanguage();
  const { t, tParams } = useDashboardT();
  const {
    reservations,
    updateReservation,
    removeReservation,
    drivers,
  } = useDashboard();
  const [busy, setBusy] = useState(false);
  const reservation = reservationId
    ? reservations.find((r) => r.id === reservationId) ?? null
    : null;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !reservation) return null;

  const hasEnd =
    reservation.end != null && String(reservation.end).trim() !== "";
  const durationMin = hasEnd
    ? Math.round(msBetween(reservation.date, reservation.end as string) / 60000)
    : null;
  const { intlLocale } = calendarConfigForDashboardLang(language);
  const timeFmt = new Intl.DateTimeFormat(intlLocale, {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const statusStyles: Record<Reservation["status"], string> = {
    confirmed: "bg-emerald-100 text-emerald-800 ring-emerald-600/20",
    planned: "bg-amber-100 text-amber-900 ring-amber-600/20",
    cancelled: "bg-red-100 text-red-800 ring-red-600/20",
  };

  const statusLabel = t(`status.${reservation.status}`);

  const rosterDriver = findDriverForReservation(reservation, drivers);
  const waLang = language === "en" ? "en" : "fr";
  const waHref = rosterDriver
    ? whatsAppLinkForPhone(
        rosterDriver.phone,
        reservationWhatsAppPrefill(reservation, waLang)
      )
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div
        role="presentation"
        className="absolute inset-0 z-0 bg-slate-900/40 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              {t("modalDetail.badge")}
            </p>
            <h2 className="mt-1 text-xl font-semibold text-slate-900">
              {reservation.clientName}
            </h2>
          </div>
          <span
            className={cn(
              "inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset",
              statusStyles[reservation.status]
            )}
          >
            {statusLabel}
          </span>
        </div>

        <div className="mt-6 space-y-4 text-sm text-slate-700">
          <div className="flex gap-3 rounded-xl bg-slate-50 p-3">
            <Route className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden />
            <div>
              <p className="text-xs font-medium text-slate-500">{t("modalDetail.route")}</p>
              <p className="font-medium text-slate-900">
                {reservation.pickupLocation}
              </p>
              <p className="mt-1 text-slate-500">→ {reservation.dropoffLocation}</p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex gap-2">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
              <div>
                <p className="text-xs text-slate-500">{t("modalDetail.phone")}</p>
                <a
                  href={`tel:${reservation.phone.replace(/\s/g, "")}`}
                  className="font-medium text-slate-900 underline-offset-2 hover:underline"
                >
                  {reservation.phone}
                </a>
              </div>
            </div>
            <div className="flex gap-2">
              <Plane className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
              <div>
                <p className="text-xs text-slate-500">{t("modalDetail.flightNumber")}</p>
                <p className="font-medium text-slate-900">
                  {reservation.flightNumber.trim() !== ""
                    ? reservation.flightNumber
                    : t("modalDetail.notProvided")}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
              <div>
                <p className="text-xs text-slate-500">{t("modalDetail.timeDuration")}</p>
                <p className="font-medium text-slate-900">
                  {timeFmt.format(new Date(reservation.date))}
                </p>
                <p className="text-slate-600">
                  {durationMin != null
                    ? tParams("modalDetail.minutes", { n: durationMin })
                    : t("modalDetail.notProvided")}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Banknote className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
              <div>
                <p className="text-xs text-slate-500">{t("modalDetail.price")}</p>
                <p className="font-medium text-slate-900">
                  {reservation.price.toLocaleString(intlLocale)} MAD
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Users className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
              <div>
                <p className="text-xs text-slate-500">{t("modalDetail.passengers")}</p>
                <p className="font-medium text-slate-900">{reservation.passengers}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Baby className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
              <div>
                <p className="text-xs text-slate-500">{t("modalDetail.childrenCount")}</p>
                <p className="font-medium text-slate-900">
                  {reservation.childrenCount > 0
                    ? reservation.childrenCount
                    : t("modalDetail.notProvided")}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Luggage className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
              <div>
                <p className="text-xs text-slate-500">{t("modalDetail.baggage")}</p>
                <p className="font-medium text-slate-900 break-words">
                  {reservation.baggage.trim() !== ""
                    ? reservation.baggage
                    : t("modalDetail.notProvided")}
                </p>
              </div>
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <Car className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-slate-500">{t("modalDetail.driver")}</p>
                <p className="font-medium text-slate-900">{reservation.driverName}</p>
                {waHref ? (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-2 rounded-lg bg-[#25D366] px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#20bd5a]"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" aria-hidden />
                    {t("modalDetail.whatsappDriver")}
                  </a>
                ) : (
                  <p className="mt-2 text-xs text-slate-500">
                    {t("modalDetail.whatsappUnavailable")}
                  </p>
                )}
                {waHref ? (
                  <p className="mt-1 text-xs text-slate-500">
                    {t("modalDetail.whatsappDriverHint")}
                  </p>
                ) : null}
              </div>
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
              <div>
                <p className="text-xs text-slate-500">{t("modalDetail.organization")}</p>
                <p className="font-medium text-slate-900">
                  {reservation.organization
                    ? reservation.organization.name
                    : t("modalDetail.organizationInternal")}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
          <p className="text-xs font-medium text-slate-600">{t("modalDetail.billingHint")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 shadow-sm hover:bg-slate-50"
              onClick={() => {
                stashReservationFacturePrefill(reservation);
                router.push("/facture/");
                onClose();
              }}
            >
              <FileText className="h-4 w-4 shrink-0 text-slate-600" aria-hidden />
              {t("modalDetail.generateInvoice")}
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 shadow-sm hover:bg-slate-50"
              onClick={() => {
                stashReservationFacturePrefill(reservation);
                router.push("/facture/?type=quote");
                onClose();
              }}
            >
              <ScrollText className="h-4 w-4 shrink-0 text-slate-600" aria-hidden />
              {t("modalDetail.generateQuote")}
            </button>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            onClick={onClose}
            disabled={busy}
          >
            {t("modalDetail.close")}
          </button>
          {reservation.status !== "confirmed" ? (
            <button
              type="button"
              disabled={busy}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              onClick={async () => {
                setBusy(true);
                try {
                  await updateReservation(reservation.id, {
                    status: "confirmed",
                  });
                  onClose();
                } finally {
                  setBusy(false);
                }
              }}
            >
              {t("modalDetail.confirm")}
            </button>
          ) : null}
          {reservation.status !== "cancelled" ? (
            <button
              type="button"
              disabled={busy}
              className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
              onClick={async () => {
                setBusy(true);
                try {
                  await updateReservation(reservation.id, {
                    status: "cancelled",
                  });
                  onClose();
                } finally {
                  setBusy(false);
                }
              }}
            >
              {t("modalDetail.markCancelled")}
            </button>
          ) : null}
          <button
            type="button"
            disabled={busy}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
            onClick={async () => {
              if (!window.confirm(t("modalDetail.deleteConfirm"))) {
                return;
              }
              setBusy(true);
              try {
                await removeReservation(reservation.id);
                onClose();
              } finally {
                setBusy(false);
              }
            }}
          >
            {t("modalDetail.delete")}
          </button>
        </div>
      </div>
    </div>
  );
}
