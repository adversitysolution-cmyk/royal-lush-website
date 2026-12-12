import { useState } from "react";
import { Link } from "react-router-dom";
import {
  HiChevronLeft,
  HiChevronRight,
  HiOutlineArrowRightOnRectangle,
  HiOutlineArrowLeftOnRectangle,
  HiOutlineHome,
  HiOutlineSparkles,
  HiOutlinePlus,
  HiOutlineCalendarDays,
} from "react-icons/hi2";
import { getDashboard, getToday, listBookings, listRooms } from "../api";
import { useApi } from "../api/useApi";
import { useRole } from "../auth/roles";
import { addDays, formatFullDate } from "../lib/dates";
import { cx } from "../lib/format";
import { EmptyState, ErrorNote, IconButton, PageHeader, Skeleton, StatTile, Tabs, inputClass } from "../components/ui";
import BookingDrawer from "../components/booking/BookingDrawer";
import StayRow from "../components/frontdesk/StayRow";
import { isRoomReady } from "../components/frontdesk/readiness";

// Rows needing action first, finished ones last.
const ARRIVAL_ORDER = { confirmed: 0, hold: 1, pending_approval: 1, checked_in: 2 };
const DEPARTURE_ORDER = { checked_in: 0, checked_out: 1 };

function Column({ id, title, icon: Icon, items, loading, empty, children, className }) {
  return (
    <section aria-labelledby={id} className={cx("card min-w-0 overflow-hidden", className)}>
      <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <h2 id={id} className="flex items-center gap-2 text-xl text-forest-900">
          <Icon aria-hidden className="text-forest-700" /> {title}
        </h2>
        {items && <span className="rounded-full bg-gold-light/50 px-2.5 py-0.5 text-sm text-copper">{items.length}</span>}
      </header>
      {loading && !items ? (
        <div className="flex flex-col gap-3 p-5">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : items?.length === 0 ? (
        empty
      ) : (
        <ul className="divide-y divide-line">{children}</ul>
      )}
    </section>
  );
}

export default function FrontDesk() {
  const today = getToday();
  const { can } = useRole();
  const [date, setDate] = useState(today);
  const [tab, setTab] = useState("arrivals");
  const [open, setOpen] = useState(null);

  const dash = useApi(() => getDashboard(date), [date]);
  const rooms = useApi(() => listRooms(), []);
  const inHouse = useApi(() => listBookings({ status: "checked_in" }), []);

  const roomById = new Map((rooms.data ?? []).map((r) => [r.id, r]));
  const arrivals = dash.data ? [...dash.data.arrivals].sort((a, b) => (ARRIVAL_ORDER[a.status] ?? 3) - (ARRIVAL_ORDER[b.status] ?? 3) || a.guest.name.localeCompare(b.guest.name)) : null;
  const departures = dash.data ? [...dash.data.departures].sort((a, b) => (DEPARTURE_ORDER[a.status] ?? 2) - (DEPARTURE_ORDER[b.status] ?? 2) || a.guest.name.localeCompare(b.guest.name)) : null;
  const readyCount = rooms.data?.filter(isRoomReady).length;
  const isToday = date === today;
  const dash0 = (v) => (v == null ? "–" : v);

  const rowProps = { rooms: rooms.data, today, onOpen: setOpen };

  return (
    <>
      <PageHeader
        eyebrow="Bookings"
        title="Check-in / Check-out"
        subtitle={`${isToday ? "Today" : formatFullDate(date)} — arrivals and departures with room readiness and balance due.`}
        actions={
          <>
            <div className="flex items-center gap-1 rounded-xl border border-line bg-white p-1">
              <IconButton label="Previous day" icon={HiChevronLeft} onClick={() => setDate((d) => addDays(d, -1))} className="h-9 w-9" />
              <label htmlFor="fd-date" className="sr-only">
                Date
              </label>
              <input id="fd-date" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className={cx(inputClass, "h-9 w-[150px] border-0 px-2")} />
              <IconButton label="Next day" icon={HiChevronRight} onClick={() => setDate((d) => addDays(d, 1))} className="h-9 w-9" />
              {!isToday && (
                <button type="button" onClick={() => setDate(today)} className="h-9 rounded-lg px-3 text-sm font-medium text-forest-800 hover:bg-forest-50">
                  Today
                </button>
              )}
            </div>
            {can("bookings.manage") && (
              <Link to={`/bookings/new?checkIn=${date < today ? today : date}&checkOut=${addDays(date < today ? today : date, 1)}`} className="inline-flex h-11 items-center gap-2 rounded-xl bg-forest-800 px-4 text-[15px] font-medium text-white hover:bg-forest-900">
                <HiOutlinePlus aria-hidden /> Walk-in booking
              </Link>
            )}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon={HiOutlineArrowRightOnRectangle} tone="blue" label="Arrivals" value={dash0(arrivals?.length)} hint={arrivals ? `${arrivals.filter((b) => b.status === "checked_in").length} checked in` : undefined} onClick={() => setTab("arrivals")} />
        <StatTile icon={HiOutlineArrowLeftOnRectangle} tone="amber" label="Departures" value={dash0(departures?.length)} hint={departures ? `${departures.filter((b) => b.status === "checked_out").length} checked out` : undefined} onClick={() => setTab("departures")} />
        <StatTile icon={HiOutlineHome} tone="green" label="In-house now" value={dash0(inHouse.data?.length)} hint="Guests checked in" />
        <StatTile icon={HiOutlineSparkles} tone="neutral" label="Rooms ready" value={dash0(readyCount)} hint="Clean & vacant now" />
      </div>

      <ErrorNote error={dash.error || rooms.error} />

      <Tabs
        className="mt-6 xl:hidden"
        label="Front desk lists"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "arrivals", label: "Arrivals", count: arrivals?.length },
          { value: "departures", label: "Departures", count: departures?.length },
        ]}
      />

      <div className="mt-4 grid gap-5 xl:mt-6 xl:grid-cols-2 xl:items-start">
        <Column
          id="fd-arrivals"
          title="Arrivals"
          icon={HiOutlineArrowRightOnRectangle}
          items={arrivals}
          loading={dash.loading}
          className={cx(tab === "arrivals" ? "block" : "hidden", "xl:block")}
          empty={<EmptyState icon={HiOutlineCalendarDays} title="No arrivals">Nobody is due to check in on {formatFullDate(date)}.</EmptyState>}
        >
          {arrivals?.map((b) => (
            <StayRow key={b.reference} kind="arrival" booking={b} room={b.unitId ? roomById.get(b.unitId) : null} {...rowProps} />
          ))}
        </Column>
        <Column
          id="fd-departures"
          title="Departures"
          icon={HiOutlineArrowLeftOnRectangle}
          items={departures}
          loading={dash.loading}
          className={cx(tab === "departures" ? "block" : "hidden", "xl:block")}
          empty={<EmptyState icon={HiOutlineCalendarDays} title="No departures">Nobody is due to check out on {formatFullDate(date)}.</EmptyState>}
        >
          {departures?.map((b) => (
            <StayRow key={b.reference} kind="departure" booking={b} room={b.unitId ? roomById.get(b.unitId) : null} {...rowProps} />
          ))}
        </Column>
      </div>

      <BookingDrawer reference={open} onClose={() => setOpen(null)} />
    </>
  );
}
