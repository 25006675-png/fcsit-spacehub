import React from 'react';
import { Bell, MailCheck, CheckCheck } from 'lucide-react';
import { apiFetch } from '../api';
import type { NotificationItem } from '../types';

interface Props {
  notifications: NotificationItem[];
  onRefresh: () => void;
}

export default function NotificationsPanel({ notifications, onRefresh }: Props) {
  const unread = notifications.filter((n) => !n.is_read).length;

  async function markRead(id: number) {
    await apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
    onRefresh();
  }

  async function markAllRead() {
    await apiFetch('/api/notifications/read-all', { method: 'PATCH' });
    onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-950 tracking-tight">Notifications</h1>
        {unread > 0 && (
          <button
            type="button"
            onClick={markAllRead}
            className="px-3.5 py-2 text-xs font-semibold text-[#0f2d5e] bg-white border border-slate-200 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 self-start cursor-pointer"
          >
            <CheckCheck className="w-4 h-4" />
            Mark All Read ({unread})
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          No notifications yet.
        </div>
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <div
              key={n.notification_id}
              onClick={() => !n.is_read && markRead(n.notification_id)}
              className={`bg-white border rounded-xl p-4 transition-colors ${
                n.is_read ? 'border-slate-200/90' : 'border-[#1746a2]/35 bg-blue-50/25 cursor-pointer'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${n.is_read ? 'bg-slate-100 text-slate-500' : 'bg-[#1746a2] text-white'}`}>
                  <Bell className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-950">{n.subject}</span>
                    <span className="text-[11px] font-mono text-slate-400 tabular-nums shrink-0">
                      {n.email_dispatch_timestamp.slice(0, 16)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.message}</p>
                  <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                      <MailCheck className="w-3.5 h-3.5" />
                      {n.delivery_status}
                    </span>
                    <span>{n.recipient_email}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
