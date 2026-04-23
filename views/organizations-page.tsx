"use client";

import { useState, type FormEvent } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { useDashboard } from "@/components/providers/dashboard-provider";
import {
  createOrganizationApi,
  deleteOrganizationApi,
  updateOrganizationApi,
} from "@/lib/organizations-api";
import { ApiError } from "@/lib/api-client";
import { useDashboardT } from "@/lib/use-dashboard-translation";
import type { Organization, OrganizationUpsertPayload } from "@/lib/types";
import { Pencil, Plus, Trash2 } from "lucide-react";

const inputClass =
  "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200";

const PAGE_SIZE = 10;

export function OrganizationsPage() {
  const { t, tParams } = useDashboardT();
  const { organizations, organizationsLoaded, refetchOrganizations } = useDashboard();
  const [modal, setModal] = useState<"add" | Organization | null>(null);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);

  const query = q.trim().toLowerCase();
  const filtered =
    query === ""
      ? organizations
      : organizations.filter((o) => {
          const hay = `${o.name} ${o.notes}`.toLowerCase();
          return hay.includes(query);
        });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const rows = filtered.slice(start, start + PAGE_SIZE);

  return (
    <DashboardShell title={t("organizations.title")} subtitle={t("organizations.subtitle")}>
      {!organizationsLoaded ? (
        <p className="text-sm text-slate-500">{t("organizations.loading")}</p>
      ) : null}

      <h2 className="mb-3 text-base font-semibold text-slate-900">
        {t("organizations.listTitle")}
      </h2>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <label className="block w-full sm:max-w-md">
          <span className="text-sm font-medium text-slate-700">
            {t("organizations.searchLabel")}
          </span>
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            className={inputClass}
            placeholder={t("organizations.searchPlaceholder")}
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
              {t("organizations.searchClear")}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setModal("add")}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" aria-hidden />
            {t("organizations.add")}
          </button>
        </div>
      </div>

      {rows.length === 0 && organizationsLoaded ? (
        <p className="mb-4 rounded-lg border border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-500 shadow-sm">
          {q.trim() !== "" ? t("organizations.emptySearch") : t("organizations.empty")}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((o) => (
          <article
            key={o.id}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h3 className="font-semibold text-slate-900">{o.name}</h3>
            <p className="mt-2 text-sm text-slate-600">{o.notes || "—"}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setModal(o)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden />
                {t("organizations.edit")}
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!window.confirm(tParams("organizations.confirmDelete", { name: o.name }))) {
                    return;
                  }
                  try {
                    await deleteOrganizationApi(o.id);
                    await refetchOrganizations();
                  } catch {
                    window.alert(t("organizations.errorDelete"));
                  }
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
                {t("organizations.delete")}
              </button>
            </div>
          </article>
        ))}
      </div>

      {filtered.length > 0 ? (
        <div className="mt-4 flex flex-col gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-600">
            {tParams("organizations.paginationLabel", { page: safePage, pages: totalPages })}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t("organizations.paginationPrev")}
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t("organizations.paginationNext")}
            </button>
          </div>
        </div>
      ) : null}

      {modal ? (
        <OrganizationFormModal
          key={modal === "add" ? "add" : modal.id}
          mode={modal === "add" ? "add" : "edit"}
          initial={modal === "add" ? null : modal}
          onClose={() => setModal(null)}
          onSave={async (payload) => {
            try {
              if (modal === "add") {
                await createOrganizationApi(payload);
              } else {
                await updateOrganizationApi(modal.id, payload);
              }
              await refetchOrganizations();
              setModal(null);
            } catch (e) {
              const detail =
                e instanceof ApiError
                  ? e.message
                  : e instanceof Error
                    ? e.message
                    : "";
              window.alert(
                detail ? `${t("organizations.errorSave")}\n\n${detail}` : t("organizations.errorSave")
              );
            }
          }}
        />
      ) : null}
    </DashboardShell>
  );
}

function OrganizationFormModal({
  mode,
  initial,
  onClose,
  onSave,
}: {
  mode: "add" | "edit";
  initial: Organization | null;
  onClose: () => void;
  onSave: (payload: OrganizationUpsertPayload) => Promise<void>;
}) {
  const { t } = useDashboardT();
  const [name, setName] = useState(initial?.name ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [saving, setSaving] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        notes: notes.trim(),
      });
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
        className="relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <h2 className="text-lg font-semibold text-slate-900">
          {mode === "add" ? t("organizations.addTitle") : t("organizations.editTitle")}
        </h2>
        <form onSubmit={onSubmit} className="mt-4 space-y-3">
          <label className="block text-sm font-medium text-slate-700">
            {t("organizations.name")}
            <input
              required
              className={inputClass}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            {t("organizations.notes")}
            <textarea
              rows={3}
              className={inputClass}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t("organizations.placeholderNotes")}
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {t("organizations.cancel")}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {saving ? t("organizations.saving") : t("organizations.save")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
