import React, { useState } from 'react';
import {
  FileText,
  MapPin,
  MessageSquare,
  XCircle,
  Plus,
  Check,
  Clock,
  X,
  Users,
} from 'lucide-react';
import { apiFetch } from '../api';
import type { Booking } from '../types';

interface Props {
  bookings: Booking[];
  onRefresh: () => void;
  onNewBooking: () => void;
}

function formatDateParts(dateStr: string) {
  const d = new Date(`${dateStr}T00:00:00`);
  return {
    month: d.toLocaleDateString('en-MY', { month: 'short' }).toUpperCase(),
    day: String(d.getDate()).padStart(2, '0'),
    weekday: d.toLocaleDateString('en-MY', { weekday: 'short' }),
  };
}

function BookingStepper({ status }: { status: Booking['booking_status'] }) {
  const isPending = status === 'Pending';
  const isApproved = status === 'Approved';
  const isRejected = status === 'Rejected';
  const isCancelled = status === 'Cancelled';

  const step3Label = isRejected ? 'Rejected' : isCancelled ? 'Cancelled' : 'Confirmed';

  return (
    <div className="flex items-center gap-2 mt-4 pt-3.5 border-t border-slate-100">
      {/* Step 1: Submitted */}
      <div className="flex items-center gap-1.5 shrink-0">
        <span className="w-5 h-5 rounded-full bg-[#1746a2] text-white flex items-center justify-center">
          <Check className="w-3 h-3 stroke-[2.5]" />
        </span>
        <span className="text-xs font-medium text-slate-700">Submitted</span>
      </div>

      <div className={`h-[2px] flex-1 rounded-full ${isPending ? 'bg-[#1746a2]/30' : 'bg-[#1746a2]'}`} />

      {/* Step 2: PIC Review */}
      <div className="flex items-center gap-1.5 shrink-0">
        {isPending ? (
          <span className="w-5 h-5 rounded-full bg-amber-100 border-2 border-amber-500 text-amber-700 flex items-center justify-center">
            <Clock className="w-2.5 h-2.5" />
          </span>
        ) : (
          <span className="w-5 h-5 rounded-full bg-[#1746a2] text-white flex items-center justify-center">
            <Check className="w-3 h-3 stroke-[2.5]" />
          </span>
        )}
        <span className={`text-xs ${isPending ? 'font-semibold text-amber-800' : 'font-medium text-slate-700'}`}>
          PIC Review
        </span>
      </div>

      <div
        className={`h-[2px] flex-1 rounded-full ${
          isApproved
            ? 'bg-emerald-500'
            : isRejected
            ? 'bg-rose-400'
            : isCancelled
            ? 'bg-slate-300'
            : 'bg-slate-200'
        }`}
      />

      {/* Step 3: Outcome */}
      <div className="flex items-center gap-1.5 shrink-0">
        {isApproved ? (
          <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center">
            <Check className="w-3 h-3 stroke-[2.5]" />
          </span>
        ) : isRejected ? (
          <span className="w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center">
            <X className="w-3 h-3 stroke-[2.5]" />
          </span>
        ) : isCancelled ? (
          <span className="w-5 h-5 rounded-full bg-slate-400 text-white flex items-center justify-center">
            <X className="w-3 h-3 stroke-[2.5]" />
          </span>
        ) : (
          <span className="w-5 h-5 rounded-full border-2 border-slate-300 bg-white" />
        )}
        <span
          className={`text-xs font-semibold ${
            isApproved
              ? 'text-emerald-700'
              : isRejected
              ? 'text-rose-700'
              : isCancelled
              ? 'text-slate-500'
              : 'text-slate-400 font-medium'
          }`}
        >
          {step3Label}
        </span>
      </div>
    </div>
  );
}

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
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-950 tracking-tight">My Bookings</h1>
        <button
          type="button"
          onClick={onNewBooking}
          className="btn-brand px-4 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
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
          <p className="text-sm font-medium text-slate-800">No bookings under &ldquo;{filter}&rdquo;</p>
          <button
            type="button"
            onClick={onNewBooking}
            className="mt-3 btn-brand px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer"
          >
            Create a Booking
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((b) => {
            const dp = formatDateParts(b.booking_date);
            const isRejected = b.booking_status === 'Rejected';
            return (
              <div
                key={b.booking_id}
                className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)] hover:border-slate-300 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                  {/* Left Visual Date Tile (Cal.com / Pass Style) */}
                  <div className="flex sm:flex-col items-center justify-between sm:justify-center sm:w-20 sm:h-20 px-3.5 py-2 sm:p-2 rounded-xl bg-slate-50 border border-slate-200/80 shrink-0 tabular-nums">
                    <div className="flex sm:flex-col items-baseline sm:items-center gap-1.5 sm:gap-0">
                      <span className="text-[10px] font-bold tracking-wider text-[#1746a2]">{dp.month}</span>
                      <span className="text-2xl font-bold text-slate-950 leading-none sm:mt-0.5">{dp.day}</span>
                    </div>
                    <span className="text-[11px] font-medium text-slate-500 sm:mt-1">{dp.weekday}</span>
                  </div>

                  {/* Main Booking Details */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono text-xs font-semibold text-[#1746a2] bg-blue-50/80 px-2 py-0.5 rounded tabular-nums">
                            {b.booking_ref}
                          </span>
                          <span className="text-[13px] font-medium text-slate-600 tabular-nums">
                            {b.start_time}–{b.end_time}
                          </span>
                        </div>

                        <h3 className="text-[17px] font-semibold text-slate-950 mt-1.5 truncate">
                          {b.event_title || `${b.venue_name} Reservation`}
                        </h3>

                        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-slate-600 tabular-nums">
                          <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            {b.venue_name} ({b.block})
                          </span>
                          {b.expected_attendees && (
                            <span className="inline-flex items-center gap-1">
                              <Users className="w-3.5 h-3.5 text-slate-400" />
                              {b.expected_attendees} seats
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 shrink-0">
                        {b.proposal_filepath && (
                          <a
                            href={b.proposal_filepath}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg inline-flex items-center gap-1.5 transition-colors"
                          >
                            <FileText className="w-3.5 h-3.5 text-slate-500" />
                            Proposal
                          </a>
                        )}
                        {(b.booking_status === 'Pending' || b.booking_status === 'Approved') && (
                          <button
                            type="button"
                            disabled={busyId === b.booking_id}
                            onClick={() => handleCancel(b.booking_id)}
                            className="px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded-lg inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 3-Step Horizontal Lifecycle Stepper */}
                    <BookingStepper status={b.booking_status} />

                    {/* Inline Reviewer Feedback Callout */}
                    {b.review_remarks && (
                      <div
                        className={`mt-3 flex items-start gap-2.5 text-xs p-3 rounded-lg border ${
                          isRejected
                            ? 'bg-rose-50/70 border-rose-200 text-rose-900'
                            : 'bg-slate-50 border-slate-200/70 text-slate-700'
                        }`}
                      >
                        <MessageSquare
                          className={`w-4 h-4 mt-0.5 shrink-0 ${isRejected ? 'text-rose-600' : 'text-[#1746a2]'}`}
                        />
                        <div className="leading-relaxed">
                          <span className="font-semibold">
                            {b.reviewer_name ? `${b.reviewer_name}: ` : 'Remarks: '}
                          </span>
                          <span>{b.review_remarks}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
