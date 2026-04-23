"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { TopNavbar } from "@/components/layout/top-navbar";
import { NewReservationModal } from "@/components/modals/new-reservation-modal";
import { cn } from "@/lib/cn";
import { useDashboardT } from "@/lib/use-dashboard-translation";

type DashboardShellProps = {
  children: ReactNode;
  title: string;
  subtitle?: string;
  /**
   * When true, "New reservation" requires a partner company (used on /bookings).
   */
  partnerBookingMode?: boolean;
  /**
   * When true, `@media print` hides sidebar, top bar, mobile overlay and stacked modals
   * so only the page content (e.g. invoice) is printed — see `globals.css`.
   */
  printInvoiceOnly?: boolean;
};

export function DashboardShell({
  children,
  title,
  subtitle,
  partnerBookingMode = false,
  printInvoiceOnly = false,
}: DashboardShellProps) {
  const { t } = useDashboardT();
  const [newOpen, setNewOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileNavOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [mobileNavOpen]);

  return (
    <div
      className={cn(
        "relative flex min-h-screen bg-slate-50",
        printInvoiceOnly && "dashboard-shell--invoice-print"
      )}
    >
      <button
        type="button"
        aria-label={t("shell.close")}
        aria-hidden={!mobileNavOpen}
        tabIndex={-1}
        className={cn(
          "fixed inset-0 z-40 bg-slate-900/50 transition-opacity duration-200 motion-reduce:transition-none lg:hidden",
          mobileNavOpen ? "opacity-100" : "pointer-events-none opacity-0"
        )}
        onClick={() => setMobileNavOpen(false)}
      />
      <Sidebar
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopNavbar
          title={title}
          subtitle={subtitle}
          onNewReservation={() => setNewOpen(true)}
          onOpenMenu={() => setMobileNavOpen(true)}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
      <NewReservationModal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        partnerBookingMode={partnerBookingMode}
      />
    </div>
  );
}
