"use client";

import type { FormEvent } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { tr, getAdminLocale } from "./admin-tr";
import "./admin-users.css";
import AccessModal from "./users-access-modal";

type Role = { id: number; name: string; slug: string; permissions?: Array<{ id: number; name: string; slug: string; module: string }> };
type User = { id: number; name: string; email: string; roles: Array<{ id: number; name: string; slug: string }>; created_at: string; disabled_at?: string | null; markets?: string[] | null; mfa_enabled_at?: string | null };
type Notice = { kind: "ok" | "bad"; text: string };

const OWNER_EMAIL = "admin@nds.com";

const ICON = {
  users: "M16 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M18 14a5 5 0 014 5v2M8 11a4 4 0 100-8",
  ok: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5",
  off: "M12 3a9 9 0 100 18 9 9 0 000-18zM5.6 5.6l12.8 12.8",
  key: "M21 2l-2 2m-7.6 7.6a5.5 5.5 0 11-7.8 7.8 5.5 5.5 0 017.8-7.8zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"
};

function Glyph({ d }: { d: string }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
}

function errorText(payload: { errors?: Record<string, string[]>; message?: string } | null, fallback: string): string {
  if (payload?.errors) return Object.values(payload.errors).flat().join(" · ");
  return payload?.message ?? fallback;
}

export default function UsersModule({ permissions }: { permissions: string[] }) {
  const en = getAdminLocale() === "en";
  const t = (ar: string, e: string) => (en ? e : ar);
  const lang = en ? "en-GB" : "ar-EG";

  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [me, setMe] = useState<number | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [accessUser, setAccessUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [query, setQuery] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [selectedRoles, setSelectedRoles] = useState<number[]>([]);
  const [market, setMarket] = useState("");
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState("");
  const canCreate = permissions.includes("users.create") && permissions.includes("users.assign_roles");
  const canUpdate = permissions.includes("users.update");
  const canAssign = permissions.includes("users.assign_roles");

  const marketOptions = [
    { value: "", label: tr("كل الأسواق") },
    { value: "sa", label: tr("السعودية فقط") },
    { value: "eg", label: tr("مصر فقط") }
  ];

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [usersResponse, rolesResponse] = await Promise.all([
        fetch("/api/admin/users?per_page=100", { cache: "no-store" }),
        fetch("/api/admin/roles", { cache: "no-store" })
      ]);
      const [usersPayload, rolesPayload] = await Promise.all([usersResponse.json(), rolesResponse.json()]);
      if (!usersResponse.ok) throw new Error(usersPayload.message ?? tr("تعذر تحميل المستخدمين."));
      if (!rolesResponse.ok) throw new Error(rolesPayload.message ?? tr("تعذر تحميل الأدوار."));
      setUsers(Array.isArray(usersPayload.data) ? usersPayload.data : []);
      setRoles(Array.isArray(rolesPayload.data) ? rolesPayload.data : []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : tr("تعذر الاتصال بالخدمة."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    fetch("/api/auth/me", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => { if (payload?.data?.id) setMe(Number(payload.data.id)); if (payload?.data?.is_owner) setIsOwner(true); })
      .catch(() => undefined);
  }, [load]);

  const superRole = roles.find((role) => role.slug === "super-admin");
  const superSelected = Boolean(superRole && selectedRoles.includes(superRole.id));

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name, email, password, role_ids: selectedRoles, markets: market && !superSelected ? [market] : null })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(errorText(payload, tr("تعذر إنشاء المستخدم.")));
      setName(""); setEmail(""); setPassword(""); setSelectedRoles([]); setMarket("");
      setNotice({ kind: "ok", text: tr("تم إنشاء حساب المستخدم وإسناد الأدوار بنجاح.") });
      await load();
    } catch (cause) {
      setNotice({ kind: "bad", text: cause instanceof Error ? cause.message : tr("تعذر إنشاء المستخدم.") });
    } finally {
      setSaving(false);
    }
  }

  async function patch(user: User, body: Record<string, unknown>, success: string, failure: string, key: string) {
    setNotice(null);
    setBusy(key + user.id);
    try {
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body)
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setNotice({ kind: "bad", text: errorText(payload, failure) });
        return;
      }
      setNotice({ kind: "ok", text: success });
      await load();
    } catch {
      setNotice({ kind: "bad", text: tr("تعذر الاتصال بالخدمة.") });
    } finally {
      setBusy("");
    }
  }

  function changeRoles(user: User, roleId: number, checked: boolean) {
    const current = user.roles.map((role) => role.id);
    const next = checked ? [...current, roleId] : current.filter((id) => id !== roleId);
    void patch(user, { role_ids: next }, tr("تم تحديث الأدوار بنجاح."), tr("تعذر تحديث صلاحيات المستخدم."), "r");
  }

  function toggleActive(user: User) {
    void patch(user, { is_active: Boolean(user.disabled_at) }, user.disabled_at ? tr("تم تفعيل الحساب.") : tr("تم تعطيل الحساب وإنهاء جلساته."), tr("تعذر تحديث حالة الحساب."), "a");
  }

  function changeMarket(user: User, value: string) {
    void patch(user, { markets: value ? [value] : null }, t("تم تحديث نطاق الأسواق.", "Market scope updated."), tr("تعذر تحديث الحساب."), "m");
  }

  function resetMfa(user: User) {
    if (!window.confirm(t("إعادة ضبط التحقق بخطوتين لهذا المستخدم؟", "Reset two-step verification for this user?"))) return;
    void patch(user, { reset_mfa: true }, t("تمت إعادة ضبط التحقق بخطوتين.", "Two-step verification was reset."), tr("تعذر تحديث الحساب."), "f");
  }

  const visibleUsers = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return users.filter((user) => `${user.name} ${user.email}`.toLowerCase().includes(needle));
  }, [users, query]);

  const activeCount = users.filter((user) => !user.disabled_at).length;
  const disabledCount = users.length - activeCount;
  const passOk = password.length >= 14;

  function dateText(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric" }).format(date);
  }

  return <section className="usr">
    <div className="usr-stats">
      <div className="usr-stat"><span className="usr-stat-ic"><Glyph d={ICON.users} /></span><div><strong>{users.length}</strong><span>{tr("حساب إداري")}</span></div></div>
      <div className="usr-stat ok"><span className="usr-stat-ic"><Glyph d={ICON.ok} /></span><div><strong>{activeCount}</strong><span>{t("حسابات نشطة", "Active accounts")}</span></div></div>
      <div className="usr-stat bad"><span className="usr-stat-ic"><Glyph d={ICON.off} /></span><div><strong>{disabledCount}</strong><span>{t("حسابات معطّلة", "Disabled accounts")}</span></div></div>
      <div className="usr-stat gold"><span className="usr-stat-ic"><Glyph d={ICON.key} /></span><div><strong>{roles.length}</strong><span>{t("أدوار متاحة", "Available roles")}</span></div></div>
    </div>

    {notice && <div className={"usr-notice " + notice.kind} role="status">{notice.text}</div>}

    {canCreate && isOwner && <form className="usr-card usr-form" onSubmit={createUser}>
      <div className="usr-head"><h3>{tr("إضافة مستخدم إداري")}</h3><span className="usr-tag">NEW ADMIN USER</span></div>
      <div className="usr-fields">
        <label className="usr-field">{tr("الاسم")}<input className="usr-input" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} /></label>
        <label className="usr-field">{tr("البريد الإلكتروني")}<input className="usr-input" type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={255} /></label>
        <div className="usr-field">
          <label htmlFor="usr-pass">{tr("كلمة مرور مؤقتة")}</label>
          <div className="usr-pass">
            <input id="usr-pass" className="usr-input" type={showPass ? "text" : "password"} dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={14} maxLength={128} autoComplete="new-password" />
            <button type="button" className="usr-eye" onClick={() => setShowPass((value) => !value)} aria-label={showPass ? t("إخفاء", "Hide") : t("إظهار", "Show")}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />{showPass ? null : <path d="M4 4l16 16" />}</svg>
            </button>
          </div>
          <span className={"usr-meter" + (passOk ? " ok" : "")}><i style={{ width: Math.min(100, Math.round((password.length / 14) * 100)) + "%" }} /></span>
          <small>{tr("14 حرفًا على الأقل.")}</small>
        </div>
        <div className="usr-field">
          <label htmlFor="usr-market">{tr("نطاق الأسواق")}</label>
          <span className="usr-sel"><select id="usr-market" value={superSelected ? "" : market} disabled={superSelected} onChange={(e) => setMarket(e.target.value)}>{marketOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></span>
          <small>{tr("لا ينطبق على Super Admin.")}</small>
        </div>
      </div>
      <div>
        <p className="usr-roles-lab">{tr("الأدوار الممنوحة")}</p>
        <div className="usr-roles">{roles.map((role) => {
          const on = selectedRoles.includes(role.id);
          return <button key={role.id} type="button" aria-pressed={on} className={"usr-role" + (on ? " on" : "")} onClick={() => setSelectedRoles((current) => (on ? current.filter((id) => id !== role.id) : [...current, role.id]))}>
            <span className="usr-role-box"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
            <span>{role.name}{role.permissions ? <small>{role.permissions.length + " " + t("صلاحية", "permissions")}</small> : null}</span>
          </button>;
        })}</div>
      </div>
      <div className="usr-actions"><button className="usr-btn" disabled={saving || selectedRoles.length === 0 || !passOk || !name.trim() || !email.trim()}>{saving ? tr("جارٍ الحفظ...") : tr("إنشاء الحساب")}</button></div>
    </form>}

    <div className="usr-card">
      <div className="usr-head">
        <div><h3>{tr("حسابات الفريق")}</h3><p>{tr("إسناد الأدوار يتم عبر صلاحيات الخادم.")}</p></div>
        <label className="usr-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tr("بحث بالاسم أو البريد...")} /></label>
      </div>
      {loading ? <p className="usr-empty">{tr("جارٍ تحميل الحسابات...")}</p> : error ? <p className="usr-error">{error}</p> : visibleUsers.length === 0 ? <p className="usr-empty">{tr("لا توجد حسابات مطابقة.")}</p> : <div className="usr-wrap"><table className="usr-table">
        <thead><tr><th>{tr("المستخدم")}</th><th>{tr("الأدوار")}</th><th>{tr("الأسواق")}</th><th>{t("التحقق بخطوتين", "Two-step")}</th><th>{tr("تاريخ الإضافة")}</th><th>{tr("الحالة")}</th></tr></thead>
        <tbody>{visibleUsers.map((user) => {
          const disabled = Boolean(user.disabled_at);
          const self = me === user.id;
          return <tr key={user.id} className={disabled ? "off" : undefined}>
            <td><div className="usr-who"><span className="usr-avatar">{user.name.trim().charAt(0).toUpperCase() || "?"}</span><div><strong>{user.name}{self ? <span className="usr-me">{t("أنت", "You")}</span> : null}</strong><small dir="ltr">{user.email}</small></div></div></td>
            <td data-label={tr("الأدوار")}><div>
              <div className="usr-chips">{user.roles.map((role) => <span key={role.id} className={"usr-chip" + (role.slug === "super-admin" ? " gold" : "")}>{role.name}</span>)}</div>
              {isOwner && user.email.toLowerCase() !== OWNER_EMAIL ? <button type="button" className="usr-mini ok usr-perm-btn" onClick={() => setAccessUser(user)}>{t("الصلاحيات والأقسام", "Access & sections")}</button> : null}
            </div></td>
            <td data-label={tr("الأسواق")}>{canUpdate ? <span className="usr-sel sm"><select aria-label={tr("أسواق {x}").replace("{x}", String(user.name))} value={user.markets?.length === 1 ? user.markets[0] : ""} disabled={self || busy === "m" + user.id} onChange={(e) => changeMarket(user, e.target.value)}>{marketOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></span> : <span className="usr-chip">{user.markets?.length ? user.markets.join(" · ").toUpperCase() : tr("كل الأسواق")}</span>}</td>
            <td data-label={t("التحقق بخطوتين", "Two-step")}><div className="usr-stack"><span className={"usr-badge " + (user.mfa_enabled_at ? "ok" : "mute")}>{user.mfa_enabled_at ? t("مفعّل", "On") : t("متوقف", "Off")}</span>{canUpdate && user.mfa_enabled_at && !self ? <button type="button" className="usr-mini danger" disabled={busy === "f" + user.id} onClick={() => resetMfa(user)}>{t("إعادة ضبط", "Reset")}</button> : null}</div></td>
            <td data-label={tr("تاريخ الإضافة")}><div className="usr-date"><strong>{dateText(user.created_at)}</strong></div></td>
            <td data-label={tr("الحالة")}><div className="usr-stack"><span className={"usr-badge " + (disabled ? "bad" : "ok")}>{disabled ? t("معطّل", "Disabled") : t("نشط", "Active")}</span>{canUpdate && !self ? <button type="button" className={"usr-mini " + (disabled ? "ok" : "danger")} disabled={busy === "a" + user.id} onClick={() => toggleActive(user)}>{disabled ? t("تفعيل", "Enable") : t("تعطيل", "Disable")}</button> : null}</div></td>
          </tr>;
        })}</tbody>
      </table></div>}
    </div>
    {accessUser && <AccessModal user={accessUser} roles={roles} onClose={() => setAccessUser(null)} onSaved={(text) => { setAccessUser(null); setNotice({ kind: "ok", text }); void load(); }} />}
  </section>;
}
