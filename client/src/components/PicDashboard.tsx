import React, { useState } from 'react';
import {
  FileText,
  CheckCircle2,
  XCircle,
  Sparkles,
  Calendar,
  Clock,
  MapPin,
  Users,
  Mail,
  ExternalLink,
  AlertCircle,
  X,
} from 'lucide-react';
import { apiFetch } from '../api';
import type { Booking } from '../types';

interface Props {
  bookings: Booking[];
  onRefresh: () => void;
}

export default function PicDashboard({ bookings, onRefresh }: Props) {
  const [tab, setTab] = useState<'Pending' | 'Reviewed'>('Pending');
  const [selected, setSelected] = useState<Booking | null>(null);
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<{ analysis: string; poweredBy: string } | null>(null);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);

  const pending = bookings.filter((b) => b.booking_status === 'Pending');
  const reviewed = bookings.filter((b) => b.booking_status !== 'Pending');
  const list = tab === 'Pending' ? pending : reviewed;

  function openReview(b: Booking) {
    setSelected(b);
    setRemarks(b.review_remarks || '');
    setError('');
    setAiAnalysis(null);
  }

  async function runAiAssist(bookingId: number) {
    setAiLoading(true);
    setError('');
    try {
      const res = await apiFetch<{ analysis: string; poweredBy: string }>('/api/ai/review-assist', {
        method: 'POST',
        body: JSON.stringify({ booking_id: bookingId }),
      });
      setAiAnalysis(res);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setAiLoading(false);
    }
  }

  async function submitDecision(decision: 'Approved' | 'Rejected') {
    if (!selected) return;
    setError('');
    if (decision === 'Rejected' && !remarks.trim()) {
      setError('Please enter written feedback remarks explaining why this application is rejected.');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch(`/api/bookings/${selected.booking_id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ decision, review_remarks: remarks }),
      });
      setSelected(null);
      setRemarks('');
      setAiAnalysis(null);
      onRefresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Faculty Venue PIC Approval Queue</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Inspect event proposals, verify venue suitability, and record approval decisions with automatic email dispatch.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('Pending')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
              tab === 'Pending'
                ? 'bg-[#0f2d5e] text-white border-[#0f2d5e]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            Pending Review ({pending.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('Reviewed')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
              tab === 'Reviewed'
                ? 'bg-[#0f2d5e] text-white border-[#0f2d5e]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            Processed History ({reviewed.length})
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Queue List */}
        <div className="lg:col-span-7 space-y-3">
          {list.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
              {tab === 'Pending' ? 'All pending booking applications have been reviewed.' : 'No processed bookings yet.'}
            </div>
          ) : (
            list.map((b) => {
              const active = selected?.booking_id === b.booking_id;
              return (
                <div
                  key={b.booking_id}
                  onClick={() => openReview(b)}
                  className={`bg-white border rounded-xl p-4 cursor-pointer transition-colors ${
                    active ? 'border-[#0f2d5e] ring-2 ring-[#0f2d5e]/15' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#0f2d5e] bg-slate-100 px-2 py-0.5 rounded">
                          {b.booking_ref}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            b.booking_status === 'Pending'
                              ? 'bg-amber-100 text-amber-900'
                              : b.booking_status === 'Approved'
                              ? 'bg-emerald-100 text-emerald-900'
                              : 'bg-rose-100 text-rose-900'
                          }`}
                        >
                          {b.booking_status}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 mt-1.5">
                        {b.event_title || `${b.venue_name} Reservation`}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Applicant: <strong className="text-slate-800">{b.applicant_name}</strong> ({b.applicant_matric}) ·{' '}
                        {b.organization_name || 'Student'}
                      </p>
                    </div>
                    {b.proposal_filename && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0f2d5e] bg-blue-50 px-2 py-1 rounded-md shrink-0">
                        <FileText className="w-3.5 h-3.5" /> PDF
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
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
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        {b.expected_attendees} / {b.seating_capacity} seats
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Review Inspector Panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sticky top-6">
          {!selected ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Select a booking request from the queue to inspect its Proposal PDF and record a decision.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <span className="font-mono text-xs font-bold text-[#0f2d5e]">{selected.booking_ref}</span>
                  <h2 className="text-base font-bold text-slate-900 mt-0.5">
                    {selected.event_title || 'Venue Reservation'}
                  </h2>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                  {selected.booking_status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-50 p-2.5 rounded-lg">
                  <div className="text-slate-500">Venue</div>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {selected.venue_name} ({selected.block})
                  </div>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-lg">
                  <div className="text-slate-500">Schedule</div>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {selected.booking_date} · {selected.start_time}–{selected.end_time}
                  </div>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-lg">
                  <div className="text-slate-500">Applicant</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{selected.applicant_name}</div>
                  <div className="text-slate-500 flex items-center gap-1 mt-0.5">
                    <Mail className="w-3 h-3" /> {selected.applicant_email}
                  </div>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-lg">
                  <div className="text-slate-500">Attendance &amp; Capacity</div>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {selected.expected_attendees || '-'} / {selected.seating_capacity} seats
                  </div>
                  <div className="text-slate-500 mt-0.5">{selected.organization_name || 'Individual'}</div>
                </div>
              </div>

              {selected.purpose && (
                <div className="text-xs">
                  <div className="font-semibold text-slate-700 mb-1">Event Purpose &amp; Equipment Requested</div>
                  <p className="text-slate-600 bg-slate-50 p-3 rounded-lg leading-relaxed">
                    {selected.purpose}
                    {selected.equipment_requested ? ` — Equipment: ${selected.equipment_requested}` : ''}
                  </p>
                </div>
              )}

              {/* Proposal PDF Box */}
              {selected.proposal_filepath && (
                <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-lg flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-5 h-5 text-[#0f2d5e] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">{selected.proposal_filename}</div>
                      <div className="text-[11px] text-slate-600">
                        {selected.proposal_filesize ? `${(selected.proposal_filesize / 1024).toFixed(1)} KB · PDF` : 'PDF Document'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPdfPreviewUrl(selected.proposal_filepath!)}
                      className="px-2.5 py-1.5 text-xs font-semibold bg-[#0f2d5e] text-white rounded-md hover:bg-[#091d3e] cursor-pointer"
                    >
                      Inspect PDF
                    </button>
                    <a
                      href={selected.proposal_filepath}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 text-[#0f2d5e] hover:bg-blue-100 rounded-md"
                      title="Open in new tab"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              )}

              {/* AI Review Assist */}
              <div className="border border-slate-200 rounded-lg p-3 bg-slate-50/80">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f2d5e]">
                    <Sparkles className="w-4 h-4 text-[#c89b3c]" />
                    Gemini Review Assistant
                  </span>
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={() => runAiAssist(selected.booking_id)}
                    className="px-2.5 py-1 text-xs font-semibold bg-white border border-slate-300 hover:border-[#0f2d5e] text-slate-800 rounded-md cursor-pointer disabled:opacity-50"
                  >
                    {aiLoading ? 'Analyzing...' : 'Analyze Request'}
                  </button>
                </div>
                {aiAnalysis && (
                  <div className="mt-2.5 text-xs text-slate-700 whitespace-pre-line leading-relaxed bg-white p-2.5 rounded border border-slate-200">
                    {aiAnalysis.analysis}
                  </div>
                )}
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {selected.booking_status === 'Pending' ? (
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Reviewer Remarks (Required for Rejection)
                    </label>
                    <textarea
                      rows={3}
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="Write approval instructions or reason for rejection..."
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2d5e]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => submitDecision('Rejected')}
                      className="py-2.5 px-3 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <XCircle className="w-4 h-4" />
                      Reject Request
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => submitDecision('Approved')}
                      className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Approve &amp; Lock Slot
                    </button>
                  </div>
                </div>
              ) : (
                <div className="pt-2 border-t border-slate-100 text-xs text-slate-600">
                  <strong>Decision Remarks:</strong> {selected.review_remarks || 'No remarks recorded.'}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Inline PDF Viewer Modal */}
      {pdfPreviewUrl && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden">
            <div className="px-4 py-3 bg-[#0f2d5e] text-white flex items-center justify-between">
              <span className="text-sm font-semibold">Proposal PDF Inspector</span>
              <button
                type="button"
                onClick={() => setPdfPreviewUrl(null)}
                className="p-1 hover:bg-white/10 rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <iframe src={pdfPreviewUrl} title="Proposal PDF" className="w-full flex-1 border-0" />
          </div>
        </div>
      )}
    </div>
  );
}
