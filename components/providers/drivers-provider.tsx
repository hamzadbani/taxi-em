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
import { getStoredJwt } from "@/lib/auth-token";
import { ApiError } from "@/lib/api-client";
import { i18nErrorKey } from "@/lib/dashboard-error-message";
import {
  createDriverApi,
  deleteDriverApi,
  deleteDriverPhotoApi,
  fetchDrivers,
  updateDriverApi,
  uploadDriverPhotoApi,
} from "@/lib/drivers-api";
import type { Driver, DriverUpsertPayload } from "@/lib/types";

type DriversContextValue = {
  drivers: Driver[];
  driversLoaded: boolean;
  driversError: string | null;
  addDriver: (d: DriverUpsertPayload) => Promise<Driver>;
  updateDriver: (id: string, patch: Partial<DriverUpsertPayload>) => Promise<Driver>;
  uploadDriverPhoto: (id: string, file: File) => Promise<void>;
  deleteDriverPhoto: (id: string) => Promise<void>;
  removeDriver: (id: string) => Promise<void>;
};

const DriversContext = createContext<DriversContextValue | null>(null);

export function DriversProvider({ children }: { children: ReactNode }) {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [driversLoaded, setDriversLoaded] = useState(false);
  const [driversError, setDriversError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const token = getStoredJwt();
      if (!token) {
        if (!cancelled) {
          setDrivers([]);
          setDriversError(null);
          setDriversLoaded(true);
        }
        return;
      }
      try {
        const list = await fetchDrivers();
        if (!cancelled) {
          setDrivers(list);
          setDriversError(null);
        }
      } catch (e) {
        if (!cancelled) {
          setDriversError(
            e instanceof ApiError ? e.message : i18nErrorKey("errors.drivers")
          );
          setDrivers([]);
        }
      } finally {
        if (!cancelled) setDriversLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const addDriver = useCallback(async (d: DriverUpsertPayload) => {
    const created = await createDriverApi(d);
    setDrivers((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
    return created;
  }, []);

  const updateDriver = useCallback(
    async (id: string, patch: Partial<DriverUpsertPayload>) => {
      const updated = await updateDriverApi(id, patch);
      setDrivers((prev) =>
        prev
          .map((x) => (x.id === id ? updated : x))
          .sort((a, b) => a.name.localeCompare(b.name))
      );
      return updated;
    },
    []
  );

  const uploadDriverPhoto = useCallback(async (id: string, file: File) => {
    const updated = await uploadDriverPhotoApi(id, file);
    setDrivers((prev) =>
      prev
        .map((x) => (x.id === id ? updated : x))
        .sort((a, b) => a.name.localeCompare(b.name))
    );
  }, []);

  const deleteDriverPhoto = useCallback(async (id: string) => {
    const updated = await deleteDriverPhotoApi(id);
    setDrivers((prev) =>
      prev
        .map((x) => (x.id === id ? updated : x))
        .sort((a, b) => a.name.localeCompare(b.name))
    );
  }, []);

  const removeDriver = useCallback(async (id: string) => {
    await deleteDriverApi(id);
    setDrivers((prev) => prev.filter((x) => x.id !== id));
  }, []);

  const value = useMemo(
    () => ({
      drivers,
      driversLoaded,
      driversError,
      addDriver,
      updateDriver,
      uploadDriverPhoto,
      deleteDriverPhoto,
      removeDriver,
    }),
    [
      drivers,
      driversLoaded,
      driversError,
      addDriver,
      updateDriver,
      uploadDriverPhoto,
      deleteDriverPhoto,
      removeDriver,
    ]
  );

  return (
    <DriversContext.Provider value={value}>{children}</DriversContext.Provider>
  );
}

export function useDrivers() {
  const ctx = useContext(DriversContext);
  if (!ctx) {
    throw new Error("useDrivers must be used within DriversProvider");
  }
  return ctx;
}
