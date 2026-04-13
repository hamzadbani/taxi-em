import type { LocaleInput } from "@fullcalendar/core";
import arMa from "@fullcalendar/core/locales/ar-ma";
import enGb from "@fullcalendar/core/locales/en-gb";
import fr from "@fullcalendar/core/locales/fr";
import type { DashboardLanguage } from "@/lib/types";

const CALENDAR_LOCALE_BY_DASHBOARD_LANG: Record<
  DashboardLanguage,
  {
    fcLocale: LocaleInput;
    intlLocale: string;
    rtl: boolean;
  }
> = {
  fr: { fcLocale: fr, intlLocale: "fr-FR", rtl: false },
  en: { fcLocale: enGb, intlLocale: "en-GB", rtl: false },
  ar: { fcLocale: arMa, intlLocale: "ar-MA", rtl: true },
};

/** FullCalendar + Intl config from global dashboard language (fr / en / ar). */
export function calendarConfigForDashboardLang(lang: DashboardLanguage) {
  return CALENDAR_LOCALE_BY_DASHBOARD_LANG[lang];
}

export function formatCalendarRangeLabel(
  start: Date,
  endExclusive: Date,
  intlLocale: string
): string {
  const fmt = new Intl.DateTimeFormat(intlLocale, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return `${fmt.format(start)} → ${fmt.format(new Date(endExclusive.getTime() - 1))}`;
}
