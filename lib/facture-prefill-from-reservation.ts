import type { Reservation } from "@/lib/types";
import { splitLegacyFactureRoute } from "@/lib/facture-form-helpers";

const STORAGE_KEY = "em-taxi:facture-prefill";

/** Subset of facture form fields applied after navigation from a reservation. */
export type FacturePrefillPayload = {
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  clientLine2: string;
  tripDate: string;
  tripTime: string;
  pickupLocation: string;
  dropoffLocation: string;
  passengers: number;
  childrenCount: number;
  baggage: string;
  /** Legacy session payloads only (single-line trajet). */
  route?: string;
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
  const vatRate = 10;
  const quantity = 1;
  const unitPrice =
    r.price > 0
      ? Math.round((r.price / (1 + vatRate / 100)) * 100) / 100
      : 0;
  const start = new Date(r.date);
  const tripDate = `${start.getFullYear()}-${pad2(start.getMonth() + 1)}-${pad2(start.getDate())}`;
  const tripTime = `${pad2(start.getHours())}:${pad2(start.getMinutes())}`;
  const driver = r.driverName.trim();
  const clientLine2 = driver ? `Chauffeur : ${driver}`.slice(0, 190) : "";
  return {
    clientName: r.clientName,
    clientPhone: r.phone,
    clientEmail: "",
    clientLine2,
    tripDate,
    tripTime,
    pickupLocation: r.pickupLocation.slice(0, 450),
    dropoffLocation: r.dropoffLocation.slice(0, 450),
    passengers: Math.max(1, r.passengers),
    childrenCount: Math.max(0, Math.min(20, r.childrenCount)),
    baggage: r.baggage.slice(0, 255),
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
    const p = JSON.parse(raw) as FacturePrefillPayload & { route?: string };
    if (!p || typeof p.clientName !== "string") return null;
    const hasTrip =
      typeof p.pickupLocation === "string" ||
      typeof p.dropoffLocation === "string" ||
      typeof p.route === "string";
    if (!hasTrip) return null;
    if (
      (typeof p.pickupLocation !== "string" || !p.pickupLocation.trim()) &&
      (typeof p.dropoffLocation !== "string" || !p.dropoffLocation.trim()) &&
      typeof p.route === "string" &&
      p.route.trim()
    ) {
      const split = splitLegacyFactureRoute(p.route);
      return {
        ...p,
        pickupLocation: split.pickupLocation,
        dropoffLocation: split.dropoffLocation,
      };
    }
    return p;
  } catch {
    /* ignore */
  }
  return null;
}
