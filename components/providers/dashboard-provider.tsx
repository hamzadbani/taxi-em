"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { CalendarApi } from "@fullcalendar/core";
import { getStoredJwt } from "@/lib/auth-token";
import { ApiError } from "@/lib/api-client";
import { i18nErrorKey } from "@/lib/dashboard-error-message";
import { fetchDrivers } from "@/lib/drivers-api";
import { fetchDispatchSettings } from "@/lib/dispatch-settings-api";
import { fetchOrganizations } from "@/lib/organizations-api";
import {
  createReservationApi,
  deleteReservationApi,
  fetchReservations,
  sortReservationsByDateAsc,
  updateReservationApi,
} from "@/lib/reservations-api";
import type {
  Driver,
  Organization,
  Reservation,
  ReservationArchiveFilter,
  StatusFilter,
} from "@/lib/types";

type DashboardContextValue = {
  reservations: Reservation[];
  reservationsLoaded: boolean;
  reservationsError: string | null;
  statusFilter: StatusFilter;
  setStatusFilter: (f: StatusFilter) => void;
  archiveFilter: ReservationArchiveFilter;
  setArchiveFilter: (f: ReservationArchiveFilter) => void;
  rangeLabel: string;
  setRangeLabel: (label: string) => void;
  pendingGoto: Date | null;
  requestGotoDate: (d: Date) => void;
  clearPendingGoto: () => void;
  updateReservation: (id: string, patch: Partial<Reservation>) => Promise<void>;
  addReservation: (r: Omit<Reservation, "id">) => Promise<void>;
  removeReservation: (id: string) => Promise<void>;
  registerCalendarApi: (api: CalendarApi | null) => void;
  drivers: Driver[];
  organizations: Organization[];
  organizationsLoaded: boolean;
  refetchOrganizations: () => Promise<void>;
  /** Minutes before reservation start to show a browser notification (0 = off). */
  reservationReminderMinutes: number;
  refetchDispatchSettings: () => Promise<void>;
};

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function DashboardProvider({ children }: { children: ReactNode }) {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [reservationsLoaded, setReservationsLoaded] = useState(false);
  const [reservationsError, setReservationsError] = useState<string | null>(
    null
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [archiveFilter, setArchiveFilter] =
    useState<ReservationArchiveFilter>("active");
  const [rangeLabel, setRangeLabel] = useState("");
  const [pendingGoto, setPendingGoto] = useState<Date | null>(null);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [organizationsLoaded, setOrganizationsLoaded] = useState(false);
  const [reservationReminderMinutes, setReservationReminderMinutes] =
    useState(60);
  const calendarApiRef = useRef<CalendarApi | null>(null);

  const registerCalendarApi = useCallback((api: CalendarApi | null) => {
    calendarApiRef.current = api;
  }, []);

  const requestGotoDate = useCallback((d: Date) => {
    const api = calendarApiRef.current;
    if (api) {
      api.gotoDate(d);
      return;
    }
    setPendingGoto(d);
  }, []);

  const clearPendingGoto = useCallback(() => {
    setPendingGoto(null);
  }, []);

  const refetchDispatchSettings = useCallback(async () => {
    try {
      const s = await fetchDispatchSettings();
      setReservationReminderMinutes(s.reservationReminderMinutes);
    } catch {
      setReservationReminderMinutes(60);
    }
  }, []);

  const refetchOrganizations = useCallback(async () => {
    const token = getStoredJwt();
    if (!token) {
      setOrganizations([]);
      setOrganizationsLoaded(true);
      return;
    }
    try {
      const list = await fetchOrganizations();
      setOrganizations(list);
    } catch {
      setOrganizations([]);
    } finally {
      setOrganizationsLoaded(true);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const token = getStoredJwt();
      if (!token) {
        if (!cancelled) {
          setReservations([]);
          setDrivers([]);
          setOrganizations([]);
          setReservationsError(null);
          setReservationsLoaded(true);
          setOrganizationsLoaded(true);
        }
        return;
      }
      try {
        const list = await fetchReservations();
        if (!cancelled) {
          setReservations(list);
          setReservationsError(null);
        }
      } catch (e) {
        if (!cancelled) {
          setReservationsError(
            e instanceof ApiError ? e.message : i18nErrorKey("errors.reservations")
          );
          setReservations([]);
        }
      } finally {
        if (!cancelled) setReservationsLoaded(true);
      }
      try {
        const roster = await fetchDrivers();
        if (!cancelled) {
          setDrivers(roster);
        }
      } catch {
        if (!cancelled) {
          setDrivers([]);
        }
      }
      try {
        const orgs = await fetchOrganizations();
        if (!cancelled) {
          setOrganizations(orgs);
        }
      } catch {
        if (!cancelled) {
          setOrganizations([]);
        }
      } finally {
        if (!cancelled) {
          setOrganizationsLoaded(true);
        }
      }
      try {
        const settings = await fetchDispatchSettings();
        if (!cancelled) {
          setReservationReminderMinutes(settings.reservationReminderMinutes);
        }
      } catch {
        if (!cancelled) {
          setReservationReminderMinutes(60);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const updateReservation = useCallback(
    async (id: string, patch: Partial<Reservation>) => {
      try {
        const updated = await updateReservationApi(id, patch);
        setReservations((prev) =>
          sortReservationsByDateAsc(
            prev.map((r) => (r.id === id ? updated : r))
          )
        );
      } catch (e) {
        const msg =
          e instanceof ApiError ? e.message : "Échec de la mise à jour.";
        window.alert(msg);
      }
    },
    []
  );

  const addReservation = useCallback(async (r: Omit<Reservation, "id">) => {
    try {
      const created = await createReservationApi(r);
      setReservations((prev) =>
        sortReservationsByDateAsc([...prev, created])
      );
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : "Échec de la création.";
      window.alert(msg);
      throw e;
    }
  }, []);

  const removeReservation = useCallback(async (id: string) => {
    try {
      await deleteReservationApi(id);
      setReservations((prev) => prev.filter((r) => r.id !== id));
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : "Échec de la suppression.";
      window.alert(msg);
      throw e;
    }
  }, []);

  const value = useMemo(
    () => ({
      reservations,
      reservationsLoaded,
      reservationsError,
      statusFilter,
      setStatusFilter,
      archiveFilter,
      setArchiveFilter,
      rangeLabel,
      setRangeLabel,
      pendingGoto,
      requestGotoDate,
      clearPendingGoto,
      updateReservation,
      addReservation,
      removeReservation,
      registerCalendarApi,
      drivers,
      organizations,
      organizationsLoaded,
      refetchOrganizations,
      reservationReminderMinutes,
      refetchDispatchSettings,
    }),
    [
      reservations,
      reservationsLoaded,
      reservationsError,
      statusFilter,
      archiveFilter,
      rangeLabel,
      pendingGoto,
      requestGotoDate,
      clearPendingGoto,
      updateReservation,
      addReservation,
      removeReservation,
      registerCalendarApi,
      drivers,
      organizations,
      organizationsLoaded,
      refetchOrganizations,
      reservationReminderMinutes,
      refetchDispatchSettings,
    ]
  );

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) {
    throw new Error("useDashboard must be used within DashboardProvider");
  }
  return ctx;
}
