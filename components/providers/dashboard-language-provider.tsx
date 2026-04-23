"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { DashboardLanguage } from "@/lib/types";

/** Same key as marketing `LanguageContext` so login + dashboard stay in sync on one origin. */
export const DASHBOARD_LANGUAGE_STORAGE_KEY = "language";

function readStoredLanguage(): DashboardLanguage {
  if (typeof window === "undefined") return "fr";
  try {
    const v = window.localStorage.getItem(DASHBOARD_LANGUAGE_STORAGE_KEY);
    if (v === "en") return "en";
    if (v === "fr") return "fr";
    /** Legacy Arabic (or unknown): fall back to default French. */
    if (v === "ar") {
      try {
        window.localStorage.setItem(DASHBOARD_LANGUAGE_STORAGE_KEY, "fr");
      } catch {
        /* ignore */
      }
    }
  } catch {
    /* ignore */
  }
  return "fr";
}

function writeStoredLanguage(lang: DashboardLanguage): void {
  try {
    window.localStorage.setItem(DASHBOARD_LANGUAGE_STORAGE_KEY, lang);
  } catch {
    /* ignore */
  }
}

type DashboardLanguageContextValue = {
  language: DashboardLanguage;
  setLanguage: (lang: DashboardLanguage) => void;
};

const DashboardLanguageContext =
  createContext<DashboardLanguageContextValue | null>(null);

export function DashboardLanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<DashboardLanguage>("fr");

  useEffect(() => {
    setLanguageState(readStoredLanguage());
  }, []);

  useEffect(() => {
    try {
      document.documentElement.lang = language;
      document.documentElement.dir = "ltr";
    } catch {
      /* ignore */
    }
  }, [language]);

  const setLanguage = useCallback((lang: DashboardLanguage) => {
    setLanguageState(lang);
    writeStoredLanguage(lang);
  }, []);

  const value = useMemo(
    () => ({ language, setLanguage }),
    [language, setLanguage]
  );

  return (
    <DashboardLanguageContext.Provider value={value}>
      {children}
    </DashboardLanguageContext.Provider>
  );
}

export function useDashboardLanguage() {
  const ctx = useContext(DashboardLanguageContext);
  if (!ctx) {
    throw new Error(
      "useDashboardLanguage must be used within DashboardLanguageProvider"
    );
  }
  return ctx;
}
