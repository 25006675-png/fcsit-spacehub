import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Plus, ShieldAlert } from 'lucide-react';
import { apiFetch } from '../api';
import type { BlackoutDate, Booking, Venue } from '../types';

interface Props {
  venues: Venue[];
  initialVenueId?: number | null;
  onSelectSlot: (venue: Venue, date: string, startTime: string, endTime: string) => void;
}

const HOURS = Array.from({ length: 14 }, (_, i) => i + 8); // 08:00 to 21:00 (ends 22:00)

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
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      return {
        dateStr: toDateStr(d),
        dayName: d.toLocaleDateString('en-MY', { weekday: 'short' }),
        dayNum: d.getDate(),
        monthShort: d.toLocaleDateString('en-MY', { month: 'short' }),
        isToday: toDateStr(d) === toDateStr(new Date()),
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

  function getCellState(dateStr: string, hour: number) {
    const slotStart = `${String(hour).padStart(2, '0')}:00`;
    const slotEnd = `${String(hour + 1).padStart(2, '0')}:00`;
    const slotStartDt = `${dateStr}T${slotStart}`;
    const slotEndDt = `${dateStr}T${slotEnd}`;

    const blackout = blackouts.find(
      (b) => b.start_datetime < slotEndDt && b.end_datetime > slotStartDt
    );
    if (blackout) {
      return { type: 'blackout' as const, label: blackout.reason, detail: blackout };
    }

    const booking = bookings.find(
      (b) => b.booking_date === dateStr && b.start_time < slotEnd && b.end_time > slotStart
    );
    if (booking) {
      return {
        type: booking.booking_status === 'Approved' ? ('approved' as const) : ('pending' as const),
        label: booking.event_title || (booking.booking_type === 'discussion_cube' ? 'Cube Reserved' : booking.booking_ref),
        detail: booking,
      };
    }

    return { type: 'vacant' as const, label: 'Vacant', detail: null };
  }

  function shiftWeek(deltaDays: number) {
    const next = new Date(weekStart);
    next.setDate(weekStart.getDate() + deltaDays);
    setWeekStart(next);
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Live Venue Availability Calendar</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Real-time weekly schedule grid (08:00 – 22:00). Click any green vacant slot to start a booking.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedVenue?.venue_id || ''}
              onChange={(e) => setSelectedVenueId(Number(e.target.value))}
              className="px-3 py-2 text-sm font-medium border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-[#0f2d5e]"
            >
              {venues.map((v) => (
                <option key={v.venue_id} value={v.venue_id}>
                  {v.venue_name} ({v.block} · {v.seating_capacity} seats)
                </option>
              ))}
            </select>

            <div className="inline-flex items-center border border-slate-300 rounded-lg overflow-hidden bg-white">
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
                className="px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 border-x border-slate-200 cursor-pointer"
              >
                This Week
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

        {/* Legend & Venue Rule Bar */}
        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
              <span className="w-3.5 h-3.5 rounded bg-emerald-100 border border-emerald-400" />
              Vacant (Click to Book)
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
              <span className="w-3.5 h-3.5 rounded bg-amber-100 border border-amber-400" />
              Pending PIC Review
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
              <span className="w-3.5 h-3.5 rounded bg-rose-100 border border-rose-400" />
              Occupied / Approved
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
              <span className="w-3.5 h-3.5 rounded bg-slate-200 border border-slate-400" />
              Blackout / Maintenance
            </span>
          </div>

          {selectedVenue && (
            <div className="text-slate-600 font-medium flex items-center gap-2">
              <CalendarIcon className="w-3.5 h-3.5 text-[#0f2d5e]" />
              <span>
                {selectedVenue.venue_type === 'Discussion Cube'
                  ? 'Instant Discussion Cube booking (0-day lead time, max 4 hrs)'
                  : `Event venue requires ${selectedVenue.lead_time_rule}-day lead time & Proposal PDF`}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Weekly Schedule Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto calendar-grid-scroll">
          <table className="w-full min-w-[780px] border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="w-20 py-3 px-3 text-left font-semibold text-slate-500 border-r border-slate-200">
                  Time
                </th>
                {weekDays.map((d) => (
                  <th
                    key={d.dateStr}
                    className={`py-3 px-2 text-center border-r last:border-r-0 border-slate-200 ${
                      d.isToday ? 'bg-[#0f2d5e]/5' : ''
                    }`}
                  >
                    <div className="font-semibold text-slate-500 uppercase">{d.dayName}</div>
                    <div
                      className={`text-sm font-bold mt-0.5 ${
                        d.isToday ? 'text-[#0f2d5e]' : 'text-slate-900'
                      }`}
                    >
                      {d.dayNum} {d.monthShort}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {HOURS.map((hour) => {
                const startStr = `${String(hour).padStart(2, '0')}:00`;
                const endStr = `${String(hour + 1).padStart(2, '0')}:00`;
                const defaultEnd = `${String(Math.min(hour + 2, 22)).padStart(2, '0')}:00`;
                return (
                  <tr key={hour} className="border-b last:border-b-0 border-slate-100">
                    <td className="py-2 px-3 font-mono text-[11px] font-medium text-slate-500 bg-slate-50/60 border-r border-slate-200 whitespace-nowrap">
                      {startStr} – {endStr}
                    </td>
                    {weekDays.map((d) => {
                      const state = getCellState(d.dateStr, hour);
                      if (state.type === 'vacant') {
                        return (
                          <td key={d.dateStr} className="p-1 border-r last:border-r-0 border-slate-100">
                            <button
                              type="button"
                              disabled={!selectedVenue || selectedVenue.status !== 'available' || loading}
                              onClick={() =>
                                selectedVenue && onSelectSlot(selectedVenue, d.dateStr, startStr, defaultEnd)
                              }
                              className="w-full h-9 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 text-emerald-800 font-medium transition-colors flex items-center justify-center gap-1 group cursor-pointer disabled:opacity-50"
                              title={`Book ${selectedVenue?.venue_name} on ${d.dateStr} at ${startStr}`}
                            >
                              <Plus className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                              <span>Vacant</span>
                            </button>
                          </td>
                        );
                      }
                      if (state.type === 'pending') {
                        return (
                          <td key={d.dateStr} className="p-1 border-r last:border-r-0 border-slate-100">
                            <div
                              className="w-full h-9 px-2 rounded-md bg-amber-100 border border-amber-300 text-amber-900 font-semibold flex items-center truncate"
                              title={`Pending: ${state.label} (${state.detail.start_time}–${state.detail.end_time})`}
                            >
                              <span className="truncate">{state.label}</span>
                            </div>
                          </td>
                        );
                      }
                      if (state.type === 'approved') {
                        return (
                          <td key={d.dateStr} className="p-1 border-r last:border-r-0 border-slate-100">
                            <div
                              className="w-full h-9 px-2 rounded-md bg-rose-100 border border-rose-300 text-rose-900 font-semibold flex items-center truncate"
                              title={`Occupied: ${state.label} (${state.detail.start_time}–${state.detail.end_time})`}
                            >
                              <span className="truncate">{state.label}</span>
                            </div>
                          </td>
                        );
                      }
                      return (
                        <td key={d.dateStr} className="p-1 border-r last:border-r-0 border-slate-100">
                          <div
                            className="w-full h-9 px-2 rounded-md bg-slate-200 border border-slate-300 text-slate-700 font-medium flex items-center gap-1 truncate"
                            title={`Blackout: ${state.label}`}
                          >
                            <ShieldAlert className="w-3 h-3 shrink-0" />
                            <span className="truncate">{state.label}</span>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
