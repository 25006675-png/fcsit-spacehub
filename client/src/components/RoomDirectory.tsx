import React, { useMemo, useState } from 'react';
import {
  Search,
  Users,
  Clock,
  Calendar,
  Sparkles,
  CheckCircle2,
  Wrench,
  MapPin,
  SlidersHorizontal,
  ArrowUpRight,
} from 'lucide-react';
import { apiFetch } from '../api';
import type { Venue } from '../types';

interface Props {
  venues: Venue[];
  onBookVenue: (venue: Venue) => void;
  onViewSchedule: (venue: Venue) => void;
}

export default function RoomDirectory({ venues, onBookVenue, onViewSchedule }: Props) {
  const [block, setBlock] = useState('All');
  const [venueType, setVenueType] = useState('All');
  const [minCap, setMinCap] = useState('');
  const [search, setSearch] = useState('');

  // Gemini AI Venue Recommender state
  const [aiQuery, setAiQuery] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<{ recommendation: string; poweredBy: string } | null>(null);
  const [aiError, setAiError] = useState('');

  const filtered = useMemo(() => {
    return venues.filter((v) => {
      if (block !== 'All' && v.block !== block) return false;
      if (venueType !== 'All' && v.venue_type !== venueType) return false;
      if (minCap && v.seating_capacity < Number(minCap)) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchText =
          v.venue_name.toLowerCase().includes(q) ||
          v.venue_type.toLowerCase().includes(q) ||
          v.block.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q) ||
          v.equipment.some((e) => e.item_name.toLowerCase().includes(q));
        if (!matchText) return false;
      }
      return true;
    });
  }, [venues, block, venueType, minCap, search]);

  async function handleAiRecommend(e: React.FormEvent) {
    e.preventDefault();
    if (!aiQuery.trim()) return;
    setAiLoading(true);
    setAiError('');
    try {
      const res = await apiFetch<{ recommendation: string; poweredBy: string }>('/api/ai/recommend', {
        method: 'POST',
        body: JSON.stringify({ query: aiQuery }),
      });
      setAiResult(res);
    } catch (err: any) {
      setAiError(err.message);
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Gemini AI Venue Assistant */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">FCSIT Venue Directory</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Browse {venues.length} bookable spaces across FSKTM Block A and Block B with real-time equipment records.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-100 px-3 py-1.5 rounded-full self-start">
            <Clock className="w-3.5 h-3.5 text-[#0f2d5e]" />
            <span>Operating Hours: 08:00 – 22:00</span>
          </div>
        </div>

        {/* AI Venue Recommender */}
        <form onSubmit={handleAiRecommend} className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0f2d5e]">
              <Sparkles className="w-4 h-4 text-[#c89b3c]" />
              <span>AI Space Finder (Gemini-Powered)</span>
            </div>
            {aiResult && (
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                {aiResult.poweredBy === 'gemini' ? 'Powered by Google Gemini' : 'Smart Rule Match'}
              </span>
            )}
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={aiQuery}
              onChange={(e) => setAiQuery(e.target.value)}
              placeholder='Describe your event, e.g. "AI workshop for 35 students needing GPU workstations in Block B"'
              className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f2d5e]/25 focus:border-[#0f2d5e]"
            />
            <button
              type="submit"
              disabled={aiLoading || !aiQuery.trim()}
              className="px-4 py-2 bg-[#0f2d5e] hover:bg-[#091d3e] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50 cursor-pointer shrink-0"
            >
              {aiLoading ? 'Finding...' : 'Recommend Venues'}
            </button>
          </div>
          {aiError && <p className="text-xs text-red-700 mt-2">{aiError}</p>}
          {aiResult && (
            <div className="mt-3 p-3 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 whitespace-pre-line leading-relaxed">
              {aiResult.recommendation}
            </div>
          )}
        </form>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search room name, projector, GPU, whiteboard..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f2d5e]/25 focus:border-[#0f2d5e]"
          />
        </div>

        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-slate-500 hidden sm:block" />
          <select
            value={block}
            onChange={(e) => setBlock(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 focus:outline-none focus:border-[#0f2d5e]"
          >
            <option value="All">All Blocks</option>
            <option value="Block A">FSKTM Block A</option>
            <option value="Block B">FSKTM Block B</option>
          </select>

          <select
            value={venueType}
            onChange={(e) => setVenueType(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 focus:outline-none focus:border-[#0f2d5e]"
          >
            <option value="All">All Venue Types</option>
            <option value="Auditorium">Auditorium</option>
            <option value="Lecture Hall">Lecture Hall</option>
            <option value="Computer Lab">Computer Lab</option>
            <option value="Discussion Cube">Discussion Cube</option>
          </select>

          <input
            type="number"
            min={0}
            value={minCap}
            onChange={(e) => setMinCap(e.target.value)}
            placeholder="Min seats"
            className="w-28 px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0f2d5e]"
          />
        </div>
      </div>

      {/* Venue Cards Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-slate-600 text-sm">
          No FCSIT venues match your current filter criteria. Try clearing the search or lowering minimum capacity.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((venue) => {
            const isCube = venue.venue_type === 'Discussion Cube';
            const isAvailable = venue.status === 'available';
            return (
              <div
                key={venue.venue_id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-colors"
              >
                <div>
                  <div className="relative h-44 bg-slate-200 overflow-hidden">
                    <img
                      src={venue.room_photo_url}
                      alt={venue.venue_name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-[#0f2d5e] text-white">
                        {venue.block}
                      </span>
                      <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-white/95 text-slate-800">
                        {venue.venue_type}
                      </span>
                    </div>
                    <div className="absolute top-3 right-3">
                      {isAvailable ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-600 text-white">
                          <CheckCircle2 className="w-3 h-3" /> Available
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-600 text-white">
                          <Wrench className="w-3 h-3" /> {venue.status}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-slate-900 leading-snug">{venue.venue_name}</h3>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-1 rounded-md shrink-0">
                        <Users className="w-3.5 h-3.5 text-[#0f2d5e]" />
                        {venue.seating_capacity}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">{venue.description}</p>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        FSKTM {venue.block}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {isCube ? 'Instant Booking (No PDF)' : `${venue.lead_time_rule}-Day Lead Time · PDF Required`}
                      </span>
                    </div>

                    {venue.equipment.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-100">
                        <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
                          AV &amp; Room Equipment
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {venue.equipment.map((eq) => (
                            <span
                              key={eq.equipment_id}
                              className="px-2 py-0.5 text-[11px] font-medium rounded bg-slate-100 text-slate-700"
                            >
                              {eq.item_name} ({eq.quantity})
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-4 pb-4 pt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onViewSchedule(venue)}
                    className="flex-1 py-2 px-3 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    View Schedule
                  </button>
                  <button
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => onBookVenue(venue)}
                    className="flex-1 py-2 px-3 text-xs font-semibold text-white bg-[#0f2d5e] hover:bg-[#091d3e] disabled:bg-slate-300 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>{isCube ? 'Reserve Cube' : 'Book Venue'}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
