// Owner (executive) and Manager (operations) dashboards — mockup 7 + overview sheet panel 1.
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  HiOutlineBuildingOffice2,
  HiOutlineBriefcase,
  HiOutlineArrowRightOnRectangle,
  HiOutlineBanknotes,
  HiOutlineHomeModern,
  HiOutlineChartPie,
  HiOutlineUserGroup,
  HiOutlineExclamationTriangle,
  HiOutlineCurrencyRupee,
  HiOutlineWrenchScrewdriver,
  HiOutlineClock,
  HiOutlineSparkles,
  HiChevronRight,
  HiOutlineCheckCircle,
} from "react-icons/hi2";
import { Card, Ring, BarList, Tabs, Skeleton } from "../ui";
import { cx, formatMoney, formatMoneyShort, formatPercent, plural } from "../../lib/format";
import { KpiTile, Delta, OccupancyTrendCard, HeatmapCard, AvailabilityCard, OccupancyDonutCard, StayTable, ViewAll, TileSkeletons, ListSkeleton } from "./parts";
import { arrivalStatus, departureStatus, byWorkFirst, byDepartureWork, avgPrev7 } from "./stays";

// 1024–1399px: 3 tiles then 2 wider tiles; 1400px+: one row of 5 (mockup 7).
const A = "lg:max-[1399px]:col-span-2";
const B = "lg:max-[1399px]:col-span-3";

function Tiles({ d, departures, isOwner, isToday }) {
  const prev = avgPrev7(d.trend);
  const arrivedCount = d.arrivals.filter((b) => b.status === "checked_in").length;
  const departedCount = departures.filter((b) => b.status === "checked_out").length;
  return (
    <div className="grid grid-cols-1 gap-4 sm:max-lg:grid-cols-2 lg:max-[1399px]:grid-cols-6 min-[1400px]:grid-cols-[1.05fr_1.3fr_1fr_1fr_1.1fr]">
      <KpiTile className={A} icon={HiOutlineBuildingOffice2} label="Total rooms" value={d.rooms.total} hint={`${d.rooms.outOfService} out of service`} image="/rooms/deluxe.png" />
      <KpiTile className={A}>
        <Ring value={d.rooms.occupancy} size={76} stroke={9} />
        <div className="min-w-0">
          <p className="text-[15px] font-medium text-ink">Occupancy</p>
          <p className="text-ink">
            <span className="font-heading text-[30px] leading-tight">{d.rooms.occupied}</span>
            <span className="text-[15px] text-muted"> / {d.rooms.total} rooms</span>
          </p>
          <Delta value={d.rooms.occupancy - prev} />
        </div>
      </KpiTile>
      <KpiTile className={A} icon={HiOutlineBriefcase} tone="gold" label="Arrivals" value={d.arrivals.length} hint={`${arrivedCount} in · ${d.arrivals.length - arrivedCount} due`} />
      <KpiTile className={B} icon={HiOutlineArrowRightOnRectangle} tone="gold" label="Departures" value={departures.length} hint={`${departedCount} out · ${departures.length - departedCount} due`} />
      <KpiTile
        className={B + " sm:max-lg:col-span-2"}
        icon={HiOutlineBanknotes}
        tone="blue"
        label={isToday ? (isOwner ? "Today's revenue" : "Today's takings") : "Revenue on date"}
        value={formatMoneyShort(d.revenueToday)}
        hint={<>ADR {formatMoney(d.adr)}</>}
      />
    </div>
  );
}

function AttentionCard({ d }) {
  const items = [
    { key: "unpaid", n: d.attention.unpaidArrivals, icon: HiOutlineCurrencyRupee, title: "Arrivals with a balance due", body: "Collect at check-in", to: "/front-desk", tone: "text-st-occupied bg-st-occupied-bg" },
    { key: "conflicts", n: d.attention.conflicts, icon: HiOutlineSparkles, title: "Event conflicts", body: "Venue or same-day clashes to resolve", to: "/events", tone: "text-st-enquiry bg-st-enquiry-bg" },
    { key: "holds", n: d.attention.holdsExpiring, icon: HiOutlineClock, title: "Room holds awaiting payment", body: "Expire automatically if unpaid", to: "/bookings?status=hold", tone: "text-st-hold bg-st-hold-bg" },
    { key: "maint", n: d.attention.maintenance, icon: HiOutlineWrenchScrewdriver, title: "Rooms under maintenance", body: "Out of service until fixed", to: "/rooms", tone: "text-st-blocked bg-st-blocked-bg" },
    { key: "outstanding", n: d.outstanding ? formatMoneyShort(d.outstanding) : 0, icon: HiOutlineBanknotes, title: "Outstanding balances", body: "Unpaid on active bookings & events", to: "/payments", tone: "text-copper bg-[#f6ecdb]" },
  ];
  const open = items.filter((i) => i.n);
  return (
    <Card title="Attention Needed" subtitle={open.length ? `${plural(open.length, "item")} to review` : "All clear"} icon={HiOutlineExclamationTriangle} className="h-full" bodyClassName="px-3 pb-3 pt-3">
      {open.length ? (
        <ul className="flex flex-col">
          {open.map((i) => (
            <li key={i.key}>
              <Link to={i.to} className="group flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-forest-50">
                <span className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg", i.tone)} aria-hidden>
                  <i.icon />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium text-ink">{i.title}</span>
                  <span className="block text-sm text-muted">{i.body}</span>
                </span>
                <span className="font-heading text-2xl text-ink">{i.n}</span>
                <HiChevronRight aria-hidden className="text-muted transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="flex items-center gap-2 px-2 py-6 text-[15px] text-st-available">
          <HiOutlineCheckCircle aria-hidden className="text-xl" /> Nothing needs your attention today.
        </p>
      )}
    </Card>
  );
}

function RevenueCard({ d }) {
  const r = d.revenue30;
  const total = r.rooms + r.pool + r.events;
  const cancelRate = d.bookings30 ? d.cancellations30 / d.bookings30 : 0;
  const stats = [
    { label: "ADR", value: formatMoney(d.adr), hint: "Average daily rate" },
    { label: "Bookings", value: d.bookings30, hint: "Made in 30 days" },
    { label: "Cancellations", value: d.cancellations30, hint: `${formatPercent(cancelRate)} of bookings` },
    { label: "Outstanding", value: formatMoneyShort(d.outstanding), hint: "Balances due" },
  ];
  return (
    <Card title="Revenue" subtitle="Collected in the last 30 days" icon={HiOutlineChartPie} className="h-full" actions={<ViewAll to="/payments">Payments</ViewAll>}>
      <p className="mb-4">
        <span className="font-heading text-[34px] leading-none text-ink">{formatMoney(total)}</span>
      </p>
      <BarList
        format={formatMoney}
        items={[
          { label: "Rooms", value: r.rooms, className: "bg-forest-700" },
          { label: "Weddings & events", value: r.events, className: "bg-[#b38b4d]" },
          { label: "Pool & day passes", value: r.pool, className: "bg-[#5b8fd6]" },
        ]}
      />
      <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4">
        {stats.map((s) => (
          <div key={s.label}>
            <dt className="text-sm text-muted">{s.label}</dt>
            <dd className="font-heading text-xl text-ink">{s.value}</dd>
            <dd className="text-xs text-muted">{s.hint}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function MovementsCard({ d, departures, onOpen, tabbed }) {
  const [tab, setTab] = useState("arrivals");
  const arrivals = [...d.arrivals].sort(byWorkFirst);
  const deps = [...departures].sort(byDepartureWork);
  const arrivalsTable = (
    <StayTable
      caption="Today's arrivals"
      bookings={arrivals}
      onOpen={onOpen}
      status={(b) => arrivalStatus(b)}
      showBalance
      empty={{ title: "No arrivals", body: "No guests are due to check in on this date." }}
    />
  );
  const departuresTable = (
    <StayTable
      caption="Today's departures"
      bookings={deps}
      onOpen={onOpen}
      status={departureStatus}
      showBalance
      empty={{ title: "No departures", body: "No guests are due to check out on this date." }}
    />
  );
  if (tabbed) {
    return (
      <Card title="Arrivals & Departures" subtitle="Select a guest to open the booking" icon={HiOutlineUserGroup} className="h-full" actions={<ViewAll to="/front-desk">Front desk</ViewAll>}>
        <Tabs
          label="Guest movements"
          value={tab}
          onChange={setTab}
          className="mb-3"
          tabs={[
            { value: "arrivals", label: "Arrivals", count: arrivals.length },
            { value: "departures", label: "Departures", count: deps.length },
          ]}
        />
        <div role="tabpanel" aria-label={tab === "arrivals" ? "Arrivals" : "Departures"}>
          {tab === "arrivals" ? arrivalsTable : departuresTable}
        </div>
      </Card>
    );
  }
  return (
    <>
      <Card title={`Today's Arrivals (${arrivals.length})`} subtitle="Select a guest to open the booking" icon={HiOutlineUserGroup} actions={<ViewAll to="/front-desk" />}>
        {arrivalsTable}
      </Card>
      <Card title={`Today's Departures (${deps.length})`} subtitle="Rooms turn to cleaning after check-out" icon={HiOutlineArrowRightOnRectangle} actions={<ViewAll to="/front-desk" />}>
        {departuresTable}
      </Card>
    </>
  );
}

export function OperationsSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading dashboard">
      <TileSkeletons count={5} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5" />
      <div className="grid gap-5 xl:grid-cols-3">
        <Skeleton className="h-[340px] rounded-[18px] xl:col-span-2" />
        <Skeleton className="h-[340px] rounded-[18px]" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card p-5"><ListSkeleton rows={5} /></div>
        <div className="card p-5"><ListSkeleton rows={5} /></div>
      </div>
    </div>
  );
}

export default function OperationsView({ role, d, departures, today, onDate, onOpen }) {
  const isOwner = role === "owner";
  return (
    <div className="flex flex-col gap-5">
      <Tiles d={d} departures={departures} isOwner={isOwner} isToday={d.date === today} />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <OccupancyTrendCard trend={d.trend} />
        </div>
        <div className="min-w-0">{isOwner ? <AttentionCard d={d} /> : <HeatmapCard heatmap={d.heatmap} selected={d.date} today={today} onSelect={onDate} />}</div>
      </div>

      {isOwner ? (
        <>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-3">
            <div className="min-w-0">
              <RevenueCard d={d} />
            </div>
            <div className="min-w-0">
              <HeatmapCard heatmap={d.heatmap} selected={d.date} today={today} onSelect={onDate} />
            </div>
            <div className="min-w-0 lg:col-span-2 xl:col-span-1">
              <OccupancyDonutCard rooms={d.rooms} icon={HiOutlineHomeModern} />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <div className="min-w-0">
              <AvailabilityCard byType={d.byType} icon={HiOutlineBuildingOffice2} />
            </div>
            <div className="min-w-0">
              <MovementsCard d={d} departures={departures} onOpen={onOpen} tabbed />
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <div className="min-w-0 xl:col-span-2">
              <AvailabilityCard byType={d.byType} icon={HiOutlineBuildingOffice2} />
            </div>
            <div className="min-w-0">
              <OccupancyDonutCard rooms={d.rooms} icon={HiOutlineHomeModern} />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2 [&>*]:min-w-0">
            <MovementsCard d={d} departures={departures} onOpen={onOpen} />
          </div>
        </>
      )}
    </div>
  );
}
