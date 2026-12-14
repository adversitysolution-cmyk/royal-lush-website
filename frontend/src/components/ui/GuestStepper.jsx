import { HiMinus, HiPlus } from "react-icons/hi";

/** A labelled counter with − and + buttons. */
export default function GuestStepper({ label, hint, value, min = 0, max = 20, onChange }) {
  const clamp = (n) => Math.min(max, Math.max(min, n));
  return (
    <div className="rounded-2xl border border-brand-border bg-brand-field px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold uppercase tracking-[0.06em] text-brand-heading">{label}</p>
        {hint && <p className="text-xs text-brand-text/60">{hint}</p>}
      </div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <button
          type="button"
          aria-label={`Fewer ${label.toLowerCase()}`}
          disabled={value <= min}
          onClick={() => onChange(clamp(value - 1))}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-brand-border bg-white text-brand-heading transition-colors hover:border-brand-heading disabled:opacity-35"
        >
          <HiMinus aria-hidden />
        </button>
        <span className="w-6 text-center text-lg font-medium tabular-nums text-brand-text" aria-live="polite">{value}</span>
        <button
          type="button"
          aria-label={`More ${label.toLowerCase()}`}
          disabled={value >= max}
          onClick={() => onChange(clamp(value + 1))}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-brand-border bg-white text-brand-heading transition-colors hover:border-brand-heading disabled:opacity-35"
        >
          <HiPlus aria-hidden />
        </button>
      </div>
    </div>
  );
}
