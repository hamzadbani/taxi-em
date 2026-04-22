import type { Driver, Reservation } from "@/lib/types";

function normalizeName(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

const UNASSIGNED = new Set([
  "non assigné",
  "non assigne",
  "unassigned",
  "غير معين",
  "غير معيّن",
  "—",
  "-",
]);

/** Match roster driver by reservation `driverName` (exact normalized name). */
export function findDriverForReservation(
  reservation: Reservation,
  drivers: Driver[]
): Driver | null {
  if (reservation.driver) {
    return drivers.find((d) => d.id === reservation.driver!.id) ?? null;
  }
  const n = normalizeName(reservation.driverName);
  if (!n || UNASSIGNED.has(n)) {
    return null;
  }
  for (const d of drivers) {
    if (normalizeName(d.name) === n) {
      return d;
    }
  }
  return null;
}

/**
 * Digits only for `wa.me` (no +).
 * Moroccan mobiles in national form (`06` / `07` …) → `212` + 9 digits (e.g. `06 27…` → `212627…`).
 * Already international (`212…`, `33…`) is kept; French numbers must include country code `33` so they are not treated as MA.
 */
export function phoneDigitsForWhatsApp(phone: string): string | null {
  let digits = phone.replace(/\D/g, "");
  if (digits.length < 8) {
    return null;
  }

  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }

  // France (+33 stored without +): do not apply Morocco 06/07 rule
  if (digits.startsWith("33") && digits.length >= 10) {
    return digits;
  }

  // Morocco: already E.164-style 212 + 9-digit mobile (12 digits typical)
  if (digits.startsWith("212") && digits.length >= 11 && digits.length <= 12) {
    return digits;
  }

  // Morocco national: 06xxxxxxxx / 07xxxxxxxx
  if (digits.length === 10 && /^0[67]\d{8}$/.test(digits)) {
    return `212${digits.slice(1)}`;
  }

  // Morocco national without leading 0: 6xxxxxxxx / 7xxxxxxxx
  if (digits.length === 9 && /^[67]\d{8}$/.test(digits)) {
    return `212${digits}`;
  }

  return digits;
}

/**
 * Opens WhatsApp (web / app) for a number in international digits, same pattern as
 * `https://api.whatsapp.com/send/?phone=…&text=…&type=phone_number&app_absent=0`
 */
export function whatsAppLinkForPhone(
  phone: string,
  message: string
): string | null {
  const d = phoneDigitsForWhatsApp(phone);
  if (!d) {
    return null;
  }
  const params = new URLSearchParams();
  params.set("phone", d);
  params.set("text", message);
  params.set("type", "phone_number");
  params.set("app_absent", "0");
  return `https://api.whatsapp.com/send/?${params.toString()}`;
}

function extrasForDriverMessage(r: Reservation, lang: "fr" | "en" | "ar"): string {
  const lines: string[] = [];
  const ch = r.childrenCount > 0 ? String(r.childrenCount) : null;
  const bag = r.baggage.trim() !== "" ? r.baggage.trim() : null;
  if (lang === "en") {
    if (ch) lines.push(`Children: ${ch}`);
    if (bag) lines.push(`Luggage / bags: ${bag}`);
  } else if (lang === "ar") {
    if (ch) lines.push(`عدد الأطفال: ${ch}`);
    if (bag) lines.push(`الأمتعة: ${bag}`);
  } else {
    if (ch) lines.push(`Enfants : ${ch}`);
    if (bag) lines.push(`Bagages : ${bag}`);
  }
  return lines.length ? `${lines.join("\n")}\n` : "";
}

function flightLineForDriverWhatsApp(
  flightNumber: string,
  lang: "fr" | "en" | "ar"
): string {
  const f = flightNumber.trim();
  if (f !== "") {
    if (lang === "en") {
      return `Flight no.: ${f}\n`;
    }
    if (lang === "ar") {
      return `رقم الرحلة: ${f}\n`;
    }
    return `N° de vol : ${f}\n`;
  }
  if (lang === "en") {
    return `(Flight no. if needed: confirm with client)\n`;
  }
  if (lang === "ar") {
    return `(رقم الرحلة إن لزم: يُؤكَّد مع العميل)\n`;
  }
  return `(N° vol si besoin : à confirmer avec le client)\n`;
}

export function reservationWhatsAppPrefill(
  reservation: Reservation,
  lang: "fr" | "en" | "ar"
): string {
  const start = new Date(reservation.date);
  const when = start.toLocaleString(
    lang === "fr" ? "fr-FR" : lang === "ar" ? "ar-MA" : "en-GB",
    { dateStyle: "medium", timeStyle: "short" }
  );
  const extras = extrasForDriverMessage(reservation, lang);
  const flightLine = flightLineForDriverWhatsApp(reservation.flightNumber, lang);
  if (lang === "en") {
    return (
      `Hello ${reservation.driverName},\n\n` +
      `EM Taxi — please take this transfer / ride:\n` +
      `Client: ${reservation.clientName}\n` +
      `Date / time: ${when}\n` +
      `${reservation.pickupLocation} → ${reservation.dropoffLocation}\n` +
      flightLine +
      `Client phone: ${reservation.phone}\n` +
      (extras ? extras : "") +
      `\nThank you!`
    );
  }
  if (lang === "ar") {
    return (
      `السلام عليكم ${reservation.driverName},\n\n` +
      `EM Taxi — نرجو تولّي هذه الرحلة / النقل:\n` +
      `العميل: ${reservation.clientName}\n` +
      `التاريخ / الوقت: ${when}\n` +
      `${reservation.pickupLocation} → ${reservation.dropoffLocation}\n` +
      flightLine +
      `هاتف العميل: ${reservation.phone}\n` +
      (extras ? extras : "") +
      `\nشكراً لك!`
    );
  }
  return (
    `Bonjour ${reservation.driverName},\n\n` +
    `EM Taxi — merci de prendre en charge ce transfert / cette course :\n` +
    `Client : ${reservation.clientName}\n` +
    `Date / heure : ${when}\n` +
    `${reservation.pickupLocation} → ${reservation.dropoffLocation}\n` +
    flightLine +
    `Tél. client : ${reservation.phone}\n` +
    (extras ? extras : "") +
    `\nMerci !`
  );
}
