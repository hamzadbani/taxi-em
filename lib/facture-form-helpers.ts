/** Trip line for invoice PDF (pickup / dropoff, same idea as reservations). */
export function formatFactureTripLine(
  pickupLocation: string,
  dropoffLocation: string
): string | null {
  const a = pickupLocation.trim();
  const b = dropoffLocation.trim();
  if (a && b) return `${a} → ${b}`;
  if (a || b) return [a, b].filter(Boolean).join(" → ");
  return null;
}

/** Split legacy single-line route from prefill storage into pickup / dropoff. */
export function splitLegacyFactureRoute(route: string): {
  pickupLocation: string;
  dropoffLocation: string;
} {
  const r = route.trim();
  if (!r) return { pickupLocation: "", dropoffLocation: "" };
  const parts = r.split(/\s*(?:→|➝|->)\s*/u).map((s) => s.trim());
  if (parts.length >= 2) {
    return {
      pickupLocation: parts[0] ?? "",
      dropoffLocation: parts.slice(1).join(" → "),
    };
  }
  return { pickupLocation: r, dropoffLocation: "" };
}

export function buildFacturePaxSummary(
  passengers: number,
  childrenCount: number,
  baggage: string,
  labels: { passengers: string; children: string; baggagePrefix: string }
): string | null {
  const p = Math.max(1, Math.floor(Number(passengers)) || 1);
  const c = Math.max(0, Math.min(20, Math.floor(Number(childrenCount)) || 0));
  const bag = baggage.trim();
  if (c === 0 && !bag && p === 1) return null;
  const parts: string[] = [];
  parts.push(labels.passengers.replace(/\{\{count\}\}/g, String(p)));
  if (c > 0) parts.push(labels.children.replace(/\{\{count\}\}/g, String(c)));
  if (bag) parts.push(`${labels.baggagePrefix}${bag}`);
  return parts.join(" · ");
}
