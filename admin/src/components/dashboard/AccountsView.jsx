// Accounts (finance) dashboard.
import { useMemo } from "react";
import {
  HiOutlineBanknotes,
  HiOutlineClock,
  HiOutlineArrowUturnLeft,
  HiOutlineScale,
  HiOutlineChartBar,
  HiOutlineExclamationTriangle,
  HiOutlineCheckCircle,
} from "react-icons/hi2";
import { listPayments } from "../../api";
import { useApi } from "../../api/useApi";
import { Card, StatTile, StatusChip, BarList, ErrorNote } from "../ui";
import { addDays, formatDayMonth } from "../../lib/dates";
import { formatMoney, formatMoneyShort, plural } from "../../lib/format";
import { PAYMENT_METHOD } from "../../lib/status";
import { ButtonLink, ViewAll, TileSkeletons, ListSkeleton } from "./parts";

const STREAMS = [
  { id: "room", label: "Rooms", bar: "bg-forest-700" },
  { id: "event", label: "Weddings & events", bar: "bg-[#b38b4d]" },
  { id: "pool", label: "Pool & day passes", bar: "bg-[#5b8fd6]" },
];

export function AccountsSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading dashboard">
      <TileSkeletons count={4} className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" />
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="card p-5"><ListSkeleton rows={4} /></div>
        <div className="card p-5"><ListSkeleton rows={4} /></div>
      </div>
    </div>
  );
}

export default function AccountsView({ d, onOpen }) {
  const { data: payments, error } = useApi(() => listPayments(), []);
  const from = addDays(d.date, -29);

  const byStream = useMemo(() => {
    const list = payments ?? [];
    return STREAMS.map((s) => {
      const mine = list.filter((p) => p.domain === s.id);
      const sum = (pred) => mine.filter(pred).reduce((t, p) => t + Math.abs(p.amount), 0);
      return {
        ...s,
        received: sum((p) => p.amount > 0 && p.status === "captured" && p.date >= from && p.date <= d.date),
        toVerify: sum((p) => p.status === "pending_verification"),
        refundPending: sum((p) => p.status === "refund_pending"),
      };
    });
  }, [payments, from, d.date]);

  const exceptions = (payments ?? []).filter((p) => p.status === "pending_verification" || p.status === "refund_pending");
  const f = d.finance;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile icon={HiOutlineBanknotes} tone="green" label="Collected (30 days)" value={formatMoneyShort(f.collected30)} hint={`${formatMoney(d.revenueToday)} received on ${formatDayMonth(d.date)}`} />
        <StatTile icon={HiOutlineClock} tone="amber" label="Pending verification" value={formatMoneyShort(f.pendingVerification)} hint="Cash & bank transfers to confirm" />
        <StatTile icon={HiOutlineArrowUturnLeft} tone="violet" label="Refunds (30 days)" value={formatMoneyShort(f.refunds30)} hint="Requested or paid back" />
        <StatTile icon={HiOutlineScale} tone="neutral" label="Outstanding balances" value={formatMoneyShort(d.outstanding)} hint="Due on active bookings & events" />
      </div>

      <ErrorNote error={error} />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
        <div className="min-w-0 xl:col-span-3">
          <Card title="Payment Status by Stream" subtitle={`Received ${formatDayMonth(from)} – ${formatDayMonth(d.date)}; open items as of now`} icon={HiOutlineChartBar} className="h-full" actions={<ViewAll to="/payments">Payments</ViewAll>}>
            {payments ? (
              <>
                <div className="scroll-x -mx-1 px-1">
                  <table className="w-full min-w-[440px] text-left text-[15px]">
                    <thead>
                      <tr className="border-b border-line text-sm text-muted">
                        <th scope="col" className="py-2 pr-3 font-medium">Stream</th>
                        <th scope="col" className="px-3 py-2 text-right font-medium">Received</th>
                        <th scope="col" className="px-3 py-2 text-right font-medium">To verify</th>
                        <th scope="col" className="py-2 pl-3 text-right font-medium">Refund pending</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {byStream.map((s) => (
                        <tr key={s.id}>
                          <th scope="row" className="py-3 pr-3 font-normal text-ink">
                            <span className="flex items-center gap-2.5">
                              <span className={`h-3 w-3 rounded-[4px] ${s.bar}`} aria-hidden />
                              {s.label}
                            </span>
                          </th>
                          <td className="px-3 py-3 text-right font-medium tabular-nums text-st-available">{formatMoney(s.received)}</td>
                          <td className={`px-3 py-3 text-right tabular-nums ${s.toVerify ? "font-medium text-st-hold" : "text-muted"}`}>{s.toVerify ? formatMoney(s.toVerify) : "—"}</td>
                          <td className={`py-3 pl-3 text-right tabular-nums ${s.refundPending ? "font-medium text-st-enquiry" : "text-muted"}`}>{s.refundPending ? formatMoney(s.refundPending) : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <h3 className="mb-3 mt-6 font-body text-sm font-medium text-muted">Share of money received</h3>
                <BarList format={formatMoney} items={byStream.map((s) => ({ label: s.label, value: s.received, className: s.bar }))} />
              </>
            ) : (
              <ListSkeleton rows={4} />
            )}
          </Card>
        </div>

        <div className="min-w-0 xl:col-span-2">
          <Card
            title="Pending Reconciliation"
            subtitle={payments ? (exceptions.length ? `${plural(exceptions.length, "item")} need checking` : "Everything reconciled") : "Loading…"}
            icon={HiOutlineExclamationTriangle}
            className="h-full"
          >
            {!payments ? (
              <ListSkeleton rows={4} />
            ) : exceptions.length ? (
              <>
                <p className="mb-3 rounded-xl bg-st-hold-bg px-3 py-2 text-sm text-st-hold">
                  Match cash and bank transfers against the bank statement, and approve refunds, before the books close.
                </p>
                <ul className="divide-y divide-line">
                  {exceptions.slice(0, 6).map((p) => {
                    const isRoom = p.domain === "room";
                    const body = (
                      <>
                        <span className="min-w-0">
                          <span className="block truncate text-[15px] font-medium text-ink">{p.guest?.name ?? p.reference}</span>
                          <span className="block text-xs text-muted">
                            {p.reference} · {PAYMENT_METHOD[p.method] ?? p.method} · {formatDayMonth(p.date)}
                          </span>
                        </span>
                        <span className="flex shrink-0 flex-col items-end gap-1">
                          <span className="font-medium tabular-nums text-ink">{formatMoney(Math.abs(p.amount))}</span>
                          <StatusChip kind="payment" status={p.status} />
                        </span>
                      </>
                    );
                    return (
                      <li key={p.id}>
                        {isRoom ? (
                          <button type="button" onClick={() => onOpen(p.reference)} className="flex w-full items-center justify-between gap-3 rounded-lg py-2.5 text-left hover:bg-forest-50/70">
                            {body}
                          </button>
                        ) : (
                          <div className="flex items-center justify-between gap-3 py-2.5">{body}</div>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <ButtonLink to="/payments" variant="primary" size="sm" className="mt-4 w-full">
                  Open Payments & Accounts{exceptions.length > 6 ? ` (${exceptions.length - 6} more)` : ""}
                </ButtonLink>
              </>
            ) : (
              <p className="flex items-center gap-2 py-6 text-[15px] text-st-available">
                <HiOutlineCheckCircle aria-hidden className="text-xl" /> No payments waiting for verification or refund approval.
              </p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
