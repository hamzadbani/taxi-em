"use client";

import { useEffect, useState, type FormEvent } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { useDashboard } from "@/components/providers/dashboard-provider";
import {
  fetchDispatchSettings,
  updateDispatchSettingsApi,
} from "@/lib/dispatch-settings-api";
import { fetchMe, updateMe, type Me } from "@/lib/profile-api";
import { useDashboardT } from "@/lib/use-dashboard-translation";

const inputClass =
  "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200";

export function ProfilePage() {
  const { t } = useDashboardT();
  const { refetchDispatchSettings } = useDashboard();
  const [me, setMe] = useState<Me | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [reminderMinutes, setReminderMinutes] = useState("60");
  const [reminderSaving, setReminderSaving] = useState(false);
  const [reminderSavedMsg, setReminderSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchMe();
        if (!cancelled) {
          setMe(data);
          setEmail(data.email);
        }
      } catch {
        if (!cancelled) {
          setLoadError(t("profile.loadError"));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [t]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const s = await fetchDispatchSettings();
        if (!cancelled) {
          setReminderMinutes(String(s.reservationReminderMinutes));
        }
      } catch {
        if (!cancelled) {
          setReminderMinutes("60");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const onSaveReminders = async (e: FormEvent) => {
    e.preventDefault();
    setReminderSavedMsg(null);
    setReminderSaving(true);
    try {
      const raw = Number(reminderMinutes);
      const v = Math.max(
        0,
        Math.min(1440, Number.isFinite(raw) ? Math.round(raw) : 0)
      );
      await updateDispatchSettingsApi({ reservationReminderMinutes: v });
      setReminderMinutes(String(v));
      await refetchDispatchSettings();
      setReminderSavedMsg(t("profile.reminderSaved"));
    } catch (err) {
      window.alert(
        err instanceof Error ? err.message : t("profile.reminderSaveFail")
      );
    } finally {
      setReminderSaving(false);
    }
  };

  const onRequestBrowserNotifications = async () => {
    if (typeof window === "undefined") {
      return;
    }
    // Avoid `"Notification" in window` — TypeScript narrows `window` to `never` in that branch.
    if (typeof Notification === "undefined") {
      window.alert(t("profile.reminderNotifyUnsupported"));
      return;
    }
    const r = await Notification.requestPermission();
    if (r === "denied") {
      window.alert(t("profile.reminderNotifyDenied"));
    }
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSavedMsg(null);
    const wantEmail = email.trim() !== "" && email.trim() !== me?.email;
    const wantPw = newPassword !== "";
    if (!wantEmail && !wantPw) {
      window.alert(t("profile.alertNoChange"));
      return;
    }
    if (wantPw && newPassword !== confirmPassword) {
      window.alert(t("profile.alertPwMismatch"));
      return;
    }
    if (!currentPassword) {
      window.alert(t("profile.alertCurrentRequired"));
      return;
    }
    setSaving(true);
    try {
      const updated = await updateMe({
        currentPassword,
        ...(wantEmail ? { email: email.trim() } : {}),
        ...(wantPw ? { newPassword } : {}),
      });
      setMe(updated);
      setEmail(updated.email);
      setNewPassword("");
      setConfirmPassword("");
      setCurrentPassword("");
      setSavedMsg(t("profile.savedMsg"));
    } catch (err) {
      window.alert(err instanceof Error ? err.message : t("profile.updateFail"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell title={t("profile.title")} subtitle={t("profile.subtitle")}>
      {loadError ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {loadError}
        </p>
      ) : null}
      {!me && !loadError ? (
        <p className="text-sm text-slate-500">{t("profile.loading")}</p>
      ) : null}
      {me ? (
        <div className="mx-auto flex max-w-lg flex-col gap-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {t("profile.signedInAs")}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            {t("profile.role")}: <span className="font-medium text-slate-900">{me.role}</span>
          </p>
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <label className="block text-sm font-medium text-slate-700">
              {t("profile.email")}
              <input
                type="email"
                required
                autoComplete="email"
                className={inputClass}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              {t("profile.newPassword")}
              <input
                type="password"
                autoComplete="new-password"
                className={inputClass}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t("profile.placeholderNewPassword")}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              {t("profile.confirmPassword")}
              <input
                type="password"
                autoComplete="new-password"
                className={inputClass}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              {t("profile.currentPassword")}
              <input
                type="password"
                required
                autoComplete="current-password"
                className={inputClass}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </label>
            {savedMsg ? (
              <p className="text-sm font-medium text-emerald-700">{savedMsg}</p>
            ) : null}
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {saving ? t("profile.saving") : t("profile.saveChanges")}
            </button>
          </form>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">
            {t("profile.reminderSectionTitle")}
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            {t("profile.reminderSectionHint")}
          </p>
          <form onSubmit={onSaveReminders} className="mt-4 space-y-4">
            <label className="block text-sm font-medium text-slate-700">
              {t("profile.reminderMinutes")}
              <input
                type="number"
                min={0}
                max={1440}
                step={5}
                required
                className={inputClass}
                value={reminderMinutes}
                onChange={(e) => setReminderMinutes(e.target.value)}
              />
              <span className="mt-1 block text-xs text-slate-500">
                {t("profile.reminderMinutesHint")}
              </span>
            </label>
            {reminderSavedMsg ? (
              <p className="text-sm font-medium text-emerald-700">{reminderSavedMsg}</p>
            ) : null}
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <button
                type="submit"
                disabled={reminderSaving}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {reminderSaving ? t("profile.reminderSaving") : t("profile.reminderSave")}
              </button>
              <button
                type="button"
                onClick={() => void onRequestBrowserNotifications()}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 shadow-sm hover:bg-slate-50"
              >
                {t("profile.reminderNotifyButton")}
              </button>
            </div>
          </form>
        </div>
        </div>
      ) : null}
    </DashboardShell>
  );
}
