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
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Notifications &amp; Automated Email Log</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Real-time booking alerts and Email Notification Service dispatch records.
          </p>
        </div>
        {unread > 0 && (
          <button
            type="button"
            onClick={markAllRead}
            className="px-3.5 py-2 text-xs font-semibold text-[#0f2d5e] bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 self-start cursor-pointer"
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
                n.is_read ? 'border-slate-200' : 'border-[#0f2d5e]/40 bg-blue-50/30 cursor-pointer'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${n.is_read ? 'bg-slate-100 text-slate-500' : 'bg-[#0f2d5e] text-white'}`}>
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{n.subject}</span>
                      {!n.is_read && (
                        <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-[#0f2d5e] text-white">
                          New
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-700 mt-1 leading-relaxed">{n.message}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                        <MailCheck className="w-3.5 h-3.5" />
                        Email {n.delivery_status} to {n.recipient_email}
                      </span>
                      <span className="font-mono">{n.email_dispatch_timestamp}</span>
                    </div>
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
