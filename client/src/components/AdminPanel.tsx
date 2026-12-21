import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  Building2,
  Users,
  ClipboardList,
  Plus,
  Trash2,
  AlertTriangle,
  Wrench,
} from 'lucide-react';
import { apiFetch } from '../api';
import type { AuditLog, BlackoutDate, User, Venue } from '../types';

interface Props {
  user: User;
  venues: Venue[];
  onRefreshVenues: () => void;
}

export default function AdminPanel({ user, venues, onRefreshVenues }: Props) {
  const isSysAdmin = user.role === 'sys_admin';
  const [tab, setTab] = useState<'blackouts' | 'venues' | 'users' | 'audit'>('blackouts');

  const [blackouts, setBlackouts] = useState<BlackoutDate[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Blackout form
  const [boVenueId, setBoVenueId] = useState('');
  const [boReason, setBoReason] = useState('');
  const [boStart, setBoStart] = useState('');
  const [boEnd, setBoEnd] = useState('');
  const [boOverlapWarn, setBoOverlapWarn] = useState<any[]>([]);

  // New Venue form
  const [vName, setVName] = useState('');
  const [vBlock, setVBlock] = useState<'Block A' | 'Block B'>('Block A');
  const [vType, setVType] = useState<'Lecture Hall' | 'Computer Lab' | 'Auditorium' | 'Discussion Cube'>('Lecture Hall');
  const [vCap, setVCap] = useState('60');
  const [vLead, setVLead] = useState('3');

  // New Equipment inline
  const [eqVenueId, setEqVenueId] = useState<number>(venues[0]?.venue_id || 1);
  const [eqName, setEqName] = useState('');
  const [eqQty, setEqQty] = useState('1');

  // New User form
  const [uName, setUName] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uMatric, setUMatric] = useState('');
  const [uRole, setURole] = useState<'student' | 'venue_pic' | 'sys_admin'>('student');

  async function loadAll() {
    try {
      const [bRes, aRes] = await Promise.all([
        apiFetch<{ blackouts: BlackoutDate[] }>('/api/blackouts'),
        apiFetch<{ logs: AuditLog[] }>('/api/audit-logs'),
      ]);
      setBlackouts(bRes.blackouts);
      setAuditLogs(aRes.logs);
      if (isSysAdmin) {
        const uRes = await apiFetch<{ users: User[] }>('/api/users');
        setUsersList(uRes.users);
      }
    } catch (err: any) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleAddBlackout(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    setBoOverlapWarn([]);
    try {
      const res = await apiFetch<{ overlapping_bookings: any[] }>('/api/blackouts', {
        method: 'POST',
        body: JSON.stringify({
          venue_id: boVenueId ? Number(boVenueId) : null,
          reason: boReason,
          start_datetime: boStart,
          end_datetime: boEnd,
        }),
      });
      setBoReason('');
      setBoStart('');
      setBoEnd('');
      setMessage('Blackout period declared and applied to the live availability calendar.');
      if (res.overlapping_bookings?.length) {
        setBoOverlapWarn(res.overlapping_bookings);
      }
      loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleDeleteBlackout(id: number) {
    await apiFetch(`/api/blackouts/${id}`, { method: 'DELETE' });
    loadAll();
  }

  async function handleAddVenue(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await apiFetch('/api/venues', {
        method: 'POST',
        body: JSON.stringify({
          venue_name: vName,
          block: vBlock,
          venue_type: vType,
          seating_capacity: Number(vCap),
          lead_time_rule: Number(vLead),
        }),
      });
      setVName('');
      setMessage(`Added new venue "${vName}" to FCSIT directory.`);
      onRefreshVenues();
      loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function toggleVenueStatus(v: Venue) {
    const next = v.status === 'available' ? 'maintenance' : 'available';
    await apiFetch(`/api/venues/${v.venue_id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: next }),
    });
    onRefreshVenues();
    loadAll();
  }

  async function handleAddEquipment(e: React.FormEvent) {
    e.preventDefault();
    if (!eqName.trim()) return;
    await apiFetch(`/api/venues/${eqVenueId}/equipment`, {
      method: 'POST',
      body: JSON.stringify({ item_name: eqName, quantity: Number(eqQty), condition_status: 'Good' }),
    });
    setEqName('');
    setEqQty('1');
    setMessage('Equipment item added to inventory.');
    onRefreshVenues();
    loadAll();
  }

  async function handleDeleteEquipment(id: number) {
    await apiFetch(`/api/equipment/${id}`, { method: 'DELETE' });
    onRefreshVenues();
    loadAll();
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await apiFetch('/api/users', {
        method: 'POST',
        body: JSON.stringify({ full_name: uName, um_email: uEmail, matric_staff_id: uMatric, role: uRole }),
      });
      setUName('');
      setUEmail('');
      setUMatric('');
      setMessage('User account created (default password: password123).');
      loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleUpdateUser(id: number, patch: { role?: string; account_status?: string }) {
    await apiFetch(`/api/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    loadAll();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-950 tracking-tight">Faculty Administration</h1>
          <p className="text-sm text-slate-600 mt-1">
            Manage blackout periods, venue master records, AV equipment inventory, user roles, and audit trails.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-slate-200/60 p-1 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab('blackouts')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 tabular-nums transition-colors cursor-pointer ${
              tab === 'blackouts' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" /> Blackouts ({blackouts.length})
          </button>

          {isSysAdmin && (
            <>
              <button
                type="button"
                onClick={() => setTab('venues')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 tabular-nums transition-colors cursor-pointer ${
                  tab === 'venues' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" /> Venues ({venues.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('users')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 tabular-nums transition-colors cursor-pointer ${
                  tab === 'users' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-3.5 h-3.5" /> Users ({usersList.length})
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setTab('audit')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 tabular-nums transition-colors cursor-pointer ${
              tab === 'audit' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" /> Audit ({auditLogs.length})
          </button>
        </div>
      </div>

      {message && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
          {message}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
          {error}
        </div>
      )}
      {boOverlapWarn.length > 0 && (
        <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <strong>Overlap Warning:</strong> {boOverlapWarn.length} existing booking(s) fall within this blackout period:{' '}
            {boOverlapWarn.map((o) => `${o.booking_ref} (${o.venue_name}, ${o.booking_date})`).join(', ')}.
          </div>
        </div>
      )}

      {/* TAB 1: BLACKOUT DATES */}
      {tab === 'blackouts' && (
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          <form onSubmit={handleAddBlackout} className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Declare Maintenance / Exam Blackout</h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Venue</label>
              <select
                value={boVenueId}
                onChange={(e) => setBoVenueId(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="">All FCSIT Venues (Faculty-Wide)</option>
                {venues.map((v) => (
                  <option key={v.venue_id} value={v.venue_id}>
                    {v.venue_name} ({v.block})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Reason *</label>
              <input
                type="text"
                required
                value={boReason}
                onChange={(e) => setBoReason(e.target.value)}
                placeholder="e.g. Final Exam Week / Projector Servicing"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Start Date &amp; Time *</label>
                <input
                  type="datetime-local"
                  required
                  value={boStart}
                  onChange={(e) => setBoStart(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">End Date &amp; Time *</label>
                <input
                  type="datetime-local"
                  required
                  value={boEnd}
                  onChange={(e) => setBoEnd(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2 bg-[#0f2d5e] hover:bg-[#091d3e] text-white text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Declare Blackout Period
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Active &amp; Scheduled Blackouts</h2>
            {blackouts.length === 0 ? (
              <p className="text-xs text-slate-500">No blackout periods declared.</p>
            ) : (
              blackouts.map((b) => (
                <div key={b.blackout_id} className="p-3.5 border border-slate-200 rounded-lg flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-slate-900">{b.reason}</div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Scope: <strong>{b.venue_name ? `${b.venue_name} (${b.block})` : 'All FCSIT Venues'}</strong>
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 mt-1">
                      {b.start_datetime.replace('T', ' ')} → {b.end_datetime.replace('T', ' ')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteBlackout(b.blackout_id)}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                    title="Remove Blackout"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 2: VENUES & EQUIPMENT (SysAdmin) */}
      {tab === 'venues' && isSysAdmin && (
        <div className="space-y-5">
          <div className="grid lg:grid-cols-2 gap-5">
            <form onSubmit={handleAddVenue} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">Add New FCSIT Venue</h2>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={vName}
                  onChange={(e) => setVName(e.target.value)}
                  placeholder="Venue Name (e.g. Cybersecurity Lab)"
                  className="col-span-2 px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
                <select value={vBlock} onChange={(e) => setVBlock(e.target.value as any)} className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
                  <option value="Block A">Block A</option>
                  <option value="Block B">Block B</option>
                </select>
                <select value={vType} onChange={(e) => setVType(e.target.value as any)} className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
                  <option value="Lecture Hall">Lecture Hall</option>
                  <option value="Computer Lab">Computer Lab</option>
                  <option value="Auditorium">Auditorium</option>
                  <option value="Discussion Cube">Discussion Cube</option>
                </select>
                <input type="number" min={1} required value={vCap} onChange={(e) => setVCap(e.target.value)} placeholder="Capacity" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
                <input type="number" min={0} required value={vLead} onChange={(e) => setVLead(e.target.value)} placeholder="Lead time (days)" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              </div>
              <button type="submit" className="px-4 py-2 bg-[#0f2d5e] text-white text-xs font-semibold rounded-lg cursor-pointer">
                Add Venue Record
              </button>
            </form>

            <form onSubmit={handleAddEquipment} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">Add AV / Lab Equipment Item</h2>
              <select value={eqVenueId} onChange={(e) => setEqVenueId(Number(e.target.value))} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
                {venues.map((v) => (
                  <option key={v.venue_id} value={v.venue_id}>{v.venue_name} ({v.block})</option>
                ))}
              </select>
              <div className="flex gap-2">
                <input type="text" required value={eqName} onChange={(e) => setEqName(e.target.value)} placeholder="Equipment name (e.g. 4K Webcam)" className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg" />
                <input type="number" min={1} value={eqQty} onChange={(e) => setEqQty(e.target.value)} className="w-20 px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              </div>
              <button type="submit" className="px-4 py-2 bg-[#0f2d5e] text-white text-xs font-semibold rounded-lg cursor-pointer">
                Add Equipment
              </button>
            </form>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-3 px-4">Venue</th>
                    <th className="py-3 px-4">Type / Cap</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Equipment Inventory</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {venues.map((v) => (
                    <tr key={v.venue_id}>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {v.venue_name}
                        <div className="text-[11px] font-normal text-slate-500">{v.block} · {v.lead_time_rule}d lead</div>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{v.venue_type} ({v.seating_capacity})</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${v.status === 'available' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                          {v.status}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1">
                          {v.equipment.map((eq) => (
                            <span key={eq.equipment_id} className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 rounded text-[11px]">
                              {eq.item_name} x{eq.quantity}
                              <button type="button" onClick={() => handleDeleteEquipment(eq.equipment_id)} className="text-slate-400 hover:text-rose-600 cursor-pointer">×</button>
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => toggleVenueStatus(v)}
                          className="px-2.5 py-1 text-[11px] font-semibold border border-slate-300 rounded hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Wrench className="w-3 h-3" />
                          {v.status === 'available' ? 'Set Maintenance' : 'Set Available'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: USERS & ROLES (SysAdmin) */}
      {tab === 'users' && isSysAdmin && (
        <div className="space-y-5">
          <form onSubmit={handleCreateUser} className="bg-white border border-slate-200 rounded-xl p-5 grid sm:grid-cols-5 gap-2.5 items-end">
            <input type="text" required value={uName} onChange={(e) => setUName(e.target.value)} placeholder="Full Name" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <input type="email" required value={uEmail} onChange={(e) => setUEmail(e.target.value)} placeholder="UM Email" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <input type="text" required value={uMatric} onChange={(e) => setUMatric(e.target.value)} placeholder="Matric / Staff ID" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <select value={uRole} onChange={(e) => setURole(e.target.value as any)} className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
              <option value="student">Student / Organizer</option>
              <option value="venue_pic">Faculty Venue PIC</option>
              <option value="sys_admin">System Administrator</option>
            </select>
            <button type="submit" className="py-2 px-3 bg-[#0f2d5e] text-white text-xs font-semibold rounded-lg cursor-pointer">
              Create User
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Matric / Staff ID</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {usersList.map((u) => (
                    <tr key={u.user_id}>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{u.full_name}</div>
                        <div className="text-[11px] text-slate-500">{u.um_email}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-700">{u.matric_staff_id}</td>
                      <td className="py-3 px-4">
                        <select
                          value={u.role}
                          onChange={(e) => handleUpdateUser(u.user_id, { role: e.target.value })}
                          className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                        >
                          <option value="student">student</option>
                          <option value="venue_pic">venue_pic</option>
                          <option value="sys_admin">sys_admin</option>
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateUser(u.user_id, {
                              account_status: u.account_status === 'active' ? 'suspended' : 'active',
                            })
                          }
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                            u.account_status === 'active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {u.account_status}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: AUDIT TRAIL */}
      {tab === 'audit' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <tr key={log.audit_id}>
                    <td className="py-2.5 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">{log.created_at}</td>
                    <td className="py-2.5 px-4 font-medium text-slate-800 whitespace-nowrap">
                      {log.actor_name || 'System'}
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 text-[#0f2d5e] font-semibold">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
