import { useState } from "react";

export const METHODS = [
  ["upi", "UPI"],
  ["card", "Card"],
  ["netbanking", "Net banking"],
  ["cash", "Cash"],
  ["bank_transfer", "Bank transfer"],
];

/** Today's date in the browser's local calendar, as YYYY-MM-DD. */
export function localToday(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function Notice({ tone = "info", children }) {
  if (!children) return null;
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`mt-3 rounded-lg px-3 py-2 text-sm ${tone === "error" ? "bg-st-cancelled-bg text-st-cancelled" : "bg-forest-50 text-forest-900"}`}>
      {children}
    </p>
  );
}

export function Field({ label, children }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium text-ink">{label}</span>
      {children}
    </label>
  );
}

export const input = "h-10 rounded-lg border border-line bg-white px-3 text-[15px] outline-none focus:border-forest-600";

export function Section({ title, children, action }) {
  return (
    <section className="mt-6 border-t border-line pt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl text-forest-900">{title}</h2>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** Shows an action's result or failure, and keeps a single pending flag. */
export function useAction(onSessionExpired) {
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState({ tone: "info", text: "" });
  async function run(work, success) {
    setPending(true);
    setNotice({ tone: "info", text: "" });
    try {
      const result = await work();
      setNotice({ tone: "info", text: typeof success === "function" ? success(result) : success });
      return result;
    } catch (error) {
      if (error.status === 401) onSessionExpired();
      else setNotice({ tone: "error", text: error.detail || error.message || "That didn't work. Try again." });
      return null;
    } finally {
      setPending(false);
    }
  }
  return { pending, notice, run };
}
