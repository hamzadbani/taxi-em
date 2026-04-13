"use client";

import { useEffect, useRef, useState } from "react";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import type {
  DatesSetArg,
  EventChangeArg,
  EventClickArg,
  EventDropArg,
} from "@fullcalendar/core";
import { useDashboard } from "@/components/providers/dashboard-provider";
import { useDashboardLanguage } from "@/components/providers/dashboard-language-provider";
import { reservationsToEvents } from "@/lib/calendar-map";
import { calendarConfigForDashboardLang, formatCalendarRangeLabel } from "@/lib/calendar-i18n";
import { ReservationDetailModal } from "@/components/modals/reservation-detail-modal";
import { resolveDashboardErrorMessage } from "@/lib/dashboard-error-message";
import { useDashboardT } from "@/lib/use-dashboard-translation";

export function ReservationCalendar() {
  const calRef = useRef<InstanceType<typeof FullCalendar>>(null);
  const { language } = useDashboardLanguage();
  const { t } = useDashboardT();
  const {
    reservations,
    reservationsLoaded,
    reservationsError,
    statusFilter,
    setRangeLabel,
    updateReservation,
    registerCalendarApi,
    pendingGoto,
    clearPendingGoto,
  } = useDashboard();

  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    return () => registerCalendarApi(null);
  }, [registerCalendarApi]);

  useEffect(() => {
    if (!pendingGoto) return;
    const api = calRef.current?.getApi();
    if (!api) return;
    api.gotoDate(pendingGoto);
    clearPendingGoto();
  }, [pendingGoto, clearPendingGoto]);

  const events = reservationsToEvents(reservations, statusFilter);
  const { fcLocale, intlLocale, rtl } = calendarConfigForDashboardLang(language);

  const handleDatesSet = (arg: DatesSetArg) => {
    registerCalendarApi(arg.view.calendar);
    setRangeLabel(formatCalendarRangeLabel(arg.start, arg.end, intlLocale));
  };

  useEffect(() => {
    const api = calRef.current?.getApi();
    if (!api) return;
    const { activeStart, activeEnd } = api.view;
    const { intlLocale: il } = calendarConfigForDashboardLang(language);
    setRangeLabel(formatCalendarRangeLabel(activeStart, activeEnd, il));
  }, [language, setRangeLabel]);

  const persistTimes = (id: string, start: Date | null, end: Date | null) => {
    if (!start || !end) return;
    void updateReservation(id, {
      date: start.toISOString(),
      end: end.toISOString(),
    });
  };

  return (
    <>
      {reservationsError ? (
        <div
          className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
          role="alert"
        >
          {resolveDashboardErrorMessage(reservationsError, t)}
        </div>
      ) : null}
      {!reservationsLoaded ? (
        <div className="mb-3 text-sm text-slate-500">{t("calendar.loading")}</div>
      ) : null}

      <div className="fc-theme-standard overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="min-h-[560px] p-2 sm:min-h-[640px] sm:p-3 lg:min-h-[720px]">
          <FullCalendar
            key={language}
            ref={calRef}
            plugins={[timeGridPlugin, interactionPlugin]}
            locale={fcLocale}
            direction={rtl ? "rtl" : "ltr"}
            initialView="timeGridWeek"
            headerToolbar={{
              left: "prev,next today",
              center: "title",
              right: "timeGridWeek,timeGridDay",
            }}
            initialDate="2026-04-09"
            slotMinTime="05:00:00"
            slotMaxTime="22:00:00"
            allDaySlot={false}
            editable
            eventDurationEditable
            dayMaxEvents
            nowIndicator
            height="100%"
            events={events}
            datesSet={handleDatesSet}
            eventClick={(info: EventClickArg) => {
              setSelectedId(info.event.id);
            }}
            eventDrop={(info: EventDropArg) => {
              persistTimes(info.event.id, info.event.start, info.event.end);
            }}
            eventResize={(info: EventChangeArg) => {
              persistTimes(info.event.id, info.event.start, info.event.end);
            }}
          />
        </div>
      </div>

      <ReservationDetailModal
        open={selectedId !== null}
        reservationId={selectedId}
        onClose={() => setSelectedId(null)}
      />
    </>
  );
}
