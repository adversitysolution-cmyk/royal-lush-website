import { useMemo } from "react";
import { HiOutlineMagnifyingGlass, HiOutlineReceiptRefund, HiOutlineXMark } from "react-icons/hi2";
import { formatDayMonth } from "../../lib/dates";
import { formatMoney, cx } from "../../lib/format";
import { PAYMENT_METHOD, PAYMENT_STATUS } from "../../lib/status";
import { Card, StatusChip, Select, inputClass, EmptyState, Skeleton, BarList, Button } from "../ui";
import { Amount, Pagination, RefButton } from "./shared";
import { EMPTY_FILTERS, KIND, STREAM, STREAM_BAR, applyFilters, th, td, usePaged } from "./utils";

const opts = (map, all) => [{ value: "", label: all }, ...Object.entries(map).map(([value, v]) => ({ value, label: typeof v === "string" ? v : v.label }))];

function FilterField({ label, children, className }) {
  return (
    <label className={cx("flex flex-col gap-1 text-xs font-medium text-muted", className)}>
      {label}
      {children}
    </label>
  );
}

export default function TransactionsPanel({ payments, loading, filters, setFilters, onOpen, onOpenBooking }) {
  const rows = useMemo(() => applyFilters(payments ?? [], filters), [payments, filters]);
  const paged = usePaged(rows, 15, JSON.stringify(filters));
  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));
  const active = Object.values(filters).some(Boolean);

  const mix = useMemo(() => {
    const money = rows.filter((p) => p.amount > 0 && p.status !== "failed");
    const sum = (pred) => money.filter(pred).reduce((s, p) => s + p.amount, 0);
    return {
      method: Object.keys(PAYMENT_METHOD)
        .map((m) => ({ label: PAYMENT_METHOD[m], value: sum((p) => p.method === m) }))
        .filter((i) => i.value > 0)
        .sort((a, b) => b.value - a.value),
      stream: Object.keys(STREAM)
        .map((d) => ({ label: STREAM[d], value: sum((p) => p.domain === d), className: STREAM_BAR[d] }))
        .sort((a, b) => b.value - a.value),
      total: sum(() => true),
    };
  }, [rows]);

  return (
    <div className="flex flex-col gap-5">
      <section className="card" aria-label="Transactions">
        <div className="flex flex-wrap items-end gap-3 border-b border-line p-4">
          <FilterField label="Search" className="min-w-[220px] flex-[2_1_220px]">
            <span className="relative">
              <HiOutlineMagnifyingGlass aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lg text-muted" />
              <input type="search" value={filters.q} onChange={set("q")} placeholder="Payment ID, booking, guest, Razorpay ref" className={cx(inputClass, "pl-10")} />
            </span>
          </FilterField>
          <FilterField label="Status" className="flex-[1_1_140px]">
            <Select value={filters.status} onChange={set("status")} options={opts(PAYMENT_STATUS, "All statuses")} />
          </FilterField>
          <FilterField label="Stream" className="flex-[1_1_140px]">
            <Select value={filters.domain} onChange={set("domain")} options={opts(STREAM, "All streams")} />
          </FilterField>
          <FilterField label="Method" className="flex-[1_1_140px]">
            <Select value={filters.method} onChange={set("method")} options={opts(PAYMENT_METHOD, "All methods")} />
          </FilterField>
          <FilterField label="From" className="flex-[1_1_140px]">
            <input type="date" value={filters.from} max={filters.to || undefined} onChange={set("from")} className={inputClass} />
          </FilterField>
          <FilterField label="To" className="flex-[1_1_140px]">
            <input type="date" value={filters.to} min={filters.from || undefined} onChange={set("to")} className={inputClass} />
          </FilterField>
          {active && (
            <Button variant="ghost" icon={HiOutlineXMark} onClick={() => setFilters(EMPTY_FILTERS)}>
              Clear
            </Button>
          )}
        </div>

        {loading && !payments ? (
          <div className="flex flex-col gap-2 p-5">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-10" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState icon={HiOutlineReceiptRefund} title="No transactions match" action={active && <Button onClick={() => setFilters(EMPTY_FILTERS)}>Clear filters</Button>}>
            Try a different search or widen the date range.
          </EmptyState>
        ) : (
          <>
            <div className="scroll-x">
              <table className="w-full min-w-[1080px] text-sm">
                <caption className="sr-only">Payments and refunds, newest first. Select a payment ID to open details.</caption>
                <thead className="border-b border-line bg-forest-50/50">
                  <tr>
                    <th scope="col" className={th}>Date</th>
                    <th scope="col" className={th}>Payment ID</th>
                    <th scope="col" className={th}>Booking / ref.</th>
                    <th scope="col" className={th}>Guest</th>
                    <th scope="col" className={th}>Stream</th>
                    <th scope="col" className={th}>Method</th>
                    <th scope="col" className={th}>Provider ref.</th>
                    <th scope="col" className={th}>Kind</th>
                    <th scope="col" className={cx(th, "text-right")}>Amount</th>
                    <th scope="col" className={th}>Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {paged.rows.map((p) => (
                    <tr key={p.id} onClick={() => onOpen(p)} className="cursor-pointer transition-colors hover:bg-forest-50/60">
                      <td className={cx(td, "text-muted")}>{formatDayMonth(p.date)}</td>
                      <td className={td}>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpen(p);
                          }}
                          className="rounded font-mono text-[13px] font-medium text-forest-700 underline-offset-2 hover:underline"
                        >
                          {p.id}
                        </button>
                      </td>
                      <td className={td}>
                        <RefButton reference={p.reference} onOpen={onOpenBooking} />
                      </td>
                      <td className={cx(td, "max-w-[180px] truncate")}>{p.guest?.name ?? "—"}</td>
                      <td className={td}>{STREAM[p.domain]}</td>
                      <td className={td}>{PAYMENT_METHOD[p.method]}</td>
                      <td className={cx(td, "font-mono text-[12.5px] text-muted")}>{p.providerRef ?? (p.provider ? "Razorpay" : "Offline")}</td>
                      <td className={td}>{KIND[p.kind]}</td>
                      <td className={cx(td, "text-right")}>
                        <Amount value={p.amount} />
                      </td>
                      <td className={td}>
                        <StatusChip kind="payment" status={p.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination paged={paged} label="transactions" />
          </>
        )}
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <Card title="Payment mix by method" subtitle={`${formatMoney(mix.total)} received in the current view`}>
          {mix.method.length ? <BarList items={mix.method} format={formatMoney} /> : <p className="text-sm text-muted">No money received in this view.</p>}
        </Card>
        <Card title="Payment mix by stream" subtitle="Rooms, pool and events">
          {mix.total ? <BarList items={mix.stream} format={formatMoney} /> : <p className="text-sm text-muted">No money received in this view.</p>}
        </Card>
      </div>
    </div>
  );
}
