import { Suspense, useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  HiOutlineHome,
  HiOutlineCalendarDays,
  HiOutlineArrowRightOnRectangle,
  HiOutlineBuildingOffice2,
  HiOutlineTag,
  HiOutlineSparkles,
  HiOutlineBanknotes,
  HiOutlineUserGroup,
  HiOutlineBell,
  HiOutlineMagnifyingGlass,
  HiBars3,
  HiXMark,
  HiChevronDown,
} from "react-icons/hi2";
import { PiSwimmingPool } from "react-icons/pi";
import { ROLES, useRole } from "../../auth/roles";
import { SampleBadge } from "../ui";
import { cx } from "../../lib/format";

export const NAV = [
  { to: "/", label: "Dashboard", icon: HiOutlineHome, perm: "dashboard.view", end: true },
  {
    label: "Bookings",
    icon: HiOutlineCalendarDays,
    perm: "bookings.view",
    children: [
      { to: "/bookings/calendar", label: "Booking Calendar", perm: "bookings.view" },
      { to: "/bookings", label: "Reservations", perm: "bookings.view", end: true },
      { to: "/bookings/new", label: "New Booking", perm: "bookings.manage" },
    ],
  },
  { to: "/front-desk", label: "Check-in / Check-out", icon: HiOutlineArrowRightOnRectangle, perm: "frontdesk.use" },
  { to: "/rooms", label: "Room Operations", icon: HiOutlineBuildingOffice2, perm: "rooms.view" },
  { to: "/rates", label: "Rates & Inventory", icon: HiOutlineTag, perm: "rates.view" },
  { to: "/pool", label: "Pool & Day Passes", icon: PiSwimmingPool, perm: "pool.view" },
  { to: "/events", label: "Events & Weddings", icon: HiOutlineSparkles, perm: "events.view" },
  { to: "/payments", label: "Payments & Accounts", icon: HiOutlineBanknotes, perm: "payments.view" },
  { to: "/guests", label: "Guests", icon: HiOutlineUserGroup, perm: "guests.view" },
];

function Brand() {
  return (
    <div className="flex flex-col items-center px-6 pb-6 pt-7 text-center">
      <img src="/logo.png" alt="" className="h-14 w-14 object-contain" />
      <p className="mt-2 font-heading text-[22px] leading-none tracking-[0.06em] text-gold-light">THE ROYAL LUSH</p>
      <p className="mt-1.5 text-[11px] tracking-[0.42em] text-gold-light/80">RESORT</p>
    </div>
  );
}

function NavItems({ onNavigate }) {
  const { can } = useRole();
  const { pathname } = useLocation();
  const [openGroup, setOpenGroup] = useState(pathname.startsWith("/bookings") ? "Bookings" : null);
  const link = (active) =>
    cx(
      "flex h-11 items-center gap-3 rounded-xl px-3.5 text-[15px] transition-colors",
      active ? "bg-forest-600/70 text-white shadow-[inset_0_0_0_1px_rgba(227,207,164,0.25)]" : "text-white/80 hover:bg-white/8 hover:text-white"
    );
  return (
    <ul className="flex flex-col gap-1 px-3">
      {NAV.filter((n) => can(n.perm)).map((n) => {
        if (n.children) {
          const kids = n.children.filter((c) => can(c.perm));
          const active = pathname.startsWith("/bookings");
          const open = openGroup === n.label || active;
          return (
            <li key={n.label}>
              <button type="button" aria-expanded={open} onClick={() => setOpenGroup(open && !active ? null : n.label)} className={cx(link(false), "w-full justify-between", active && "text-white")}>
                <span className="flex items-center gap-3">
                  <n.icon aria-hidden className="text-xl" />
                  {n.label}
                </span>
                <HiChevronDown aria-hidden className={cx("transition-transform", open && "rotate-180")} />
              </button>
              {open && (
                <ul className="mt-1 flex flex-col gap-0.5 pl-11">
                  {kids.map((c) => (
                    <li key={c.to}>
                      <NavLink to={c.to} end={c.end} onClick={onNavigate} className={({ isActive }) => cx("flex h-9 items-center rounded-lg px-3 text-sm transition-colors", isActive ? "bg-white/12 text-white" : "text-white/70 hover:text-white")}>
                        {c.label}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        }
        return (
          <li key={n.to}>
            <NavLink to={n.to} end={n.end} onClick={onNavigate} className={({ isActive }) => link(isActive)}>
              <n.icon aria-hidden className="text-xl" />
              {n.label}
            </NavLink>
          </li>
        );
      })}
    </ul>
  );
}

function Sidebar({ onNavigate }) {
  return (
    <nav aria-label="Main" className="relative flex h-full flex-col overflow-hidden bg-gradient-to-b from-forest-800 to-forest-950">
      <Brand />
      <div className="mx-6 mb-4 h-px bg-gold/25" aria-hidden />
      <div className="relative z-10 flex-1 overflow-y-auto pb-40">
        <NavItems onNavigate={onNavigate} />
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56" aria-hidden>
        <img src="/sidebar-resort.png" alt="" className="h-full w-full object-cover opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-b from-forest-950 via-forest-950/40 to-forest-950/70" />
        <p className="absolute inset-x-0 bottom-5 text-center text-sm leading-snug text-white/85">
          The Royal Lush Resort
          <br />
          Operations Portal
        </p>
      </div>
    </nav>
  );
}

function UserMenu() {
  const { role, user, setRole } = useRole();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-2 hover:bg-forest-50">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-forest-800 text-sm font-medium text-white">{user.initials}</span>
        <span className="hidden text-left leading-tight md:block">
          <span className="block text-sm font-medium text-ink">{user.name}</span>
          <span className="block text-xs text-muted">{user.label}</span>
        </span>
        <HiChevronDown aria-hidden className="text-muted" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-40 mt-2 w-64 rounded-2xl border border-line bg-white p-2 shadow-xl">
          <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-muted">View as (sample data)</p>
          {Object.entries(ROLES).map(([key, r]) => (
            <button
              key={key}
              type="button"
              role="menuitemradio"
              aria-checked={role === key}
              onClick={() => {
                setRole(key);
                setOpen(false);
              }}
              className={cx("flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm hover:bg-forest-50", role === key && "bg-forest-50 font-medium text-forest-800")}
            >
              <span>
                {r.label}
                <span className="block text-xs font-normal text-muted">{r.name}</span>
              </span>
              {role === key && <span aria-hidden>✓</span>}
            </button>
          ))}
          <p className="px-3 pb-2 pt-1 text-xs text-muted">Real sign-in arrives with the backend.</p>
        </div>
      )}
    </div>
  );
}

function TopBar({ onMenu }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  return (
    <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-page/90 px-4 py-3 backdrop-blur sm:px-8">
      <button type="button" onClick={onMenu} aria-label="Open menu" className="flex h-10 w-10 items-center justify-center rounded-xl text-xl text-forest-800 hover:bg-forest-50 lg:hidden">
        <HiBars3 aria-hidden />
      </button>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          navigate(`/bookings?q=${encodeURIComponent(q)}`);
        }}
        className="relative hidden max-w-md flex-1 md:block"
      >
        <label htmlFor="global-search" className="sr-only">
          Search bookings, guests or rooms
        </label>
        <HiOutlineMagnifyingGlass aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg text-muted" />
        <input id="global-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search booking, guest, room…" className="h-11 w-full rounded-xl border border-line bg-white pl-10 pr-3 text-[15px] outline-none focus:border-forest-600 focus:ring-2 focus:ring-forest-600/15" />
      </form>
      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <SampleBadge />
        <button type="button" aria-label="Notifications" className="relative flex h-10 w-10 items-center justify-center rounded-xl text-xl text-forest-800 hover:bg-forest-50">
          <HiOutlineBell aria-hidden />
          <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#d9534f]" aria-hidden />
        </button>
        <UserMenu />
      </div>
    </header>
  );
}

export default function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  return (
    <div className="min-h-screen lg:pl-[264px]">
      <a href="#main" className="fixed left-3 top-3 z-[70] -translate-y-20 rounded-xl bg-forest-800 px-4 py-2 text-white focus:translate-y-0">
        Skip to content
      </a>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] lg:block">
        <Sidebar />
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-forest-950/40" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[280px]">
            <Sidebar onNavigate={() => setMobileOpen(false)} />
            <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close menu" className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-xl text-white">
              <HiXMark aria-hidden />
            </button>
          </div>
        </div>
      )}
      <TopBar onMenu={() => setMobileOpen(true)} />
      <main id="main" tabIndex={-1} className="px-4 py-7 outline-none sm:px-8">
        <Suspense fallback={<p role="status" className="p-6">Loading page…</p>}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}

