import { useMemo, useState } from "react";
import { HiOutlineExclamationTriangle } from "react-icons/hi2";
import { updateRates } from "../../api";
import { requestRateApproval, needsApproval, APPROVAL_THRESHOLD } from "../../api/rooms-extra";
import { useMutation } from "../../api/useApi";
import { useRole } from "../../auth/roles";
import { dateRange, diffDays, formatDayMonth, formatWeekday, isWeekend } from "../../lib/dates";
import { cx, formatMoney, plural, rupees } from "../../lib/format";
import { Drawer, Button, Field, Select, Segmented, inputClass, ErrorNote, useToast } from "../ui";

const MAX_DAYS = 92;
const APPLIES = [
  { value: "all", label: "Every date in the range" },
  { value: "weekends", label: "Weekend nights only (Fri, Sat)" },
  { value: "weekdays", label: "Weekday nights only (Sun–Thu)" },
  { value: "selected", label: "Selected dates only" },
];

/**
 * Edit Rates & Inventory drawer (mockup 4, right panel). `initial` = { typeId, start, end }.
 * Mount with a fresh `key` each time it opens so the form resets.
 */
export default function RateEditDrawer({ initial, types, onClose }) {
  const { user, can } = useRole();
  const toast = useToast();
  const open = Boolean(initial);
  const [typeId, setTypeId] = useState(initial?.typeId ?? types[0]?.roomType.id);
  const [start, setStart] = useState(initial?.start ?? "");
  const [end, setEnd] = useState(initial?.end ?? "");
  const [applies, setApplies] = useState("all");
  const [picked, setPicked] = useState(() => new Set(initial ? dateRange(initial.start, diffDays(initial.start, initial.end) + 1) : []));
  const [rate, setRate] = useState("");
  const [sale, setSale] = useState("keep");
  const [minStay, setMinStay] = useState("");
  const [maxStay, setMaxStay] = useState("");
  const [reason, setReason] = useState("");
  const [err, setErr] = useState(null);
  const save = useMutation(updateRates);
  const ask = useMutation(requestRateApproval);

  const t = types.find((x) => x.roomType.id === typeId);
  const span = start && end && end >= start ? diffDays(start, end) + 1 : 0;
  const range = useMemo(() => (span && span <= MAX_DAYS ? dateRange(start, span) : []), [start, span]);
  const dates = range.filter((d) =>
    applies === "weekends" ? isWeekend(d) : applies === "weekdays" ? !isWeekend(d) : applies === "selected" ? picked.has(d) : true
  );
  const current = t?.days.find((d) => d.date === start);
  const ratePaise = rate === "" ? null : rupees(Number(rate));
  const pct = ratePaise != null && t ? ratePaise / t.roomType.baseRate - 1 : null;
  const approval = ratePaise != null && needsApproval(typeId, ratePaise) && !can("rates.approve");

  const togglePick = (d) =>
    setPicked((s) => {
      const n = new Set(s);
      if (n.has(d)) n.delete(d);
      else n.add(d);
      return n;
    });

  const submit = async (e) => {
    e.preventDefault();
    setErr(null);
    if (!span) return setErr("Choose an end date on or after the start date.");
    if (span > MAX_DAYS) return setErr(`Edit at most ${MAX_DAYS} days at a time.`);
    if (!dates.length) return setErr("No dates match — pick at least one date.");
    if (ratePaise != null && (!Number.isFinite(ratePaise) || ratePaise <= 0)) return setErr("Enter a nightly rate above ₹0.");
    const min = minStay === "" ? null : Number(minStay);
    const max = maxStay === "" ? undefined : maxStay === "none" ? null : Number(maxStay);
    if (min && max && max < min) return setErr("Maximum stay must be at least the minimum stay.");
    if (ratePaise == null && sale === "keep" && min == null && max === undefined) return setErr("Change at least one value before applying.");
    const change = { typeId, dates, rate: ratePaise, minStay: min, maxStay: max, closed: sale === "keep" ? null : sale === "closed" };
    try {
      if (approval) {
        await ask.run(change, reason.trim(), user.name);
        toast("Sent to the owner for approval");
      } else {
        await save.run(change, user.name);
        toast(`${t.roomType.name}: ${plural(dates.length, "date")} updated`);
      }
      onClose();
    } catch {
      /* shown below */
    }
  };

  const pending = save.pending || ask.pending;

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Edit rates & inventory"
      width="w-[460px]"
      footer={
        open && (
          <div className="flex gap-2">
            <Button type="submit" form="rate-edit-form" variant="primary" className="flex-1" disabled={pending}>
              {pending ? "Saving…" : approval ? "Send for owner approval" : `Apply to ${plural(dates.length, "date")}`}
            </Button>
            <Button onClick={onClose}>Cancel</Button>
          </div>
        )
      }
    >
      {open && t && (
        <form id="rate-edit-form" onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <h2 className="pr-12 text-[26px] leading-tight text-forest-900">Edit rates & inventory</h2>

          <div className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-line">
            <img src={t.roomType.image} alt="" className="h-14 w-16 rounded-lg object-cover" />
            <div className="min-w-0 flex-1">
              <Field label="Room type">
                {(p) => <Select {...p} value={typeId} onChange={(e) => setTypeId(e.target.value)} options={types.map((x) => ({ value: x.roomType.id, label: `${x.roomType.name} (${plural(x.totalUnits, "room")})` }))} />}
              </Field>
            </div>
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 text-sm font-medium text-ink">Date range</legend>
            <div className="grid grid-cols-2 gap-2">
              <Field label="From">
                {(p) => (
                  <input
                    {...p}
                    type="date"
                    value={start}
                    onChange={(e) => {
                      setStart(e.target.value);
                      if (end < e.target.value) setEnd(e.target.value);
                      setPicked(new Set());
                    }}
                    className={inputClass}
                  />
                )}
              </Field>
              <Field label="To">{(p) => <input {...p} type="date" min={start} value={end} onChange={(e) => (setEnd(e.target.value), setPicked(new Set()))} className={inputClass} />}</Field>
            </div>
            <div role="radiogroup" aria-label="Applies to" className="mt-1 flex flex-col gap-1.5">
              {APPLIES.map((a) => (
                <label key={a.value} className="flex items-center gap-2 text-sm text-ink">
                  <input type="radio" name="applies" value={a.value} checked={applies === a.value} onChange={() => setApplies(a.value)} className="h-4 w-4 accent-forest-700" />
                  {a.label}
                </label>
              ))}
            </div>
            {applies === "selected" && (
              <div role="group" aria-label="Pick dates" className="mt-1 flex flex-wrap gap-1.5">
                {range.map((d) => (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={picked.has(d)}
                    onClick={() => togglePick(d)}
                    className={cx("rounded-lg border px-2 py-1 text-xs", picked.has(d) ? "border-forest-700 bg-forest-800 text-white" : "border-line bg-white text-ink hover:bg-forest-50")}
                  >
                    {formatWeekday(d)} {formatDayMonth(d)}
                  </button>
                ))}
              </div>
            )}
            <p className="text-xs text-muted">{span > MAX_DAYS ? `Edit at most ${MAX_DAYS} days at a time.` : `${plural(dates.length, "night")} will change.`}</p>
          </fieldset>

          <Field
            label="Nightly rate (per room)"
            hint={`Leave blank to keep current rates. Base ${formatMoney(t.roomType.baseRate)} · weekend ${formatMoney(t.roomType.weekendRate)}${current ? ` · now ${formatMoney(current.rate)}` : ""}.`}
          >
            {(p) => (
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden>
                  ₹
                </span>
                <input {...p} type="number" inputMode="numeric" min="1" step="100" value={rate} onChange={(e) => setRate(e.target.value)} placeholder={current ? String(current.rate / 100) : ""} className={cx(inputClass, "pl-7")} />
              </div>
            )}
          </Field>
          {pct != null && Number.isFinite(pct) && (
            <p className={cx("-mt-2 text-xs", pct < 0 ? "text-st-occupied" : "text-st-available")}>
              {pct >= 0 ? "+" : ""}
              {Math.round(pct * 100)}% vs base rate
            </p>
          )}
          {approval && (
            <div role="alert" className="rounded-xl border border-st-hold/30 bg-st-hold-bg p-3 text-sm text-st-hold">
              <p className="flex items-center gap-2 font-medium">
                <HiOutlineExclamationTriangle aria-hidden /> Needs owner approval
              </p>
              <p className="mt-1">
                This is more than {Math.round(APPROVAL_THRESHOLD * 100)}% below the base rate. It will be sent to the owner and applied once approved.
              </p>
              <Field label="Reason for the owner" className="mt-2">
                {(p) => <input {...p} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Corporate group, 10 rooms" className={inputClass} />}
              </Field>
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-ink" aria-hidden>
              Sale status
            </span>
            <Segmented
              label="Sale status"
              value={sale}
              onChange={setSale}
              options={[
                { value: "keep", label: "No change" },
                { value: "open", label: "Open for sale" },
                { value: "closed", label: "Close to sale" },
              ]}
            />
            {sale === "closed" && <p className="text-xs text-muted">Closed dates can't be booked online or at the desk. Existing bookings are kept.</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Minimum stay">
              {(p) => <Select {...p} value={minStay} onChange={(e) => setMinStay(e.target.value)} options={[{ value: "", label: "No change" }, ...[1, 2, 3, 4, 5, 7].map((n) => ({ value: String(n), label: plural(n, "night") }))]} />}
            </Field>
            <Field label="Maximum stay">
              {(p) => (
                <Select
                  {...p}
                  value={maxStay}
                  onChange={(e) => setMaxStay(e.target.value)}
                  options={[{ value: "", label: "No change" }, { value: "none", label: "No limit" }, ...[3, 5, 7, 10, 14, 21, 30].map((n) => ({ value: String(n), label: plural(n, "night") }))]}
                />
              )}
            </Field>
          </div>

          {err && (
            <p role="alert" className="rounded-xl bg-st-cancelled-bg px-3 py-2 text-sm text-st-cancelled">
              {err}
            </p>
          )}
          <ErrorNote error={save.error || ask.error} />
          <p className="text-xs text-muted">Changes are recorded in the audit log under {user.name}.</p>
        </form>
      )}
    </Drawer>
  );
}
