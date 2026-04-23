"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo } from "react";
import {
  Building2,
  Car,
  FileText,
  Handshake,
  LayoutDashboard,
  List,
  LogOut,
  User,
  X,
} from "lucide-react";
import { logoutDispatch } from "@/lib/login-url";
import { cn } from "@/lib/cn";
import logoCropped from "../../src/assets/logo-cropped.png";
import { useDashboardT } from "@/lib/use-dashboard-translation";

type SidebarProps = {
  /** When false below the `lg` breakpoint, the drawer stays off-screen. */
  mobileOpen?: boolean;
  /** Close mobile drawer after navigation or overlay tap. */
  onCloseMobile?: () => void;
};

export function Sidebar({ mobileOpen = false, onCloseMobile }: SidebarProps) {
  const pathname = usePathname() ?? "";
  const { t } = useDashboardT();
  const nav = useMemo(
    () =>
      [
        { href: "/", labelKey: "nav.dashboard", icon: LayoutDashboard },
        { href: "/reservations", labelKey: "nav.reservations", icon: List },
        { href: "/bookings", labelKey: "nav.bookings", icon: Handshake },
        { href: "/drivers", labelKey: "nav.drivers", icon: Car },
        { href: "/facture", labelKey: "nav.facture", icon: FileText },
        { href: "/organizations", labelKey: "nav.organizations", icon: Building2 },
        { href: "/profile", labelKey: "nav.profile", icon: User },
      ] as const,
    []
  );

  const close = () => onCloseMobile?.();

  return (
    <aside
      className={cn(
        "flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white",
        "fixed inset-y-0 left-0 z-50 h-full min-h-0 transition-transform duration-200 ease-out motion-reduce:transition-none lg:static lg:z-auto lg:h-auto lg:translate-x-0",
        mobileOpen ? "translate-x-0 shadow-xl" : "-translate-x-full lg:translate-x-0 lg:shadow-none"
      )}
    >
      <div className="flex h-16 shrink-0 items-center gap-2 border-b border-slate-200 px-3 sm:px-5">
        <Link
          href="/"
          onClick={close}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg py-1 transition-colors hover:bg-slate-50"
        >
          <Image
            src={logoCropped}
            alt={t("brand.title")}
            width={112}
            height={36}
            className="h-9 w-auto max-w-[120px] shrink-0 object-contain object-left"
            priority
          />
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              {t("brand.line")}
            </p>
            <p className="text-sm font-semibold text-slate-900">{t("brand.title")}</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={close}
          className="rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 lg:hidden"
          aria-label={t("shell.close")}
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>
      <nav className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto p-3">
        {nav.map(({ href, labelKey, icon: Icon }) => {
          const active =
            href === "/"
              ? pathname === "/"
              : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={close}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              <Icon className="h-4 w-4 shrink-0 opacity-90" aria-hidden />
              {t(labelKey)}
            </Link>
          );
        })}
      </nav>
      <div className="shrink-0 border-t border-slate-200 p-3">
        <button
          type="button"
          onClick={() => {
            close();
            logoutDispatch();
          }}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-700 transition-colors hover:bg-red-50"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden />
          {t("shell.logout")}
        </button>
      </div>
    </aside>
  );
}
