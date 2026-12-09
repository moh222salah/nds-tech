"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { LocaleCode, MarketCode } from "@/lib/content-api";
import p from "../request-proposal/proposal.module.css";
import u from "./trial-ui.module.css";

const loadForm = () => import("./trial-form");
const TrialForm = dynamic(loadForm, { ssr: false, loading: () => <div className={p.loading} aria-hidden="true" /> });

const exitMs = 450;

const copy = {
  ar: {
    title: "جرّب النظام مجانًا 10 أيام",
    summary: "نجهّز لك نظامًا تجريبيًا كاملًا خلال دقائق، بدون بطاقة ائتمان.",
    close: "إغلاق",
    stats: [["10", "أيام تجربة"], ["0", "بطاقة ائتمان"], ["5د", "لتجهيز النظام"]],
    points: ["نظام تجريبي كامل لمدة 10 أيام", "تأكيد بسيط عبر البريد الإلكتروني", "تُستخدم بياناتك لإنشاء النظام والتواصل معك"]
  },
  en: {
    title: "Try it free for 10 days",
    summary: "We set up a full trial system in minutes. No credit card required.",
    close: "Close",
    stats: [["10", "days free"], ["0", "credit cards"], ["5m", "to set up"]],
    points: ["A full trial system for 10 days", "Simple confirmation by email", "Your details are used to create the system and contact you"]
  }
};

/** Free trial as an in-page window with the same design as "Request a proposal". Opens from: a /free-trial link, [data-trial-open], ?trial=1, or the nds:open-trial event. */
export default function TrialModal({ market, locale }: { market: MarketCode; locale: LocaleCode }) {
  const t = copy[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const pushed = useRef(false);
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);

  const stopTimers = () => { timers.current.forEach((id) => window.clearTimeout(id)); timers.current = []; };

  const show = useCallback((remember: boolean) => {
    stopTimers();
    setMounted(true);
    setClosing(false);
    setOpen(true);
    if (remember && !pushed.current) {
      window.history.pushState({ ...window.history.state, ndsTrial: true }, "");
      pushed.current = true;
    }
  }, []);

  const hide = useCallback((fromHistory = false) => {
    stopTimers();
    setClosing(true);
    timers.current.push(window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
      if (pushed.current && !fromHistory) window.history.back();
      pushed.current = false;
    }, exitMs));
  }, []);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) { element.showModal(); shell.current?.focus(); }
    if (!open && element.open) element.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => { root.style.overflow = previous; };
  }, [open]);

  useEffect(() => {
    const click = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target as Element;
      const trigger = target.closest?.("[data-trial-open]");
      const link = target.closest?.("a[href]") as HTMLAnchorElement | null;
      const isLink = !!link && link.target !== "_blank" && link.origin === window.location.origin && /\/free-trial\/?$/.test(link.pathname);
      if (!trigger && !isLink) return;
      event.preventDefault();
      show(true);
    };
    const custom = () => show(true);
    document.addEventListener("click", click, true);
    window.addEventListener("nds:open-trial", custom);

    const url = new URL(window.location.href);
    if (url.searchParams.has("trial")) {
      url.searchParams.delete("trial");
      window.history.replaceState(window.history.state, "", url);
      show(false);
    }

    const preload = window.setTimeout(() => { void loadForm(); }, 1500);
    return () => {
      document.removeEventListener("click", click, true);
      window.removeEventListener("nds:open-trial", custom);
      window.clearTimeout(preload);
    };
  }, [show]);

  useEffect(() => {
    const back = () => { if (pushed.current) hide(true); };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [hide]);

  useEffect(() => stopTimers, []);

  return (
    <>
      <dialog
        ref={dialog}
        className={p.dialog}
        data-quote
        data-closing={closing || undefined}
        lang={locale}
        dir={locale === "ar" ? "rtl" : "ltr"}
        aria-labelledby="trial-title"
        onCancel={(event) => { event.preventDefault(); hide(); }}
        onClose={() => setOpen(false)}
        onClick={(event) => { if (event.target === event.currentTarget) hide(); }}
      >
        {mounted && (
          <div className={p.shell} ref={shell} tabIndex={-1}>
            <aside className={`${p.intro} ${u.intro}`}>
              <div className={u.orbs} aria-hidden="true"><i /><i /><i /></div>
              <p className={p.kicker}>NDS TECHNOLOGY · {market.toUpperCase()}</p>
              <h2 id="trial-title">{t.title}</h2>
              <p className={p.lead}>{t.summary}</p>
              <ul className={p.points}>{t.points.map((item) => <li key={item}>{item}</li>)}</ul>
              <dl className={u.stats}>{t.stats.map(([n, l]) => <div key={l}><dt>{n}</dt><dd>{l}</dd></div>)}</dl>
            </aside>
            <div className={p.main}>
              <TrialForm market={market} locale={locale} />
            </div>
            <button type="button" className={p.close} aria-label={t.close} onClick={() => hide()}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
