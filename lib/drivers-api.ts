import { apiFetch } from "@/lib/api-client";
import type { Driver, DriverUpsertPayload } from "@/lib/types";

type DriverDto = {
  id: number;
  name: string;
  phone: string;
  vehicle: string;
  rating: number;
  notes: string;
  hasPhoto?: boolean;
};

export function mapDtoToDriver(d: DriverDto): Driver {
  return {
    id: String(d.id),
    name: d.name,
    phone: d.phone,
    vehicle: d.vehicle,
    rating: Number(d.rating),
    notes: d.notes ?? "",
    hasPhoto: Boolean(d.hasPhoto),
  };
}

export async function fetchDrivers(): Promise<Driver[]> {
  const res = await apiFetch<{ data: DriverDto[] }>("/api/drivers", {
    method: "GET",
  });
  return res.data.map(mapDtoToDriver);
}

export async function createDriverApi(body: DriverUpsertPayload): Promise<Driver> {
  const created = await apiFetch<DriverDto>("/api/drivers", {
    method: "POST",
    json: {
      name: body.name,
      phone: body.phone,
      vehicle: body.vehicle,
      rating: body.rating,
      notes: body.notes,
    },
  });
  return mapDtoToDriver(created);
}

export async function updateDriverApi(
  id: string,
  patch: Partial<DriverUpsertPayload>
): Promise<Driver> {
  const json: Record<string, unknown> = {};
  if (patch.name !== undefined) json.name = patch.name;
  if (patch.phone !== undefined) json.phone = patch.phone;
  if (patch.vehicle !== undefined) json.vehicle = patch.vehicle;
  if (patch.rating !== undefined) json.rating = patch.rating;
  if (patch.notes !== undefined) json.notes = patch.notes;
  const updated = await apiFetch<DriverDto>(`/api/drivers/${id}`, {
    method: "PUT",
    json,
  });
  return mapDtoToDriver(updated);
}

export async function deleteDriverApi(id: string): Promise<void> {
  await apiFetch<null>(`/api/drivers/${id}`, { method: "DELETE" });
}

export async function uploadDriverPhotoApi(id: string, file: File): Promise<Driver> {
  const form = new FormData();
  form.append("photo", file);
  const dto = await apiFetch<DriverDto>(`/api/drivers/${id}/photo`, {
    method: "POST",
    body: form,
  });
  return mapDtoToDriver(dto);
}

export async function deleteDriverPhotoApi(id: string): Promise<Driver> {
  const dto = await apiFetch<DriverDto>(`/api/drivers/${id}/photo`, {
    method: "DELETE",
  });
  return mapDtoToDriver(dto);
}
