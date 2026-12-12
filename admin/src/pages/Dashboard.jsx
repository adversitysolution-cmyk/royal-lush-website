// Screen 1 — role-specific dashboard (docs/DASHBOARDS.md §4, mockups 7 and 1).
import { useCallback, useMemo, useState } from "react";
import { HiOutlineArrowDownTray } from "react-icons/hi2";
import { getDashboard, getToday, listBookings } from "../api";
import { useApi } from "../api/useApi";
import { useRole } from "../auth/roles";
import { Button, ErrorNote, useToast } from "../components/ui";
import BookingDrawer from "../components/booking/BookingDrawer";
import { DateControl } from "../components/dashboard/parts";
import OperationsView, { OperationsSkeleton } from "../components/dashboard/OperationsView";
import { avgPrev7 } from "../components/dashboard/stays";
import ReceptionView, { ReceptionSkeleton } from "../components/dashboard/ReceptionView";
import AccountsView, { AccountsSkeleton } from "../components/dashboard/AccountsView";
import { addDays, formatFullDate } from "../lib/dates";
import { formatPercent } from "../lib/format";

const SUBTITLES = {
  owner: "Executive overview",
  manager: "Operations overview",
  reception: "Front desk",
  accounts: "Finance overview",
};

const DEPARTING = new Set(["hold", "pending_approval", "confirmed", "checked_in", "checked_out"]);

function exportSummary(d, departures) {
  const rupees = (p) => Math.round(p / 100);
  const rows = [
    ["Metric", "Value"],
    ["Date", d.date],
    ["Total rooms", d.rooms.total],
    ["Occupied rooms", d.rooms.occupied],
    ["Occupancy", formatPercent(d.rooms.occupancy)],
    ["Occupancy, previous 7-day average", formatPercent(avgPrev7(d.trend))],
    ["Out of service", d.rooms.outOfService],
    ["Arrivals", d.arrivals.length],
    ["Departures", departures.length],
    ["Revenue received on date (INR)", rupees(d.revenueToday)],
    ["ADR (INR)", rupees(d.adr)],
    ["Revenue 30 days – rooms (INR)", rupees(d.revenue30.rooms)],
    ["Revenue 30 days – events (INR)", rupees(d.revenue30.events)],
    ["Revenue 30 days – pool (INR)", rupees(d.revenue30.pool)],
    ["Bookings made, 30 days", d.bookings30],
    ["Cancellations, 30 days", d.cancellations30],
    ["Outstanding balances (INR)", rupees(d.outstanding)],
    ["Collected 30 days (INR)", rupees(d.finance.collected30)],
    ["Pending verification (INR)", rupees(d.finance.pendingVerification)],
    ["Refunds 30 days (INR)", rupees(d.finance.refunds30)],
    ["Reconciliation exceptions", d.finance.exceptions],
  ];
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `royal-lush-summary-${d.date}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Dashboard() {
  const { role, user } = useRole();
  const toast = useToast();
  const today = getToday();
  const [date, setDate] = useState(today);
  const [openRef, setOpenRef] = useState(null);
  const closeDrawer = useCallback(() => setOpenRef(null), []);

  const dash = useApi(() => getDashboard(date), [date]);
  // getDashboard only lists departures that are already checked in/out, so future dates
  // would show none; derive departures from bookings ending on the date instead.
  const stays = useApi(() => listBookings({ from: addDays(date, -1), to: date }), [date]);
  const departures = useMemo(() => (stays.data ?? []).filter((b) => b.checkOut === date && DEPARTING.has(b.status)), [stays.data, date]);

  // Keep the previous date's numbers on screen while a new date loads.
  const d = dash.data;
  const ready = d && stays.data;
  const view = ["owner", "manager", "accounts"].includes(role) ? role : "reception";
  const firstName = user?.name?.split(" ")[0];

  return (
    <div className="mx-auto max-w-[1440px]">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[15px] text-ink">Welcome back{firstName ? `, ${firstName}` : ","}</p>
          <h1 className="text-[34px] leading-tight text-forest-900 sm:text-[38px]">The Royal Lush</h1>
          <p className="mt-0.5 text-[15px] text-muted">
            {SUBTITLES[view]} · {formatFullDate(date)}
            {date !== today && <span className="ml-2 rounded-full bg-gold-light/40 px-2 py-0.5 text-xs font-medium text-copper">{date < today ? "Past date" : "Future date"}</span>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DateControl value={date} onChange={setDate} today={today} loading={dash.loading} />
          {view !== "reception" && (
            <Button
              icon={HiOutlineArrowDownTray}
              disabled={!ready}
              onClick={() => {
                exportSummary(d, departures);
                toast("Summary exported as CSV");
              }}
            >
              Export summary
            </Button>
          )}
        </div>
      </header>

      <ErrorNote error={dash.error || stays.error} />

      <div aria-live="polite" className="sr-only">
        {dash.loading ? "Loading dashboard…" : d ? `Showing ${formatFullDate(d.date)}` : ""}
      </div>

      {!ready ? (
        dash.error ? null : view === "reception" ? (
          <ReceptionSkeleton />
        ) : view === "accounts" ? (
          <AccountsSkeleton />
        ) : (
          <OperationsSkeleton />
        )
      ) : (
        <div className={dash.loading || stays.loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
          {view === "reception" && <ReceptionView d={d} departures={departures} isToday={d.date === today} onOpen={setOpenRef} />}
          {view === "accounts" && <AccountsView d={d} onOpen={setOpenRef} />}
          {(view === "owner" || view === "manager") && <OperationsView role={view} d={d} departures={departures} today={today} onDate={setDate} onOpen={setOpenRef} />}
        </div>
      )}

      <BookingDrawer reference={openRef} onClose={closeDrawer} />
    </div>
  );
}
