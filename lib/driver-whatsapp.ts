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

/** Digits only for wa.me (no +). */
export function phoneDigitsForWhatsApp(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 8) {
    return null;
  }
  return digits;
}

export function whatsAppLinkForPhone(
  phone: string,
  message: string
): string | null {
  const d = phoneDigitsForWhatsApp(phone);
  if (!d) {
    return null;
  }
  const text = encodeURIComponent(message);
  return `https://wa.me/${d}?text=${text}`;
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
  if (lang === "en") {
    return (
      `Hello ${reservation.driverName},\n\n` +
      `Reminder — reservation for ${reservation.clientName} on ${when}.\n` +
      `${reservation.pickupLocation} → ${reservation.dropoffLocation}\n` +
      `Tel. client: ${reservation.phone}`
    );
  }
  if (lang === "ar") {
    return (
      `السلام عليكم ${reservation.driverName},\n\n` +
      `تذكير بحجز العميل ${reservation.clientName} يوم ${when}.\n` +
      `${reservation.pickupLocation} → ${reservation.dropoffLocation}\n` +
      `هاتف العميل: ${reservation.phone}`
    );
  }
  return (
    `Bonjour ${reservation.driverName},\n\n` +
    `Rappel — réservation pour ${reservation.clientName} le ${when}.\n` +
    `${reservation.pickupLocation} → ${reservation.dropoffLocation}\n` +
    `Tél. client : ${reservation.phone}`
  );
}
