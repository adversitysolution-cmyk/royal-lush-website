import { useState } from "react";
import {
  HiOutlineBanknotes,
  HiOutlineClock,
  HiOutlineScale,
  HiOutlineArrowUturnLeft,
  HiOutlineExclamationTriangle,
  HiOutlineArrowDownTray,
} from "react-icons/hi2";
import { listPayments, getDashboard, getToday } from "../api";
import { listOutstanding, logFinanceExport } from "../api/payments-extra";
import { useApi } from "../api/useApi";
import { useRole } from "../auth/roles";
import { formatMoney, formatMoneyShort, plural } from "../lib/format";
import { PageHeader, StatTile, Tabs, Button, ErrorNote, Skeleton, useToast } from "../components/ui";
import BookingDrawer from "../components/booking/BookingDrawer";
import PaymentDrawer from "../components/payments/PaymentDrawer";
import RecordPaymentDrawer from "../components/payments/RecordPaymentDrawer";
import TransactionsPanel from "../components/payments/TransactionsPanel";
import { OutstandingPanel, RefundsPanel, ReconciliationPanel } from "../components/payments/OtherPanels";
import { EMPTY_FILTERS, applyFilters, downloadCSV, paymentsToCSV } from "../components/payments/utils";

export default function Payments() {
  const { can, role, user } = useRole();
  const toast = useToast();
  const today = getToday();

  const payments = useApi(() => listPayments(), []);
  const dash = useApi(() => getDashboard(), []);
  const outstanding = useApi(() => listOutstanding(), []);

  const [tab, setTab] = useState("transactions");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [selected, setSelected] = useState(null); // { id, reference }
  const [bookingRef, setBookingRef] = useState(null);
  const [returnTo, setReturnTo] = useState(null);
  const [recordItem, setRecordItem] = useState(null);

  const openPayment = (p) => setSelected({ id: p.id, reference: p.reference });
  // Only one drawer at a time: the payment drawer steps aside for the booking and comes back after.
  const openBooking = (ref) => {
    setReturnTo(selected);
    setSelected(null);
    setBookingRef(ref);
  };
  const closeBooking = () => {
    setBookingRef(null);
    if (returnTo) setSelected(returnTo);
    setReturnTo(null);
  };

  const list = payments.data ?? [];
  const finance = dash.data?.finance;
  const pendingCount = list.filter((p) => p.status === "pending_verification").length;
  const refundPendingCount = list.filter((p) => p.status === "refund_pending").length;
  const outstandingTotal = (outstanding.data ?? []).reduce((s, i) => s + i.balance, 0);

  const exportCSV = async () => {
    const rows = applyFilters(list, filters);
    if (!rows.length) {
      toast("Nothing to export with these filters", "error");
      return;
    }
    try {
      await logFinanceExport({ kind: "payments.csv", rows: rows.length, filters }, { role, actor: `${user.name} (${user.label})` });
    } catch (e) {
      toast(e.detail || "Export not allowed", "error");
      return;
    }
    const { header, rows: body } = paymentsToCSV(rows);
    downloadCSV(`royal-lush-payments-${today}.csv`, header, body);
    toast(`Exported ${plural(rows.length, "transaction")} — logged in the audit trail`);
  };

  const showTab = (t, f) => {
    setTab(t);
    if (f) setFilters({ ...EMPTY_FILTERS, ...f });
  };

  return (
    <>
      <PageHeader
        title="Payments & Accounts"
        subtitle="Deposits, balances, refunds and reconciliation across rooms, pool and events."
        actions={
          can("payments.verify") && (
            <Button icon={HiOutlineArrowDownTray} onClick={exportCSV} disabled={!payments.data} title="Exports the transactions matching the current filters">
              Export CSV
            </Button>
          )
        }
      />

      <ErrorNote error={payments.error || dash.error || outstanding.error} />

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {!finance || !payments.data || !outstanding.data ? (
          Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-[88px] rounded-2xl" />)
        ) : (
          <>
            <StatTile icon={HiOutlineBanknotes} tone="green" value={formatMoneyShort(finance.collected30)} label="Collected · 30 days" hint={formatMoney(finance.collected30)} onClick={() => showTab("transactions", { status: "captured" })} />
            <StatTile icon={HiOutlineClock} tone="amber" value={formatMoneyShort(finance.pendingVerification)} label="Pending verification" hint={plural(pendingCount, "payment")} onClick={() => showTab("reconciliation")} />
            <StatTile icon={HiOutlineScale} tone="blue" value={formatMoneyShort(outstandingTotal)} label="Outstanding balances" hint={plural(outstanding.data.length, "item")} onClick={() => showTab("outstanding")} />
            <StatTile icon={HiOutlineArrowUturnLeft} tone="violet" value={formatMoneyShort(finance.refunds30)} label="Refunds · 30 days" hint={`${refundPendingCount} awaiting approval`} onClick={() => showTab("refunds")} />
            <StatTile icon={HiOutlineExclamationTriangle} tone="red" value={finance.exceptions} label="Exceptions" hint="To verify or approve" onClick={() => showTab("reconciliation")} />
          </>
        )}
      </div>

      <Tabs
        className="mb-5"
        label="Payments sections"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "transactions", label: "Transactions" },
          { value: "outstanding", label: "Outstanding balances", count: outstanding.data?.length || null },
          { value: "refunds", label: "Refunds", count: refundPendingCount || null },
          { value: "reconciliation", label: "Reconciliation", count: pendingCount || null },
        ]}
      />

      <div role="tabpanel" aria-label={tab}>
        {tab === "transactions" && (
          <TransactionsPanel payments={payments.data} loading={payments.loading} filters={filters} setFilters={setFilters} onOpen={openPayment} onOpenBooking={openBooking} />
        )}
        {tab === "outstanding" && <OutstandingPanel items={outstanding.data} loading={outstanding.loading} onRecord={setRecordItem} onOpenBooking={openBooking} />}
        {tab === "refunds" && <RefundsPanel payments={payments.data} loading={payments.loading} onOpen={openPayment} onOpenBooking={openBooking} />}
        {tab === "reconciliation" && (
          <ReconciliationPanel payments={payments.data} loading={payments.loading} today={today} onOpen={openPayment} onOpenBooking={openBooking} onGoRefunds={() => setTab("refunds")} />
        )}
      </div>

      <PaymentDrawer paymentId={selected?.id ?? null} reference={selected?.reference ?? null} onClose={() => setSelected(null)} onOpenBooking={openBooking} />
      <RecordPaymentDrawer item={recordItem} onClose={() => setRecordItem(null)} />
      <BookingDrawer reference={bookingRef} onClose={closeBooking} />
    </>
  );
}
