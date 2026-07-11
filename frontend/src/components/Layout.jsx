import {
  BarChart3,
  Bell,
  Building2,
  ClipboardList,
  Home,
  LogOut,
  MapPin,
  Menu,
  Route,
  Users,
  Wallet,
  X
} from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../services/api.js";
import { flushQueue, queueSize } from "../services/offlineQueue.js";
import { useOnlineStatus } from "../hooks/useOnlineStatus.js";
import { appName } from "../services/platform.js";

const navItems = [
  { to: "/", label: "Dashboard", icon: Home },
  { to: "/workflow", label: "Field Work", icon: Route },
  { to: "/distributors", label: "Distributors", icon: Building2 },
  { to: "/history", label: "History", icon: ClipboardList },
  { to: "/tada", label: "TA/DA", icon: Wallet },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/admin", label: "Admin", icon: Users, roles: ["admin"] }
];

const mobilePrimary = ["/workflow", "/", "/history", "/tada"];

export const Layout = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const isOnline = useOnlineStatus();
  const [open, setOpen] = useState(false);
  const [pendingQueue, setPendingQueue] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const updateQueue = () => queueSize().then(setPendingQueue);
    updateQueue();
    window.addEventListener("offline-queue-change", updateQueue);
    return () => window.removeEventListener("offline-queue-change", updateQueue);
  }, []);

  useEffect(() => {
    const sync = async () => {
      if (!isOnline || pendingQueue === 0) return;
      setSyncing(true);
      await flushQueue(api);
      setPendingQueue(await queueSize());
      setSyncing(false);
    };
    sync();
  }, [isOnline, pendingQueue]);

  useEffect(() => {
    api.get("/notifications").then(({ data }) => setNotifications(data.notifications.slice(0, 3))).catch(() => {});
  }, [location.pathname]);

  const visibleNav = navItems.filter((item) => !item.roles || item.roles.includes(user?.role));
  const mobileNav = mobilePrimary.map((to) => visibleNav.find((item) => item.to === to)).filter(Boolean);

  const sidebar = (
    <aside className="flex h-full w-72 flex-col border-r border-slate-200 bg-white">
      <div className="flex min-h-16 items-center justify-between border-b border-slate-200 px-4">
        <div>
          <p className="text-base font-bold text-slate-950">{appName}</p>
          <p className="text-xs font-medium text-slate-500">{user?.name}</p>
        </div>
        <button className="rounded-md p-2 text-slate-600 lg:hidden" onClick={() => setOpen(false)} aria-label="Close sidebar">
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {visibleNav.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-semibold transition ${
                isActive ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              }`
            }
          >
            <Icon className="h-5 w-5" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="space-y-3 border-t border-slate-200 p-4">
        <div className={`rounded-md px-3 py-2 text-xs font-semibold ${isOnline ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
          <div className="flex items-center justify-between">
            <span>{isOnline ? "Online" : "Offline"}</span>
            <span>{syncing ? "Syncing" : `${pendingQueue} queued`}</span>
          </div>
          <p className="mt-1 text-[11px] font-medium opacity-80">{pendingQueue ? "Pending requests will retry automatically." : "All field data is current."}</p>
        </div>
        <button
          className="flex min-h-10 w-full items-center justify-center gap-2 rounded-md bg-slate-950 px-3 text-sm font-semibold text-white"
          onClick={logout}
        >
          <LogOut className="h-4 w-4" />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-slate-100 text-slate-950">
      <div className="lg:hidden">
        {open ? <div className="fixed inset-0 z-30 bg-slate-950/40" onClick={() => setOpen(false)} /> : null}
        <div className={`fixed inset-y-0 left-0 z-40 transition-transform ${open ? "translate-x-0" : "-translate-x-full"}`}>
          {sidebar}
        </div>
      </div>

      <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:block">{sidebar}</div>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-10 flex min-h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 pt-[env(safe-area-inset-top)] backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button className="rounded-md p-2 text-slate-600 lg:hidden" onClick={() => setOpen(true)} aria-label="Open sidebar">
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-sm font-semibold capitalize text-slate-500">{user?.role?.replace("_", " ")}</p>
              <h1 className="text-lg font-bold text-slate-950 sm:text-xl">{appName}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`hidden rounded-full px-3 py-1 text-xs font-bold sm:inline-flex ${isOnline ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
              {isOnline ? "Live" : "Offline"}
            </span>
            <div className="relative">
              <Bell className="h-5 w-5 text-slate-600" />
              {notifications.some((item) => !item.readAt) ? <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-rose-500" /> : null}
            </div>
            <MapPin className="h-5 w-5 text-brand-700" />
          </div>
        </header>

        {!isOnline ? (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-bold text-amber-800">
            Offline mode active. Drafts and JSON requests stay on this device until sync resumes.
          </div>
        ) : null}

        <main className="mx-auto max-w-7xl px-3 pb-28 pt-3 sm:px-5 sm:py-5 lg:px-8">
          <Outlet />
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-slate-200 bg-white px-1 pb-[env(safe-area-inset-bottom)] pt-1 shadow-[0_-10px_30px_rgba(15,23,42,0.08)] lg:hidden">
        {mobileNav.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex min-h-14 flex-col items-center justify-center gap-1 rounded-md px-1 text-[11px] font-bold ${
                isActive ? "bg-brand-50 text-brand-700" : "text-slate-600"
              }`
            }
          >
            <Icon className="h-5 w-5" />
            <span className="leading-none">{label === "Field Work" ? "Field" : label}</span>
          </NavLink>
        ))}
        <button
          className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-md px-1 text-[11px] font-bold text-slate-600"
          onClick={() => setOpen(true)}
        >
          <Menu className="h-5 w-5" />
          <span className="leading-none">More</span>
        </button>
      </nav>
    </div>
  );
};
