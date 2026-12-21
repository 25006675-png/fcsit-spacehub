import React, { useState } from 'react';
import { FileText, Calendar, Clock, MapPin, MessageSquare, XCircle, Plus } from 'lucide-react';
import { apiFetch } from '../api';
import type { Booking } from '../types';

interface Props {
  bookings: Booking[];
  onRefresh: () => void;
  onNewBooking: () => void;
}

const STATUS_STYLES: Record<string, string> = {
  Pending: 'bg-amber-50 text-amber-900 border-amber-300',
  Approved: 'bg-emerald-50 text-emerald-900 border-emerald-300',
  Rejected: 'bg-rose-50 text-rose-900 border-rose-300',
  Cancelled: 'bg-slate-100 text-slate-600 border-slate-300',
};

export default function MyBookings({ bookings, onRefresh, onNewBooking }: Props) {
  const [filter, setFilter] = useState('All');
  const [busyId, setBusyId] = useState<number | null>(null);

  const filtered = bookings.filter((b) => filter === 'All' || b.booking_status === filter);

  async function handleCancel(id: number) {
    if (!confirm('Cancel this booking and release the time slot?')) return;
    setBusyId(id);
    try {
      await apiFetch(`/api/bookings/${id}/cancel`, { method: 'PATCH' });
      onRefresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Canvas Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-950 tracking-tight">My Bookings</h1>
          <p className="text-sm text-slate-600 mt-1">
            Track live approval status, read Venue PIC remarks, and manage your submitted proposals.
          </p>
        </div>
        <button
          type="button"
          onClick={onNewBooking}
          className="px-4 py-2 bg-[#0f2d5e] hover:bg-[#0a1f44] text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New Booking
        </button>
      </div>

      {/* Segmented Status Filter */}
      <div className="flex flex-wrap items-center gap-1.5 bg-slate-200/60 p-1 rounded-lg self-start w-fit">
        {['All', 'Pending', 'Approved', 'Rejected', 'Cancelled'].map((tab) => {
          const count = tab === 'All' ? bookings.length : bookings.filter((b) => b.booking_status === tab).length;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors tabular-nums cursor-pointer ${
                filter === tab
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab} <span className="text-slate-400 ml-0.5">{count}</span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-sm font-medium text-slate-800">No bookings under "{filter}"</p>
          <p className="text-xs text-slate-500 mt-1">
            Browse the Room Directory or Live Calendar to submit a new venue application.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => (
            <div key={b.booking_id} className="bg-white border border-slate-200/90 rounded-xl p-5">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#0f2d5e] bg-slate-100 px-2 py-0.5 rounded tabular-nums">
                      {b.booking_ref}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                        STATUS_STYLES[b.booking_status] || STATUS_STYLES.Pending
                      }`}
                    >
                      {b.booking_status}
                    </span>
                    <span className="text-xs text-slate-500">
                      {b.booking_type === 'discussion_cube' ? 'Discussion Cube' : 'Event Booking'}
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-slate-950">
                    {b.event_title || `${b.venue_name} Reservation`}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {b.venue_name} ({b.block})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {b.booking_date}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {b.start_time}–{b.end_time}
                    </span>
                    {b.expected_attendees && <span>{b.expected_attendees} attendees</span>}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {b.proposal_filepath && (
                    <a
                      href={b.proposal_filepath}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 text-xs font-semibold text-[#0f2d5e] bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Proposal PDF
                    </a>
                  )}
                  {(b.booking_status === 'Pending' || b.booking_status === 'Approved') && (
                    <button
                      type="button"
                      disabled={busyId === b.booking_id}
                      onClick={() => handleCancel(b.booking_id)}
                      className="px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Cancel
                    </button>
                  )}
                </div>
              </div>

              {b.review_remarks && (
                <div className="mt-3.5 flex items-start gap-2.5 text-xs text-slate-700 bg-slate-50 border border-slate-200/70 p-3 rounded-lg">
                  <MessageSquare className="w-4 h-4 text-[#0f2d5e] mt-0.5 shrink-0" />
                  <div className="leading-relaxed">
                    <span className="font-semibold text-slate-900">
                      Reviewer Remarks{b.reviewer_name ? ` (${b.reviewer_name})` : ''}:{' '}
                    </span>
                    <span>{b.review_remarks}</span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
