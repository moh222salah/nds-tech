import { extractRows } from "./admin-data";
import type { Lead, LeadStatus } from "./admin-leads-live";

export const STATUS_NAMES: Record<"ar" | "en", Record<LeadStatus, string>> = {
  ar: { new: "جديد", contacted: "تم التواصل", qualified: "مؤهل", converted: "تحويل ناجح", closed: "مغلق" },
  en: { new: "New", contacted: "Contacted", qualified: "Qualified", converted: "Converted", closed: "Closed" }
};

export const marketName = (market: string, locale: "ar" | "en") =>
  market === "sa" ? (locale === "ar" ? "السعودية" : "Saudi Arabia") : market === "eg" ? (locale === "ar" ? "مصر" : "Egypt") : market;

export function formatDate(iso: string | null | undefined, locale: "ar" | "en"): string {
  if (!iso) return "—";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString(locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** Reads every page of the requests list (100 per call, capped at 2000). */
export async function loadAllLeads(): Promise<{ rows: Lead[]; total: number }> {
  const rows: Lead[] = [];
  let total = 0;
  for (let page = 1; page <= 20; page++) {
    const response = await fetch(`/api/admin/leads?per_page=100&page=${page}`, { cache: "no-store" });
    if (!response.ok) throw new Error("leads");
    const payload = await response.json();
    rows.push(...extractRows<Lead>(payload));
    total = typeof payload?.total === "number" ? payload.total : rows.length;
    if (page >= (payload?.last_page ?? 1)) break;
  }
  return { rows, total };
}

/** Excel-friendly CSV. Cells that look like formulas are neutralised, since requests come from the public form. */
export function downloadCsv(name: string, rows: Array<Array<string | number>>) {
  const cell = (value: string | number) => {
    const text = String(value);
    const safe = typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const blob = new Blob(["﻿" + rows.map((row) => row.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
