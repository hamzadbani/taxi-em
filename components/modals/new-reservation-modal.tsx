"use client";

import { useEffect, useState } from "react";
import { useDashboard } from "@/components/providers/dashboard-provider";
import type { Reservation, ReservationStatus } from "@/lib/types";
import { useDashboardT } from "@/lib/use-dashboard-translation";

type NewReservationModalProps = {
  open: boolean;
  onClose: () => void;
  /** When set, saves with PUT instead of POST (create). */
  editReservation?: Reservation | null;
  /** When true, company is required and "internal" is hidden (e.g. /bookings). */
  partnerBookingMode?: boolean;
};

const inputClass =
  "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200";

const UNASSIGNED = "Non assigné";

const MOCK_FORM: Omit<Reservation, "id" | "end"> = {
  clientName: "Imane Tazi",
  phone: "+212 6 55 66 77 88",
  pickupLocation: "Aéroport Mohammed V, Terminal 2",
  dropoffLocation: "Anfa Place Living Resort",
  flightNumber: "",
  date: "2026-04-12T10:00:00.000Z",
  status: "planned",
  price: 360,
  passengers: 2,
  childrenCount: 0,
  baggage: "",
  driverName: UNASSIGNED,
  driver: null,
  organization: null,
};

export function NewReservationModal({
  open,
  onClose,
  editReservation = null,
  partnerBookingMode = false,
}: NewReservationModalProps) {
  const { t } = useDashboardT();
  const { addReservation, updateReservation, drivers, organizations } =
    useDashboard();
  const isEdit = Boolean(editReservation);
  const [saving, setSaving] = useState(false);
  const [clientName, setClientName] = useState(MOCK_FORM.clientName);
  const [phone, setPhone] = useState(MOCK_FORM.phone);
  const [pickupLocation, setPickupLocation] = useState(MOCK_FORM.pickupLocation);
  const [dropoffLocation, setDropoffLocation] = useState(MOCK_FORM.dropoffLocation);
  const [flightNumber, setFlightNumber] = useState(MOCK_FORM.flightNumber);
  const [startLocal, setStartLocal] = useState(() => toLocalInput(MOCK_FORM.date));
  const [price, setPrice] = useState(String(MOCK_FORM.price));
  const [passengers, setPassengers] = useState(String(MOCK_FORM.passengers));
  const [childrenCount, setChildrenCount] = useState(
    MOCK_FORM.childrenCount ? String(MOCK_FORM.childrenCount) : ""
  );
  const [baggage, setBaggage] = useState(MOCK_FORM.baggage);
  const [driverName, setDriverName] = useState(MOCK_FORM.driverName);
  const [status, setStatus] = useState<ReservationStatus>(MOCK_FORM.status);
  /** "" = internal (EM Taxi); else organization id string */
  const [organizationId, setOrganizationId] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    if (editReservation) {
      setClientName(editReservation.clientName);
      setPhone(editReservation.phone);
      setPickupLocation(editReservation.pickupLocation);
      setDropoffLocation(editReservation.dropoffLocation);
      setFlightNumber(editReservation.flightNumber ?? "");
      setStartLocal(toLocalInput(editReservation.date));
      setPrice(String(editReservation.price));
      setPassengers(String(editReservation.passengers));
      setChildrenCount(
        editReservation.childrenCount > 0
          ? String(editReservation.childrenCount)
          : ""
      );
      setBaggage(editReservation.baggage);
      setDriverName(editReservation.driverName);
      setStatus(editReservation.status);
      setOrganizationId(editReservation.organization?.id ?? "");
      return;
    }
    setClientName(MOCK_FORM.clientName);
    setPhone(MOCK_FORM.phone);
    setPickupLocation(MOCK_FORM.pickupLocation);
    setDropoffLocation(MOCK_FORM.dropoffLocation);
    setFlightNumber(MOCK_FORM.flightNumber);
    setStartLocal(toLocalInput(MOCK_FORM.date));
    setPrice(String(MOCK_FORM.price));
    setPassengers(String(MOCK_FORM.passengers));
    setChildrenCount(
      MOCK_FORM.childrenCount > 0 ? String(MOCK_FORM.childrenCount) : ""
    );
    setBaggage(MOCK_FORM.baggage);
    setDriverName(MOCK_FORM.driverName);
    setStatus(MOCK_FORM.status);
    setOrganizationId("");
  }, [open, editReservation]);

  useEffect(() => {
    if (!open || !partnerBookingMode || editReservation) return;
    const first = organizations[0]?.id;
    setOrganizationId((prev) => {
      if (prev !== "" && organizations.some((o) => o.id === prev)) return prev;
      return first ?? "";
    });
  }, [open, editReservation, partnerBookingMode, organizations]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEdit && partnerBookingMode && organizationId.trim() === "") {
      window.alert(t("modalNew.partnerCompanyRequired"));
      return;
    }
    setSaving(true);
    const date = fromLocalInput(startLocal);
    const childrenParsed = Math.max(
      0,
      Math.min(20, Number(childrenCount.trim()) || 0)
    );
    const baggageTrim = baggage.trim();
    const flightNumberTrim = flightNumber.trim();
    const roster =
      driverName !== UNASSIGNED
        ? drivers.find((d) => d.name === driverName)
        : undefined;
    const driver =
      roster != null
        ? { id: roster.id, name: roster.name, phone: roster.phone }
        : null;
    const org =
      organizationId.trim() !== ""
        ? (() => {
            const o = organizations.find((x) => x.id === organizationId);
            return o
              ? { id: o.id, name: o.name }
              : { id: organizationId, name: "" };
          })()
        : null;
    try {
      if (editReservation) {
        await updateReservation(editReservation.id, {
          clientName,
          phone,
          pickupLocation,
          dropoffLocation,
          flightNumber: flightNumberTrim,
          date,
          status,
          price: Number(price) || 0,
          passengers: Math.max(1, Number(passengers) || 1),
          childrenCount: childrenParsed,
          baggage: baggageTrim,
          driverName,
          driver,
          organization: org,
        });
      } else {
        await addReservation({
          clientName,
          phone,
          pickupLocation,
          dropoffLocation,
          flightNumber: flightNumberTrim,
          date,
          end: null,
          status,
          price: Number(price) || 0,
          passengers: Math.max(1, Number(passengers) || 1),
          childrenCount: childrenParsed,
          baggage: baggageTrim,
          driverName,
          driver,
          organization: org,
        });
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <button
        type="button"
        aria-label={t("shell.close")}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <h2 className="text-lg font-semibold text-slate-900">
          {isEdit ? t("modalNew.titleEdit") : t("modalNew.titleNew")}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          {isEdit ? t("modalNew.hintEdit") : t("modalNew.hintNew")}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Field label={t("modalNew.clientName")}>
            <input
              required
              className={inputClass}
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
            />
          </Field>
          <Field label={t("modalNew.phone")}>
            <input
              required
              className={inputClass}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </Field>
          <Field label={t("modalNew.pickup")}>
            <input
              required
              className={inputClass}
              value={pickupLocation}
              onChange={(e) => setPickupLocation(e.target.value)}
            />
          </Field>
          <Field label={t("modalNew.dropoff")}>
            <input
              required
              className={inputClass}
              value={dropoffLocation}
              onChange={(e) => setDropoffLocation(e.target.value)}
            />
          </Field>
          <Field label={t("modalNew.flightNumber")}>
            <input
              type="text"
              maxLength={32}
              className={inputClass}
              value={flightNumber}
              onChange={(e) => setFlightNumber(e.target.value)}
              placeholder={t("modalNew.flightNumberPlaceholder")}
            />
          </Field>
          <Field label={t("modalNew.startLocal")}>
            <input
              required
              type="datetime-local"
              className={inputClass}
              value={startLocal}
              onChange={(e) => setStartLocal(e.target.value)}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("modalNew.priceMad")}>
              <input
                required
                type="number"
                min={0}
                className={inputClass}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </Field>
            <Field label={t("modalNew.passengers")}>
              <input
                required
                type="number"
                min={1}
                className={inputClass}
                value={passengers}
                onChange={(e) => setPassengers(e.target.value)}
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("modalNew.childrenCount")}>
              <input
                type="number"
                min={0}
                max={20}
                className={inputClass}
                value={childrenCount}
                onChange={(e) => setChildrenCount(e.target.value)}
                placeholder="0"
              />
            </Field>
            <Field label={t("modalNew.baggage")}>
              <input
                type="text"
                maxLength={255}
                className={inputClass}
                value={baggage}
                onChange={(e) => setBaggage(e.target.value)}
                placeholder={t("modalNew.baggagePlaceholder")}
              />
            </Field>
          </div>
          <Field label={t("modalNew.driver")}>
            {drivers.length > 0 ? (
              <>
                <select
                  className={inputClass}
                  value={
                    driverName === UNASSIGNED || drivers.some((d) => d.name === driverName)
                      ? driverName
                      : "__custom__"
                  }
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v === "__custom__") {
                      setDriverName((prev) => {
                        const onRoster =
                          prev === UNASSIGNED || drivers.some((d) => d.name === prev);
                        return onRoster ? "" : prev;
                      });
                      return;
                    }
                    setDriverName(v);
                  }}
                >
                  <option value={UNASSIGNED}>{t("modalNew.unassigned")}</option>
                  {drivers.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                      {d.vehicle ? ` · ${d.vehicle}` : ""}
                    </option>
                  ))}
                  <option value="__custom__">{t("modalNew.driverOther")}</option>
                </select>
                {driverName !== UNASSIGNED && !drivers.some((d) => d.name === driverName) ? (
                  <input
                    required
                    className={`${inputClass} mt-2`}
                    value={driverName}
                    onChange={(e) => setDriverName(e.target.value)}
                    placeholder={t("modalNew.driverPlaceholder")}
                    aria-label={t("modalNew.driverCustomAria")}
                  />
                ) : null}
              </>
            ) : (
              <>
                <input
                  required
                  className={inputClass}
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  placeholder={t("modalNew.driverPlaceholder")}
                />
                <p className="mt-1 text-xs text-slate-500">
                  {(() => {
                    const parts = t("modalNew.addDriversHint").split("{navDrivers}");
                    if (parts.length === 1) {
                      return parts[0];
                    }
                    return (
                      <>
                        {parts[0]}
                        <span className="font-medium">{t("nav.drivers")}</span>
                        {parts.slice(1).join("{navDrivers}")}
                      </>
                    );
                  })()}
                </p>
              </>
            )}
          </Field>
          <Field label={t("modalNew.status")}>
            <select
              className={inputClass}
              value={status}
              onChange={(e) => setStatus(e.target.value as ReservationStatus)}
            >
              <option value="planned">{t("status.planned")}</option>
              <option value="confirmed">{t("status.confirmed")}</option>
              <option value="cancelled">{t("status.cancelled")}</option>
            </select>
          </Field>
          <Field label={t("modalNew.organization")}>
            <select
              className={inputClass}
              value={organizationId}
              onChange={(e) => setOrganizationId(e.target.value)}
              required={partnerBookingMode && !isEdit}
              disabled={partnerBookingMode && !isEdit && organizations.length === 0}
            >
              {!partnerBookingMode ? (
                <option value="">{t("modalNew.organizationInternal")}</option>
              ) : null}
              {partnerBookingMode && organizations.length === 0 ? (
                <option value="" disabled>
                  {t("modalNew.noOrganizationsPartner")}
                </option>
              ) : null}
              {organizations.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-slate-500">
              {partnerBookingMode
                ? t("modalNew.organizationHintPartner")
                : t("modalNew.organizationHint")}
            </p>
          </Field>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              onClick={onClose}
            >
              {t("modalNew.discard")}
            </button>
            <button
              type="submit"
              disabled={
                saving ||
                (partnerBookingMode &&
                  !isEdit &&
                  organizations.length === 0)
              }
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {saving
                ? t("modalNew.saving")
                : isEdit
                  ? t("modalNew.saveChanges")
                  : t("modalNew.saveReservation")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      {children}
    </label>
  );
}

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  const y = d.getFullYear();
  const m = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const h = pad(d.getHours());
  const min = pad(d.getMinutes());
  return `${y}-${m}-${day}T${h}:${min}`;
}

function fromLocalInput(local: string): string {
  return new Date(local).toISOString();
}
