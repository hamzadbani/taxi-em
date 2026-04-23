import { apiFetch } from "@/lib/api-client";
import type { Reservation, ReservationStatus } from "@/lib/types";

type ReservationDto = {
  id: number;
  clientName: string;
  phone: string;
  pickupLocation: string;
  dropoffLocation: string;
  flightNumber?: string;
  date: string;
  end: string | null;
  status: ReservationStatus;
  price: number;
  passengers: number;
  childrenCount?: number;
  baggage?: string;
  driverName: string;
  driver?: { id: number; name: string; phone: string } | null;
  organization?: { id: number; name: string } | null;
};

/** Earliest pickup first; stable tie-break on id. */
export function sortReservationsByDateAsc(list: Reservation[]): Reservation[] {
  return [...list].sort((a, b) => {
    const ta = new Date(a.date).getTime();
    const tb = new Date(b.date).getTime();
    if (ta !== tb) return ta - tb;
    return Number(a.id) - Number(b.id);
  });
}

export function mapDtoToReservation(r: ReservationDto): Reservation {
  return {
    id: String(r.id),
    clientName: r.clientName,
    phone: r.phone,
    pickupLocation: r.pickupLocation,
    dropoffLocation: r.dropoffLocation,
    flightNumber: typeof r.flightNumber === "string" ? r.flightNumber : "",
    date: r.date,
    end:
      r.end != null && String(r.end).trim() !== ""
        ? String(r.end)
        : null,
    status: r.status,
    price: Number(r.price),
    passengers: Number(r.passengers),
    childrenCount: Number(r.childrenCount ?? 0),
    baggage: typeof r.baggage === "string" ? r.baggage : "",
    driverName: r.driverName,
    driver:
      r.driver && typeof r.driver === "object" && r.driver.id != null
        ? {
            id: String(r.driver.id),
            name: String(r.driver.name ?? ""),
            phone: String(r.driver.phone ?? ""),
          }
        : null,
    organization:
      r.organization &&
      typeof r.organization === "object" &&
      r.organization.id != null
        ? {
            id: String(r.organization.id),
            name: String(r.organization.name ?? ""),
          }
        : null,
  };
}

function normalizeReservationListPayload(
  body: unknown
): ReservationDto[] {
  if (Array.isArray(body)) {
    return body as ReservationDto[];
  }
  if (
    body &&
    typeof body === "object" &&
    "data" in body &&
    Array.isArray((body as { data: unknown }).data)
  ) {
    return (body as { data: ReservationDto[] }).data;
  }
  return [];
}

export async function fetchReservations(): Promise<Reservation[]> {
  const res = await apiFetch<unknown>("/api/reservations", {
    method: "GET",
  });
  return sortReservationsByDateAsc(
    normalizeReservationListPayload(res).map(mapDtoToReservation)
  );
}

export async function createReservationApi(
  body: Omit<Reservation, "id">
): Promise<Reservation> {
  const json: Record<string, unknown> = {
    clientName: body.clientName,
    phone: body.phone,
    pickupLocation: body.pickupLocation,
    dropoffLocation: body.dropoffLocation,
    flightNumber: body.flightNumber,
    date: body.date,
    status: body.status,
    price: body.price,
    passengers: body.passengers,
    childrenCount: body.childrenCount,
    baggage: body.baggage,
    driverName: body.driverName,
    driverId: body.driver ? Number(body.driver.id) : null,
    organizationId: body.organization ? Number(body.organization.id) : null,
  };
  if (body.end != null && String(body.end).trim() !== "") {
    json.end = body.end;
  }
  const created = await apiFetch<ReservationDto>("/api/reservations", {
    method: "POST",
    json,
  });
  return mapDtoToReservation(created);
}

export async function updateReservationApi(
  id: string,
  patch: Partial<Reservation>
): Promise<Reservation> {
  const json: Record<string, unknown> = {};
  if (patch.clientName !== undefined) json.clientName = patch.clientName;
  if (patch.phone !== undefined) json.phone = patch.phone;
  if (patch.pickupLocation !== undefined) json.pickupLocation = patch.pickupLocation;
  if (patch.dropoffLocation !== undefined)
    json.dropoffLocation = patch.dropoffLocation;
  if (patch.flightNumber !== undefined) json.flightNumber = patch.flightNumber;
  if (patch.date !== undefined) json.date = patch.date;
  if (patch.end !== undefined) json.end = patch.end;
  if (patch.status !== undefined) json.status = patch.status;
  if (patch.price !== undefined) json.price = patch.price;
  if (patch.passengers !== undefined) json.passengers = patch.passengers;
  if (patch.childrenCount !== undefined) json.childrenCount = patch.childrenCount;
  if (patch.baggage !== undefined) json.baggage = patch.baggage;
  if (patch.driverName !== undefined) json.driverName = patch.driverName;
  if (patch.driver !== undefined) {
    json.driverId = patch.driver ? Number(patch.driver.id) : null;
  }
  if (patch.organization !== undefined) {
    json.organizationId = patch.organization
      ? Number(patch.organization.id)
      : null;
  }

  const updated = await apiFetch<ReservationDto>(`/api/reservations/${id}`, {
    method: "PUT",
    json,
  });
  return mapDtoToReservation(updated);
}

export async function deleteReservationApi(id: string): Promise<void> {
  await apiFetch<null>(`/api/reservations/${id}`, { method: "DELETE" });
}
