import { useMemo, useState } from "react";
import {
  HiChevronLeft,
  HiChevronRight,
  HiOutlineCalendarDays,
  HiOutlineChatBubbleLeftEllipsis,
  HiOutlineCheckCircle,
  HiOutlineExclamationTriangle,
  HiOutlineGift,
  HiOutlineClock,
  HiOutlineListBullet,
  HiOutlineMapPin,
  HiOutlinePlus,
  HiOutlineInboxStack,
} from "react-icons/hi2";
import { eventConflicts, getToday, listEvents, VENUES } from "../api";
import { useApi } from "../api/useApi";
import { useRole } from "../auth/roles";
import { addDays, addMonths, formatDayMonth, formatMonthYear, startOfMonth, startOfWeek } from "../lib/dates";
import { Button, ErrorNote, IconButton, Legend, PageHeader, Segmented, Select, Skeleton, StatTile, Tabs } from "../components/ui";
import { AgendaView, MonthView, WeekView } from "../components/events/EventCalendar";
import { EnquiriesHolds, EventsList, Packages, VenueAvailability } from "../components/events/EventPanels";
import EventDrawer from "../components/events/EventDrawer";
import EventForm from "../components/events/EventForm";
import { LEGEND } from "../components/events/eventStyles";

export default function Events() {
  const today = getToday();
  const { can } = useRole();
  const [tab, setTab] = useState("calendar");
  const [mode, setMode] = useState("month");
  const [cursor, setCursor] = useState(today);
  const [venueId, setVenueId] = useState("");
  const [openId, setOpenId] = useState(null);
  const [form, setForm] = useState(null);

  const { data: events, loading, error } = useApi(() => listEvents(), []);
  const { data: conflicts } = useApi(() => eventConflicts(), []);
  const conflictIds = useMemo(() => new Set((conflicts ?? []).flatMap((c) => [c.a, c.b]).filter(Boolean)), [conflicts]);

  const all = events ?? [];
  const shown = venueId ? all.filter((e) => e.venueId === venueId) : all;
  const upcoming = all.filter((e) => e.endDate >= today && e.status !== "cancelled");
  const count = (s) => upcoming.filter((e) => e.status === s).length;
  const pipeline = count("enquiry") + count("tentative");

  const step = (dir) => setCursor(mode === "week" ? addDays(cursor, 7 * dir) : addMonths(cursor, dir));
  const label = mode === "week" ? `${formatDayMonth(startOfWeek(cursor))} – ${formatDayMonth(addDays(startOfWeek(cursor), 6))}` : formatMonthYear(startOfMonth(cursor));
  const firstConflict = (conflicts ?? [])[0];

  return (
    <div>
      <PageHeader
        title="Events & Weddings"
        subtitle="Plan, schedule and manage weddings, events and venue bookings."
        actions={
          can("events.enquiries") && (
            <Button variant="gold" icon={HiOutlinePlus} onClick={() => setForm({})}>
              {can("events.manage") ? "Create event" : "New enquiry"}
            </Button>
          )
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {!events ? (
          [0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-[92px]" />)
        ) : (
          <>
            <StatTile icon={HiOutlineCalendarDays} label="Upcoming events" value={upcoming.length} hint={`${all.length} on file`} onClick={() => setTab("list")} />
            <StatTile icon={HiOutlineCheckCircle} tone="green" label="Confirmed" value={count("confirmed")} />
            <StatTile icon={HiOutlineClock} tone="amber" label="Tentative holds" value={count("tentative")} onClick={() => setTab("pipeline")} />
            <StatTile icon={HiOutlineChatBubbleLeftEllipsis} tone="violet" label="Enquiries" value={count("enquiry")} onClick={() => setTab("pipeline")} />
            <StatTile
              icon={HiOutlineExclamationTriangle}
              tone={conflicts?.length ? "red" : "neutral"}
              label={conflicts?.length === 1 ? "Conflict" : "Conflicts"}
              value={conflicts ? conflicts.length : "–"}
              hint={conflicts?.length ? "Click to review" : "No clashes"}
              onClick={firstConflict ? () => setOpenId(firstConflict.a) : undefined}
            />
          </>
        )}
      </div>

      <Tabs
        className="mt-6"
        label="Events views"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "calendar", label: "Calendar", icon: HiOutlineCalendarDays },
          { value: "list", label: "Events list", icon: HiOutlineListBullet },
          { value: "pipeline", label: "Enquiries & holds", icon: HiOutlineInboxStack, count: events ? pipeline : null },
          { value: "venues", label: "Venue availability", icon: HiOutlineMapPin },
          { value: "packages", label: "Packages", icon: HiOutlineGift },
        ]}
      />

      <div className="mt-5" role="tabpanel" aria-label={tab}>
        <ErrorNote error={error} />
        {loading && !events && <Skeleton className="h-[480px]" />}
        {events && tab === "calendar" && (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="flex items-center rounded-xl border border-line bg-white">
                  <IconButton label={mode === "week" ? "Previous week" : "Previous month"} icon={HiChevronLeft} onClick={() => step(-1)} />
                  <span className="flex min-w-[170px] items-center justify-center gap-2 px-2 text-[15px] font-medium text-ink" aria-live="polite">
                    <HiOutlineCalendarDays aria-hidden className="text-muted" /> {label}
                  </span>
                  <IconButton label={mode === "week" ? "Next week" : "Next month"} icon={HiChevronRight} onClick={() => step(1)} />
                </div>
                {cursor !== today && (
                  <Button size="sm" onClick={() => setCursor(today)}>
                    Today
                  </Button>
                )}
              </div>
              <Segmented
                label="Calendar view"
                value={mode}
                onChange={setMode}
                options={[
                  { value: "month", label: "Month" },
                  { value: "week", label: "Week" },
                  { value: "agenda", label: "Agenda" },
                ]}
              />
              <Select aria-label="Venue" value={venueId} onChange={(e) => setVenueId(e.target.value)} className="w-48!" options={[{ value: "", label: "All venues" }, ...VENUES.map((v) => ({ value: v.id, label: v.name }))]} />
            </div>
            {mode === "month" && <MonthView month={startOfMonth(cursor)} events={shown} today={today} conflictIds={conflictIds} onOpen={setOpenId} />}
            {mode === "week" && <WeekView anchor={cursor} events={shown} today={today} conflictIds={conflictIds} onOpen={setOpenId} />}
            {mode === "agenda" && <AgendaView month={startOfMonth(cursor)} events={shown} conflictIds={conflictIds} onOpen={setOpenId} />}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <Legend items={LEGEND} />
              {conflicts?.length > 0 && (
                <button type="button" onClick={() => setOpenId(firstConflict.a)} className="flex items-center gap-1.5 rounded-lg text-sm text-st-occupied hover:underline">
                  <HiOutlineExclamationTriangle aria-hidden /> {conflicts.length} scheduling conflict{conflicts.length === 1 ? "" : "s"}
                </button>
              )}
            </div>
          </>
        )}
        {events && tab === "list" && <EventsList events={all} conflictIds={conflictIds} onOpen={setOpenId} />}
        {events && tab === "pipeline" && <EnquiriesHolds events={all.filter((e) => e.endDate >= today)} conflictIds={conflictIds} onOpen={setOpenId} onCreate={setForm} />}
        {events && tab === "venues" && <VenueAvailability events={all} today={today} onOpen={setOpenId} onCreate={setForm} />}
        {tab === "packages" && <Packages onCreate={setForm} />}
      </div>

      <EventDrawer id={openId} events={all} conflicts={conflicts ?? []} onClose={() => setOpenId(null)} />
      <EventForm open={Boolean(form)} initial={form} events={all} onClose={() => setForm(null)} onCreated={(e) => setCursor(e.startDate)} />
    </div>
  );
}
