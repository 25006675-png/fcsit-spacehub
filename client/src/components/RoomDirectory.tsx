import React, { useMemo, useState } from 'react';
import {
  Search,
  Users,
  Calendar,
  ArrowUpRight,
  X,
  LayoutList,
  LayoutGrid,
  Building2,
  Monitor,
  Presentation,
  MessagesSquare,
} from 'lucide-react';
import { apiFetch } from '../api';
import type { Venue } from '../types';

interface Props {
  venues: Venue[];
  onBookVenue: (venue: Venue) => void;
  onViewSchedule: (venue: Venue) => void;
}

const VENUE_TYPES = ['All', 'Auditorium', 'Lecture Hall', 'Computer Lab', 'Discussion Cube'] as const;

// Only assign genuine, non-duplicated FSKTM photos to the exact rooms they depict
const GENUINE_ROOM_PHOTOS: Record<string, string> = {
  'Dewan Kuliah 1 (DK1)': '/images/fsktm-dk1.jpg',
  'Dewan Kuliah 2 (DK2)': '/images/fsktm-dk2.jpg',
  'Micro Lab 1 (MM1)': '/images/fsktm-mm1.jpg',
  'Discussion Cube A1': '/images/fsktm-cube.jpg',
  'Discussion Cube B1': '/images/fsktm-foyerb.jpg',
};

function getGenuinePhoto(venueName: string): string | null {
  return GENUINE_ROOM_PHOTOS[venueName] || null;
}

function VenuePlaceholder({ venue, compact = false }: { venue: Venue; compact?: boolean }) {
  const Icon =
    venue.venue_type === 'Computer Lab'
      ? Monitor
      : venue.venue_type === 'Discussion Cube'
      ? MessagesSquare
      : venue.venue_type === 'Lecture Hall'
      ? Presentation
      : Building2;

  return (
    <div className="w-full h-full bg-slate-100 flex flex-col items-center justify-center text-slate-400 select-none">
      <Icon className={compact ? 'w-5 h-5 text-slate-400' : 'w-6 h-6 text-slate-400'} />
      <span className="mt-1 text-[10px] font-medium text-slate-400 tracking-wide">
        {venue.block}
      </span>
    </div>
  );
}

export default function RoomDirectory({ venues, onBookVenue, onViewSchedule }: Props) {
  const [block, setBlock] = useState('All');
  const [venueType, setVenueType] = useState<string>('All');
  const [minCap, setMinCap] = useState('');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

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
          v.equipment.some((e) => e.item_name.toLowerCase().includes(q));
        if (!matchText) return false;
      }
      return true;
    });
  }, [venues, block, venueType, minCap, search]);

  async function handleSmartMatch() {
    if (!search.trim()) return;
    setAiLoading(true);
    setAiError('');
    try {
      const res = await apiFetch<{ recommendation: string; poweredBy: string }>('/api/ai/recommend', {
        method: 'POST',
        body: JSON.stringify({ query: search }),
      });
      setAiResult(res);
    } catch (err: any) {
      setAiError(err.message);
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Level 1: Minimal Page Header + View Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-950 tracking-tight">Rooms</h1>

        <div className="inline-flex items-center bg-slate-200/60 p-1 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`px-2.5 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'list' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600'
            }`}
          >
            <LayoutList className="w-3.5 h-3.5" /> List
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`px-2.5 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'grid' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" /> Cards
          </button>
        </div>
      </div>

      {/* Level 2: Unified Search + Filters */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && search.trim().split(' ').length >= 3) {
                  e.preventDefault();
                  handleSmartMatch();
                }
              }}
              placeholder='Search room, equipment, or type a need (e.g. "35 seats GPU lab Block B")'
              className="w-full pl-10 pr-24 py-2 text-sm bg-white border border-slate-300/90 rounded-lg focus:outline-none focus:border-[#1746a2]"
            />
            {search.trim().length > 0 && (
              <button
                type="button"
                disabled={aiLoading}
                onClick={handleSmartMatch}
                className="btn-brand absolute right-1.5 top-1.5 px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer disabled:opacity-50"
              >
                {aiLoading ? 'Matching...' : 'Suggest'}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={block}
              onChange={(e) => setBlock(e.target.value)}
              className="px-3 py-2 text-xs font-medium border border-slate-300/90 rounded-lg bg-white text-slate-800 focus:outline-none focus:border-[#1746a2]"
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
              className="w-24 px-3 py-2 text-xs border border-slate-300/90 rounded-lg bg-white focus:outline-none focus:border-[#1746a2] tabular-nums"
            />
          </div>
        </div>

        {/* Venue Type Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-200/60 p-1 rounded-lg w-fit">
          {VENUE_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setVenueType(t)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                venueType === t ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {aiError && <p className="text-xs text-rose-700">{aiError}</p>}

        {aiResult && (
          <div className="p-4 bg-white border border-slate-200 rounded-xl">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[11px] font-semibold text-[#1746a2]">
                {aiResult.poweredBy === 'gemini' ? 'Gemini Suggestion' : 'Suggested Match'}
              </span>
              <button
                type="button"
                onClick={() => setAiResult(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="text-sm text-slate-700 whitespace-pre-line leading-relaxed max-w-prose">
              {aiResult.recommendation}
            </div>
          </div>
        )}
      </div>

      {/* Level 3: Horizontal Listing Rows (Default) or Card Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm font-medium text-slate-800">No matching rooms</p>
          <button
            type="button"
            onClick={() => {
              setBlock('All');
              setVenueType('All');
              setMinCap('');
              setSearch('');
            }}
            className="mt-3 px-3.5 py-1.5 text-xs font-semibold text-[#1746a2] bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : viewMode === 'list' ? (
        <div className="bg-white border border-slate-200/90 rounded-xl overflow-hidden divide-y divide-slate-200/80">
          {filtered.map((venue) => {
            const isCube = venue.venue_type === 'Discussion Cube';
            const isAvailable = venue.status === 'available';
            const photo = getGenuinePhoto(venue.venue_name);
            const equipNames = venue.equipment.slice(0, 3).map((e) => e.item_name).join(', ');
            const extraEquip = venue.equipment.length - 3;

            return (
              <div
                key={venue.venue_id}
                className="group p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center gap-4 hover:bg-slate-50/80 transition-colors"
              >
                {/* Genuine FSKTM Photo or Clean Architectural Placeholder */}
                <div className="relative w-full sm:w-32 h-36 sm:h-22 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200/80">
                  {photo ? (
                    <img
                      src={photo}
                      alt={venue.venue_name}
                      className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                      loading="lazy"
                    />
                  ) : (
                    <VenuePlaceholder venue={venue} compact />
                  )}
                </div>

                {/* Clean 3-Line Room Info (No Middots) */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[15px] font-semibold text-slate-950 leading-snug">
                      {venue.venue_name}
                    </h3>
                    {isCube && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/70">
                        Instant
                      </span>
                    )}
                    {!isAvailable && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200/70">
                        {venue.status}
                      </span>
                    )}
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-0.5 text-xs font-medium text-slate-600 tabular-nums">
                    <span>{venue.block}</span>
                    <span>{venue.venue_type}</span>
                    <span className="inline-flex items-center gap-1 text-slate-800">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      {venue.seating_capacity} seats
                    </span>
                  </div>

                  {equipNames && (
                    <p className="mt-1.5 text-xs text-slate-500 truncate">
                      {equipNames}
                      {extraEquip > 0 ? `, +${extraEquip} more` : ''}
                    </p>
                  )}
                </div>

                {/* Right-Aligned Action Block */}
                <div className="flex items-center gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                  <button
                    type="button"
                    onClick={() => onViewSchedule(venue)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                  >
                    Schedule
                  </button>
                  <button
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => onBookVenue(venue)}
                    className="btn-brand min-w-[84px] px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer text-center"
                  >
                    {isCube ? 'Reserve' : 'Book'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((venue) => {
            const isCube = venue.venue_type === 'Discussion Cube';
            const isAvailable = venue.status === 'available';
            const photo = getGenuinePhoto(venue.venue_name);
            const equipNames = venue.equipment.slice(0, 3).map((e) => e.item_name).join(', ');

            return (
              <article
                key={venue.venue_id}
                className="group card-lift bg-white border border-slate-200/90 rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-36 bg-slate-100 overflow-hidden border-b border-slate-100">
                    {photo ? (
                      <img
                        src={photo}
                        alt={venue.venue_name}
                        className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                        loading="lazy"
                      />
                    ) : (
                      <VenuePlaceholder venue={venue} />
                    )}
                    <span className="absolute bottom-2 left-2.5 px-2 py-0.5 rounded bg-[#0e2453]/85 text-[11px] font-semibold text-white">
                      {venue.block}
                    </span>
                  </div>

                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-[15px] font-semibold text-slate-950">{venue.venue_name}</h3>
                        <div className="text-xs text-slate-500 mt-0.5">{venue.venue_type}</div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-800 bg-slate-100 px-2 py-0.5 rounded tabular-nums shrink-0">
                        <Users className="w-3.5 h-3.5 text-slate-500" />
                        {venue.seating_capacity}
                      </span>
                    </div>

                    {equipNames && (
                      <p className="mt-2.5 text-xs text-slate-500 truncate">{equipNames}</p>
                    )}
                  </div>
                </div>

                <div className="px-4 py-3 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onViewSchedule(venue)}
                    className="px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-950 rounded-md inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    Schedule
                  </button>
                  <button
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => onBookVenue(venue)}
                    className="btn-brand px-3.5 py-1.5 text-xs font-semibold rounded-md inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>{isCube ? 'Reserve' : 'Book'}</span>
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
