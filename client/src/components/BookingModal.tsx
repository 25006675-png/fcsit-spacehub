import React, { useEffect, useState } from 'react';
import { X, Upload, FileText, AlertCircle, CheckCircle2, Users, Clock } from 'lucide-react';
import { apiFetch } from '../api';
import type { User, Venue } from '../types';

interface Props {
  venues: Venue[];
  user: User;
  initialVenue?: Venue | null;
  initialDate?: string;
  initialStartTime?: string;
  initialEndTime?: string;
  onClose: () => void;
  onCreated: () => void;
}

function defaultDateForVenue(venue?: Venue | null): string {
  const d = new Date();
  const offset = venue && venue.venue_type !== 'Discussion Cube' ? Math.max(venue.lead_time_rule, 3) : 0;
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const TIME_OPTIONS = Array.from({ length: 15 }, (_, i) => `${String(i + 8).padStart(2, '0')}:00`);

export default function BookingModal({
  venues,
  user,
  initialVenue,
  initialDate,
  initialStartTime,
  initialEndTime,
  onClose,
  onCreated,
}: Props) {
  const availableVenues = venues.filter((v) => v.status === 'available');
  const [venueId, setVenueId] = useState<number>(initialVenue?.venue_id || availableVenues[0]?.venue_id || 1);
  const selectedVenue = venues.find((v) => v.venue_id === venueId) || availableVenues[0];
  const isCube = selectedVenue?.venue_type === 'Discussion Cube';

  const [bookingDate, setBookingDate] = useState(initialDate || defaultDateForVenue(selectedVenue));
  const [startTime, setStartTime] = useState(initialStartTime || '10:00');
  const [endTime, setEndTime] = useState(initialEndTime || '12:00');
  const [eventTitle, setEventTitle] = useState('');
  const [organizationName, setOrganizationName] = useState(user.organization || '');
  const [purpose, setPurpose] = useState('');
  const [expectedAttendees, setExpectedAttendees] = useState(isCube ? '4' : '40');
  const [equipmentRequested, setEquipmentRequested] = useState('');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!initialDate && selectedVenue) {
      setBookingDate(defaultDateForVenue(selectedVenue));
    }
    if (selectedVenue) {
      setExpectedAttendees(
        selectedVenue.venue_type === 'Discussion Cube'
          ? String(Math.min(4, selectedVenue.seating_capacity))
          : String(Math.min(40, selectedVenue.seating_capacity))
      );
    }
  }, [venueId]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setError('');
    const f = e.target.files?.[0];
    if (!f) {
      setPdfFile(null);
      return;
    }
    if (!f.name.toLowerCase().endsWith('.pdf') || (f.type && f.type !== 'application/pdf')) {
      setError('Invalid file format: only .pdf proposal documents are accepted.');
      e.target.value = '';
      setPdfFile(null);
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      setError('File too large: Proposal PDF must not exceed 10 MB.');
      e.target.value = '';
      setPdfFile(null);
      return;
    }
    setPdfFile(f);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!selectedVenue) return;

    if (!isCube && !pdfFile) {
      setError('Please upload your Event Proposal PDF (max 10 MB) before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('venue_id', String(selectedVenue.venue_id));
      fd.append('booking_type', isCube ? 'discussion_cube' : 'event');
      fd.append('booking_date', bookingDate);
      fd.append('start_time', startTime);
      fd.append('end_time', endTime);
      fd.append('event_title', eventTitle || (isCube ? 'Group Study Discussion' : ''));
      fd.append('organization_name', organizationName);
      fd.append('purpose', purpose);
      fd.append('expected_attendees', expectedAttendees);
      fd.append('equipment_requested', equipmentRequested);
      if (pdfFile) {
        fd.append('proposal', pdfFile);
      }

      const res = await apiFetch<{ message: string }>('/api/bookings', {
        method: 'POST',
        body: fd,
      });
      setSuccessMsg(res.message);
      setTimeout(() => {
        onCreated();
        onClose();
      }, 900);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl my-8 overflow-hidden">
        <div className="px-6 py-4 bg-[#0f2d5e] text-white flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">
              {isCube ? 'Reserve Discussion Cube (Instant)' : 'Submit Event Venue Booking'}
            </h2>
            <p className="text-xs text-blue-200 mt-0.5">
              Automated clash detection, capacity check, and operating-hour validation (08:00–22:00)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Venue Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Select FCSIT Venue</label>
            <select
              value={venueId}
              onChange={(e) => setVenueId(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0f2d5e]"
            >
              {availableVenues.map((v) => (
                <option key={v.venue_id} value={v.venue_id}>
                  {v.venue_name} — {v.block} · {v.venue_type} (Max {v.seating_capacity} seats)
                </option>
              ))}
            </select>
            {selectedVenue && (
              <div className="mt-1.5 flex flex-wrap gap-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-[#0f2d5e]" /> Max Capacity: <strong>{selectedVenue.seating_capacity}</strong>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#0f2d5e]" />
                  {isCube ? 'Instant confirmation (max 4 hrs)' : `Minimum ${selectedVenue.lead_time_rule} days lead time`}
                </span>
              </div>
            )}
          </div>

          {/* Date & Time Row */}
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Booking Date</label>
              <input
                type="date"
                required
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2d5e]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Start Time</label>
              <select
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0f2d5e]"
              >
                {TIME_OPTIONS.slice(0, -1).map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">End Time</label>
              <select
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0f2d5e]"
              >
                {TIME_OPTIONS.slice(1).map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Event / Study Details */}
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isCube ? 'Session Title (Optional)' : 'Event Title *'}
              </label>
              <input
                type="text"
                required={!isCube}
                value={eventTitle}
                onChange={(e) => setEventTitle(e.target.value)}
                placeholder={isCube ? 'e.g. WIA2006 Group Discussion' : 'e.g. PEKOM AI Bootcamp 2026'}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2d5e]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Expected Attendees * (Max {selectedVenue?.seating_capacity})
              </label>
              <input
                type="number"
                required
                min={1}
                value={expectedAttendees}
                onChange={(e) => setExpectedAttendees(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2d5e]"
              />
            </div>
          </div>

          {!isCube && (
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Club / Society / Department</label>
                <input
                  type="text"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder="e.g. PEKOM UM / Technothon"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2d5e]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Requested AV Equipment</label>
                <input
                  type="text"
                  value={equipmentRequested}
                  onChange={(e) => setEquipmentRequested(e.target.value)}
                  placeholder="e.g. Projector, 2 Wireless Mics"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2d5e]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Purpose / Notes</label>
            <textarea
              rows={2}
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="Briefly describe the activity objectives or setup notes..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2d5e]"
            />
          </div>

          {/* Proposal PDF Upload (Event bookings only) */}
          {!isCube && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Event Proposal PDF * (.pdf only, max 10 MB)
              </label>
              <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-slate-300 hover:border-[#0f2d5e] rounded-lg bg-slate-50 cursor-pointer transition-colors">
                {pdfFile ? (
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#0f2d5e]">
                    <FileText className="w-5 h-5" />
                    <span>{pdfFile.name}</span>
                    <span className="text-xs font-normal text-slate-500">
                      ({(pdfFile.size / 1024).toFixed(1)} KB)
                    </span>
                  </div>
                ) : (
                  <div className="text-center">
                    <Upload className="w-6 h-6 text-slate-400 mx-auto mb-1.5" />
                    <div className="text-sm font-medium text-slate-700">Click to upload Proposal PDF</div>
                    <div className="text-xs text-slate-500 mt-0.5">Strict validation: .pdf format, maximum 10 MB</div>
                  </div>
                )}
                <input type="file" accept=".pdf,application/pdf" onChange={handleFileChange} className="hidden" />
              </label>
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-semibold text-white bg-[#0f2d5e] hover:bg-[#091d3e] rounded-lg disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Validating & Submitting...' : isCube ? 'Confirm Instant Reservation' : 'Submit Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
