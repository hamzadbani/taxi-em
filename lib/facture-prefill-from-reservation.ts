import type { Reservation } from "@/lib/types";

const STORAGE_KEY = "em-taxi:facture-prefill";

/** Subset of facture form fields applied after navigation from a reservation. */
export type FacturePrefillPayload = {
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  clientLine2: string;
  tripDate: string;
  tripTime: string;
  route: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
};

/** In-memory handoff survives React Strict Mode double effects on the same navigation. */
let memoryPrefill: FacturePrefillPayload | null = null;

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

export function buildFacturePrefillFromReservation(r: Reservation): FacturePrefillPayload {
  const vatRate = 12;
  const quantity = 1;
  const unitPrice =
    r.price > 0
      ? Math.round((r.price / (1 + vatRate / 100)) * 100) / 100
      : 0;
  const start = new Date(r.date);
  const tripDate = `${start.getFullYear()}-${pad2(start.getMonth() + 1)}-${pad2(start.getDate())}`;
  const tripTime = `${pad2(start.getHours())}:${pad2(start.getMinutes())}`;
  const route = `${r.pickupLocation} → ${r.dropoffLocation}`.slice(0, 900);
  const clientLine2 = `Pax ${r.passengers} · ${r.driverName}`.slice(0, 190);
  return {
    clientName: r.clientName,
    clientPhone: r.phone,
    clientEmail: "",
    clientLine2,
    tripDate,
    tripTime,
    route,
    quantity,
    unitPrice,
    vatRate,
  };
}

export function stashReservationFacturePrefill(r: Reservation): void {
  const payload = buildFacturePrefillFromReservation(r);
  memoryPrefill = payload;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    /* ignore quota / private mode */
  }
  if (typeof window !== "undefined") {
    try {
      window.dispatchEvent(new CustomEvent("em-taxi-facture-prefill"));
    } catch {
      /* ignore */
    }
  }
}

export function consumeReservationFacturePrefill(): FacturePrefillPayload | null {
  if (memoryPrefill) {
    const p = memoryPrefill;
    memoryPrefill = null;
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    return p;
  }
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(STORAGE_KEY);
    const p = JSON.parse(raw) as FacturePrefillPayload;
    if (p && typeof p.clientName === "string" && typeof p.route === "string") {
      return p;
    }
  } catch {
    /* ignore */
  }
  return null;
}
