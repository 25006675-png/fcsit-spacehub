import React, { useMemo, useState } from 'react';
import {
  Search,
  Users,
  Clock,
  Calendar,
  Sparkles,
  ArrowUpRight,
  X,
} from 'lucide-react';
import { apiFetch } from '../api';
import type { Venue } from '../types';

interface Props {
  venues: Venue[];
  onBookVenue: (venue: Venue) => void;
  onViewSchedule: (venue: Venue) => void;
}

const VENUE_TYPES = ['All', 'Auditorium', 'Lecture Hall', 'Computer Lab', 'Discussion Cube'] as const;

export default function RoomDirectory({ venues, onBookVenue, onViewSchedule }: Props) {
  const [block, setBlock] = useState('All');
  const [venueType, setVenueType] = useState<string>('All');
  const [minCap, setMinCap] = useState('');
  const [search, setSearch] = useState('');

  const [aiQuery, setAiQuery] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<{ recommendation: string; poweredBy: string } | null>(null);
  const [aiError, setAiError] = useState('');

  const stats = useMemo(() => {
    const available = venues.filter((v) => v.status === 'available').length;
    const cubes = venues.filter((v) => v.venue_type === 'Discussion Cube').length;
    const totalSeats = venues.reduce((sum, v) => sum + v.seating_capacity, 0);
    return { total: venues.length, available, cubes, totalSeats };
  }, [venues]);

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
      {/* Level 1: Canvas Page Header + Inline Stats Strip */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-950 tracking-tight">FCSIT Venue Directory</h1>
          <p className="text-sm text-slate-600 mt-1">
            Real-time room catalog across FSKTM Block A &amp; Block B · Operating hours 08:00–22:00.
          </p>
        </div>

        <div className="flex items-center divide-x divide-slate-200 bg-white border border-slate-200/90 rounded-lg px-1 py-2 self-start lg:self-auto">
          <div className="px-3.5">
            <div className="text-[11px] font-medium text-slate-500">Available</div>
            <div className="text-sm font-bold text-slate-950 tabular-nums">
              {stats.available} <span className="text-slate-400 font-normal">/ {stats.total}</span>
            </div>
          </div>
          <div className="px-3.5">
            <div className="text-[11px] font-medium text-slate-500">Instant Cubes</div>
            <div className="text-sm font-bold text-slate-950 tabular-nums">{stats.cubes}</div>
          </div>
          <div className="px-3.5">
            <div className="text-[11px] font-medium text-slate-500">Total Capacity</div>
            <div className="text-sm font-bold text-slate-950 tabular-nums">{stats.totalSeats} seats</div>
          </div>
        </div>
      </div>

      {/* Level 2: Distinct Gemini AI Space Finder Bar */}
      <form
        onSubmit={handleAiRecommend}
        className="bg-[#0f2d5e]/[0.035] border border-[#0f2d5e]/15 rounded-xl p-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0f2d5e] shrink-0">
            <Sparkles className="w-4 h-4 text-[#c89b3c]" />
            <span>AI Space Finder</span>
          </div>
          <input
            type="text"
            value={aiQuery}
            onChange={(e) => setAiQuery(e.target.value)}
            placeholder='Describe your event, e.g. "Workshop for 35 students needing GPU workstations in Block B"'
            className="flex-1 px-3.5 py-2 text-sm bg-white border border-slate-300/90 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f2d5e]/20 focus:border-[#0f2d5e]"
          />
          <button
            type="submit"
            disabled={aiLoading || !aiQuery.trim()}
            className="px-4 py-2 bg-[#0f2d5e] hover:bg-[#0a1f44] text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-50 cursor-pointer shrink-0"
          >
            {aiLoading ? 'Matching...' : 'Find Best Room'}
          </button>
        </div>

        {aiError && <p className="text-xs text-rose-700 mt-2">{aiError}</p>}

        {aiResult && (
          <div className="mt-3 p-3.5 bg-white border border-slate-200 rounded-lg">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[11px] font-semibold text-[#0f2d5e]">
                {aiResult.poweredBy === 'gemini' ? 'Powered by Google Gemini' : 'Smart Rule Match'}
              </span>
              <button
                type="button"
                onClick={() => setAiResult(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
                title="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="text-sm text-slate-700 whitespace-pre-line leading-relaxed max-w-prose">
              {aiResult.recommendation}
            </div>
          </div>
        )}
      </form>

      {/* Level 3: Segmented Type Tabs + Compact Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-200/60 p-1 rounded-lg self-start">
          {VENUE_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setVenueType(t)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                venueType === t
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search room or equipment..."
              className="w-52 pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f2d5e]"
            />
          </div>

          <select
            value={block}
            onChange={(e) => setBlock(e.target.value)}
            className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-800 focus:outline-none focus:border-[#0f2d5e]"
          >
            <option value="All">All Blocks</option>
            <option value="Block A">Block A</option>
            <option value="Block B">Block B</option>
          </select>

          <input
            type="number"
            min={0}
            value={minCap}
            onChange={(e) => setMinCap(e.target.value)}
            placeholder="Min seats"
            className="w-24 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0f2d5e] tabular-nums"
          />
        </div>
      </div>

      {/* Level 4: Clean Scannable Venue Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-sm font-medium text-slate-800">No venues match these filters</p>
          <p className="text-xs text-slate-500 mt-1">Try switching back to All Blocks or lowering the minimum seats.</p>
          <button
            type="button"
            onClick={() => {
              setBlock('All');
              setVenueType('All');
              setMinCap('');
              setSearch('');
            }}
            className="mt-3 px-3.5 py-1.5 text-xs font-semibold text-[#0f2d5e] bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((venue) => {
            const isCube = venue.venue_type === 'Discussion Cube';
            const isAvailable = venue.status === 'available';
            const visibleEquip = venue.equipment.slice(0, 3);
            const extraEquip = venue.equipment.length - visibleEquip.length;

            return (
              <article
                key={venue.venue_id}
                className="bg-white border border-slate-200/90 rounded-xl overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-colors"
              >
                <div>
                  {/* Quiet Photo Header with Minimal Overlay */}
                  <div className="relative h-40 bg-slate-100 overflow-hidden">
                    <img
                      src={venue.room_photo_url}
                      alt={venue.venue_name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-950/60 to-transparent" />
                    <span className="absolute bottom-2.5 left-3 text-[11px] font-semibold text-white tracking-wide">
                      FSKTM {venue.block} · {venue.venue_type}
                    </span>
                    <span
                      className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        isAvailable
                          ? 'bg-white/95 text-emerald-800'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isAvailable ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                      />
                      {isAvailable ? 'Available' : venue.status}
                    </span>
                  </div>

                  {/* Card Body with Clear Primary -> Secondary -> Tertiary Hierarchy */}
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[15px] font-semibold text-slate-950 leading-snug">
                        {venue.venue_name}
                      </h3>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md tabular-nums shrink-0">
                        <Users className="w-3.5 h-3.5 text-slate-500" />
                        {venue.seating_capacity}
                      </span>
                    </div>

                    <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>
                        {isCube
                          ? 'Instant reservation · No proposal PDF'
                          : `${venue.lead_time_rule}-day advance notice · Proposal PDF`}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 mt-2.5 line-clamp-2 leading-relaxed">
                      {venue.description}
                    </p>

                    {visibleEquip.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap gap-1.5">
                        {visibleEquip.map((eq) => (
                          <span
                            key={eq.equipment_id}
                            className="px-2 py-0.5 text-[11px] font-medium rounded bg-slate-100/90 text-slate-700"
                          >
                            {eq.item_name}
                          </span>
                        ))}
                        {extraEquip > 0 && (
                          <span className="px-2 py-0.5 text-[11px] font-medium rounded bg-slate-50 text-slate-500 tabular-nums">
                            +{extraEquip} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Clear Secondary vs Primary Action Footer */}
                <div className="px-4 py-3 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onViewSchedule(venue)}
                    className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-950 hover:bg-slate-200/70 rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                    Schedule
                  </button>
                  <button
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => onBookVenue(venue)}
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0f2d5e] hover:bg-[#0a1f44] disabled:bg-slate-300 rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>{isCube ? 'Reserve Cube' : 'Book Venue'}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
