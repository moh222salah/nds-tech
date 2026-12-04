"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { loginText, localizeApiMessage, type LoginLocale } from "./login-i18n";
import styles from "./login.module.css";

const svg = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const MailIcon = () => <svg {...svg}><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m3 7 9 6 9-6" /></svg>;
const LockIcon = () => <svg {...svg}><rect x="4" y="11" width="16" height="10" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;
const KeyIcon = () => <svg {...svg}><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9M16 7l3 3M14 9l2 2" /></svg>;
const EyeIcon = ({ off }: { off: boolean }) => <svg {...svg}><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />{off && <path d="M4 4l16 16" />}</svg>;
const CheckIcon = () => <svg {...svg} strokeWidth={2.4}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>;

const EMAIL_KEY = "nds_admin_email";

type PasswordCredentialCtor = new (data: { id: string; password: string; name?: string }) => Credential;

export default function LoginForm({ locale }: { locale: LoginLocale }) {
  const t = loginText[locale];
  const formRef = useRef<HTMLFormElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passRef = useRef<HTMLInputElement>(null);
  // Kept in memory only, so the OTP step can resubmit without the password inputs being mounted.
  const creds = useRef({ email: "", password: "" });

  const [otp, setOtp] = useState("");
  const [needsOtp, setNeedsOtp] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const [remember, setRemember] = useState(true);
  const [shake, setShake] = useState(0);

  // Prefill the saved email (the browser's password manager fills the password itself), then focus the next empty field.
  useEffect(() => {
    let saved = "";
    try { saved = window.localStorage.getItem(EMAIL_KEY) ?? ""; } catch { /* storage can be blocked */ }
    const mail = emailRef.current;
    const pass = passRef.current;
    if (mail && saved && !mail.value) mail.value = saved;
    if (!window.matchMedia("(pointer: coarse)").matches) (mail && mail.value ? pass : mail)?.focus();
  }, []);

  // Soft 3D tilt of the card that follows the pointer (desktop only, off for reduced motion).
  useEffect(() => {
    const card = formRef.current?.closest<HTMLElement>("section");
    const page = card?.closest<HTMLElement>("main");
    if (!card || !page) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || window.matchMedia("(pointer: coarse)").matches) return;
    const move = (event: PointerEvent) => {
      const box = page.getBoundingClientRect();
      card.style.setProperty("--tx", ((event.clientX - box.left) / box.width - 0.5).toFixed(3));
      card.style.setProperty("--ty", ((event.clientY - box.top) / box.height - 0.5).toFixed(3));
    };
    page.addEventListener("pointermove", move);
    return () => page.removeEventListener("pointermove", move);
  }, []);

  function fail(message: string) {
    setError(message);
    setShake((value) => value + 1);
  }

  function watchCaps(event: KeyboardEvent<HTMLInputElement>) {
    setCaps(event.getModifierState("CapsLock"));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || done) return;

    // Read straight from the inputs: browsers may autofill without firing change events.
    if (!needsOtp) {
      creds.current = { email: (emailRef.current?.value ?? "").trim(), password: passRef.current?.value ?? "" };
    }
    const { email, password } = creds.current;

    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email, password, ...(needsOtp ? { otp: otp.trim() } : {}) })
      });
      const payload = await response.json();
      if (!response.ok) {
        if (payload.mfaRequired) setNeedsOtp(true);
        fail(localizeApiMessage(locale, payload.message) ?? t.errLogin);
        return;
      }

      try {
        if (remember) window.localStorage.setItem(EMAIL_KEY, email);
        else window.localStorage.removeItem(EMAIL_KEY);
      } catch { /* storage can be blocked */ }

      // Hand the credentials to the browser's own password manager (never to our storage).
      const Cred = (window as unknown as { PasswordCredential?: PasswordCredentialCtor }).PasswordCredential;
      if (remember && Cred && navigator.credentials?.store) {
        try { await navigator.credentials.store(new Cred({ id: email, password, name: email })); } catch { /* optional */ }
      }

      creds.current = { email: "", password: "" };
      setDone(true);
      window.location.replace("/admin");
    } catch {
      fail(t.errServer);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form ref={formRef} className={styles.form} method="post" onSubmit={submit}>
      {!needsOtp ? (
        <>
          <div className={styles.field}>
            <span className={styles.ic}><MailIcon /></span>
            <input ref={emailRef} id="admin-email" name="username" className={styles.input} type="text" inputMode="email" dir="ltr" autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder=" " />
            <label htmlFor="admin-email">{t.email}</label>
          </div>
          <div className={styles.field}>
            <span className={styles.ic}><LockIcon /></span>
            <input ref={passRef} id="admin-password" name="password" className={styles.input} type={show ? "text" : "password"} dir="ltr" autoComplete="current-password" placeholder=" " onKeyDown={watchCaps} onKeyUp={watchCaps} />
            <label htmlFor="admin-password">{t.password}</label>
            <button type="button" className={styles.eye} onClick={() => setShow((value) => !value)} aria-label={show ? t.hide : t.show} aria-pressed={show}><EyeIcon off={show} /></button>
          </div>
          {caps && <p className={styles.caps} role="status">{t.caps}</p>}
          <label className={styles.remember}>
            <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
            <i aria-hidden="true"><CheckIcon /></i>
            <span>{t.remember}</span>
          </label>
        </>
      ) : (
        <div className={styles.otpBox}>
          <div className={styles.otpHead}><span className={styles.otpIc}><KeyIcon /></span><div><strong>{t.otpTitle}</strong><small>{t.otpHint}</small></div></div>
          <div className={styles.field}>
            <input id="admin-otp" name="otp" className={`${styles.input} ${styles.otp}`} type="text" dir="ltr" inputMode="text" autoComplete="one-time-code" placeholder=" " value={otp} onChange={(event) => setOtp(event.target.value)} maxLength={32} autoFocus />
            <label htmlFor="admin-otp">{t.otp}</label>
          </div>
          <button type="button" className={styles.linkBtn} onClick={() => { setNeedsOtp(false); setOtp(""); setError(""); creds.current = { email: "", password: "" }; }}>{t.back}</button>
        </div>
      )}

      <div key={shake} className={error ? styles.shake : undefined}>
        {error && <p className={styles.error} role="alert">{error}</p>}
      </div>

      <button type="submit" className={`${styles.submit} ${done ? styles.ok : ""}`} disabled={loading || done}>
        <span className={styles.shine} aria-hidden="true" />
        {done ? <><CheckIcon />{t.success}</> : loading ? <><i className={styles.spin} aria-hidden="true" />{t.checking}</> : <>{needsOtp ? t.verify : t.submit}<b aria-hidden="true">{t.arrow}</b></>}
      </button>
      <p className={styles.note}>{t.note}</p>
    </form>
  );
}
