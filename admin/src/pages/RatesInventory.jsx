import { useMemo, useState } from "react";
import { LuBed } from "react-icons/lu";
import {
  HiOutlineHomeModern,
  HiOutlineKey,
  HiOutlineChartBar,
  HiOutlineNoSymbol,
  HiOutlineMoon,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineArrowDownTray,
  HiOutlinePencilSquare,
  HiOutlineTableCells,
  HiOutlineAdjustmentsHorizontal,
  HiOutlineEye,
} from "react-icons/hi2";
import { getRates, listRooms, getToday } from "../api";
import { useApi } from "../api/useApi";
import { useRole } from "../auth/roles";
import { PageHeader, StatTile, Tabs, Segmented, Select, Button, IconButton, Skeleton, ErrorNote, EmptyState, Legend, inputClass, useToast } from "../components/ui";
import RateMatrix from "../components/rates/RateMatrix";
import RateEditDrawer from "../components/rates/RateEditDrawer";
import { ApprovalsCard, SeasonsCard } from "../components/rates/RatePanels";
import { AVAIL, OCC_LEGEND, matrixCsv, downloadText } from "../components/rates/rateUtils";
import { addDays, formatDayMonth, formatMonthYear } from "../lib/dates";
import { cx, formatMoney, formatPercent } from "../lib/format";

const RANGES = [
  { value: 7, label: "7D" },
  { value: 14, label: "14D" },
  { value: 30, label: "30D" },
];

function useTonight(today) {
  const { data } = useApi(() => Promise.all([getRates(today, 1), listRooms()]), [today]);
  return useMemo(() => {
    if (!data) return null;
    const [rates, rooms] = data;
    const total = rooms.length;
    const outOfService = rooms.filter((r) => r.status === "maintenance").length;
    let available = 0;
    let closedFree = 0;
    let rateSum = 0;
    for (const t of rates.types) {
      const d = t.days[0];
      available += d.available;
      rateSum += d.rate * t.totalUnits;
      if (d.closed) closedFree += rooms.filter((r) => r.typeId === t.roomType.id && (r.status === "available" || r.status === "cleaning")).length;
    }
    const blocked = outOfService + closedFree;
    const booked = Math.max(0, total - available - blocked);
    const sellable = total - outOfService;
    return { total, available, booked, blocked, occupancy: sellable ? booked / sellable : 0, avgRate: total ? rateSum / total : 0 };
  }, [data]);
}

export default function RatesInventory() {
  const today = getToday();
  const { can } = useRole();
  const canEdit = can("rates.manage");
  const toast = useToast();
  const [from, setFrom] = useState(today);
  const [days, setDays] = useState(14);
  const [typeFilter, setTypeFilter] = useState("");
  const [tab, setTab] = useState("rates");
  const [edit, setEdit] = useState(null); // { key, typeId, start, end }

  const { data, error } = useApi(() => getRates(from, days), [from, days]);
  const tonight = useTonight(today);
  const types = useMemo(() => (data ? data.types.filter((t) => !typeFilter || t.roomType.id === typeFilter) : []), [data, typeFilter]);
  const to = addDays(from, days - 1);

  const openEdit = (typeId, start, end = start) => setEdit({ key: Date.now(), typeId, start, end });
  const bulkEdit = () => openEdit(typeFilter || data?.types[0]?.roomType.id, from, to);
  const exportCsv = () => {
    if (!data) return;
    downloadText(`royal-lush-rates-${from}-to-${to}.csv`, matrixCsv(types, data.dates));
    toast("Exported the visible matrix as CSV");
  };

  return (
    <>
      <PageHeader
        title="Rates & Inventory"
        subtitle="Manage availability, nightly rates, restrictions and occupancy for every room type."
        actions={
          <>
            {!canEdit && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-st-blocked-bg px-3 py-1 text-sm text-st-blocked">
                <HiOutlineEye aria-hidden /> {can("rates.approve") ? "Owner · approves exceptional rate changes" : "View only"}
              </span>
            )}
            <Button icon={HiOutlineArrowDownTray} onClick={exportCsv} disabled={!data}>
              Export
            </Button>
            {canEdit && (
              <Button variant="primary" icon={HiOutlinePencilSquare} onClick={bulkEdit} disabled={!data}>
                Bulk edit
              </Button>
            )}
          </>
        }
      />

      {/* Range + filters */}
      <div className="mb-5 flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-1.5">
          <IconButton label={`Previous ${days} days`} icon={HiOutlineChevronLeft} onClick={() => setFrom(addDays(from, -days))} className="border border-line bg-white" />
          <label htmlFor="rates-from" className="sr-only">
            Start date
          </label>
          <input id="rates-from" type="date" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} className={cx(inputClass, "w-[160px]")} />
          <IconButton label={`Next ${days} days`} icon={HiOutlineChevronRight} onClick={() => setFrom(addDays(from, days))} className="border border-line bg-white" />
          {from !== today && (
            <Button size="sm" variant="ghost" onClick={() => setFrom(today)}>
              Today
            </Button>
          )}
        </div>
        <span className="text-sm text-muted" aria-live="polite">
          {formatDayMonth(from)} – {formatDayMonth(to)} {formatMonthYear(to).split(" ")[1]}
        </span>
        <Segmented label="Range length" value={days} onChange={setDays} options={RANGES} />
        <div className="w-[180px]">
          <Select aria-label="Room type" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} options={[{ value: "", label: "All room types" }, ...(data?.types ?? []).map((t) => ({ value: t.roomType.id, label: t.roomType.name }))]} />
        </div>
      </div>

      {/* Tonight */}
      <div className="mb-5 grid grid-cols-2 gap-3 md:max-[1399px]:grid-cols-3 min-[1400px]:grid-cols-6">
        {!tonight ? (
          Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-[76px]" />)
        ) : (
          <>
            <StatTile icon={HiOutlineHomeModern} label="Total rooms" value={tonight.total} />
            <StatTile icon={HiOutlineKey} tone="blue" label="Available tonight" value={tonight.available} />
            <StatTile icon={LuBed} tone="amber" label="Booked tonight" value={tonight.booked} />
            <StatTile icon={HiOutlineChartBar} tone="green" label="Occupancy tonight" value={formatPercent(tonight.occupancy)} />
            <StatTile icon={HiOutlineNoSymbol} tone="grey" label="Blocked / closed" value={tonight.blocked} />
            <StatTile icon={HiOutlineMoon} tone="violet" label="Avg. nightly rate" value={formatMoney(tonight.avgRate)} />
          </>
        )}
      </div>

      <ApprovalsCard />

      <Tabs
        label="Rates views"
        value={tab}
        onChange={setTab}
        className="mb-3"
        tabs={[
          { value: "rates", label: "Availability & rates", icon: HiOutlineTableCells },
          { value: "occupancy", label: "Occupancy view", icon: HiOutlineChartBar },
          { value: "restrictions", label: "Restrictions", icon: HiOutlineAdjustmentsHorizontal },
        ]}
      />

      <div className="mb-3 flex flex-wrap items-center gap-x-6 gap-y-2">
        {tab === "rates" && <Legend items={Object.values(AVAIL).map((a) => ({ label: a.label, className: a.dot }))} />}
        {tab !== "restrictions" && (
          <div className="flex items-center gap-3 text-sm text-muted">
            Occupancy: <Legend items={OCC_LEGEND} />
          </div>
        )}
        {tab === "restrictions" && <p className="text-sm text-muted">Closed dates, minimum and maximum stay per room type.</p>}
        {canEdit && <p className="ml-auto text-xs text-muted">Select any cell to edit that date.</p>}
      </div>

      <ErrorNote error={error} />
      {!data ? (
        <Skeleton className="h-[420px]" />
      ) : types.length === 0 ? (
        <div className="card">
          <EmptyState icon={HiOutlineTableCells} title="No room types">
            Nothing matches the current filter.
          </EmptyState>
        </div>
      ) : (
        <RateMatrix data={data} types={types} mode={tab} editable={canEdit} onEditCell={(typeId, date) => openEdit(typeId, date)} today={today} />
      )}

      {tab === "restrictions" && (
        <div className="mt-5">
          <SeasonsCard />
        </div>
      )}

      {data && <RateEditDrawer key={edit?.key ?? "closed"} initial={edit} types={data.types} onClose={() => setEdit(null)} />}
    </>
  );
}
