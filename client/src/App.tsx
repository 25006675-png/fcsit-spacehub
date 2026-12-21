import React, { useEffect, useState } from 'react';
import {
  Building2,
  Calendar,
  FileCheck2,
  ShieldCheck,
  Settings,
  Bell,
  LogOut,
  Plus,
  Menu,
  X,
} from 'lucide-react';
import { apiFetch, getToken, setToken } from './api';
import type { Booking, NotificationItem, User, Venue } from './types';
import LoginView from './components/LoginView';
import RoomDirectory from './components/RoomDirectory';
import LiveCalendar from './components/LiveCalendar';
import BookingModal from './components/BookingModal';
import MyBookings from './components/MyBookings';
import PicDashboard from './components/PicDashboard';
import AdminPanel from './components/AdminPanel';
import NotificationsPanel from './components/NotificationsPanel';

type NavView = 'directory' | 'calendar' | 'my-bookings' | 'pic-queue' | 'admin' | 'notifications';

const ROLE_LABELS: Record<string, string> = {
  student: 'Student / Organizer',
  venue_pic: 'Faculty Venue PIC',
  sys_admin: 'System Administrator',
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [booting, setBooting] = useState(true);
  const [view, setView] = useState<NavView>('directory');
  const [mobileOpen, setMobileOpen] = useState(false);

  const [venues, setVenues] = useState<Venue[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [calendarVenueId, setCalendarVenueId] = useState<number | null>(null);
  const [bookingModalState, setBookingModalState] = useState<{
    open: boolean;
    venue?: Venue | null;
    date?: string;
    startTime?: string;
    endTime?: string;
  }>({ open: false });

  async function loadData() {
    const [vRes, bRes, nRes] = await Promise.all([
      apiFetch<{ venues: Venue[] }>('/api/venues'),
      apiFetch<{ bookings: Booking[] }>('/api/bookings'),
      apiFetch<{ notifications: NotificationItem[] }>('/api/notifications'),
    ]);
    setVenues(vRes.venues);
    setBookings(bRes.bookings);
    setNotifications(nRes.notifications);
  }

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setBooting(false);
      return;
    }
    apiFetch<{ user: User }>('/api/auth/me')
      .then((res) => {
        setUser(res.user);
        if (res.user.role === 'venue_pic') setView('pic-queue');
        return loadData();
      })
      .catch(() => setToken(null))
      .finally(() => setBooting(false));
  }, []);

  async function handleLoginSuccess(loggedInUser: User) {
    setUser(loggedInUser);
    setView(loggedInUser.role === 'venue_pic' ? 'pic-queue' : 'directory');
    await loadData();
  }

  function handleLogout() {
    setToken(null);
    setUser(null);
    setBookings([]);
    setNotifications([]);
  }

  if (booting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f6f9] text-slate-600 text-sm">
        Loading FCSIT SpaceHub...
      </div>
    );
  }

  if (!user) {
    return <LoginView onSuccess={handleLoginSuccess} />;
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const pendingCount = bookings.filter((b) => b.booking_status === 'Pending').length;

  const navItems: Array<{ id: NavView; label: string; icon: any; badge?: number; visible: boolean }> = [
    { id: 'directory', label: 'Room Directory', icon: Building2, visible: true },
    { id: 'calendar', label: 'Live Calendar', icon: Calendar, visible: true },
    { id: 'my-bookings', label: 'My Bookings', icon: FileCheck2, visible: true },
    {
      id: 'pic-queue',
      label: 'PIC Approval Queue',
      icon: ShieldCheck,
      badge: pendingCount || undefined,
      visible: user.role === 'venue_pic' || user.role === 'sys_admin',
    },
    {
      id: 'admin',
      label: 'Administration',
      icon: Settings,
      visible: user.role === 'venue_pic' || user.role === 'sys_admin',
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: unreadCount || undefined,
      visible: true,
    },
  ];

  return (
    <div className="min-h-screen flex bg-[#f4f6f9]">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#0f2d5e] text-white flex flex-col transition-transform lg:translate-x-0 lg:static ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#c89b3c] text-[#091d3e] flex items-center justify-center font-bold">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight">FCSIT SpaceHub</div>
              <div className="text-[11px] text-blue-200">FSKTM Blocks A &amp; B</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1 text-blue-200 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3">
          <button
            type="button"
            onClick={() => {
              setBookingModalState({ open: true, venue: venues[0] });
              setMobileOpen(false);
            }}
            className="w-full py-2.5 px-3 bg-[#c89b3c] hover:bg-[#b5892f] text-[#091d3e] text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Venue Booking
          </button>
        </div>

        <nav className="flex-1 px-3 py-2 space-y-1">
          {navItems
            .filter((item) => item.visible)
            .map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setView(item.id);
                    setMobileOpen(false);
                  }}
                  className={`w-full px-3 py-2.5 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                    active ? 'bg-white text-[#0f2d5e]' : 'text-blue-100 hover:bg-white/10'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {item.badge ? (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        active ? 'bg-[#0f2d5e] text-white' : 'bg-[#c89b3c] text-[#091d3e]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="text-xs font-semibold text-white truncate">{user.full_name}</div>
          <div className="text-[11px] text-blue-200 truncate">{user.um_email}</div>
          <div className="mt-1.5 inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-white/15 text-blue-100">
            {ROLE_LABELS[user.role]}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 w-full py-2 px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-blue-100 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Mobile/Utility Bar */}
        <header className="h-14 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-slate-200 text-slate-700"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-semibold text-slate-500">
              Universiti Malaya · Faculty of Computer Science &amp; Information Technology
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setView('notifications')}
              className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-600" />
              )}
            </button>
            <span className="hidden sm:inline-block text-xs font-semibold text-slate-800">
              {user.matric_staff_id}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">
          {view === 'directory' && (
            <RoomDirectory
              venues={venues}
              onBookVenue={(venue) => setBookingModalState({ open: true, venue })}
              onViewSchedule={(venue) => {
                setCalendarVenueId(venue.venue_id);
                setView('calendar');
              }}
            />
          )}

          {view === 'calendar' && (
            <LiveCalendar
              venues={venues}
              initialVenueId={calendarVenueId}
              onSelectSlot={(venue, date, startTime, endTime) =>
                setBookingModalState({ open: true, venue, date, startTime, endTime })
              }
            />
          )}

          {view === 'my-bookings' && (
            <MyBookings
              bookings={
                user.role === 'student'
                  ? bookings
                  : bookings.filter((b) => b.applicant_id === user.user_id)
              }
              onRefresh={loadData}
              onNewBooking={() => setBookingModalState({ open: true, venue: venues[0] })}
            />
          )}

          {view === 'pic-queue' && (user.role === 'venue_pic' || user.role === 'sys_admin') && (
            <PicDashboard bookings={bookings} onRefresh={loadData} />
          )}

          {view === 'admin' && (user.role === 'venue_pic' || user.role === 'sys_admin') && (
            <AdminPanel user={user} venues={venues} onRefreshVenues={loadData} />
          )}

          {view === 'notifications' && (
            <NotificationsPanel notifications={notifications} onRefresh={loadData} />
          )}
        </main>
      </div>

      {/* Booking Modal */}
      {bookingModalState.open && (
        <BookingModal
          venues={venues}
          user={user}
          initialVenue={bookingModalState.venue}
          initialDate={bookingModalState.date}
          initialStartTime={bookingModalState.startTime}
          initialEndTime={bookingModalState.endTime}
          onClose={() => setBookingModalState({ open: false })}
          onCreated={loadData}
        />
      )}
    </div>
  );
}
