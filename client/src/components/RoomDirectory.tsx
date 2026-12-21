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
  CornerDownLeft,
  Loader2,
} from 'lucide-react';
import { apiFetch } from '../api';
import type { Venue } from '../types';

interface Props {
  venues: Venue[];
  onBookVenue: (venue: Venue) => void;
  onViewSchedule: (venue: Venue) => void;
}

const VENUE_TYPES = ['All', 'Auditorium', 'Lecture Hall', 'Computer Lab', 'Discussion Cube'] as const;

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

function isNaturalLanguageQuery(q: string): boolean {
  const trimmed = q.trim();
  if (!trimmed) return false;
  const words = trimmed.split(/\s+/);
  if (words.length >= 3) return true;
  return /\b(for|need|with|best|seats|students|workshop|hackathon|seminar|talk|study|meeting|gpu|quiet)\b/i.test(
    trimmed
  );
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
  const [aiResult, setAiResult] = useState<{ recommendation: string; poweredBy: string; query: string } | null>(null);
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

  const showSmartHint = search.trim().length > 0 && (isNaturalLanguageQuery(search) || filtered.length === 0);

  async function runSmartSearch(queryText: string) {
    if (!queryText.trim()) return;
    setAiLoading(true);
    setAiError('');
    try {
      const res = await apiFetch<{ recommendation: string; poweredBy: string }>('/api/ai/recommend', {
        method: 'POST',
        body: JSON.stringify({ query: queryText.trim() }),
      });
      setAiResult({ ...res, query: queryText.trim() });
    } catch (err: any) {
      setAiError(err.message);
    } finally {
      setAiLoading(false);
    }
  }

  function handleSearchChange(val: string) {
    setSearch(val);
    if (!val.trim()) {
      setAiResult(null);
      setAiError('');
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!search.trim()) return;
    if (isNaturalLanguageQuery(search) || filtered.length === 0) {
      runSmartSearch(search);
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

      {/* Level 2: Large Elevated Hybrid Search Bar (Automatic Keyword + Natural Language) */}
      <div className="space-y-3">
        <form onSubmit={handleSearchSubmit} className="relative">
          <div className="relative flex items-center bg-white border border-slate-300/90 rounded-xl shadow-[0_2px_8px_-3px_rgba(15,23,42,0.08)] focus-within:border-[#1746a2] focus-within:ring-4 focus-within:ring-[#1746a2]/10 transition-all">
            {aiLoading ? (
              <Loader2 className="w-5 h-5 text-[#1746a2] animate-spin absolute left-4" />
            ) : (
              <Search className="w-5 h-5 text-slate-400 absolute left-4" />
            )}
            <input
              type="text"
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder='Search rooms by name, equipment, or describe your event (e.g. "workshop for 35 students with GPU")'
              className="w-full h-13 pl-12 pr-28 text-[15px] text-slate-900 placeholder:text-slate-400 bg-transparent rounded-xl focus:outline-none"
            />
            <div className="absolute right-3 flex items-center gap-1.5">
              {search && (
                <button
                  type="button"
                  onClick={() => handleSearchChange('')}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
                  title="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              {showSmartHint && !aiLoading && (
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                  title="Press Enter for smart room matching"
                >
                  <span>Enter</span>
                  <CornerDownLeft className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </form>

        {/* Secondary Filter Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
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

          <div className="flex items-center gap-2">
            <select
              value={block}
              onChange={(e) => setBlock(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium border border-slate-300/90 rounded-lg bg-white text-slate-800 focus:outline-none focus:border-[#1746a2]"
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
              className="w-24 px-3 py-1.5 text-xs border border-slate-300/90 rounded-lg bg-white focus:outline-none focus:border-[#1746a2] tabular-nums"
            />
          </div>
        </div>

        {aiError && <p className="text-xs text-rose-700">{aiError}</p>}

        {/* Blended Top Answer Card (only appears when natural-language query is submitted) */}
        {aiResult && (
          <div className="p-4 bg-white border border-blue-200/90 rounded-xl shadow-[0_2px_10px_-4px_rgba(23,70,162,0.14)]">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-xs font-semibold text-[#1746a2]">
                Best matches for &ldquo;{aiResult.query}&rdquo;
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

      {/* Level 3: Horizontal Listing Rows or Card Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <p className="text-sm font-medium text-slate-800">No direct keyword matches</p>
          {search.trim() && !aiResult && (
            <button
              type="button"
              onClick={() => runSmartSearch(search)}
              className="btn-brand px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer"
            >
              Find best matching room for &ldquo;{search}&rdquo;
            </button>
          )}
          <div>
            <button
              type="button"
              onClick={() => {
                setBlock('All');
                setVenueType('All');
                setMinCap('');
                handleSearchChange('');
              }}
              className="mt-1 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Reset filters
            </button>
          </div>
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

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-slate-950 leading-snug">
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

                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-0.5 text-[13px] font-medium text-slate-600 tabular-nums">
                    <span>{venue.block}</span>
                    <span>{venue.venue_type}</span>
                    <span className="inline-flex items-center gap-1 text-slate-800">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      {venue.seating_capacity} seats
                    </span>
                  </div>

                  {equipNames && (
                    <p className="mt-1.5 text-[13px] text-slate-500 truncate">
                      {equipNames}
                      {extraEquip > 0 ? `, +${extraEquip} more` : ''}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                  <button
                    type="button"
                    onClick={() => onViewSchedule(venue)}
                    className="px-3.5 py-2 text-[13px] font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                  >
                    Schedule
                  </button>
                  <button
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => onBookVenue(venue)}
                    className="btn-brand min-w-[90px] px-4 py-2 text-[13px] font-semibold rounded-lg cursor-pointer text-center"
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
