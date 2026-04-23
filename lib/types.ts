/** Global UI language for the dispatch dashboard (same storage key as marketing site). */
export type DashboardLanguage = "fr" | "en";

export type ReservationStatus = "planned" | "confirmed" | "cancelled";

/** Partner company (UI: “company” / “société”); null = own EM Taxi booking. */
export type Organization = {
  id: string;
  name: string;
  notes: string;
};

export type OrganizationUpsertPayload = Omit<Organization, "id">;

export type Reservation = {
  id: string;
  clientName: string;
  phone: string;
  pickupLocation: string;
  dropoffLocation: string;
  /** Optional flight number (e.g. "AF1234"). Empty string when not provided. */
  flightNumber: string;
  /** ISO start */
  date: string;
  /** ISO end, or null when not set */
  end: string | null;
  status: ReservationStatus;
  price: number;
  passengers: number;
  /** Children only (0 if none / not specified). */
  childrenCount: number;
  /** Free text, e.g. number of bags or “2 valises”. */
  baggage: string;
  driverName: string;
  /** Set when the reservation is linked to a roster driver (WhatsApp uses `phone`). */
  driver: { id: string; name: string; phone: string } | null;
  /** Subcontractor / partner org, or null for internal reservations. */
  organization: { id: string; name: string } | null;
};

export type StatusFilter = ReservationStatus | "all";

/** UI-only: default `active` hides past reservations (see `lib/reservation-archive.ts`). */
export type ReservationArchiveFilter = "active" | "archive" | "all";

export type Driver = {
  id: string;
  name: string;
  phone: string;
  vehicle: string;
  rating: number;
  notes: string;
  /** Server has a stored image; load via authenticated GET `/api/drivers/{id}/photo`. */
  hasPhoto: boolean;
};

/** Fields sent to create/update driver (no photo flag — use upload/delete photo APIs). */
export type DriverUpsertPayload = Omit<Driver, "id" | "hasPhoto">;
