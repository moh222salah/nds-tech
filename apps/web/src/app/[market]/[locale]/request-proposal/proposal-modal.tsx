"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { LocaleCode, MarketCode } from "@/lib/content-api";
import p from "./proposal.module.css";

const loadForm = () => import("./proposal-form");
const ProposalForm = dynamic(loadForm, { ssr: false, loading: () => <div className={p.loading} aria-hidden="true" /> });

// 1.55s to read the confirmation + 0.45s exit animation = 2s from success to gone.
const readMs = 1550;
const exitMs = 450;

const copy = {
  ar: {
    title: "اطلب عرض سعر",
    summary: "ثلاث خطوات قصيرة تساعد الفريق المختص على فهم احتياجك قبل التواصل.",
    close: "إغلاق",
    points: ["ثلاث خطوات قصيرة وواضحة", "يصل طلبك إلى الفريق المختص بالحل", "تُستخدم بياناتك للرد على هذا الطلب"]
  },
  en: {
    title: "Request a proposal",
    summary: "Three short steps help the right team understand your needs before getting in touch.",
    close: "Close",
    points: ["Three short, clear steps", "Your request reaches the team that handles the solution", "Your details are used to respond to this request"]
  }
};

/** The proposal request as an in-page window: every proposal link on the site opens it without leaving the page. */
export default function ProposalModal({ market, locale }: { market: MarketCode; locale: LocaleCode }) {
  const t = copy[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const pushed = useRef(false);
  const sent = useRef(false);
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [round, setRound] = useState(0);

  const stopTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  const show = useCallback((remember: boolean) => {
    stopTimers();
    setMounted(true);
    setClosing(false);
    setOpen(true);
    // A history entry lets the phone's back button close the window instead of leaving the page.
    if (remember && !pushed.current) {
      window.history.pushState({ ...window.history.state, ndsQuote: true }, "");
      pushed.current = true;
    }
  }, []);

  const hide = useCallback((fromHistory = false) => {
    stopTimers();
    setClosing(true);
    timers.current.push(window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
      if (sent.current) {
        sent.current = false;
        setRound((n) => n + 1);
      }
      if (pushed.current && !fromHistory) window.history.back();
      pushed.current = false;
    }, exitMs));
  }, []);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      element.showModal();
      shell.current?.focus();
    }
    if (!open && element.open) element.close();
  }, [open]);

  // The page behind stays still while the window is open.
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
      const link = (event.target as Element).closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.origin !== window.location.origin || !/\/request-proposal\/?$/.test(link.pathname)) return;
      event.preventDefault();
      show(true);
    };
    document.addEventListener("click", click, true);

    // Old /request-proposal addresses land on the home page with ?quote=1.
    const url = new URL(window.location.href);
    if (url.searchParams.has("quote")) {
      url.searchParams.delete("quote");
      window.history.replaceState(window.history.state, "", url);
      show(false);
    }

    // Fetch the form while the browser is idle so the window opens instantly.
    const preload = window.setTimeout(() => { void loadForm(); }, 1200);

    return () => {
      document.removeEventListener("click", click, true);
      window.clearTimeout(preload);
    };
  }, [show]);

  useEffect(() => {
    const back = () => { if (pushed.current) hide(true); };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [hide]);

  useEffect(() => stopTimers, []);

  function onSent() {
    sent.current = true;
    timers.current.push(window.setTimeout(() => hide(), readMs));
  }

  return (
    <dialog
      ref={dialog}
      className={p.dialog}
      data-quote
      data-closing={closing || undefined}
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      aria-labelledby="quote-title"
      onCancel={(event) => { event.preventDefault(); hide(); }}
      onClose={() => setOpen(false)}
      onClick={(event) => { if (event.target === event.currentTarget) hide(); }}
    >
      {mounted && (
        <div className={p.shell} ref={shell} tabIndex={-1}>
          <aside className={p.intro}>
            <p className={p.kicker}>NDS TECHNOLOGY · {market.toUpperCase()}</p>
            <h2 id="quote-title">{t.title}</h2>
            <p className={p.lead}>{t.summary}</p>
            <ul className={p.points}>{t.points.map((item) => <li key={item}>{item}</li>)}</ul>
          </aside>
          <div className={p.main}>
            <ProposalForm key={round} market={market} locale={locale} onSent={onSent} />
          </div>
          <button type="button" className={p.close} aria-label={t.close} onClick={() => hide()}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
      )}
    </dialog>
  );
}
