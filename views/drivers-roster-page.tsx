"use client";

import { useEffect, useState, type FormEvent } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { DriverPhotoAvatar } from "@/components/drivers/driver-photo-avatar";
import { useDrivers } from "@/components/providers/drivers-provider";
import { Pencil, Phone, Plus, Star, Trash2 } from "lucide-react";
import type { Driver, DriverUpsertPayload } from "@/lib/types";
import { ApiError } from "@/lib/api-client";
import { resolveDashboardErrorMessage } from "@/lib/dashboard-error-message";
import { useDashboardT } from "@/lib/use-dashboard-translation";
import { cn } from "@/lib/cn";

const inputClass =
  "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200";

const PAGE_SIZE = 10;

export function DriversRosterPage() {
  const { t, tParams } = useDashboardT();
  const {
    drivers,
    driversLoaded,
    driversError,
    addDriver,
    updateDriver,
    uploadDriverPhoto,
    deleteDriverPhoto,
    removeDriver,
  } = useDrivers();
  const [modal, setModal] = useState<"add" | Driver | null>(null);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);

  const query = q.trim().toLowerCase();
  const filtered =
    query === ""
      ? drivers
      : drivers.filter((d) => {
          const hay = [d.name, d.phone, d.vehicle, d.notes]
            .filter(Boolean)
            .join(" · ")
            .toLowerCase();
          return hay.includes(query);
        });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const rows = filtered.slice(start, start + PAGE_SIZE);

  return (
    <DashboardShell title={t("drivers.title")} subtitle={t("drivers.subtitle")}>
      {driversError ? (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {resolveDashboardErrorMessage(driversError, t)}
        </p>
      ) : null}
      {!driversLoaded ? (
        <p className="text-sm text-slate-500">{t("drivers.loading")}</p>
      ) : null}

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <label className="block w-full sm:max-w-md">
          <span className="text-sm font-medium text-slate-700">
            {t("drivers.searchLabel")}
          </span>
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            className={inputClass}
            placeholder={t("drivers.searchPlaceholder")}
          />
        </label>
        <div className="flex gap-2">
          {q.trim() !== "" ? (
            <button
              type="button"
              onClick={() => {
                setQ("");
                setPage(1);
              }}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
            >
              {t("drivers.searchClear")}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setModal("add")}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" aria-hidden />
            {t("drivers.addDriver")}
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="mb-4 rounded-lg border border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-500 shadow-sm">
          {q.trim() !== "" ? t("drivers.emptySearch") : t("drivers.empty")}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((d) => (
          <article
            key={d.id}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-start gap-3">
              <DriverPhotoAvatar driverId={d.id} hasPhoto={d.hasPhoto} name={d.name} />
              <div className="min-w-0 flex-1">
                <h2 className="font-semibold text-slate-900">{d.name}</h2>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                  <Star className="h-3.5 w-3.5 text-amber-500" aria-hidden />
                  {d.rating.toFixed(2)}
                  {d.notes ? ` · ${d.notes}` : null}
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm text-slate-600">{d.vehicle || "—"}</p>
            <p className="mt-2 flex items-center gap-2 text-sm text-slate-700">
              <Phone className="h-4 w-4 text-slate-400" aria-hidden />
              <a href={`tel:${d.phone.replace(/\s/g, "")}`} className="hover:underline">
                {d.phone}
              </a>
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setModal(d)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden />
                {t("drivers.edit")}
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!window.confirm(tParams("drivers.confirmDelete", { name: d.name }))) {
                    return;
                  }
                  try {
                    await removeDriver(d.id);
                  } catch {
                    window.alert(t("drivers.errorDelete"));
                  }
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
                {t("drivers.delete")}
              </button>
            </div>
          </article>
        ))}
      </div>

      {filtered.length > 0 ? (
        <div className="mt-4 flex flex-col gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-600">
            {tParams("drivers.paginationLabel", { page: safePage, pages: totalPages })}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t("drivers.paginationPrev")}
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t("drivers.paginationNext")}
            </button>
          </div>
        </div>
      ) : null}

      {modal ? (
        <DriverFormModal
          key={modal === "add" ? "add" : modal.id}
          mode={modal === "add" ? "add" : "edit"}
          initial={modal === "add" ? null : modal}
          onClose={() => setModal(null)}
          onSave={async (payload, meta) => {
            try {
              let saved: Driver;
              if (modal === "add") {
                saved = await addDriver(payload);
              } else {
                saved = await updateDriver(modal.id, payload);
              }
              if (meta.photoFile) {
                await uploadDriverPhoto(saved.id, meta.photoFile);
              } else if (modal !== "add" && meta.removePhoto) {
                await deleteDriverPhoto(modal.id);
              }
              setModal(null);
            } catch (e) {
              const detail =
                e instanceof ApiError
                  ? e.message
                  : e instanceof Error
                    ? e.message
                    : "";
              window.alert(
                detail ? `${t("drivers.errorSave")}\n\n${detail}` : t("drivers.errorSave")
              );
            }
          }}
        />
      ) : null}
    </DashboardShell>
  );
}

function DriverFormModal({
  mode,
  initial,
  onClose,
  onSave,
}: {
  mode: "add" | "edit";
  initial: Driver | null;
  onClose: () => void;
  onSave: (
    payload: DriverUpsertPayload,
    meta: { photoFile: File | null; removePhoto: boolean }
  ) => Promise<void>;
}) {
  const { t } = useDashboardT();
  const [name, setName] = useState(initial?.name ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [vehicle, setVehicle] = useState(initial?.vehicle ?? "");
  const [rating, setRating] = useState(String(initial?.rating ?? 0));
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [saving, setSaving] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(
        {
          name: name.trim(),
          phone: phone.trim(),
          vehicle: vehicle.trim(),
          rating: Math.min(5, Math.max(0, Number(rating) || 0)),
          notes: notes.trim(),
        },
        { photoFile, removePhoto: removePhoto && !photoFile }
      );
    } finally {
      setSaving(false);
    }
  };

  const onPickPhoto = (file: File | null) => {
    setPhotoFile(file);
    setRemovePhoto(false);
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
      setPhotoPreview(null);
    }
    if (file) {
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  useEffect(() => {
    return () => {
      if (photoPreview) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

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
        className="relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <h2 className="text-lg font-semibold text-slate-900">
          {mode === "add" ? t("drivers.addTitle") : t("drivers.editTitle")}
        </h2>
        <form onSubmit={onSubmit} className="mt-4 space-y-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-sm font-medium text-slate-700">{t("drivers.photo")}</p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              {photoPreview ? (
                <img
                  src={photoPreview}
                  alt=""
                  className="h-16 w-16 rounded-lg object-cover ring-1 ring-slate-200"
                />
              ) : initial?.hasPhoto && !removePhoto ? (
                <DriverPhotoAvatar
                  driverId={initial.id}
                  hasPhoto
                  name={initial.name}
                  className="h-16 w-16"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-slate-200 text-xs text-slate-500">
                  {t("drivers.none")}
                </div>
              )}
              <div className="flex flex-col gap-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                  <span className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium shadow-sm hover:bg-slate-50">
                    {t("drivers.chooseImage")}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0] ?? null;
                      onPickPhoto(f);
                      e.target.value = "";
                    }}
                  />
                </label>
                {mode === "edit" && (initial?.hasPhoto || photoFile) ? (
                  <button
                    type="button"
                    className="text-left text-xs font-medium text-red-700 hover:underline"
                    onClick={() => {
                      if (photoPreview) {
                        URL.revokeObjectURL(photoPreview);
                        setPhotoPreview(null);
                      }
                      setPhotoFile(null);
                      setRemovePhoto(true);
                    }}
                  >
                    {t("drivers.removePhoto")}
                  </button>
                ) : null}
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-500">{t("drivers.photoHint")}</p>
          </div>
          <label className="block text-sm font-medium text-slate-700">
            {t("drivers.name")}
            <input
              required
              className={inputClass}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            {t("drivers.phone")}
            <input
              required
              className={inputClass}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            {t("drivers.vehicle")}
            <input
              className={inputClass}
              value={vehicle}
              onChange={(e) => setVehicle(e.target.value)}
              placeholder={t("drivers.placeholderPlate")}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            {t("drivers.rating")}
            <input
              type="number"
              min={0}
              max={5}
              step={0.01}
              className={inputClass}
              value={rating}
              onChange={(e) => setRating(e.target.value)}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            {t("drivers.notes")}
            <textarea
              rows={2}
              className={cn(inputClass, "resize-y")}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t("drivers.placeholderNotes")}
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {t("drivers.cancel")}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {saving ? t("drivers.saving") : t("drivers.save")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
