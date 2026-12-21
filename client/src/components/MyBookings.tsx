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
  Pending: 'bg-amber-100 text-amber-900 border-amber-300',
  Approved: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  Rejected: 'bg-rose-100 text-rose-900 border-rose-300',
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
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">My Booking Status &amp; History</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Track real-time approval status, reviewer feedback remarks, and uploaded proposal PDFs.
          </p>
        </div>
        <button
          type="button"
          onClick={onNewBooking}
          className="px-4 py-2 bg-[#0f2d5e] hover:bg-[#091d3e] text-white text-sm font-semibold rounded-lg inline-flex items-center gap-1.5 self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New Booking
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {['All', 'Pending', 'Approved', 'Rejected', 'Cancelled'].map((tab) => {
          const count = tab === 'All' ? bookings.length : bookings.filter((b) => b.booking_status === tab).length;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                filter === tab
                  ? 'bg-[#0f2d5e] text-white border-[#0f2d5e]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {tab} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
          No bookings found under "{filter}".
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => (
            <div key={b.booking_id} className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#0f2d5e] bg-slate-100 px-2 py-0.5 rounded">
                      {b.booking_ref}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                        STATUS_STYLES[b.booking_status] || STATUS_STYLES.Pending
                      }`}
                    >
                      {b.booking_status}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      {b.booking_type === 'discussion_cube' ? 'Discussion Cube' : 'Event Booking'}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900">
                    {b.event_title || `${b.venue_name} Reservation`}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                      <MapPin className="w-3.5 h-3.5 text-[#0f2d5e]" />
                      {b.venue_name} ({b.block})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {b.booking_date}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {b.start_time} – {b.end_time}
                    </span>
                    {b.expected_attendees && (
                      <span>{b.expected_attendees} attendees</span>
                    )}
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
                      View Proposal PDF
                    </a>
                  )}
                  {(b.booking_status === 'Pending' || b.booking_status === 'Approved') && (
                    <button
                      type="button"
                      disabled={busyId === b.booking_id}
                      onClick={() => handleCancel(b.booking_id)}
                      className="px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Cancel
                    </button>
                  )}
                </div>
              </div>

              {b.review_remarks && (
                <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-start gap-2 text-xs text-slate-700 bg-slate-50 p-3 rounded-lg">
                  <MessageSquare className="w-4 h-4 text-[#0f2d5e] mt-0.5 shrink-0" />
                  <div>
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
