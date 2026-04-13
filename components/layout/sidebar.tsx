"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo } from "react";
import {
  Car,
  FileText,
  LayoutDashboard,
  List,
  LogOut,
  User,
} from "lucide-react";
import { logoutDispatch } from "@/lib/login-url";
import { cn } from "@/lib/cn";
import logoCropped from "../../src/assets/logo-cropped.png";
import { useDashboardT } from "@/lib/use-dashboard-translation";

export function Sidebar() {
  const pathname = usePathname() ?? "";
  const { t } = useDashboardT();
  const nav = useMemo(
    () =>
      [
        { href: "/", labelKey: "nav.dashboard", icon: LayoutDashboard },
        { href: "/reservations", labelKey: "nav.reservations", icon: List },
        { href: "/drivers", labelKey: "nav.drivers", icon: Car },
        { href: "/facture", labelKey: "nav.facture", icon: FileText },
        { href: "/profile", labelKey: "nav.profile", icon: User },
      ] as const,
    []
  );

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
      <Link
        href="/"
        className="flex h-16 items-center gap-3 border-b border-slate-200 px-5 transition-colors hover:bg-slate-50"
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
      <nav className="flex flex-1 flex-col gap-0.5 p-3">
        {nav.map(({ href, labelKey, icon: Icon }) => {
          const active =
            href === "/"
              ? pathname === "/"
              : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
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
      <div className="border-t border-slate-200 p-3">
        <button
          type="button"
          onClick={() => logoutDispatch()}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-700 transition-colors hover:bg-red-50"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden />
          {t("shell.logout")}
        </button>
      </div>
    </aside>
  );
}
