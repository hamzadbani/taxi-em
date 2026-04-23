import { apiFetch } from "@/lib/api-client";
import type { Organization, OrganizationUpsertPayload } from "@/lib/types";

type OrganizationDto = {
  id: number;
  name: string;
  notes: string;
};

export function mapDtoToOrganization(d: OrganizationDto): Organization {
  return {
    id: String(d.id),
    name: d.name,
    notes: typeof d.notes === "string" ? d.notes : "",
  };
}

export async function fetchOrganizations(): Promise<Organization[]> {
  const res = await apiFetch<{ data: OrganizationDto[] }>("/api/organizations", {
    method: "GET",
  });
  return res.data.map(mapDtoToOrganization);
}

export async function createOrganizationApi(
  body: OrganizationUpsertPayload
): Promise<Organization> {
  const created = await apiFetch<OrganizationDto>("/api/organizations", {
    method: "POST",
    json: {
      name: body.name,
      notes: body.notes,
    },
  });
  return mapDtoToOrganization(created);
}

export async function updateOrganizationApi(
  id: string,
  patch: Partial<OrganizationUpsertPayload>
): Promise<Organization> {
  const json: Record<string, unknown> = {};
  if (patch.name !== undefined) json.name = patch.name;
  if (patch.notes !== undefined) json.notes = patch.notes;
  const updated = await apiFetch<OrganizationDto>(`/api/organizations/${id}`, {
    method: "PUT",
    json,
  });
  return mapDtoToOrganization(updated);
}

export async function deleteOrganizationApi(id: string): Promise<void> {
  await apiFetch<null>(`/api/organizations/${id}`, { method: "DELETE" });
}

export type OrganizationStats = {
  startDate: string;
  endDate: string;
  scope: "internal" | "partner";
  organizationId: number | null;
  organizationName: string | null;
  reservationCount: number;
  totalPrice: number;
};

export async function fetchOrganizationStats(params: {
  startDate: string;
  endDate: string;
  /** Omit or `"internal"` for own reservations (no partner org). */
  organizationId?: string | null;
}): Promise<OrganizationStats> {
  const q = new URLSearchParams();
  q.set("startDate", params.startDate);
  q.set("endDate", params.endDate);
  const oid = params.organizationId?.trim();
  if (oid && oid !== "" && oid !== "internal") {
    q.set("organizationId", oid);
  }
  const res = await apiFetch<{ data: OrganizationStats }>(
    `/api/organization-stats?${q.toString()}`,
    { method: "GET" }
  );
  return res.data;
}

export type PartnerOrganizationStatRow = {
  organizationId: number;
  organizationName: string;
  reservationCount: number;
  totalPrice: number;
};

export type PartnerStatsDashboard = {
  startDate: string;
  endDate: string;
  rows: PartnerOrganizationStatRow[];
  totals: {
    reservationCount: number;
    totalPrice: number;
  };
};

/** Per-partner totals for a date range (non-cancelled). Optional `organizationId` limits to one company. */
export async function fetchPartnerStatsDashboard(params: {
  startDate: string;
  endDate: string;
  organizationId?: string | null;
}): Promise<PartnerStatsDashboard> {
  const q = new URLSearchParams();
  q.set("startDate", params.startDate);
  q.set("endDate", params.endDate);
  const oid = params.organizationId?.trim();
  if (oid && oid !== "") {
    q.set("organizationId", oid);
  }
  const res = await apiFetch<{ data: PartnerStatsDashboard }>(
    `/api/organization-stats-partners?${q.toString()}`,
    { method: "GET" }
  );
  return res.data;
}
