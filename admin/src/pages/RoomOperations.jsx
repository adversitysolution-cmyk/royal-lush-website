import { useMemo, useState } from "react";
import { LuBed, LuBrush, LuWrench } from "react-icons/lu";
import { HiOutlineCheckCircle, HiOutlineCalendarDays, HiOutlineMagnifyingGlass, HiOutlineSquares2X2, HiOutlineListBullet, HiOutlineHomeModern } from "react-icons/hi2";
import { listRooms, getToday } from "../api";
import { useApi } from "../api/useApi";
import { PageHeader, StatTile, Ring, Tabs, Select, Skeleton, ErrorNote, EmptyState, Button, inputClass } from "../components/ui";
import BookingDrawer from "../components/booking/BookingDrawer";
import { RoomCard, RoomRow } from "../components/rooms/RoomCard";
import RoomDrawer from "../components/rooms/RoomDrawer";
import { HousekeepingPanel, MaintenancePanel, ActivityPanel } from "../components/rooms/OpsPanels";
import { SORTS, sortRooms } from "../components/rooms/roomUtils";
import { formatFullDate } from "../lib/dates";
import { cx, plural } from "../lib/format";
import { ROOM_STATUS } from "../lib/status";

const STATUS_TILES = [
  { status: "available", label: "Available", icon: HiOutlineCheckCircle, tone: "green" },
  { status: "occupied", label: "Occupied", icon: LuBed, tone: "red" },
  { status: "reserved", label: "Reserved", icon: HiOutlineCalendarDays, tone: "blue" },
  { status: "cleaning", label: "Cleaning", icon: LuBrush, tone: "amber" },
  { status: "maintenance", label: "Maintenance", icon: LuWrench, tone: "grey" },
];

function ViewToggle({ value, onChange }) {
  const opts = [
    { v: "grid", label: "Grid view", icon: HiOutlineSquares2X2 },
    { v: "list", label: "List view", icon: HiOutlineListBullet },
  ];
  return (
    <div role="group" aria-label="Layout" className="inline-flex rounded-xl border border-line bg-white p-1">
      {opts.map((o) => (
        <button
          key={o.v}
          type="button"
          aria-label={o.label}
          title={o.label}
          aria-pressed={value === o.v}
          onClick={() => onChange(o.v)}
          className={cx("flex h-9 w-10 items-center justify-center rounded-lg text-lg transition-colors", value === o.v ? "bg-forest-800 text-white" : "text-forest-800 hover:bg-forest-50")}
        >
          <o.icon aria-hidden />
        </button>
      ))}
    </div>
  );
}

export default function RoomOperations() {
  const today = getToday();
  const { data: rooms, error } = useApi(() => listRooms(), []);
  const [tab, setTab] = useState("rooms");
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [floor, setFloor] = useState("");
  const [view, setView] = useState("grid");
  const [sort, setSort] = useState("code-asc");
  const [selectedId, setSelectedId] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bookingRef, setBookingRef] = useState(null);

  const all = useMemo(() => rooms ?? [], [rooms]);
  const counts = useMemo(() => Object.fromEntries(Object.keys(ROOM_STATUS).map((s) => [s, all.filter((r) => r.status === s).length])), [all]);
  const types = useMemo(() => [...new Map(all.map((r) => [r.typeId, r.roomType.name])).entries()], [all]);
  const floors = useMemo(() => [...new Set(all.map((r) => r.floor))].sort(), [all]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = all.filter(
      (r) =>
        (!type || r.typeId === type) &&
        (!status || r.status === status) &&
        (!floor || String(r.floor) === floor) &&
        (!needle ||
          r.code.includes(needle) ||
          r.roomType.name.toLowerCase().includes(needle) ||
          r.currentBooking?.guest.name.toLowerCase().includes(needle) ||
          r.currentBooking?.reference.toLowerCase().includes(needle))
    );
    return sortRooms(list, sort);
  }, [all, q, type, status, floor, sort]);

  const byFloor = useMemo(() => {
    const m = new Map();
    for (const r of filtered) {
      if (!m.has(r.floor)) m.set(r.floor, []);
      m.get(r.floor).push(r);
    }
    return [...m.entries()].sort((a, b) => (sort === "code-desc" ? b[0] - a[0] : a[0] - b[0]));
  }, [filtered, sort]);

  const selected = all.find((r) => r.id === selectedId) ?? null;
  const openRoom = (id) => {
    setSelectedId(id);
    setDrawerOpen(true);
  };
  const viewBooking = (ref) => {
    setDrawerOpen(false);
    setBookingRef(ref);
  };
  const filtersOn = q || type || status || floor;
  const clearFilters = () => {
    setQ("");
    setType("");
    setStatus("");
    setFloor("");
  };

  const occupancy = all.length ? counts.occupied / all.length : 0;
  const hkQueue = all.filter((r) => r.housekeeping !== "inspected" && r.status !== "maintenance").length;

  return (
    <>
      <PageHeader title="Room Operations" subtitle={`Live room status, housekeeping and maintenance · ${formatFullDate(today)}`} />
      <ErrorNote error={error} />

      {/* Stat strip */}
      <div className="mb-6 grid gap-3 rounded-[20px] border border-line bg-white/60 p-3 grid-cols-2 md:max-[1399px]:grid-cols-4 min-[1400px]:grid-cols-[repeat(6,minmax(0,1fr))_auto]">
        {!rooms ? (
          Array.from({ length: 7 }, (_, i) => <Skeleton key={i} className="h-[76px]" />)
        ) : (
          <>
            <StatTile icon={HiOutlineHomeModern} label="Total" value={all.length} onClick={() => (setTab("rooms"), setStatus(""))} />
            {STATUS_TILES.map((t) => (
              <StatTile
                key={t.status}
                icon={t.icon}
                tone={t.tone}
                label={t.label}
                value={counts[t.status]}
                onClick={() => {
                  setTab("rooms");
                  setStatus(status === t.status ? "" : t.status);
                }}
                className={status === t.status ? "ring-2 ring-forest-700" : undefined}
              />
            ))}
            <div className="flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-2 md:max-[1399px]:col-span-2">
              <Ring value={occupancy} size={60} stroke={7} />
              <span className="text-sm text-muted">Occupancy</span>
            </div>
          </>
        )}
      </div>

      <Tabs
        label="Room operations views"
        value={tab}
        onChange={setTab}
        className="mb-4"
        tabs={[
          { value: "rooms", label: `Rooms (${all.length})` },
          { value: "housekeeping", label: "Housekeeping", count: rooms ? hkQueue : null },
          { value: "maintenance", label: "Maintenance", count: rooms ? counts.maintenance : null },
          { value: "activity", label: "Today's activity" },
        ]}
      />

      {tab === "rooms" && (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1">
              <label htmlFor="room-search" className="sr-only">
                Search rooms
              </label>
              <HiOutlineMagnifyingGlass aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg text-muted" />
              <input id="room-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by room no., guest or type…" className={cx(inputClass, "pl-10")} />
            </div>
            <div className="w-[170px]">
<Select aria-label="Room type" value={type} onChange={(e) => setType(e.target.value)} options={[{ value: "", label: "All room types" }, ...types.map(([v, l]) => ({ value: v, label: l }))]}  />
</div>
            <div className="w-[160px]">
            <Select
              aria-label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              options={[{ value: "", label: "All statuses" }, ...Object.entries(ROOM_STATUS).map(([v, s]) => ({ value: v, label: s.label }))]}
            />
            </div>
            <div className="w-[140px]">
<Select aria-label="Floor" value={floor} onChange={(e) => setFloor(e.target.value)} options={[{ value: "", label: "All floors" }, ...floors.map((f) => ({ value: String(f), label: `Floor ${f}` }))]}  />
</div>
            <ViewToggle value={view} onChange={setView} />
            <div className="w-[160px]">
<Select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)} options={SORTS.map((s) => ({ value: s.value, label: `Sort: ${s.label}` }))}  />
</div>
          </div>

          {!rooms ? (
            <div className="grid grid-cols-2 gap-3 md:max-lg:grid-cols-3 lg:max-[1359px]:grid-cols-4 min-[1360px]:grid-cols-6">
              {Array.from({ length: 12 }, (_, i) => (
                <Skeleton key={i} className="h-[230px]" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="card">
              <EmptyState icon={HiOutlineMagnifyingGlass} title="No rooms match" action={filtersOn && <Button size="sm" onClick={clearFilters}>Clear filters</Button>}>
                Try a different search or clear the filters.
              </EmptyState>
            </div>
          ) : view === "grid" ? (
            <div className="flex flex-col gap-6">
              {byFloor.map(([f, list]) => (
                <section key={f} aria-labelledby={`floor-${f}`}>
                  <h2 id={`floor-${f}`} className="mb-2.5 text-xl text-forest-900">
                    Floor {f} <span className="font-body text-sm text-muted">({plural(list.length, "room")})</span>
                  </h2>
                  <div className="grid grid-cols-2 gap-3 md:max-lg:grid-cols-3 lg:max-[1359px]:grid-cols-4 min-[1360px]:grid-cols-6">
                    {list.map((r) => (
                      <RoomCard key={r.id} room={r} selected={drawerOpen && r.id === selectedId} onOpen={openRoom} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="card scroll-x">
              <table className="w-full min-w-[900px]">
                <caption className="sr-only">Rooms</caption>
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-muted">
                    {["Room", "Type", "Floor", "Status", "Guest", "Stay", "Housekeeping", "Maintenance"].map((h, i) => (
                      <th key={h} scope="col" className={cx("py-3 font-medium", i === 0 ? "pl-4 pr-2" : i === 7 ? "pl-2 pr-4" : "px-2")}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <RoomRow key={r.id} room={r} selected={drawerOpen && r.id === selectedId} onOpen={openRoom} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {tab === "housekeeping" && (rooms ? <HousekeepingPanel rooms={all} today={today} onOpen={openRoom} /> : <Skeleton className="h-80" />)}
      {tab === "maintenance" && (rooms ? <MaintenancePanel rooms={all} onOpen={openRoom} /> : <Skeleton className="h-80" />)}
      {tab === "activity" && <ActivityPanel rooms={all} today={today} onOpen={openRoom} onViewBooking={viewBooking} />}

      <RoomDrawer room={drawerOpen ? selected : null} onClose={() => setDrawerOpen(false)} onViewBooking={viewBooking} />
      <BookingDrawer reference={bookingRef} onClose={() => setBookingRef(null)} />
    </>
  );
}
