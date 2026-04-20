"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
import { filterReservationsByArchive } from "@/lib/reservation-archive";
import { calendarConfigForDashboardLang, formatCalendarRangeLabel } from "@/lib/calendar-i18n";
import { ReservationDetailModal } from "@/components/modals/reservation-detail-modal";
import { resolveDashboardErrorMessage } from "@/lib/dashboard-error-message";
import { useDashboardT } from "@/lib/use-dashboard-translation";
import {
  startOfLocalDay,
  useNarrowReservationCalendar,
} from "@/hooks/use-narrow-reservation-calendar";

export function ReservationCalendar() {
  const calRef = useRef<InstanceType<typeof FullCalendar>>(null);
  const { language } = useDashboardLanguage();
  const { t } = useDashboardT();
  const {
    reservations,
    reservationsLoaded,
    reservationsError,
    statusFilter,
    archiveFilter,
    setRangeLabel,
    updateReservation,
    registerCalendarApi,
    pendingGoto,
    clearPendingGoto,
  } = useDashboard();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const narrow = useNarrowReservationCalendar();
  /** Last rendered FullCalendar view type (narrow: align dates when switching 1d / 3d / 7d). */
  const prevViewTypeRef = useRef<string | null>(null);

  const customButtons = useMemo(
    () => ({
      narrowToday: {
        text: t("calendar.todayThreeDay"),
        click: () => {
          const api = calRef.current?.getApi();
          if (!api) return;
          const type = api.view.type;
          if (type === "timeGridSevenDay") {
            api.gotoDate(startOfLocalDay(-3));
          } else if (type === "timeGridThreeDay") {
            api.gotoDate(startOfLocalDay(-1));
          } else {
            api.gotoDate(startOfLocalDay(0));
          }
        },
      },
    }),
    [t]
  );

  const views = useMemo(
    () => ({
      timeGridThreeDay: {
        type: "timeGrid" as const,
        duration: { days: 3 },
        dateIncrement: { days: 3 },
        buttonText: t("calendar.threeDaysShort"),
      },
      timeGridSevenDay: {
        type: "timeGrid" as const,
        duration: { days: 7 },
        dateIncrement: { days: 7 },
        buttonText: t("calendar.sevenDaysShort"),
      },
    }),
    [t]
  );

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

  const visibleReservations = useMemo(
    () => filterReservationsByArchive(reservations, archiveFilter),
    [reservations, archiveFilter]
  );
  const events = reservationsToEvents(visibleReservations, statusFilter);
  const { fcLocale, intlLocale, rtl } = calendarConfigForDashboardLang(language);

  const handleDatesSet = (arg: DatesSetArg) => {
    const viewType = arg.view.type;
    const prev = prevViewTypeRef.current;
    const today = startOfLocalDay(0);
    const anchor3 = startOfLocalDay(-1);
    const anchor7 = startOfLocalDay(-3);

    if (narrow && arg.view.activeStart) {
      if (viewType === "timeGridDay") {
        if (prev === "timeGridThreeDay" || prev === "timeGridSevenDay") {
          if (!sameLocalCalendarDay(arg.view.activeStart, today)) {
            queueMicrotask(() => {
              calRef.current?.getApi().gotoDate(today);
            });
          }
        }
      } else if (viewType === "timeGridThreeDay") {
        if (prev === "timeGridDay" || prev === "timeGridSevenDay") {
          if (!sameLocalCalendarDay(arg.view.activeStart, anchor3)) {
            queueMicrotask(() => {
              calRef.current?.getApi().gotoDate(anchor3);
            });
          }
        }
      } else if (viewType === "timeGridSevenDay") {
        if (prev === "timeGridDay" || prev === "timeGridThreeDay") {
          if (!sameLocalCalendarDay(arg.view.activeStart, anchor7)) {
            queueMicrotask(() => {
              calRef.current?.getApi().gotoDate(anchor7);
            });
          }
        }
      }
    }

    prevViewTypeRef.current = viewType;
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

      <div className="reservation-calendar-shell fc-theme-standard overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div
          className={
            narrow
              ? "min-h-[380px] p-1.5 sm:min-h-[640px] sm:p-3 lg:min-h-[720px]"
              : "min-h-[560px] p-2 sm:min-h-[640px] sm:p-3 lg:min-h-[720px]"
          }
        >
          <FullCalendar
            key={`${language}-${narrow ? "n" : "w"}`}
            ref={calRef}
            plugins={[timeGridPlugin, interactionPlugin]}
            locale={fcLocale}
            direction={rtl ? "rtl" : "ltr"}
            views={views}
            initialView={narrow ? "timeGridDay" : "timeGridWeek"}
            initialDate={narrow ? startOfLocalDay(0) : undefined}
            headerToolbar={
              narrow
                ? {
                    left: "prev,next narrowToday",
                    center: "title",
                    right: "timeGridDay,timeGridThreeDay,timeGridSevenDay",
                  }
                : {
                    left: "prev,next today",
                    center: "title",
                    right: "timeGridWeek,timeGridDay",
                  }
            }
            customButtons={customButtons}
            buttonText={{
              today: t("calendar.todayThreeDay"),
              week: t("calendar.viewWeek"),
              day: t("calendar.viewDay"),
            }}
            defaultTimedEventDuration="01:30:00"
            slotMinTime="05:00:00"
            slotMaxTime="22:00:00"
            slotLabelContent={() => ""}
            allDaySlot={false}
            displayEventTime
            editable
            eventDurationEditable
            dayMaxEvents
            nowIndicator
            height={narrow ? 520 : 680}
            dayHeaderFormat={
              narrow
                ? { weekday: "short", day: "numeric", omitCommas: true }
                : { weekday: "short", day: "numeric" }
            }
            events={events}
            datesSet={handleDatesSet}
            eventClick={(info: EventClickArg) => {
              info.jsEvent.preventDefault();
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

function sameLocalCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}
