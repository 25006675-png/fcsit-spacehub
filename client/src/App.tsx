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
  ChevronRight,
} from 'lucide-react';
import { apiFetch, getToken, setToken } from './api';
import type { Booking, NotificationItem, User, Venue } from './types';
import LoginView from './components/LoginView';
import LandingPage from './components/LandingPage';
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

const VIEW_TITLES: Record<NavView, string> = {
  directory: 'Room Directory',
  calendar: 'Live Availability Calendar',
  'my-bookings': 'My Bookings',
  'pic-queue': 'PIC Approval Queue',
  admin: 'Faculty Administration',
  notifications: 'Notifications & Email Log',
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [showLogin, setShowLogin] = useState(false);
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
    setShowLogin(false);
    setBookings([]);
    setNotifications([]);
  }

  if (booting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f6f8fb] text-slate-500 text-sm">
        Loading FCSIT SpaceHub...
      </div>
    );
  }

  if (!user) {
    if (!showLogin) {
      return <LandingPage onGoToLogin={() => setShowLogin(true)} />;
    }
    return <LoginView onSuccess={handleLoginSuccess} onBackToHome={() => setShowLogin(false)} />;
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const pendingCount = bookings.filter((b) => b.booking_status === 'Pending').length;
  const isStaff = user.role === 'venue_pic' || user.role === 'sys_admin';

  const navGroups: Array<{
    group: string;
    items: Array<{ id: NavView; label: string; icon: any; badge?: number; visible: boolean }>;
  }> = [
    {
      group: 'Spaces',
      items: [
        { id: 'directory', label: 'Room Directory', icon: Building2, visible: true },
        { id: 'calendar', label: 'Live Calendar', icon: Calendar, visible: true },
      ],
    },
    {
      group: 'Reservations',
      items: [
        { id: 'my-bookings', label: 'My Bookings', icon: FileCheck2, visible: true },
        {
          id: 'notifications',
          label: 'Notifications',
          icon: Bell,
          badge: unreadCount || undefined,
          visible: true,
        },
      ],
    },
    {
      group: 'Governance',
      items: [
        {
          id: 'pic-queue',
          label: 'PIC Approval Queue',
          icon: ShieldCheck,
          badge: pendingCount || undefined,
          visible: isStaff,
        },
        {
          id: 'admin',
          label: 'Administration',
          icon: Settings,
          visible: isStaff,
        },
      ],
    },
  ];

  const initials = user.full_name
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-[#f6f8fb]">
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#0c234b] text-white flex flex-col transition-transform duration-200 lg:translate-x-0 lg:static shrink-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#c89b3c] text-[#091d3e] flex items-center justify-center">
              <Building2 className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight leading-none">FCSIT SpaceHub</div>
              <div className="text-[11px] text-blue-200/80 mt-1 leading-none">FSKTM Blocks A &amp; B</div>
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

        {/* Primary Action */}
        <div className="p-4 pb-2">
          <button
            type="button"
            onClick={() => {
              setBookingModalState({ open: true, venue: venues[0] });
              setMobileOpen(false);
            }}
            className="w-full py-2.5 px-3.5 bg-[#c89b3c] hover:bg-[#b88d32] text-[#091d3e] text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            New Venue Booking
          </button>
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 px-3 py-3 space-y-5 overflow-y-auto">
          {navGroups.map((g) => {
            const visibleItems = g.items.filter((i) => i.visible);
            if (visibleItems.length === 0) return null;
            return (
              <div key={g.group}>
                <div className="px-3 mb-1.5 text-[11px] font-medium text-blue-300/60">
                  {g.group}
                </div>
                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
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
                        className={`w-full px-3 py-2 rounded-lg text-[13px] font-medium flex items-center justify-between transition-colors cursor-pointer ${
                          active
                            ? 'bg-white text-[#0c234b] font-semibold'
                            : 'text-blue-100/85 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className={`w-4 h-4 ${active ? 'text-[#0c234b]' : 'text-blue-300/80'}`} />
                          {item.label}
                        </span>
                        {item.badge ? (
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold tabular-nums leading-none ${
                              active ? 'bg-[#0c234b] text-white' : 'bg-[#c89b3c] text-[#091d3e]'
                            }`}
                          >
                            {item.badge}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* User Profile Footer */}
        <div className="p-3.5 border-t border-white/10 bg-[#091b3b]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-white/15 text-white text-xs font-bold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white truncate">{user.full_name}</div>
              <div className="text-[11px] text-blue-200/75 truncate">{ROLE_LABELS[user.role]}</div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className="p-1.5 rounded-md text-blue-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Contextual Top Bar */}
        <header className="h-16 bg-white border-b border-slate-200/90 px-4 lg:px-8 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-slate-200 text-slate-700"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
              <span className="hidden sm:inline font-medium">FCSIT SpaceHub</span>
              <ChevronRight className="w-3.5 h-3.5 hidden sm:inline text-slate-300" />
              <span className="font-semibold text-slate-900">{VIEW_TITLES[view]}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-700 tabular-nums">
              {user.matric_staff_id}
            </span>
            <button
              type="button"
              onClick={() => setView('notifications')}
              className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-600 ring-2 ring-white" />
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-7 max-w-7xl w-full mx-auto">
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

          {view === 'pic-queue' && isStaff && (
            <PicDashboard bookings={bookings} onRefresh={loadData} />
          )}

          {view === 'admin' && isStaff && (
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
