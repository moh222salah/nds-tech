"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { Icon, navIcon } from "./admin-icons";
import { extractRows, loadLeads, loadOverview, type LeadRow, type OverviewData } from "./admin-data";
import { useAdminLocale } from "./admin-locale";

type NavItem = { key: string; label: string; group: string };
type Group = "sections" | "pages" | "queue" | "leads";
type Hit = { id: string; group: Group; icon: string; title: string; sub?: string; badge?: string; target: string };
type PageRow = { id: number | string; slug?: string; status?: string; translations?: Array<{ locale: string; title?: string }> };
type Remote = { pages: PageRow[]; leads: LeadRow[]; queue: OverviewData["scheduled"] };

const RECENT_KEY = "nds_admin_recent";
const ORDER: Group[] = ["sections", "pages", "queue", "leads"];
const groupIcon: Record<Group, string> = { sections: "grid", pages: "file", queue: "calendar", leads: "inbox" };
const kindTarget: Record<string, string> = { service: "services", industry: "industries", project: "projects", article: "news" };

const text = {
  ar: {
    placeholder: "ابحث في كل شيء…", recent: "عمليات بحث أخيرة", none: "لا نتائج", noneSub: "جرّب كلمة أخرى",
    clear: "مسح", groups: { sections: "الأقسام", pages: "الصفحات", queue: "قائمة النشر", leads: "العملاء" }
  },
  en: {
    placeholder: "Search everything…", recent: "Recent searches", none: "No results", noneSub: "Try another word",
    clear: "Clear", groups: { sections: "Sections", pages: "Pages", queue: "Publishing queue", leads: "Leads" }
  }
};

const statusText: Record<"ar" | "en", Record<string, string>> = {
  ar: { draft: "مسودة", in_review: "مراجعة", approved: "معتمد", scheduled: "مجدول", published: "منشور", archived: "مؤرشف", new: "جديد", contacted: "تم التواصل", qualified: "مؤهل", converted: "تحويل", closed: "مغلق" },
  en: { draft: "Draft", in_review: "Review", approved: "Approved", scheduled: "Scheduled", published: "Published", archived: "Archived", new: "New", contacted: "Contacted", qualified: "Qualified", converted: "Converted", closed: "Closed" }
};

/** Arabic-friendly normalisation: no diacritics, unified alef / ya / ta marbuta. */
function norm(value: string): string {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").trim();
}

function score(haystack: string, tokens: string[]): number {
  const h = norm(haystack);
  let total = 0;
  for (const token of tokens) {
    const index = h.indexOf(token);
    if (index < 0) return 0;
    total += index === 0 ? 3 : h[index - 1] === " " ? 2 : 1;
  }
  return total;
}

function mark(value: string, query: string): ReactNode {
  const needle = query.trim();
  if (!needle) return value;
  const index = value.toLowerCase().indexOf(needle.toLowerCase());
  if (index < 0) return value;
  return <>{value.slice(0, index)}<mark>{value.slice(index, index + needle.length)}</mark>{value.slice(index + needle.length)}</>;
}

export default function AdminSearch({ items, onSelect }: { items: NavItem[]; onSelect: (key: string) => void }) {
  const locale = useAdminLocale();
  const t = text[locale];
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [active, setActive] = useState(0);
  const [mac, setMac] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [remote, setRemote] = useState<Remote>({ pages: [], leads: [], queue: [] });
  const wrap = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const loaded = useRef(false);

  const ensure = useCallback(async () => {
    if (loaded.current) return;
    loaded.current = true;
    setLoading(true);
    const [pagesRes, leadsRes, overviewRes] = await Promise.allSettled([
      fetch("/api/admin/pages", { cache: "no-store" }).then((response) => (response.ok ? response.json() : null)),
      loadLeads(),
      loadOverview()
    ]);
    const next: Remote = {
      pages: pagesRes.status === "fulfilled" && pagesRes.value ? extractRows<PageRow>(pagesRes.value) : [],
      leads: leadsRes.status === "fulfilled" ? leadsRes.value : [],
      queue: overviewRes.status === "fulfilled" ? overviewRes.value.scheduled ?? [] : []
    };
    if (process.env.NODE_ENV !== "production") console.debug("[admin-search] sources", { pages: next.pages.length, leads: next.leads.length, queue: next.queue.length });
    setRemote(next);
    setLoading(false);
  }, []);

  useEffect(() => {
    setMac(/Mac/i.test(navigator.platform));
    try { setRecent(JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]") as string[]); } catch { setRecent([]); }
  }, []);

  useEffect(() => {
    const focusSearch = () => { setMobile(true); setOpen(true); void ensure(); window.setTimeout(() => input.current?.focus(), 30); };
    const onKey = (event: KeyboardEvent) => {
      const key = (event.key ?? "").toLowerCase();
      const target = event.target as HTMLElement | null;
      const typing = Boolean(target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)));
      if ((event.ctrlKey || event.metaKey) && key === "k") { event.preventDefault(); focusSearch(); }
      else if (key === "/" && !typing && !event.ctrlKey && !event.metaKey && !event.altKey) { event.preventDefault(); focusSearch(); }
    };
    const away = (event: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(event.target as Node)) { setOpen(false); setMobile(false); }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", away);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", away); };
  }, [ensure]);

  const hits = useMemo<Hit[]>(() => {
    const tokens = norm(query).split(/\s+/).filter(Boolean);
    const sections: Hit[] = items.map((item) => ({ id: `s-${item.key}`, group: "sections", icon: navIcon[item.key] ?? "grid", title: item.label, sub: item.group, target: item.key }));
    if (!tokens.length) return sections.slice(0, 6);

    const out: Array<Hit & { s: number }> = [];
    for (const hit of sections) {
      const s = score(`${hit.title} ${hit.sub ?? ""}`, tokens);
      if (s) out.push({ ...hit, s: s + 2 });
    }
    for (const page of remote.pages) {
      const titles = (page.translations ?? []).map((tr) => tr.title ?? "").filter(Boolean);
      const own = page.translations?.find((tr) => tr.locale === locale)?.title || titles[0] || page.slug || `#${page.id}`;
      const s = score(`${titles.join(" ")} ${page.slug ?? ""}`, tokens);
      if (s) out.push({ id: `p-${page.id}`, group: "pages", icon: "file", title: own, sub: page.slug ? `/${page.slug}` : undefined, badge: page.status ? statusText[locale][page.status] ?? page.status : undefined, target: "pages", s });
    }
    for (const item of remote.queue) {
      const s = score(`${item.title} ${item.kind}`, tokens);
      if (s) out.push({ id: `q-${item.id}`, group: "queue", icon: "calendar", title: item.title, sub: item.kind, badge: statusText[locale][item.status] ?? item.status, target: kindTarget[item.kind] ?? "publishing", s });
    }
    remote.leads.forEach((lead, index) => {
      const s = score(`${lead.name ?? ""} ${lead.email ?? ""} ${lead.company ?? ""} ${lead.phone ?? ""} ${lead.service_interest ?? ""}`, tokens);
      if (s) out.push({ id: `l-${lead.id ?? index}`, group: "leads", icon: "user", title: lead.name || lead.email || "—", sub: [lead.email, lead.company].filter(Boolean).join(" · "), badge: lead.status ? statusText[locale][lead.status] ?? lead.status : undefined, target: "leads", s });
    });
    return out.sort((a, b) => b.s - a.s).slice(0, 24);
  }, [query, items, remote, locale]);

  const flat = useMemo(() => ORDER.flatMap((group) => hits.filter((hit) => hit.group === group)), [hits]);

  useEffect(() => { setActive(0); }, [query]);
  useEffect(() => {
    const hit = flat[active];
    if (open && hit) document.getElementById(`ov-hit-${hit.id}`)?.scrollIntoView({ block: "nearest" });
  }, [active, open, flat]);

  function remember(value: string) {
    const clean = value.trim();
    if (clean.length < 2) return;
    const next = [clean, ...recent.filter((item) => item !== clean)].slice(0, 5);
    setRecent(next);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch {}
  }

  function choose(hit: Hit) {
    remember(query);
    setOpen(false);
    setMobile(false);
    setQuery("");
    input.current?.blur();
    onSelect(hit.target);
  }

  function onKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") { event.preventDefault(); setActive((value) => (flat.length ? (value + 1) % flat.length : 0)); }
    else if (event.key === "ArrowUp") { event.preventDefault(); setActive((value) => (flat.length ? (value - 1 + flat.length) % flat.length : 0)); }
    else if (event.key === "Enter") { event.preventDefault(); const hit = flat[active]; if (hit) choose(hit); }
    else if (event.key === "Escape") {
      if (query) setQuery("");
      else { setOpen(false); setMobile(false); input.current?.blur(); }
    }
  }

  return (
    <div className={`ov-search ${mobile ? "is-mobile-open" : ""}`} ref={wrap}>
      <button type="button" className="icon-button ov-search-toggle" aria-label={t.placeholder} onClick={() => { setMobile(true); setOpen(true); void ensure(); window.setTimeout(() => input.current?.focus(), 30); }}>
        <Icon name="search" size={17} />
      </button>
      <div className={`ov-search-box ${open ? "is-open" : ""}`}>
        <Icon name="search" size={17} className="ov-search-ic" />
        <input
          ref={input}
          role="combobox"
          aria-expanded={open}
          aria-controls="ov-search-list"
          aria-autocomplete="list"
          aria-activedescendant={open && flat[active] ? `ov-hit-${flat[active].id}` : undefined}
          value={query}
          placeholder={t.placeholder}
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => { setOpen(true); void ensure(); }}
          onKeyDown={onKeyDown}
        />
        {query
          ? <button type="button" className="ov-clear" aria-label={t.clear} onClick={() => { setQuery(""); input.current?.focus(); }}><Icon name="x" size={14} /></button>
          : <kbd className="ov-kbd" dir="ltr">{mac ? "⌘" : "Ctrl"} K</kbd>}
      </div>

      {open && (
        <div className="ov-pop">
          <div className="ov-pop-list" id="ov-search-list" role="listbox">
            {!query && recent.length > 0 && (
              <div className="ov-recent">
                <p className="ov-group-title"><Icon name="clock" size={13} />{t.recent}</p>
                <div>{recent.map((item) => <button type="button" key={item} onClick={() => { setQuery(item); input.current?.focus(); }}>{item}</button>)}</div>
              </div>
            )}
            {loading && query && flat.length === 0 && [0, 1, 2].map((i) => <div className="ov-hit-skel" key={i}><i /><span /></div>)}
            {!loading && query && flat.length === 0 && (
              <div className="ov-none"><Icon name="search" size={26} /><strong>{t.none}</strong><small>{t.noneSub}</small></div>
            )}
            {ORDER.map((group) => {
              const list = flat.filter((hit) => hit.group === group);
              if (!list.length) return null;
              return (
                <div className="ov-group" key={group} role="group" aria-label={t.groups[group]}>
                  <p className="ov-group-title"><Icon name={groupIcon[group]} size={13} />{t.groups[group]}<em>{list.length}</em></p>
                  {list.map((hit) => {
                    const index = flat.indexOf(hit);
                    return (
                      <div
                        key={hit.id}
                        id={`ov-hit-${hit.id}`}
                        role="option"
                        aria-selected={index === active}
                        className={`ov-hit g-${hit.group} ${index === active ? "is-active" : ""}`}
                        onPointerMove={() => { if (active !== index) setActive(index); }}
                        onClick={() => choose(hit)}
                      >
                        <span className="ov-hit-ic"><Icon name={hit.icon} size={16} /></span>
                        <span className="ov-hit-tx"><strong>{mark(hit.title, query)}</strong>{hit.sub ? <small>{mark(hit.sub, query)}</small> : null}</span>
                        {hit.badge ? <span className="ov-hit-badge">{hit.badge}</span> : null}
                        <Icon name="enter" size={14} className="ov-hit-go" />
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
          <div className="ov-pop-foot" dir="ltr"><span><kbd>↑</kbd><kbd>↓</kbd></span><span><kbd>↵</kbd></span><span><kbd>esc</kbd></span></div>
        </div>
      )}
    </div>
  );
}
