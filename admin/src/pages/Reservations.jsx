import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  HiOutlineMagnifyingGlass,
  HiOutlinePlus,
  HiOutlineEnvelope,
  HiOutlineArrowTopRightOnSquare,
  HiChevronUp,
  HiChevronDown,
  HiChevronLeft,
  HiChevronRight,
  HiOutlineXMark,
  HiOutlineInboxStack,
  HiOutlineCalendarDays,
  HiOutlineArrowRightOnRectangle,
  HiOutlineBanknotes,
  HiOutlineClock,
} from "react-icons/hi2";
import { listBookings, listRoomTypes, getToday } from "../api";
import { useApi } from "../api/useApi";
import { useRole } from "../auth/roles";
import { addDays, formatDayMonth, parseISODate } from "../lib/dates";
import { cx, formatMoney, formatMoneyShort, plural } from "../lib/format";
import { BOOKING_STATUS, SOURCE } from "../lib/status";
import { PageHeader, StatTile, StatusChip, Select, inputClass, Skeleton, ErrorNote, EmptyState, IconButton, Button, useToast } from "../components/ui";
import BookingDrawer from "../components/booking/BookingDrawer";
import { linkButton } from "../components/bookings/shared";

const PAGE = 25;
const STATUS_OPTIONS = [{ value: "", label: "All statuses" }, ...Object.entries(BOOKING_STATUS).filter(([k]) => k !== "expired").map(([value, s]) => ({ value, label: s.label }))];
const SOURCE_OPTIONS = [{ value: "", label: "All sources" }, ...Object.entries(SOURCE).map(([value, label]) => ({ value, label }))];

const COLUMNS = [
  { key: "reference", label: "Reference" },
  { key: "guest", label: "Guest" },
  { key: "checkIn", label: "Stay" },
  { key: "room", label: "Room" },
  { key: "source", label: "Source" },
  { key: "status", label: "Status" },
  { key: "total", label: "Total", align: "right" },
  { key: "balance", label: "Balance", align: "right" },
];

const sortValue = {
  reference: (b) => b.reference,
  guest: (b) => b.guest.name.toLowerCase(),
  checkIn: (b) => b.checkIn,
  room: (b) => `${b.roomType.name} ${b.unit?.code ?? "~"}`,
  source: (b) => SOURCE[b.source] ?? b.source,
  status: (b) => BOOKING_STATUS[b.status]?.label ?? b.status,
  total: (b) => b.total,
  balance: (b) => (b.status === "cancelled" ? -1 : b.balance),
};

const yearOf = (iso) => parseISODate(iso).getFullYear();

export default function Reservations() {
  const today = getToday();
  const { can } = useRole();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const status = params.get("status") ?? "";
  const typeId = params.get("type") ?? "";
  const source = params.get("source") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const sort = params.get("sort") ?? "checkIn";
  const dir = params.get("dir") ?? "desc";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const [search, setSearch] = useState(q);
  const [drawerRef, setDrawerRef] = useState(null);

  // Keep the box in sync when the global search (or back/forward) changes ?q=.
  const [prevQ, setPrevQ] = useState(q);
  if (q !== prevQ) {
    setPrevQ(q);
    setSearch(q);
  }

  const set = (patch, keepPage = false) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p);
        for (const [k, v] of Object.entries(patch)) {
          if (v === "" || v == null) n.delete(k);
          else n.set(k, String(v));
        }
        if (!keepPage) n.delete("page");
        return n;
      },
      { replace: true }
    );

  // Debounced search → URL.
  useEffect(() => {
    if (search === q) return;
    const t = setTimeout(() => set({ q: search }), 250);
    return () => clearTimeout(t);
  }, [search]); // eslint-disable-line react-hooks/exhaustive-deps

  const { data, loading, error } = useApi(() => listBookings({ q, status: status || undefined, typeId: typeId || undefined, source: source || undefined, from: from || undefined, to: to || undefined }), [q, status, typeId, source, from, to]);
  const { data: types } = useApi(() => listRoomTypes(), []);
  const { data: all } = useApi(() => listBookings({}), []);

  const sorted = useMemo(() => {
    if (!data) return [];
    const f = sortValue[sort] ?? sortValue.checkIn;
    const m = dir === "asc" ? 1 : -1;
    return [...data].sort((a, b) => {
      const x = f(a);
      const y = f(b);
      return (x < y ? -1 : x > y ? 1 : 0) * m || (a.reference < b.reference ? -1 : 1);
    });
  }, [data, sort, dir]);

  const pages = Math.max(1, Math.ceil(sorted.length / PAGE));
  const current = Math.min(page, pages);
  const rows = sorted.slice((current - 1) * PAGE, current * PAGE);

  const summary = useMemo(() => {
    if (!all) return null;
    const week = addDays(today, 7);
    const live = all.filter((b) => !["cancelled", "no_show", "expired"].includes(b.status));
    return {
      arrivals: live.filter((b) => b.checkIn >= today && b.checkIn < week && b.status !== "checked_in").length,
      inHouse: live.filter((b) => b.status === "checked_in").length,
      holds: live.filter((b) => b.status === "hold").length,
      due: live.filter((b) => b.balance > 0).reduce((s, b) => s + b.balance, 0),
      dueCount: live.filter((b) => b.balance > 0).length,
    };
  }, [all, today]);

  const filtersOn = Boolean(q || status || typeId || source || from || to);
  const typeOptions = [{ value: "", label: "All room types" }, ...(types ?? []).map((t) => ({ value: t.id, label: t.name }))];

  const toggleSort = (key) => {
    if (sort === key) set({ dir: dir === "asc" ? "desc" : "asc" }, true);
    else set({ sort: key, dir: key === "checkIn" || key === "total" || key === "balance" ? "desc" : "asc" }, true);
  };

  const resend = (b) => toast(`Confirmation email for ${b.reference} sent to ${b.guest.email}`);
  const canManage = can("bookings.manage");

  return (
    <div>
      <PageHeader
        eyebrow="Bookings"
        title="Reservations"
        subtitle="Every room reservation — search, filter and open any booking"
        actions={
          canManage && (
            <Link to="/bookings/new" className={linkButton}>
              <HiOutlinePlus aria-hidden className="text-[1.1em]" /> New booking
            </Link>
          )
        }
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {summary ? (
          <>
            <StatTile icon={HiOutlineCalendarDays} tone="blue" label="Arrivals next 7 days" value={summary.arrivals} onClick={() => set({ from: today, to: addDays(today, 6), status: "confirmed" })} />
            <StatTile icon={HiOutlineArrowRightOnRectangle} tone="green" label="In house now" value={summary.inHouse} onClick={() => set({ status: "checked_in", from: "", to: "" })} />
            <StatTile icon={HiOutlineClock} tone="amber" label="On hold" value={summary.holds} onClick={() => set({ status: "hold", from: "", to: "" })} />
            <StatTile icon={HiOutlineBanknotes} tone="red" label="Balance due" value={formatMoneyShort(summary.due)} hint={`across ${plural(summary.dueCount, "booking")}`} />
          </>
        ) : (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[84px]" />)
        )}
      </div>

      {/* Filters */}
      <form role="search" onSubmit={(e) => { e.preventDefault(); set({ q: search.trim() }); }} className="mt-5 flex flex-wrap items-end gap-2.5 rounded-2xl border border-line bg-white p-3">
        <div className="relative min-w-[260px] grow-[3] basis-[320px]">
          <label htmlFor="res-search" className="sr-only">
            Search reservations
          </label>
          <HiOutlineMagnifyingGlass aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg text-muted" />
          <input id="res-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Reference, guest, email, phone or room…" className={cx(inputClass, "pl-10")} />
        </div>
        <Select aria-label="Status" value={status} onChange={(e) => set({ status: e.target.value })} options={STATUS_OPTIONS} className="w-auto min-w-[170px] flex-1" />
        <Select aria-label="Room type" value={typeId} onChange={(e) => set({ type: e.target.value })} options={typeOptions} className="w-auto min-w-[170px] flex-1" />
        <Select aria-label="Source" value={source} onChange={(e) => set({ source: e.target.value })} options={SOURCE_OPTIONS} className="w-auto min-w-[150px] flex-1" />
        <div className="flex items-center gap-1.5">
          <label className="sr-only" htmlFor="res-from">
            Staying from
          </label>
          <input id="res-from" type="date" value={from} max={to || undefined} onChange={(e) => set({ from: e.target.value })} className={cx(inputClass, "w-[150px]")} title="Staying from" />
          <span className="text-sm text-muted" aria-hidden>
            to
          </span>
          <label className="sr-only" htmlFor="res-to">
            Staying until
          </label>
          <input id="res-to" type="date" value={to} min={from || undefined} onChange={(e) => set({ to: e.target.value })} className={cx(inputClass, "w-[150px]")} title="Staying until" />
        </div>
        {filtersOn && (
          <Button
            variant="ghost"
            icon={HiOutlineXMark}
            onClick={() => {
              setSearch("");
              set({ q: "", status: "", type: "", source: "", from: "", to: "" });
            }}
          >
            Clear
          </Button>
        )}
      </form>

      <ErrorNote error={error} />

      <section className="card mt-4 overflow-hidden" aria-labelledby="res-count">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3">
          <h2 id="res-count" className="font-body text-[15px] font-medium text-ink" aria-live="polite">
            {data ? `${plural(sorted.length, "reservation")}${filtersOn ? " match" : ""}` : "Loading reservations…"}
          </h2>
          <p className="text-xs text-muted">Click a row to open the booking. Amounts in ₹.</p>
        </div>
        <div className="scroll-x relative">
          <table className="w-full min-w-[1000px] text-left text-sm">
            <thead className="bg-page/60 text-xs uppercase tracking-wider text-muted">
              <tr>
                {COLUMNS.map((c) => {
                  const active = sort === c.key;
                  return (
                    <th key={c.key} scope="col" aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"} className={cx("px-4 py-2.5 font-semibold", c.align === "right" && "text-right")}>
                      <button type="button" onClick={() => toggleSort(c.key)} className={cx("inline-flex items-center gap-1 rounded uppercase tracking-wider hover:text-ink", active && "text-ink")}>
                        {c.label}
                        {active ? dir === "asc" ? <HiChevronUp aria-hidden /> : <HiChevronDown aria-hidden /> : <HiChevronDown aria-hidden className="opacity-30" />}
                      </button>
                    </th>
                  );
                })}
                <th scope="col" className="px-4 py-2.5 text-right font-semibold">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {!data &&
                !error &&
                Array.from({ length: 8 }, (_, i) => (
                  <tr key={i}>
                    <td colSpan={COLUMNS.length + 1} className="px-4 py-2.5">
                      <Skeleton className="h-8" />
                    </td>
                  </tr>
                ))}
              {rows.map((b) => {
                const cancelled = b.status === "cancelled" || b.status === "no_show";
                return (
                  <tr key={b.reference} onClick={() => setDrawerRef(b.reference)} className={cx("cursor-pointer transition-colors hover:bg-forest-50/70", loading && "opacity-70")}>
                    <td className="whitespace-nowrap px-4 py-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDrawerRef(b.reference);
                        }}
                        className="font-semibold text-forest-800 underline-offset-2 hover:underline"
                        aria-label={`Open booking ${b.reference} for ${b.guest.name}`}
                      >
                        {b.reference}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <span className="block font-medium text-ink">{b.guest.name}</span>
                      <span className="block text-xs text-muted">{b.guest.email}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="block text-ink">
                        {formatDayMonth(b.checkIn)} – {formatDayMonth(b.checkOut)}
                        {yearOf(b.checkOut) !== yearOf(today) && ` ${yearOf(b.checkOut)}`}
                      </span>
                      <span className="block text-xs text-muted">
                        {plural(b.nights, "night")} · {plural(b.adults + b.children, "guest")}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="block text-ink">{b.roomType.name}</span>
                      <span className={cx("block text-xs", b.unit ? "text-muted" : "font-medium text-st-hold")}>{b.unit ? `Room ${b.unit.code}` : "Unassigned"}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted">{SOURCE[b.source] ?? b.source}</td>
                    <td className="px-4 py-3">
                      <StatusChip status={b.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-ink">{formatMoney(b.total)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                      {cancelled ? (
                        <span className="text-muted">—</span>
                      ) : b.balance > 0 ? (
                        <span className="rounded-full bg-st-hold-bg px-2 py-0.5 font-semibold text-st-hold">{formatMoney(b.balance)}</span>
                      ) : (
                        <span className="text-st-available">Paid</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-right" onClick={(e) => e.stopPropagation()}>
                      <span className="inline-flex">
                        {canManage && !cancelled && <IconButton label={`Resend confirmation email for ${b.reference}`} icon={HiOutlineEnvelope} onClick={() => resend(b)} />}
                        <Link to={`/bookings/${b.reference}`} aria-label={`Open full page for ${b.reference}`} title="Open full page" className="flex h-10 w-10 items-center justify-center rounded-xl text-lg text-forest-800 hover:bg-forest-50">
                          <HiOutlineArrowTopRightOnSquare aria-hidden />
                        </Link>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {data && sorted.length === 0 && (
          <EmptyState icon={HiOutlineInboxStack} title="No reservations found" action={filtersOn && <Button onClick={() => { setSearch(""); set({ q: "", status: "", type: "", source: "", from: "", to: "" }); }}>Clear filters</Button>}>
            {q ? `Nothing matches “${q}”.` : "Try a wider date range or another status."}
          </EmptyState>
        )}
        {data && sorted.length > PAGE && (
          <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3 text-sm">
            <span className="text-muted">
              Showing {(current - 1) * PAGE + 1}–{Math.min(current * PAGE, sorted.length)} of {sorted.length}
            </span>
            <span className="flex items-center gap-1">
              <IconButton label="Previous page" icon={HiChevronLeft} disabled={current === 1} onClick={() => set({ page: current - 1 }, true)} className="disabled:opacity-40" />
              {Array.from({ length: pages }, (_, i) => i + 1)
                .filter((n) => n === 1 || n === pages || Math.abs(n - current) <= 1)
                .map((n, i, arr) => (
                  <span key={n} className="flex items-center">
                    {i > 0 && n - arr[i - 1] > 1 && <span className="px-1 text-muted">…</span>}
                    <button
                      type="button"
                      onClick={() => set({ page: n }, true)}
                      aria-current={n === current ? "page" : undefined}
                      aria-label={`Page ${n}`}
                      className={cx("h-9 min-w-9 rounded-lg px-2.5 font-medium", n === current ? "bg-forest-800 text-white" : "text-ink hover:bg-forest-50")}
                    >
                      {n}
                    </button>
                  </span>
                ))}
              <IconButton label="Next page" icon={HiChevronRight} disabled={current === pages} onClick={() => set({ page: current + 1 }, true)} className="disabled:opacity-40" />
            </span>
          </nav>
        )}
      </section>

      <BookingDrawer reference={drawerRef} onClose={() => setDrawerRef(null)} />
    </div>
  );
}
