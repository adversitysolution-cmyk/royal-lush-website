import { useState } from "react";
import { formatMoney } from "../../lib/format";
import { formatFullDate } from "../../lib/dates";
import { PAYMENT_METHOD, PAYMENT_STATUS } from "../../lib/status";

export const STREAM = { room: "Rooms", pool: "Pool", event: "Events" };
export const KIND = { deposit: "Deposit", full: "Full payment", balance: "Balance", refund: "Refund" };
export const STREAM_BAR = { room: "bg-st-confirmed", pool: "bg-[#2f8fa6]", event: "bg-st-enquiry" };

/** Simple client-side paging that resets when the source list changes size/filter key. */
export function usePaged(items, pageSize, resetKey) {
  const [state, setState] = useState({ page: 1, key: resetKey });
  // Back to page 1 whenever the filters change (adjusting state during render, no effect).
  const page = state.key === resetKey ? state.page : 1;
  const setPage = (p) => setState({ page: p, key: resetKey });
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(page, pages);
  return {
    page: current,
    pages,
    setPage,
    rows: items.slice((current - 1) * pageSize, current * pageSize),
    from: items.length ? (current - 1) * pageSize + 1 : 0,
    to: Math.min(current * pageSize, items.length),
    total: items.length,
  };
}

export const th = "whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted";
export const td = "whitespace-nowrap px-4 py-3 align-middle";

// ---------- Files (client-side, no network) ----------
const csvCell = (v) => {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function downloadCSV(filename, header, rows) {
  const text = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function paymentsToCSV(payments) {
  return {
    header: ["Date", "Payment ID", "Reference", "Guest", "Stream", "Method", "Provider", "Provider ref", "Kind", "Amount (INR)", "Status", "Note"],
    rows: payments.map((p) => [
      p.date,
      p.id,
      p.reference,
      p.guest?.name ?? "",
      STREAM[p.domain],
      PAYMENT_METHOD[p.method] ?? p.method,
      p.provider ?? "",
      p.providerRef ?? "",
      KIND[p.kind] ?? p.kind,
      (p.amount / 100).toFixed(2),
      PAYMENT_STATUS[p.status]?.label ?? p.status,
      p.note ?? "",
    ]),
  };
}

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Printable invoice / receipt for one payment, built entirely in the browser. */
export function invoiceHTML(p) {
  const isRefund = p.amount < 0;
  const title = isRefund ? "Refund note" : p.status === "captured" ? "Payment receipt" : "Invoice";
  const docNo = `${isRefund ? "RN" : "INV"}-${p.id.replace(/^PAY-/, "")}`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)} ${esc(docNo)} — The Royal Lush</title>
<style>
body{font-family:Georgia,"Times New Roman",serif;color:#1d2a24;margin:0;background:#f7f3ee}
.page{max-width:720px;margin:32px auto;background:#fff;border:1px solid #e8e2da;border-radius:14px;padding:40px}
h1{font-weight:400;color:#0b2a1d;margin:0;font-size:30px}.muted{color:#5f6b66}
.top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #c9a675;padding-bottom:18px;margin-bottom:24px}
table{width:100%;border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px;margin-top:18px}
td,th{text-align:left;padding:10px 8px;border-bottom:1px solid #e8e2da}th{font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#5f6b66}
.right{text-align:right}.total td{font-weight:700;font-size:16px;border-bottom:none}
.meta{font-family:Arial,sans-serif;font-size:14px;line-height:1.6}
.note{margin-top:28px;font-family:Arial,sans-serif;font-size:12px;color:#5f6b66}
button{font:inherit;font-family:Arial,sans-serif;background:#123b2a;color:#fff;border:0;border-radius:10px;padding:10px 16px;cursor:pointer}
@media print{body{background:#fff}.page{border:0;margin:0}.noprint{display:none}}
</style></head><body><div class="page">
<div class="top"><div><h1>The Royal Lush Resort</h1><p class="muted meta">Ranchi, Jharkhand</p></div>
<div class="meta right"><strong>${esc(title)}</strong><br>${esc(docNo)}<br>${esc(formatFullDate(p.date))}</div></div>
<div class="meta"><strong>Billed to</strong><br>${esc(p.guest?.name ?? "Guest")}${p.guest?.city ? `<br>${esc(p.guest.city)}` : ""}</div>
<table><thead><tr><th>Description</th><th>Reference</th><th class="right">Amount</th></tr></thead><tbody>
<tr><td>${esc(STREAM[p.domain])} — ${esc(KIND[p.kind] ?? p.kind)}</td><td>${esc(p.reference)}</td><td class="right">${esc(formatMoney(p.amount))}</td></tr>
<tr class="total"><td colspan="2">${isRefund ? "Refund amount" : "Amount"}</td><td class="right">${esc(formatMoney(p.amount))}</td></tr>
</tbody></table>
<p class="meta" style="margin-top:18px">Payment ID: ${esc(p.id)}<br>Method: ${esc(PAYMENT_METHOD[p.method] ?? p.method)}${p.providerRef ? ` · ${esc(p.provider)} ${esc(p.providerRef)}` : ""}<br>Status: ${esc(PAYMENT_STATUS[p.status]?.label ?? p.status)}</p>
<p class="note">Sample document generated from sample data. GST details and the registered invoice series will be added when the accounting backend is connected.</p>
<p class="noprint" style="margin-top:24px"><button onclick="window.print()">Print / Save as PDF</button></p>
</div></body></html>`;
}

/** Opens the invoice in a new window; falls back to a file download if pop-ups are blocked. */
export function openInvoice(p) {
  const html = invoiceHTML(p);
  const w = window.open("", "_blank");
  if (w) {
    w.document.open();
    w.document.write(html);
    w.document.close();
    return "window";
  }
  const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `invoice-${p.id}.html`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "download";
}

// ---------- Transaction filters ----------
export const EMPTY_FILTERS = { q: "", status: "", domain: "", method: "", from: "", to: "" };

/** Pure filter shared with the page's CSV export. */
export function applyFilters(payments, f) {
  const n = f.q.trim().toLowerCase();
  return payments.filter(
    (p) =>
      (!f.status || p.status === f.status) &&
      (!f.domain || p.domain === f.domain) &&
      (!f.method || p.method === f.method) &&
      (!f.from || p.date >= f.from) &&
      (!f.to || p.date <= f.to) &&
      (!n || p.id.toLowerCase().includes(n) || p.reference.toLowerCase().includes(n) || p.guest?.name.toLowerCase().includes(n) || (p.providerRef ?? "").toLowerCase().includes(n))
  );
}

