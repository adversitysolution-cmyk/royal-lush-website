import { HiCheck } from "react-icons/hi2";
import { cx } from "../../lib/format";

const STEPS = ["Dates & guests", "Room & rate", "Guest", "Payment", "Done"];

/**
 * Wizard progress. Completed steps are buttons (go back to edit); the current
 * step carries aria-current="step"; later steps are plain text.
 */
export default function Stepper({ step, onGo, locked }) {
  return (
    <nav aria-label="Booking steps" className="card px-4 py-3">
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-2">
        {STEPS.map((label, i) => {
          const done = i < step;
          const current = i === step;
          const canGo = done && !locked;
          const inner = (
            <>
              <span
                className={cx(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-medium",
                  done ? "bg-forest-700 text-white" : current ? "bg-gold text-forest-950" : "border border-line bg-white text-muted"
                )}
                aria-hidden
              >
                {done ? <HiCheck /> : i + 1}
              </span>
              <span className={cx("whitespace-nowrap text-sm", current ? "font-semibold text-forest-900" : done ? "text-ink" : "text-muted")}>
                <span className="sr-only">Step {i + 1}: </span>
                {label}
                {done && <span className="sr-only"> (completed)</span>}
              </span>
            </>
          );
          return (
            <li key={label} className="flex items-center gap-1" aria-current={current ? "step" : undefined}>
              {canGo ? (
                <button type="button" onClick={() => onGo(i)} className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-forest-50" title={`Back to ${label}`}>
                  {inner}
                </button>
              ) : (
                <span className="flex items-center gap-2 px-2 py-1.5">{inner}</span>
              )}
              {i < STEPS.length - 1 && <span className={cx("mx-1 hidden h-px w-6 sm:block", done ? "bg-forest-700" : "bg-line")} aria-hidden />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
