"use client";

import { DashboardShell } from "@/components/layout/dashboard-shell";
import { FactureApp } from "@/components/facture/facture-app";
import { useDashboardT } from "@/lib/use-dashboard-translation";

export function FacturePage() {
  const { t } = useDashboardT();
  return (
    <DashboardShell
      title={t("facturePage.title")}
      subtitle={t("facturePage.subtitle")}
      printInvoiceOnly
    >
      <div className="-mx-4 -mb-4 min-h-0 sm:-mx-6 sm:-mb-6 lg:-mx-8 lg:-mb-8">
        <FactureApp />
      </div>
    </DashboardShell>
  );
}
