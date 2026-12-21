import React, { useEffect, useState } from 'react';
import { ArrowRight, Users } from 'lucide-react';
import { apiFetch } from '../api';
import type { Venue } from '../types';

interface Props {
  onGoToLogin: () => void;
}

const FACILITY_GALLERY = [
  { src: '/images/fsktm-dk1.jpg', label: 'Dewan Kuliah 1 (DK1)', tag: 'Block A' },
  { src: '/images/fsktm-dk2.jpg', label: 'Auditorium & DK2', tag: 'Block A' },
  { src: '/images/fsktm-mm1.jpg', label: 'Micro Lab (MM1)', tag: 'Block A' },
  { src: '/images/fsktm-foyerb.jpg', label: 'Foyer B Study Lounge', tag: 'Block B' },
];

export default function LandingPage({ onGoToLogin }: Props) {
  const [venues, setVenues] = useState<Venue[]>([]);

  useEffect(() => {
    apiFetch<{ venues: Venue[] }>('/api/venues')
      .then((res) => setVenues(res.venues))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-tech-light text-slate-900 flex flex-col">
      {/* Minimal Top Bar with Real UM Logo */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/images/um-logo.png"
              alt="Universiti Malaya"
              className="h-9 w-auto object-contain"
            />
            <div className="h-5 w-px bg-slate-200" />
            <span className="text-sm font-bold text-slate-950 tracking-tight">FCSIT SpaceHub</span>
          </div>

          <button
            type="button"
            onClick={onGoToLogin}
            className="btn-brand group px-4 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Sign In</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
          </button>
        </div>
      </header>

      {/* Architectural Dark Tech-Grid Hero with Real FSKTM Photo */}
      <section className="relative bg-tech-dark text-white overflow-hidden border-b border-slate-800">
        <img
          src="/images/fsktm-building.jpg"
          alt="Faculty of Computer Science and Information Technology, Universiti Malaya"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(95deg, rgba(14,36,83,0.95) 0%, rgba(14,36,83,0.78) 52%, rgba(23,70,162,0.30) 100%)',
          }}
        />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-24 lg:py-32">
          <div className="max-w-xl">
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.08] text-white">
              Book FSKTM spaces in minutes.
            </h1>

            <p className="mt-4 text-base text-slate-300">
              Live availability and digital approvals for Block A &amp; Block B.
            </p>

            <div className="mt-8 flex items-center gap-5">
              <button
                type="button"
                onClick={onGoToLogin}
                className="group px-5 py-3 bg-white hover:bg-slate-100 active:scale-[0.98] text-slate-950 text-sm font-semibold rounded-lg inline-flex items-center gap-2 transition-all duration-150 cursor-pointer"
              >
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
              <a
                href="#spaces"
                className="text-sm font-medium text-slate-300 hover:text-white transition-colors"
              >
                View spaces ↓
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Authentic FSKTM Facilities Gallery with Light Hover Motion */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 w-full">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FACILITY_GALLERY.map((item) => (
            <figure
              key={item.label}
              className="group card-lift relative rounded-xl overflow-hidden bg-slate-200 border border-slate-200/90 h-52"
            >
              <img
                src={item.src}
                alt={item.label}
                className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                loading="lazy"
              />
              <figcaption className="absolute inset-x-0 bottom-0 px-3.5 py-2.5 bg-[#0d1017]/80 text-white flex items-center justify-between text-xs">
                <span className="font-semibold">{item.label}</span>
                <span className="text-slate-300 text-[11px]">{item.tag}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Scannable Live Spaces Table */}
      <section id="spaces" className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 w-full">
        <div className="flex items-end justify-between gap-4 mb-4">
          <h2 className="text-lg font-bold text-slate-950">Available Spaces</h2>
          <button
            type="button"
            onClick={onGoToLogin}
            className="group text-xs font-semibold text-slate-800 hover:text-slate-950 inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Open live calendar</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
          </button>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-semibold">Room</th>
                  <th className="py-3 px-4 font-semibold">Block</th>
                  <th className="py-3 px-4 font-semibold">Type</th>
                  <th className="py-3 px-4 font-semibold">Seats</th>
                  <th className="py-3 px-4 text-right font-semibold" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {venues.map((v) => {
                  const isCube = v.venue_type === 'Discussion Cube';
                  return (
                    <tr key={v.venue_id} className="group hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4 font-semibold text-slate-950">{v.venue_name}</td>
                      <td className="py-3 px-4 text-slate-600">{v.block}</td>
                      <td className="py-3 px-4 text-slate-600">{v.venue_type}</td>
                      <td className="py-3 px-4 tabular-nums text-slate-700 font-medium">
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-slate-400" /> {v.seating_capacity}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={onGoToLogin}
                          className="font-semibold text-[#1746a2] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>{isCube ? 'Reserve' : 'Book'}</span>
                          <ArrowRight className="w-3 h-3 opacity-0 -translate-x-1 transition-all duration-150 group-hover:opacity-100 group-hover:translate-x-0" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Standard SaaS Multi-Column Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-8">
          <div className="grid grid-cols-2 md:grid-cols-12 gap-8 pb-10 border-b border-slate-100">
            <div className="col-span-2 md:col-span-4 space-y-3">
              <div className="flex items-center gap-3">
                <img
                  src="/images/um-logo.png"
                  alt="Universiti Malaya"
                  className="h-8 w-auto object-contain"
                />
                <div className="h-4 w-px bg-slate-200" />
                <span className="text-sm font-bold text-slate-950 tracking-tight">FCSIT SpaceHub</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed max-w-xs">
                Faculty of Computer Science &amp; Information Technology, Universiti Malaya, 50603 Kuala Lumpur.
              </p>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <div className="text-xs font-semibold text-slate-900">Spaces</div>
              <ul className="space-y-2 text-xs text-slate-500">
                <li>
                  <a href="#spaces" className="hover:text-[#1746a2] transition-colors">Auditorium</a>
                </li>
                <li>
                  <a href="#spaces" className="hover:text-[#1746a2] transition-colors">Lecture Halls</a>
                </li>
                <li>
                  <a href="#spaces" className="hover:text-[#1746a2] transition-colors">Computer Labs</a>
                </li>
                <li>
                  <a href="#spaces" className="hover:text-[#1746a2] transition-colors">Discussion Cubes</a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <div className="text-xs font-semibold text-slate-900">Portal</div>
              <ul className="space-y-2 text-xs text-slate-500">
                <li>
                  <button type="button" onClick={onGoToLogin} className="hover:text-[#1746a2] transition-colors cursor-pointer">
                    Sign In with UM Account
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onGoToLogin} className="hover:text-[#1746a2] transition-colors cursor-pointer">
                    Live Availability Calendar
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onGoToLogin} className="hover:text-[#1746a2] transition-colors cursor-pointer">
                    Venue PIC Approval Queue
                  </button>
                </li>
                <li>
                  <a
                    href="https://umpoint.um.edu.my/"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#1746a2] transition-colors"
                  >
                    UMPoint (Campus Venues)
                  </a>
                </li>
              </ul>
            </div>

            <div className="col-span-2 md:col-span-3 space-y-2.5">
              <div className="text-xs font-semibold text-slate-900">Faculty Office</div>
              <ul className="space-y-2 text-xs text-slate-500">
                <li>
                  <a
                    href="https://fsktm.um.edu.my/"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#1746a2] transition-colors"
                  >
                    fsktm.um.edu.my
                  </a>
                </li>
                <li>FSKTM General Office, Block A</li>
                <li className="tabular-nums">Operating Hours: 08:00–22:00</li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-400">
            <span>© 2026 FCSIT SpaceHub, Universiti Malaya</span>
            <span>Blocks A &amp; B Internal Facilities</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
