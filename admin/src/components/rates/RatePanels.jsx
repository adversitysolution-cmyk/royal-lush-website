import { useState } from "react";
import { HiOutlineShieldCheck, HiOutlineSun, HiOutlinePlus, HiOutlineTrash, HiOutlinePencilSquare } from "react-icons/hi2";
import { listRateApprovals, decideRateApproval, listSeasons, saveSeason, deleteSeason, applySeason, seasonChanges, requestRateApproval, APPROVAL_THRESHOLD } from "../../api/rooms-extra";
import { useApi, useMutation } from "../../api/useApi";
import { useRole } from "../../auth/roles";
import { formatDayMonth, formatFullDate } from "../../lib/dates";
import { cx, formatMoney, plural } from "../../lib/format";
import { Card, Button, Field, inputClass, ErrorNote, Skeleton, useToast } from "../ui";

const STATUS = {
  pending: "bg-st-hold-bg text-st-hold",
  approved: "bg-st-available-bg text-st-available",
  rejected: "bg-st-cancelled-bg text-st-cancelled",
};

function describeChange(c) {
  const parts = [];
  if (c.rate != null) parts.push(`rate ${formatMoney(c.rate)}`);
  if (c.closed != null) parts.push(c.closed ? "close to sale" : "open for sale");
  if (c.minStay != null) parts.push(`min stay ${c.minStay}`);
  if (c.maxStay !== undefined) parts.push(c.maxStay ? `max stay ${c.maxStay}` : "no max stay");
  return parts.join(" · ");
}

/** Exceptional rate changes waiting for the owner (rates.approve). Hidden when there is nothing to show. */
export function ApprovalsCard() {
  const { can, user } = useRole();
  const toast = useToast();
  const { data } = useApi(() => listRateApprovals(), []);
  const decide = useMutation(decideRateApproval);
  const [showDone, setShowDone] = useState(false);
  if (!data?.length) return null;
  const isOwner = can("rates.approve");
  const pending = data.filter((r) => r.status === "pending");
  const list = showDone ? data : pending;
  const act = async (id, ok) => {
    try {
      await decide.run(id, ok, user.name);
      toast(ok ? "Rate change approved and applied" : "Rate change rejected");
    } catch (e) {
      toast(e.message, "error");
    }
  };
  return (
    <Card
      className="mb-5"
      icon={HiOutlineShieldCheck}
      title={isOwner ? "Awaiting your approval" : "Sent for owner approval"}
      subtitle={`Manager rate cuts more than ${Math.round(APPROVAL_THRESHOLD * 100)}% below base need the owner's sign-off.`}
      actions={
        data.length > pending.length && (
          <Button size="sm" variant="ghost" onClick={() => setShowDone((x) => !x)} aria-pressed={showDone}>
            {showDone ? "Hide decided" : "Show decided"}
          </Button>
        )
      }
      bodyClassName="px-5 pb-4 pt-3"
    >
      {list.length === 0 ? (
        <p className="text-sm text-muted">Nothing pending.</p>
      ) : (
        <ul className="divide-y divide-line">
          {list.map((r) => {
            const pct = r.change.rate != null ? Math.round((r.change.rate / r.baseRate - 1) * 100) : null;
            return (
              <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5">
                <span className="min-w-0 flex-1 text-sm">
                  <span className="font-medium text-ink">{r.typeName}</span> · {formatDayMonth(r.change.dates[0])}
                  {r.change.dates.length > 1 && ` – ${formatDayMonth(r.change.dates.at(-1))}`} ({plural(r.change.dates.length, "night")}) · {describeChange(r.change)}
                  {pct != null && <span className="ml-1 font-medium text-st-occupied">({pct}% vs base {formatMoney(r.baseRate)})</span>}
                  <span className="block text-xs text-muted">
                    Requested by {r.requestedBy}
                    {r.reason && ` — “${r.reason}”`}
                    {r.decidedBy && ` · ${r.status} by ${r.decidedBy}`}
                  </span>
                </span>
                <span className={cx("rounded-full px-2.5 py-0.5 text-xs font-medium capitalize", STATUS[r.status])}>{r.status}</span>
                {isOwner && r.status === "pending" && (
                  <span className="flex gap-2">
                    <Button size="sm" variant="primary" disabled={decide.pending} onClick={() => act(r.id, true)} aria-label={`Approve ${r.typeName} rate change`}>
                      Approve
                    </Button>
                    <Button size="sm" variant="danger" disabled={decide.pending} onClick={() => act(r.id, false)} aria-label={`Reject ${r.typeName} rate change`}>
                      Reject
                    </Button>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function SeasonForm({ season, onDone }) {
  const { user } = useRole();
  const toast = useToast();
  const save = useMutation(saveSeason);
  const [f, setF] = useState(() => season ?? { name: "", start: "", end: "", adjustPct: 10 });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    try {
      await save.run(f, user.name);
      toast("Season saved");
      onDone();
    } catch {
      /* shown below */
    }
  };
  return (
    <form onSubmit={submit} className="mb-4 grid gap-3 rounded-2xl bg-page p-4 md:grid-cols-[1.5fr_1fr_1fr_120px]">
      <Field label="Season name">{(p) => <input {...p} required value={f.name} onChange={set("name")} placeholder="e.g. Durga Puja" className={inputClass} />}</Field>
      <Field label="Starts">{(p) => <input {...p} required type="date" value={f.start} onChange={set("start")} className={inputClass} />}</Field>
      <Field label="Ends">{(p) => <input {...p} required type="date" min={f.start} value={f.end} onChange={set("end")} className={inputClass} />}</Field>
      <Field label="Rate change %" hint="vs base / weekend">{(p) => <input {...p} required type="number" step="1" value={f.adjustPct} onChange={set("adjustPct")} className={inputClass} />}</Field>
      <div className="flex gap-2 md:col-span-4">
        <Button type="submit" variant="primary" size="sm" disabled={save.pending}>
          Save season
        </Button>
        <Button size="sm" onClick={onDone}>
          Cancel
        </Button>
      </div>
      <div className="md:col-span-4">
        <ErrorNote error={save.error} />
      </div>
    </form>
  );
}

/** Seasonal rate rules: a % on top of base/weekend rates for a date range, applied into the rate calendar. */
export function SeasonsCard() {
  const { can, user } = useRole();
  const canManage = can("rates.manage");
  const toast = useToast();
  const { data, loading } = useApi(() => listSeasons(), []);
  const [editing, setEditing] = useState(null); // season | "new" | null
  const [busy, setBusy] = useState(null);
  const del = useMutation(deleteSeason);

  const apply = async (s) => {
    setBusy(s.id);
    try {
      if (s.adjustPct < -APPROVAL_THRESHOLD * 100) {
        for (const c of seasonChanges(s)) await requestRateApproval(c, `Season: ${s.name} (${s.adjustPct}%)`, user.name);
        toast("Season discount sent to the owner for approval");
      } else {
        await applySeason(s.id, user.name);
        toast(`${s.name} applied to the rate calendar`);
      }
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card
      icon={HiOutlineSun}
      title="Seasons"
      subtitle="Seasonal rules adjust base and weekend rates for a date range."
      actions={
        canManage &&
        !editing && (
          <Button size="sm" icon={HiOutlinePlus} onClick={() => setEditing("new")}>
            Add season
          </Button>
        )
      }
    >
      {editing && <SeasonForm key={editing === "new" ? "new" : editing.id} season={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
      {loading && !data ? (
        <Skeleton className="h-24" />
      ) : !data?.length ? (
        <p className="text-sm text-muted">No seasons configured.</p>
      ) : (
        <ul className="divide-y divide-line">
          {data.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-ink">{s.name}</span>
                <span className="text-sm text-muted">
                  {formatFullDate(s.start)} – {formatFullDate(s.end)}
                  {s.appliedAt ? " · applied" : " · not applied yet"}
                </span>
              </span>
              <span className={cx("rounded-full px-2.5 py-0.5 text-sm font-medium", s.adjustPct >= 0 ? "bg-st-available-bg text-st-available" : "bg-st-hold-bg text-st-hold")}>
                {s.adjustPct > 0 ? "+" : ""}
                {s.adjustPct}%
              </span>
              {canManage && (
                <span className="flex gap-1.5">
                  <Button size="sm" variant="primary" disabled={busy === s.id} onClick={() => apply(s)}>
                    {busy === s.id ? "Applying…" : s.adjustPct < -APPROVAL_THRESHOLD * 100 ? "Request approval" : "Apply rates"}
                  </Button>
                  <Button size="sm" variant="ghost" icon={HiOutlinePencilSquare} aria-label={`Edit ${s.name}`} onClick={() => setEditing(s)} />
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={HiOutlineTrash}
                    aria-label={`Delete ${s.name}`}
                    disabled={del.pending}
                    onClick={async () => {
                      try {
                        await del.run(s.id, user.name);
                        toast("Season deleted");
                      } catch (e) {
                        toast(e.message, "error");
                      }
                    }}
                  />
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
