import React, { useEffect, useState } from 'react';
import {
  Building2,
  ArrowRight,
  Calendar,
  FileText,
  ShieldCheck,
  CheckCircle2,
  Users,
  Clock,
  MapPin,
} from 'lucide-react';
import { apiFetch } from '../api';
import type { Venue } from '../types';

interface Props {
  onGoToLogin: () => void;
}

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Check Live Vacancy',
    desc: 'Inspect real-time room occupancy across FSKTM Blocks A and B from 08:00 to 22:00 before drafting proposals.',
    icon: Calendar,
  },
  {
    step: '02',
    title: 'Upload Proposal PDF',
    desc: 'Submit event details and attach a validated PDF proposal (up to 10 MB), or reserve Discussion Cubes instantly.',
    icon: FileText,
  },
  {
    step: '03',
    title: 'Automated Rule Checks',
    desc: 'Server-side engine blocks double-bookings, capacity overruns, blackout overlaps, and lead-time violations.',
    icon: ShieldCheck,
  },
  {
    step: '04',
    title: 'PIC Decision & Alert',
    desc: 'Faculty Venue PIC reviews proposals in one queue and issues digital approval or remarks with automatic email updates.',
    icon: CheckCircle2,
  },
];

export default function LandingPage({ onGoToLogin }: Props) {
  const [venues, setVenues] = useState<Venue[]>([]);

  useEffect(() => {
    apiFetch<{ venues: Venue[] }>('/api/venues')
      .then((res) => setVenues(res.venues))
      .catch(() => {});
  }, []);

  const featuredVenues = venues.slice(0, 6);
  const blockACount = venues.filter((v) => v.block === 'Block A').length || 7;
  const blockBCount = venues.filter((v) => v.block === 'Block B').length || 6;
  const totalCapacity = venues.reduce((sum, v) => sum + v.seating_capacity, 0) || 1008;

  return (
    <div className="min-h-screen bg-[#f6f8fb] text-slate-900 flex flex-col">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#0c234b] text-[#c89b3c] flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-950 tracking-tight leading-none">FCSIT SpaceHub</div>
              <div className="text-[11px] text-slate-500 mt-1 leading-none">
                Faculty of Computer Science &amp; IT, Universiti Malaya
              </div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-600">
            <a href="#campus" className="hover:text-slate-950 transition-colors">
              FSKTM Campus
            </a>
            <a href="#spaces" className="hover:text-slate-950 transition-colors">
              Spaces ({venues.length || 13})
            </a>
            <a href="#workflow" className="hover:text-slate-950 transition-colors">
              How It Works
            </a>
          </nav>

          <button
            type="button"
            onClick={onGoToLogin}
            className="px-4 py-2 bg-[#0c234b] hover:bg-[#091b3b] text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>Sign In</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Hero Section with Real FSKTM Universiti Malaya Photo */}
      <section className="relative bg-[#0c234b] text-white overflow-hidden">
        <img
          src="/images/fsktm-building.jpg"
          alt="Faculty of Computer Science and Information Technology (FSKTM), Universiti Malaya"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-45"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(95deg, rgba(9,27,59,0.96) 0%, rgba(12,35,75,0.86) 52%, rgba(12,35,75,0.45) 100%)',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-blue-100 mb-5">
              <MapPin className="w-3.5 h-3.5 text-[#c89b3c]" />
              <span>FSKTM Block A &amp; Block B · Universiti Malaya</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-white">
              Centralized Venue Booking for FCSIT Students &amp; Staff
            </h1>

            <p className="mt-5 text-base text-blue-100/90 leading-relaxed max-w-xl">
              Check live room availability across auditoriums, lecture halls, computer labs, and discussion cubes. Submit event proposals online with automated clash detection and transparent Venue PIC review.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onGoToLogin}
                className="px-5 py-3 bg-[#c89b3c] hover:bg-[#b88d32] text-[#091b3b] text-sm font-bold rounded-lg inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>Sign In with UM Account</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#spaces"
                className="px-5 py-3 bg-white/10 hover:bg-white/15 border border-white/20 text-white text-sm font-semibold rounded-lg transition-colors"
              >
                Explore Faculty Spaces
              </a>
            </div>

            <div className="mt-10 pt-6 border-t border-white/15 grid grid-cols-3 gap-6 max-w-lg tabular-nums">
              <div>
                <div className="text-2xl font-bold text-white">{venues.length || 13}</div>
                <div className="text-xs text-blue-200/85 mt-0.5">Bookable Rooms</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-white">{totalCapacity}</div>
                <div className="text-xs text-blue-200/85 mt-0.5">Total Seats</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-white">08:00–22:00</div>
                <div className="text-xs text-blue-200/85 mt-0.5">Daily Schedule</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Authentic FSKTM Campus Showcase */}
      <section id="campus" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-950 tracking-tight">Inside FSKTM, Universiti Malaya</h2>
            <p className="text-sm text-slate-600 mt-1">
              Dedicated strictly to internal faculty facilities across Block A and Block B.
            </p>
          </div>
          <span className="text-xs text-slate-500">Campus-wide halls (DTC, KPS) remain on UMPoint</span>
        </div>

        <div className="grid md:grid-cols-12 gap-4">
          <figure className="md:col-span-6 relative rounded-xl overflow-hidden bg-slate-200 h-72">
            <img
              src="/images/fsktm-block-a.jpg"
              alt="Interior of Block A, FSKTM Universiti Malaya"
              className="w-full h-full object-cover"
              loading="lazy"
            />
            <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-transparent text-white">
              <div className="text-sm font-bold">FSKTM Block A</div>
              <div className="text-xs text-slate-200 mt-0.5">
                {blockACount} venues · Main Auditorium, DK1–DK2, Micro Labs &amp; Discussion Cubes
              </div>
            </div>
          </figure>

          <figure className="md:col-span-3 relative rounded-xl overflow-hidden bg-slate-200 h-72">
            <img
              src="/images/fsktm-block-b.jpg"
              alt="Block B Building, FSKTM Universiti Malaya"
              className="w-full h-full object-cover"
              loading="lazy"
            />
            <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-transparent text-white">
              <div className="text-sm font-bold">FSKTM Block B</div>
              <div className="text-xs text-slate-200 mt-0.5">
                {blockBCount} venues · DK3–DK4, AI GPU Lab &amp; Study Pods
              </div>
            </div>
          </figure>

          <figure className="md:col-span-3 relative rounded-xl overflow-hidden bg-slate-200 h-72">
            <img
              src="/images/fsktm-linkbridge.jpg"
              alt="FSKTM Block A to Block B Linkbridge, Universiti Malaya"
              className="w-full h-full object-cover"
              loading="lazy"
            />
            <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-transparent text-white">
              <div className="text-sm font-bold">Block A–B Linkbridge</div>
              <div className="text-xs text-slate-200 mt-0.5">
                Unified live schedule connecting both faculty wings
              </div>
            </div>
          </figure>
        </div>
      </section>

      {/* Live Public Venue Preview */}
      <section id="spaces" className="bg-white border-y border-slate-200/80 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
            <div>
              <h2 className="text-2xl font-bold text-slate-950 tracking-tight">Featured Faculty Venues</h2>
              <p className="text-sm text-slate-600 mt-1">
                Live directory preview. Sign in to view the full interactive weekly calendar and book slots.
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToLogin}
              className="text-xs font-semibold text-[#0c234b] hover:underline inline-flex items-center gap-1 self-start cursor-pointer"
            >
              <span>View all {venues.length || 13} spaces</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {featuredVenues.map((v) => (
              <div
                key={v.venue_id}
                className="border border-slate-200/90 rounded-xl overflow-hidden bg-[#f6f8fb]/50 flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-36 bg-slate-200">
                    <img src={v.room_photo_url} alt={v.venue_name} className="w-full h-full object-cover" loading="lazy" />
                    <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-slate-950/60 to-transparent" />
                    <span className="absolute bottom-2 left-3 text-[11px] font-semibold text-white">
                      {v.block} · {v.venue_type}
                    </span>
                  </div>
                  <div className="p-4 bg-white">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-950">{v.venue_name}</h3>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded tabular-nums shrink-0">
                        <Users className="w-3 h-3 text-slate-500" /> {v.seating_capacity}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        {v.venue_type === 'Discussion Cube'
                          ? 'Instant reservation · No PDF'
                          : `${v.lead_time_rule}-day lead time · Proposal PDF`}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex justify-end">
                  <button
                    type="button"
                    onClick={onGoToLogin}
                    className="text-xs font-semibold text-[#0c234b] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    Sign in to book <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4-Step Booking Workflow */}
      <section id="workflow" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 w-full">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-slate-950 tracking-tight">From Discovery to Approval in Four Steps</h2>
          <p className="text-sm text-slate-600 mt-1">
            Replacing informal WhatsApp threads and manual spreadsheets with a transparent faculty pipeline.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {WORKFLOW_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="bg-white border border-slate-200/90 rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-9 h-9 rounded-lg bg-[#0c234b]/10 text-[#0c234b] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="font-mono text-xs font-bold text-slate-400 tabular-nums">{item.step}</span>
                </div>
                <h3 className="text-sm font-bold text-slate-950">{item.title}</h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Institutional Footer */}
      <footer className="mt-auto bg-[#0c234b] text-blue-200/80 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div>
            <div className="font-semibold text-white">FCSIT SpaceHub · Universiti Malaya</div>
            <div className="mt-1">
              Faculty of Computer Science &amp; Information Technology (FSKTM Blocks A &amp; B)
            </div>
          </div>
          <div className="text-blue-200/65">
            Campus photographs sourced from Wikimedia Commons (CC BY-SA).
          </div>
        </div>
      </footer>
    </div>
  );
}
