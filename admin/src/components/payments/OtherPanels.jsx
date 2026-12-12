import { useMemo, useState } from "react";
import {
  HiOutlineBanknotes,
  HiOutlineCheckBadge,
  HiOutlineArrowUturnLeft,
  HiOutlineCloudArrowDown,
  HiOutlineExclamationTriangle,
  HiOutlineSparkles,
} from "react-icons/hi2";
import { verifyPayment } from "../../api";
import { useMutation } from "../../api/useApi";
import { useRole } from "../../auth/roles";
import { addDays, formatDayMonth, formatRange } from "../../lib/dates";
import { cx, formatMoney, plural } from "../../lib/format";
import { PAYMENT_METHOD } from "../../lib/status";
import { Card, StatusChip, Segmented, EmptyState, Skeleton, Button, useToast } from "../ui";
import { Amount, Pagination, RefButton } from "./shared";
import { STREAM, th, td, usePaged } from "./utils";

// Keeps the action column visible while the wide table scrolls sideways.
const stickyEnd = "sticky right-0 shadow-[-8px_0_12px_-10px_rgba(7,29,20,0.25)]";

function TableSkeleton() {
  return (
    <div className="flex flex-col gap-2 p-5">
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-10" />
      ))}
    </div>
  );
}

// ---------------- Outstanding balances ----------------
export function OutstandingPanel({ items, loading, onRecord, onOpenBooking }) {
  const { can } = useRole();
  const [stream, setStream] = useState("all");
  const rows = useMemo(() => (items ?? []).filter((i) => stream === "all" || i.domain === stream), [items, stream]);
  const paged = usePaged(rows, 12, stream);
  const total = rows.reduce((s, i) => s + i.balance, 0);
  const canCollect = can("payments.collect");

  return (
    <section className="card" aria-label="Outstanding balances">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
        <div>
          <p className="font-heading text-xl text-forest-900">{formatMoney(total)} outstanding</p>
          <p className="text-sm text-muted">{plural(rows.length, "item")} with a balance still to collect, soonest first.</p>
        </div>
        <Segmented
          label="Stream"
          value={stream}
          onChange={setStream}
          options={[
            { value: "all", label: "All" },
            { value: "room", label: "Rooms" },
            { value: "event", label: "Events" },
            { value: "pool", label: "Pool" },
          ]}
        />
      </div>
      {loading && !items ? (
        <TableSkeleton />
      ) : rows.length === 0 ? (
        <EmptyState icon={HiOutlineBanknotes} title="Nothing outstanding">
          Every active booking in this stream is fully paid.
        </EmptyState>
      ) : (
        <>
          <div className="scroll-x">
            <table className="w-full min-w-[960px] text-sm">
              <caption className="sr-only">Bookings and events with an unpaid balance</caption>
              <thead className="border-b border-line bg-forest-50/50">
                <tr>
                  <th scope="col" className={th}>Reference</th>
                  <th scope="col" className={th}>Guest</th>
                  <th scope="col" className={th}>Item</th>
                  <th scope="col" className={th}>Dates</th>
                  <th scope="col" className={th}>Status</th>
                  <th scope="col" className={cx(th, "text-right")}>Total</th>
                  <th scope="col" className={cx(th, "text-right")}>Paid</th>
                  <th scope="col" className={cx(th, "text-right")}>Balance</th>
                  <th scope="col" className={cx(th, stickyEnd, "bg-[#f8faf8]")}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {paged.rows.map((i) => (
                  <tr key={i.reference}>
                    <td className={td}>
                      <RefButton reference={i.reference} onOpen={onOpenBooking} />
                      <span className="block text-xs text-muted">{STREAM[i.domain]}</span>
                    </td>
                    <td className={cx(td, "max-w-[170px] truncate")}>{i.guest?.name ?? "—"}</td>
                    <td className={cx(td, "max-w-[220px] truncate")}>{i.title}</td>
                    <td className={cx(td, "text-muted")}>{i.start === i.end ? formatDayMonth(i.start) : formatRange(i.start, i.end)}</td>
                    <td className={td}>
                      <StatusChip kind={i.statusKind} status={i.status} />
                    </td>
                    <td className={cx(td, "text-right tabular-nums")}>{formatMoney(i.total)}</td>
                    <td className={cx(td, "text-right tabular-nums text-muted")}>{formatMoney(i.paid)}</td>
                    <td className={cx(td, "text-right font-medium tabular-nums text-st-hold")}>{formatMoney(i.balance)}</td>
                    <td className={cx(td, stickyEnd, "bg-white text-right")}>
                      {canCollect ? (
                        <Button size="sm" icon={HiOutlineBanknotes} onClick={() => onRecord(i)} aria-label={`Record payment for ${i.reference}`}>
                          Record payment
                        </Button>
                      ) : (
                        <span className="text-xs text-muted">View only</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination paged={paged} label="balances" />
        </>
      )}
    </section>
  );
}

// ---------------- Refunds ----------------
export function RefundsPanel({ payments, loading, onOpen, onOpenBooking }) {
  const { can } = useRole();
  const all = useMemo(() => (payments ?? []).filter((p) => p.kind === "refund" || p.amount < 0), [payments]);
  const pending = all.filter((p) => p.status === "refund_pending");
  const [view, setView] = useState("pending");
  const rows = view === "pending" ? pending : all;
  const paged = usePaged(rows, 12, view);

  return (
    <section className="card" aria-label="Refunds">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
        <div>
          <p className="font-heading text-xl text-forest-900">
            {plural(pending.length, "refund")} awaiting approval · {formatMoney(-pending.reduce((s, p) => s + p.amount, 0))}
          </p>
          <p className="text-sm text-muted">
            {can("payments.refund") ? "Review each request, then approve or decline. Every decision is written to the audit log." : "Refunds are approved by Owner or Accounts."}
          </p>
        </div>
        <Segmented
          label="Refund view"
          value={view}
          onChange={setView}
          options={[
            { value: "pending", label: `Awaiting (${pending.length})` },
            { value: "all", label: `All refunds (${all.length})` },
          ]}
        />
      </div>
      {loading && !payments ? (
        <TableSkeleton />
      ) : rows.length === 0 ? (
        <EmptyState icon={HiOutlineArrowUturnLeft} title={view === "pending" ? "No refunds waiting" : "No refunds yet"}>
          Refunds are requested from a payment's detail drawer.
        </EmptyState>
      ) : (
        <>
          <div className="scroll-x">
            <table className="w-full min-w-[920px] text-sm">
              <caption className="sr-only">Refunds</caption>
              <thead className="border-b border-line bg-forest-50/50">
                <tr>
                  <th scope="col" className={th}>Date</th>
                  <th scope="col" className={th}>Refund ID</th>
                  <th scope="col" className={th}>Booking / ref.</th>
                  <th scope="col" className={th}>Guest</th>
                  <th scope="col" className={th}>Method</th>
                  <th scope="col" className={th}>Reason</th>
                  <th scope="col" className={cx(th, "text-right")}>Amount</th>
                  <th scope="col" className={th}>Status</th>
                  <th scope="col" className={cx(th, stickyEnd, "bg-[#f8faf8]")}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {paged.rows.map((p) => (
                  <tr key={p.id}>
                    <td className={cx(td, "text-muted")}>{formatDayMonth(p.date)}</td>
                    <td className={cx(td, "font-mono text-[13px]")}>{p.id}</td>
                    <td className={td}>
                      <RefButton reference={p.reference} onOpen={onOpenBooking} />
                    </td>
                    <td className={cx(td, "max-w-[170px] truncate")}>{p.guest?.name ?? "—"}</td>
                    <td className={td}>{PAYMENT_METHOD[p.method]}</td>
                    <td className={cx(td, "max-w-[200px] truncate text-muted")} title={p.note ?? ""}>
                      {p.note ?? "Booking cancelled"}
                    </td>
                    <td className={cx(td, "text-right")}>
                      <Amount value={p.amount} />
                    </td>
                    <td className={td}>
                      <StatusChip kind="payment" status={p.status} />
                    </td>
                    <td className={cx(td, stickyEnd, "bg-white text-right")}>
                      <Button size="sm" variant={p.status === "refund_pending" && can("payments.refund") ? "primary" : "secondary"} onClick={() => onOpen(p)} aria-label={`Review refund ${p.id}`}>
                        {p.status === "refund_pending" && can("payments.refund") ? "Review" : "Open"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination paged={paged} label="refunds" />
        </>
      )}
    </section>
  );
}

// ---------------- Reconciliation ----------------
export function ReconciliationPanel({ payments, loading, today, onOpen, onOpenBooking, onGoRefunds }) {
  const { can, user } = useRole();
  const toast = useToast();
  const verify = useMutation(verifyPayment);
  const [busy, setBusy] = useState(null);
  const list = payments ?? [];
  const toVerify = list.filter((p) => p.status === "pending_verification");
  const refundPending = list.filter((p) => p.status === "refund_pending");
  const failed = list.filter((p) => p.status === "failed");
  const weekAgo = addDays(today, -6);
  const online = list.filter((p) => p.provider === "razorpay" && p.amount > 0 && p.status === "captured" && p.date >= weekAgo);

  const onVerify = async (p) => {
    setBusy(p.id);
    try {
      await verify.run(p.id, `${user.name} (${user.label})`);
      toast(`${p.id} verified — ${formatMoney(p.amount)} counted as collected`);
    } catch {
      toast(`Couldn't verify ${p.id}`, "error");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <section className="card min-w-0" aria-label="Payments to verify">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
          <div>
            <p className="font-heading text-xl text-forest-900">Payments to verify</p>
            <p className="text-sm text-muted">
              {plural(toVerify.length, "offline payment")} · {formatMoney(toVerify.reduce((s, p) => s + p.amount, 0))}. Match each against the cash register or bank statement.
            </p>
          </div>
        </div>
        {loading && !payments ? (
          <TableSkeleton />
        ) : toVerify.length === 0 ? (
          <EmptyState icon={HiOutlineCheckBadge} title="All caught up">
            Every offline payment has been verified.
          </EmptyState>
        ) : (
          <div className="scroll-x">
            <table className="w-full min-w-[760px] text-sm">
              <caption className="sr-only">Offline payments waiting for verification</caption>
              <thead className="border-b border-line bg-forest-50/50">
                <tr>
                  <th scope="col" className={th}>Date</th>
                  <th scope="col" className={th}>Payment</th>
                  <th scope="col" className={th}>Booking / ref.</th>
                  <th scope="col" className={th}>Guest</th>
                  <th scope="col" className={th}>Method</th>
                  <th scope="col" className={cx(th, "text-right")}>Amount</th>
                  <th scope="col" className={cx(th, stickyEnd, "bg-[#f8faf8]")}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {toVerify.map((p) => (
                  <tr key={p.id}>
                    <td className={cx(td, "text-muted")}>{formatDayMonth(p.date)}</td>
                    <td className={td}>
                      <button type="button" onClick={() => onOpen(p)} className="rounded font-mono text-[13px] font-medium text-forest-700 underline-offset-2 hover:underline">
                        {p.id}
                      </button>
                      {p.note && <span className="block max-w-[200px] truncate text-xs text-muted">{p.note}</span>}
                    </td>
                    <td className={td}>
                      <RefButton reference={p.reference} onOpen={onOpenBooking} />
                    </td>
                    <td className={cx(td, "max-w-[160px] truncate")}>{p.guest?.name ?? "—"}</td>
                    <td className={td}>{PAYMENT_METHOD[p.method]}</td>
                    <td className={cx(td, "text-right")}>
                      <Amount value={p.amount} />
                    </td>
                    <td className={cx(td, stickyEnd, "bg-white text-right")}>
                      {can("payments.verify") ? (
                        <Button size="sm" variant="primary" icon={HiOutlineCheckBadge} onClick={() => onVerify(p)} disabled={busy === p.id} aria-label={`Verify ${p.id}`}>
                          {busy === p.id ? "Verifying…" : "Verify"}
                        </Button>
                      ) : (
                        <span className="text-xs text-muted">Accounts verifies</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="flex min-w-0 flex-col gap-5">
        <Card title="Exceptions" icon={HiOutlineExclamationTriangle}>
          <ul className="flex flex-col gap-3 text-sm">
            <li className="flex items-center justify-between gap-3">
              <span>Offline payments to verify</span>
              <span className="font-medium">{toVerify.length}</span>
            </li>
            <li className="flex items-center justify-between gap-3">
              <span>Refunds awaiting approval</span>
              <span className="flex items-center gap-2 font-medium">
                {refundPending.length}
                {refundPending.length > 0 && (
                  <Button size="sm" variant="ghost" onClick={onGoRefunds}>
                    Review
                  </Button>
                )}
              </span>
            </li>
            <li className="flex items-center justify-between gap-3">
              <span>Failed or declined</span>
              <span className="font-medium">{failed.length}</span>
            </li>
          </ul>
        </Card>
        <Card title="Razorpay settlements" icon={HiOutlineCloudArrowDown} subtitle="Activates when the backend is connected">
          <p className="text-sm text-ink">
            Once the booking backend is live, Razorpay's daily settlement reports are fetched automatically and matched against captured online payments. Missing, duplicate or short-settled payments will
            appear here as exceptions to resolve.
          </p>
          <div className="mt-4 rounded-xl bg-forest-50 p-3 text-sm">
            <p className="flex items-center gap-1.5 font-medium text-forest-800">
              <HiOutlineSparkles aria-hidden /> Expected from the last 7 days
            </p>
            <p className="mt-1 text-ink">
              {plural(online.length, "online payment")} · <span className="font-medium">{formatMoney(online.reduce((s, p) => s + p.amount, 0))}</span>
            </p>
            <p className="mt-1 text-xs text-muted">Gateway fees and the settled amount will show after the first sync.</p>
          </div>
        </Card>
      </div>
    </div>
  );
}
