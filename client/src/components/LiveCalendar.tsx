import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, ShieldAlert, Clock } from 'lucide-react';
import { apiFetch } from '../api';
import type { BlackoutDate, Booking, Venue } from '../types';

interface Props {
  venues: Venue[];
  initialVenueId?: number | null;
  onSelectSlot: (venue: Venue, date: string, startTime: string, endTime: string) => void;
}

const START_HOUR = 8;
const END_HOUR = 22;
const HOURS = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => i + START_HOUR);
const ROW_HEIGHT = 60; // px per hour

function toDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getMonday(base: Date): Date {
  const d = new Date(base);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function timeToHourFloat(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h + (m || 0) / 60;
}

export default function LiveCalendar({ venues, initialVenueId, onSelectSlot }: Props) {
  const [selectedVenueId, setSelectedVenueId] = useState<number>(initialVenueId || venues[0]?.venue_id || 1);
  const [weekStart, setWeekStart] = useState<Date>(() => getMonday(new Date()));
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [blackouts, setBlackouts] = useState<BlackoutDate[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialVenueId) setSelectedVenueId(initialVenueId);
  }, [initialVenueId]);

  const selectedVenue = useMemo(
    () => venues.find((v) => v.venue_id === selectedVenueId) || venues[0],
    [venues, selectedVenueId]
  );

  const weekDays = useMemo(() => {
    const todayStr = toDateStr(new Date());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      return {
        dateStr: toDateStr(d),
        dayName: d.toLocaleDateString('en-MY', { weekday: 'short' }),
        dayNum: d.getDate(),
        monthShort: d.toLocaleDateString('en-MY', { month: 'short' }),
        isToday: toDateStr(d) === todayStr,
      };
    });
  }, [weekStart]);

  useEffect(() => {
    if (!selectedVenue) return;
    setLoading(true);
    const startStr = weekDays[0].dateStr;
    const endStr = weekDays[6].dateStr;
    apiFetch<{ bookings: Booking[]; blackouts: BlackoutDate[] }>(
      `/api/calendar?start_date=${startStr}&end_date=${endStr}&venue_id=${selectedVenue.venue_id}`
    )
      .then((res) => {
        setBookings(res.bookings);
        setBlackouts(res.blackouts);
      })
      .finally(() => setLoading(false));
  }, [selectedVenue, weekDays]);

  function shiftWeek(deltaDays: number) {
    const next = new Date(weekStart);
    next.setDate(weekStart.getDate() + deltaDays);
    setWeekStart(next);
  }

  // Current time indicator position (in px)
  const now = new Date();
  const nowHour = now.getHours() + now.getMinutes() / 60;
  const showNowLine = nowHour >= START_HOUR && nowHour <= END_HOUR;
  const nowTopPx = (nowHour - START_HOUR) * ROW_HEIGHT;

  const weekLabel = `${weekDays[0].dayNum} ${weekDays[0].monthShort} – ${weekDays[6].dayNum} ${weekDays[6].monthShort}`;

  return (
    <div className="space-y-5">
      {/* Level 1: Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <h1 className="text-2xl font-bold text-slate-950 tracking-tight">Live Calendar</h1>
          <span className="text-sm font-medium text-slate-500 tabular-nums">{weekLabel}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedVenue?.venue_id || ''}
            onChange={(e) => setSelectedVenueId(Number(e.target.value))}
            className="px-3.5 py-2 text-sm font-medium border border-slate-300 rounded-lg bg-white text-slate-900 shadow-xs focus:outline-none focus:border-[#1746a2]"
          >
            {venues.map((v) => (
              <option key={v.venue_id} value={v.venue_id}>
                {v.venue_name} — {v.block} ({v.seating_capacity} seats)
              </option>
            ))}
          </select>

          <div className="inline-flex items-center border border-slate-300 rounded-lg overflow-hidden bg-white shadow-xs">
            <button
              type="button"
              onClick={() => shiftWeek(-7)}
              className="p-2 hover:bg-slate-100 text-slate-700 cursor-pointer"
              title="Previous Week"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setWeekStart(getMonday(new Date()))}
              className="px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 border-x border-slate-200 cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => shiftWeek(7)}
              className="p-2 hover:bg-slate-100 text-slate-700 cursor-pointer"
              title="Next Week"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Level 2: Elevated Calendar Surface with Recessed Time Grid + Floating Multi-Hour Blocks */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-[0_6px_24px_-8px_rgba(15,23,42,0.10)] overflow-hidden">
        {/* Legend Bar */}
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3 text-[13px]">
          <div className="flex flex-wrap items-center gap-5">
            <span className="inline-flex items-center gap-2 font-medium text-emerald-900">
              <span className="w-3.5 h-3.5 rounded bg-emerald-100 border border-emerald-400 shadow-2xs" />
              Vacant
            </span>
            <span className="inline-flex items-center gap-2 font-medium text-amber-900">
              <span className="w-3.5 h-3.5 rounded bg-amber-100 border border-amber-400 shadow-2xs" />
              Pending Review
            </span>
            <span className="inline-flex items-center gap-2 font-medium text-rose-900">
              <span className="w-3.5 h-3.5 rounded bg-rose-100 border border-rose-400 shadow-2xs" />
              Confirmed
            </span>
            <span className="inline-flex items-center gap-2 font-medium text-slate-700">
              <span className="w-3.5 h-3.5 rounded bg-slate-200 border border-slate-400 shadow-2xs" />
              Blackout
            </span>
          </div>
          {loading && <span className="text-xs text-slate-500">Syncing...</span>}
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[860px]">
            {/* Sticky Day Header with Subtle Elevation Shadow */}
            <div className="grid grid-cols-[78px_repeat(7,minmax(0,1fr))] bg-white border-b border-slate-200 shadow-[0_2px_6px_-2px_rgba(15,23,42,0.06)] relative z-10">
              <div className="py-3.5 px-3 text-slate-500 border-r border-slate-200/80 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
              {weekDays.map((d) => (
                <div
                  key={d.dateStr}
                  className={`py-3 px-2 text-center border-r last:border-r-0 border-slate-200/70 ${
                    d.isToday ? 'bg-[#1746a2]/[0.04]' : ''
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    {d.dayName}
                  </div>
                  <div className="mt-1 flex items-center justify-center">
                    <span
                      className={`text-[15px] font-bold tabular-nums px-2.5 py-0.5 rounded-full ${
                        d.isToday ? 'bg-[#1746a2] text-white shadow-xs' : 'text-slate-900'
                      }`}
                    >
                      {d.dayNum}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Recessed Time Grid + Floating Continuous Event Layers */}
            <div
              className="grid grid-cols-[78px_repeat(7,minmax(0,1fr))] bg-[#fafbfc]"
              style={{ height: `${HOURS.length * ROW_HEIGHT}px` }}
            >
              {/* Left Time Axis (12px Medium high-contrast slate) */}
              <div className="border-r border-slate-200/80 bg-white relative">
                {HOURS.map((hour) => (
                  <div
                    key={hour}
                    style={{ height: `${ROW_HEIGHT}px` }}
                    className="pr-3 pt-1.5 text-right font-mono text-xs font-medium text-slate-600 tabular-nums border-b border-slate-200/50 last:border-b-0"
                  >
                    {`${String(hour).padStart(2, '0')}:00`}
                  </div>
                ))}
              </div>

              {/* 7 Day Columns */}
              {weekDays.map((d) => {
                const dayBookings = bookings.filter((b) => b.booking_date === d.dateStr);
                const dayStartDt = `${d.dateStr}T08:00`;
                const dayEndDt = `${d.dateStr}T22:00`;
                const dayBlackouts = blackouts.filter(
                  (bo) => bo.start_datetime < dayEndDt && bo.end_datetime > dayStartDt
                );

                return (
                  <div
                    key={d.dateStr}
                    className={`relative border-r last:border-r-0 border-slate-200/70 ${
                      d.isToday ? 'bg-[#1746a2]/[0.02]' : ''
                    }`}
                  >
                    {/* Level 1: Interactive Empty Hour Wells */}
                    {HOURS.map((hour) => {
                      const startStr = `${String(hour).padStart(2, '0')}:00`;
                      const defaultEnd = `${String(Math.min(hour + 2, 22)).padStart(2, '0')}:00`;
                      return (
                        <button
                          key={hour}
                          type="button"
                          disabled={!selectedVenue || selectedVenue.status !== 'available'}
                          onClick={() =>
                            selectedVenue && onSelectSlot(selectedVenue, d.dateStr, startStr, defaultEnd)
                          }
                          style={{ height: `${ROW_HEIGHT}px` }}
                          className="group w-full bg-emerald-50/45 border-b border-emerald-200/50 last:border-b-0 hover:bg-emerald-100/70 transition-colors flex items-center justify-center cursor-pointer disabled:bg-slate-100/60 disabled:cursor-not-allowed"
                          title={`Vacant — Book ${selectedVenue?.venue_name} on ${d.dateStr} at ${startStr}`}
                        >
                          <span className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-emerald-300 shadow-2xs text-[11px] font-semibold text-emerald-800">
                            <Plus className="w-3 h-3" /> Book
                          </span>
                        </button>
                      );
                    })}

                    {/* Live Current Time Line on Today */}
                    {d.isToday && showNowLine && (
                      <div
                        style={{ top: `${nowTopPx}px` }}
                        className="absolute inset-x-0 z-20 pointer-events-none flex items-center"
                      >
                        <span className="w-2 h-2 rounded-full bg-[#1746a2] -ml-1 shadow-xs" />
                        <div className="flex-1 h-[2px] bg-[#1746a2]" />
                      </div>
                    )}

                    {/* Level 2: Continuous Floating Blackout Cards */}
                    {dayBlackouts.map((bo) => {
                      const effStart = bo.start_datetime > dayStartDt ? bo.start_datetime.slice(11, 16) : '08:00';
                      const effEnd = bo.end_datetime < dayEndDt ? bo.end_datetime.slice(11, 16) : '22:00';
                      const top = Math.max(0, (timeToHourFloat(effStart) - START_HOUR) * ROW_HEIGHT) + 3;
                      const height = Math.max(32, (timeToHourFloat(effEnd) - timeToHourFloat(effStart)) * ROW_HEIGHT - 6);
                      return (
                        <div
                          key={`bo-${bo.blackout_id}`}
                          style={{ top: `${top}px`, height: `${height}px` }}
                          title={`Blackout: ${bo.reason} (${effStart}–${effEnd})`}
                          className="absolute inset-x-1.5 z-10 rounded-lg bg-slate-200/95 border border-slate-300 shadow-xs px-2.5 py-2 overflow-hidden flex flex-col justify-start"
                        >
                          <div className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-800 truncate">
                            <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-slate-600" />
                            <span className="truncate">{bo.reason}</span>
                          </div>
                          {height >= 50 && (
                            <span className="text-xs font-mono font-medium text-slate-600 mt-1 tabular-nums">
                              {effStart}–{effEnd}
                            </span>
                          )}
                        </div>
                      );
                    })}

                    {/* Level 2: Continuous Floating Booking Cards with Depth */}
                    {dayBookings.map((b) => {
                      const startF = Math.max(START_HOUR, timeToHourFloat(b.start_time));
                      const endF = Math.min(END_HOUR, timeToHourFloat(b.end_time));
                      const top = (startF - START_HOUR) * ROW_HEIGHT + 3;
                      const height = Math.max(40, (endF - startF) * ROW_HEIGHT - 6);
                      const isApproved = b.booking_status === 'Approved';
                      const title =
                        b.event_title || (b.booking_type === 'discussion_cube' ? 'Cube Reserved' : b.booking_ref);

                      return (
                        <div
                          key={b.booking_id}
                          style={{ top: `${top}px`, height: `${height}px` }}
                          title={`${title} (${b.start_time}–${b.end_time}) — ${b.booking_status}`}
                          className={`absolute inset-x-1.5 z-10 rounded-lg border px-2.5 py-2 overflow-hidden transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md cursor-default ${
                            isApproved
                              ? 'bg-rose-50/95 border-rose-300 text-rose-950 shadow-[0_2px_6px_-1px_rgba(225,29,72,0.16)]'
                              : 'bg-amber-50/95 border-amber-300 text-amber-950 shadow-[0_2px_6px_-1px_rgba(217,119,6,0.16)]'
                          }`}
                        >
                          <div className="text-[13px] font-semibold leading-snug line-clamp-2">{title}</div>
                          {height >= 50 && (
                            <div className="mt-1 flex items-center justify-between gap-1 text-xs font-mono font-medium tabular-nums opacity-85">
                              <span>
                                {b.start_time}–{b.end_time}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
