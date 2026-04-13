"use client";

import { useState, type ReactNode } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { TopNavbar } from "@/components/layout/top-navbar";
import { NewReservationModal } from "@/components/modals/new-reservation-modal";

type DashboardShellProps = {
  children: ReactNode;
  title: string;
  subtitle?: string;
};

export function DashboardShell({ children, title, subtitle }: DashboardShellProps) {
  const [newOpen, setNewOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopNavbar
          title={title}
          subtitle={subtitle}
          onNewReservation={() => setNewOpen(true)}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
      <NewReservationModal open={newOpen} onClose={() => setNewOpen(false)} />
    </div>
  );
}
