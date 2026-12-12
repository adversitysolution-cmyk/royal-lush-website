// Money is integer paise everywhere (matches api/openapi.yaml).

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/** 350000 → "₹3,500" */
export function formatMoney(paise) {
  return inr.format(Math.round((paise ?? 0) / 100));
}

/** 24000000 → "₹2.4L", 180000000 → "₹1.8Cr", 600000 → "₹6K" — for stat tiles. */
export function formatMoneyShort(paise) {
  const r = Math.round((paise ?? 0) / 100);
  if (r >= 1e7) return `₹${trim(r / 1e7)}Cr`;
  if (r >= 1e5) return `₹${trim(r / 1e5)}L`;
  if (r >= 1e3) return `₹${trim(r / 1e3)}K`;
  return `₹${r}`;
}

const trim = (n) => (Math.round(n * 10) / 10).toString();

export const rupees = (n) => n * 100; // rupees → paise

export function formatPercent(x) {
  return `${Math.round(x * 100)}%`;
}

export function initials(name = "") {
  return name
    .replace(/^(Mr|Mrs|Ms|Dr)\.?\s+/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

export function plural(n, one, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}

/** Join class names, skipping falsy values. */
export function cx(...parts) {
  return parts.filter(Boolean).join(" ");
}
