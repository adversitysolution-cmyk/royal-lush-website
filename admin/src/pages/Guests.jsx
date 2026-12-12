import { useDeferredValue, useMemo, useState } from "react";
import {
  HiOutlineUsers,
  HiOutlineHomeModern,
  HiOutlineCalendarDays,
  HiOutlineBanknotes,
  HiOutlineMagnifyingGlass,
  HiOutlineChevronRight,
  HiOutlineLockClosed,
  HiOutlineXMark,
} from "react-icons/hi2";
import { listGuests, listBookings, getToday } from "../api";
import { useApi } from "../api/useApi";
import { useRole } from "../auth/roles";
import { addDays, formatDayMonth } from "../lib/dates";
import { cx, formatMoney, formatMoneyShort } from "../lib/format";
import { PageHeader, StatTile, Segmented, Select, inputClass, EmptyState, Skeleton, ErrorNote, Avatar, Button } from "../components/ui";
import BookingDrawer from "../components/booking/BookingDrawer";
import GuestDrawer from "../components/guests/GuestDrawer";
import { Pagination } from "../components/payments/shared";
import { th, td, usePaged } from "../components/payments/utils";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const SORTS = {
  name: (a, b) => a.name.localeCompare(b.name),
  recent: (a, b) => Number(b.inHouse) - Number(a.inHouse) || (b.lastStay ?? "").localeCompare(a.lastStay ?? "") || a.name.localeCompare(b.name),
  spend: (a, b) => b.spend - a.spend,
  stays: (a, b) => b.stays - a.stays || b.spend - a.spend,
};

export default function Guests() {
  const { role } = useRole();
  const limited = role === "accounts";
  const today = getToday();

  const [q, setQ] = useState("");
  const dq = useDeferredValue(q.trim());
  // Accounts has limited guest access: search by name only, never by phone/email.
  const { data, loading, error } = useApi(() => listGuests({ q: limited ? "" : dq }), [dq, limited]);

  // listGuests().lastStay includes future check-ins, so derive past and upcoming stays from bookings.
  const bookings = useApi(() => listBookings({ status: ["confirmed", "checked_in", "checked_out", "pending_approval"] }), []);
  const visits = useMemo(() => {
    const m = new Map();
    for (const b of bookings.data ?? []) {
      const v = m.get(b.guestId) ?? { last: null, next: null, inHouse: false };
      if (b.status === "checked_in") v.inHouse = true;
      if (b.checkIn <= today && b.status !== "pending_approval" && (!v.last || b.checkIn > v.last)) v.last = b.checkIn;
      if (b.checkIn > today && (!v.next || b.checkIn < v.next)) v.next = b.checkIn;
      m.set(b.guestId, v);
    }
    return m;
  }, [bookings.data, today]);

  const [letter, setLetter] = useState("");
  const [city, setCity] = useState("");
  const [sort, setSort] = useState("name");
  const [guestId, setGuestId] = useState(null);
  const [bookingRef, setBookingRef] = useState(null);
  const [returnTo, setReturnTo] = useState(null);

  const base = useMemo(() => {
    const n = dq.toLowerCase();
    return (data ?? [])
      .filter((g) => !limited || !n || g.name.toLowerCase().includes(n))
      .map((g) => ({ ...g, lastStay: visits.get(g.id)?.last ?? null, nextStay: visits.get(g.id)?.next ?? null, inHouse: Boolean(visits.get(g.id)?.inHouse) }));
  }, [data, dq, limited, visits]);

  const cities = useMemo(() => [...new Set(base.map((g) => g.city))].sort(), [base]);
  const lettersWithGuests = useMemo(() => new Set(base.map((g) => g.name[0].toUpperCase())), [base]);

  const rows = useMemo(
    () =>
      base
        .filter((g) => (!letter || g.name[0].toUpperCase() === letter) && (!city || g.city === city))
        .sort(SORTS[sort]),
    [base, letter, city, sort]
  );
  const paged = usePaged(rows, 15, `${dq}|${letter}|${city}|${sort}`);

  const week = addDays(today, 7);
  const stats = {
    guests: base.length,
    inHouse: base.filter((g) => g.inHouse).length,
    arriving: base.filter((g) => g.nextStay && g.nextStay <= week).length,
    spend: base.reduce((s, g) => s + g.spend, 0),
  };

  const openBooking = (ref) => {
    setReturnTo(guestId);
    setGuestId(null);
    setBookingRef(ref);
  };
  const closeBooking = () => {
    setBookingRef(null);
    if (returnTo) setGuestId(returnTo);
    setReturnTo(null);
  };
  const filtered = Boolean(q || letter || city);
  const clear = () => {
    setQ("");
    setLetter("");
    setCity("");
  };

  return (
    <>
      <PageHeader
        title="Guest Directory"
        subtitle={limited ? "Guest names, bookings and spend. Contact details are restricted for Accounts." : "Profiles, contact details and visit history for every guest."}
      />
      <ErrorNote error={error || bookings.error} />

      <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {!data || !bookings.data ? (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[88px] rounded-2xl" />)
        ) : (
          <>
            <StatTile icon={HiOutlineUsers} value={stats.guests} label={dq ? "Guests matching search" : "Guest profiles"} />
            <StatTile icon={HiOutlineHomeModern} tone="green" value={stats.inHouse} label="In-house now" hint="Checked-in guests" />
            <StatTile icon={HiOutlineCalendarDays} tone="blue" value={stats.arriving} label="Arriving in 7 days" hint="Upcoming stays" />
            <StatTile icon={HiOutlineBanknotes} tone="amber" value={formatMoneyShort(stats.spend)} label="Total guest spend" hint="Net of refunds" />
          </>
        )}
      </div>

      <section className="card" aria-label="Guests">
        <div className="flex flex-wrap items-end gap-3 border-b border-line p-4">
          <label className="flex min-w-[220px] flex-[2_1_240px] flex-col gap-1 text-xs font-medium text-muted">
            Search
            <span className="relative">
              <HiOutlineMagnifyingGlass aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lg text-muted" />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={limited ? "Guest name" : "Name, email or phone"} className={cx(inputClass, "pl-10")} />
            </span>
          </label>
          <label className="flex flex-[1_1_160px] flex-col gap-1 text-xs font-medium text-muted">
            City
            <Select value={city} onChange={(e) => setCity(e.target.value)} options={[{ value: "", label: "All cities" }, ...cities.map((c) => ({ value: c, label: c }))]} />
          </label>
          <div className="flex flex-col gap-1 text-xs font-medium text-muted">
            <span id="guest-sort-label">Sort by</span>
            <Segmented
              label="Sort guests by"
              value={sort}
              onChange={setSort}
              options={[
                { value: "name", label: "Name A–Z" },
                { value: "recent", label: "Recent stay" },
                { value: "spend", label: "Top spend" },
                { value: "stays", label: "Most stays" },
              ]}
            />
          </div>
          {filtered && (
            <Button variant="ghost" icon={HiOutlineXMark} onClick={clear}>
              Clear
            </Button>
          )}
        </div>

        <div className="scroll-x border-b border-line px-4 py-2.5">
          <div role="group" aria-label="Filter by first letter" className="flex min-w-max items-center gap-0.5">
            <button
              type="button"
              aria-pressed={!letter}
              onClick={() => setLetter("")}
              className={cx("h-8 rounded-lg px-2.5 text-sm font-medium", !letter ? "bg-forest-800 text-white" : "text-ink hover:bg-forest-50")}
            >
              All
            </button>
            {LETTERS.map((l) => {
              const has = lettersWithGuests.has(l);
              return (
                <button
                  key={l}
                  type="button"
                  aria-pressed={letter === l}
                  aria-label={`Names starting with ${l}`}
                  disabled={!has}
                  onClick={() => setLetter(letter === l ? "" : l)}
                  className={cx("h-8 w-8 rounded-lg text-sm font-medium disabled:text-muted/60 disabled:opacity-60", letter === l ? "bg-forest-800 text-white" : "text-ink hover:bg-forest-50 disabled:hover:bg-transparent")}
                >
                  {l}
                </button>
              );
            })}
          </div>
        </div>

        {loading && !data ? (
          <div className="flex flex-col gap-2 p-5">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState icon={HiOutlineUsers} title="No guests found" action={filtered && <Button onClick={clear}>Clear filters</Button>}>
            {filtered ? "Try another name, letter or city." : "Guest profiles appear here after their first booking."}
          </EmptyState>
        ) : (
          <>
            <div className="scroll-x">
              <table className="w-full min-w-[880px] text-sm">
                <caption className="sr-only">Guest directory. Select a guest's name to open their profile.</caption>
                <thead className="border-b border-line bg-forest-50/50">
                  <tr>
                    <th scope="col" className={th}>Guest</th>
                    <th scope="col" className={th}>Contact</th>
                    <th scope="col" className={th}>City</th>
                    <th scope="col" className={cx(th, "text-right")}>Stays</th>
                    <th scope="col" className={th}>Last stay</th>
                    <th scope="col" className={cx(th, "text-right")}>Total spend</th>
                    <th scope="col" className={th}>
                      <span className="sr-only">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {paged.rows.map((g) => (
                    <tr key={g.id} onClick={() => setGuestId(g.id)} className="cursor-pointer transition-colors hover:bg-forest-50/60">
                      <td className={td}>
                        <span className="flex items-center gap-3">
                          <Avatar name={g.name} size="sm" />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setGuestId(g.id);
                            }}
                            className="rounded text-left font-medium text-forest-800 underline-offset-2 hover:underline"
                          >
                            {g.name}
                          </button>
                        </span>
                      </td>
                      <td className={td}>
                        {limited ? (
                          <span className="inline-flex items-center gap-1.5 text-muted">
                            <HiOutlineLockClosed aria-hidden /> Restricted
                          </span>
                        ) : (
                          <span className="block leading-snug">
                            <a href={`mailto:${g.email}`} onClick={(e) => e.stopPropagation()} className="rounded text-ink hover:underline">
                              {g.email}
                            </a>
                            <a href={`tel:${g.phone.replace(/\s/g, "")}`} onClick={(e) => e.stopPropagation()} className="block w-fit rounded text-xs text-muted hover:underline">
                              {g.phone}
                            </a>
                          </span>
                        )}
                      </td>
                      <td className={td}>{g.city}</td>
                      <td className={cx(td, "text-right tabular-nums")}>{g.stays}</td>
                      <td className={td}>
                        {g.inHouse ? <span className="rounded-full bg-st-checkedin-bg px-2 py-0.5 text-xs font-medium text-st-checkedin">In-house</span> : g.lastStay ? formatDayMonth(g.lastStay) : <span className="text-muted">—</span>}
                        {g.nextStay && <span className="block text-xs text-muted">Next: {formatDayMonth(g.nextStay)}</span>}
                      </td>
                      <td className={cx(td, "text-right font-medium tabular-nums")}>{formatMoney(g.spend)}</td>
                      <td className={cx(td, "w-8 text-muted")}>
                        <HiOutlineChevronRight aria-hidden />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination paged={paged} label="guests" />
          </>
        )}
      </section>

      <GuestDrawer guestId={guestId} onClose={() => setGuestId(null)} onOpenBooking={openBooking} />
      <BookingDrawer reference={bookingRef} onClose={closeBooking} />
    </>
  );
}
