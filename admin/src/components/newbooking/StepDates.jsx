import { HiMinus, HiPlus } from "react-icons/hi2";
import { addDays, diffDays } from "../../lib/dates";
import { plural } from "../../lib/format";
import { Field, Segmented, inputClass } from "../ui";

function Counter({ label, value, min, max, onChange, error, hint }) {
  return (
    <Field label={label} error={error} hint={hint}>
      {(p) => (
        <div className="flex items-center gap-2">
          <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(value - 1)} className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-white text-forest-800 hover:bg-forest-50 disabled:opacity-40">
            <HiMinus aria-hidden />
          </button>
          <input {...p} type="number" inputMode="numeric" min={min} max={max} value={value} onChange={(e) => onChange(Math.max(min, Math.min(max, Number(e.target.value) || 0)))} className={`${inputClass} w-20 text-center tabular-nums`} />
          <button type="button" aria-label={`More ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(value + 1)} className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-white text-forest-800 hover:bg-forest-50 disabled:opacity-40">
            <HiPlus aria-hidden />
          </button>
        </div>
      )}
    </Field>
  );
}

export default function StepDates({ stay, setStay, errors, today }) {
  const set = (k, v) =>
    setStay((s) => {
      const next = { ...s, [k]: v };
      // Keep check-out after check-in when the arrival date moves past it.
      if (k === "checkIn" && v && (!s.checkOut || s.checkOut <= v)) next.checkOut = addDays(v, 1);
      return next;
    });
  const nights = stay.checkIn && stay.checkOut > stay.checkIn ? diffDays(stay.checkIn, stay.checkOut) : 0;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="mb-2 text-sm font-medium text-ink" id="source-label">
          How is the guest booking?
        </p>
        <Segmented
          label="Booking source"
          value={stay.source}
          onChange={(v) => set("source", v)}
          options={[
            { value: "phone", label: "Phone / email enquiry" },
            { value: "walk_in", label: "Walk-in" },
          ]}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Check-in" error={errors.checkIn} hint="From 12:00 PM">
          {(p) => <input {...p} type="date" min={today} value={stay.checkIn} onChange={(e) => set("checkIn", e.target.value)} className={inputClass} />}
        </Field>
        <Field label="Check-out" error={errors.checkOut} hint={nights ? `${plural(nights, "night")} · by 11:00 AM` : "By 11:00 AM"}>
          {(p) => <input {...p} type="date" min={stay.checkIn ? addDays(stay.checkIn, 1) : today} value={stay.checkOut} onChange={(e) => set("checkOut", e.target.value)} className={inputClass} />}
        </Field>
      </div>
      <div className="flex flex-wrap gap-6">
        <Counter label="Adults" value={stay.adults} min={1} max={8} onChange={(v) => set("adults", v)} error={errors.adults} />
        <Counter label="Children" value={stay.children} min={0} max={6} onChange={(v) => set("children", v)} hint="Under 12 years" />
      </div>
      <p className="text-sm text-muted">Next we check live availability for these dates. One booking covers one room; book again for extra rooms.</p>
    </div>
  );
}
