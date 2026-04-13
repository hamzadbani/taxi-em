"use client";

import { useCallback } from "react";
import { useDashboardLanguage } from "@/components/providers/dashboard-language-provider";
import { dashboardT, dashboardTParams } from "@/lib/dashboard-locales";

export function useDashboardT() {
  const { language } = useDashboardLanguage();

  const t = useCallback(
    (path: string) => dashboardT(language, path),
    [language]
  );

  const tParams = useCallback(
    (path: string, params: Record<string, string | number>) =>
      dashboardTParams(language, path, params),
    [language]
  );

  return { t, tParams, language };
}
