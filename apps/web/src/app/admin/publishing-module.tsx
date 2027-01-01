"use client";

import { useEffect, useState } from "react";
import { tr } from "./admin-tr";

type Translation = { locale: string; title: string; summary?: string | null };
type PageRecord = {
  id: number;
  slug: string;
  type: string;
  status: string;
  market_scope: string[];
  published_at?: string | null;
  translations: Translation[];
};
type Revision = {
  id: number;
  version: number;
  status: string;
  snapshot: Record<string, unknown>;
  created_at: string;
  created_by?: number | null;
};

const statusLabels: Record<string, string> = {
  get draft() { return tr("مسودة"); },
  get in_review() { return tr("قيد المراجعة"); },
  get approved() { return tr("معتمد"); },
  get scheduled() { return tr("مجدول"); },
  get published() { return tr("منشور"); },
  get archived() { return tr("مؤرشف"); }
};

export default function PublishingModule({ permissions }: { permissions: string[] }) {
  const [pages, setPages] = useState<PageRecord[]>([]);
  const [selected, setSelected] = useState<PageRecord | null>(null);
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [publishAt, setPublishAt] = useState("");

  const canView = permissions.includes("pages.view");
  const canSubmit = permissions.includes("pages.submit_review");
  const canApprove = permissions.includes("pages.approve");
  const canPublish = permissions.includes("pages.publish");
  const canArchive = permissions.includes("pages.archive");
  const canCreate = permissions.includes("pages.create");

  async function loadPages(clearNotice = true) {
    setLoading(true);
    if (clearNotice) setNotice("");
    try {
      const query = new URLSearchParams({ per_page: "100" });
      if (statusFilter !== "all") query.set("status", statusFilter);
      const response = await fetch(`/api/admin/pages?${query.toString()}`, { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? tr("تعذر تحميل قائمة المحتوى."));
      const records = Array.isArray(payload.data) ? payload.data as PageRecord[] : [];
      setPages(records);
      if (selected) {
        const updated = records.find((record) => record.id === selected.id);
        if (updated) setSelected(updated);
        else if (statusFilter !== "all") setSelected(null);
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : tr("تعذر تحميل قائمة المحتوى."));
    } finally {
      setLoading(false);
    }
  }

  async function loadRevisions(page: PageRecord) {
    setSelected(page);
    setRevisions([]);
    try {
      const response = await fetch(`/api/admin/pages/${page.id}/revisions`, { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? tr("تعذر تحميل سجل الإصدارات."));
      setRevisions(Array.isArray(payload.data) ? payload.data as Revision[] : []);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : tr("تعذر تحميل سجل الإصدارات."));
    }
  }

  useEffect(() => { void loadPages(); }, [statusFilter]);

  async function perform(action: "submit-review" | "approve" | "publish" | "archive" | "schedule" | "return-to-draft" | "unschedule" | "unarchive") {
    if (!selected) return;
    if (action === "schedule" && !publishAt) {
      setNotice(tr("حدد موعد النشر أولًا."));
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch(`/api/admin/pages/${selected.id}/${action}`, {
        method: "POST",
        headers: action === "schedule" ? { "Content-Type": "application/json", Accept: "application/json" } : { Accept: "application/json" },
        ...(action === "schedule" ? { body: JSON.stringify({ publish_at: new Date(publishAt).toISOString() }) } : {})
      });
      const payload = await response.json();
      if (!response.ok) {
        const errors = payload.errors ? Object.values(payload.errors as Record<string, string[]>).flat().join(" · ") : payload.message;
        throw new Error(errors ?? tr("تعذر تنفيذ الإجراء."));
      }
      setNotice(tr("تم تنفيذ الإجراء بنجاح."));
      // Publishing changes what the public site shows; ask the server to regenerate it now rather
      // than leaving the visitor on a copy up to a minute old.
      if (action === "publish" || action === "schedule" || action === "unschedule" || action === "archive") {
        void fetch("/api/revalidate", { method: "POST" });
      }
      await loadPages(false);
      if (payload.data) await loadRevisions(payload.data as PageRecord);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : tr("تعذر تنفيذ الإجراء."));
    } finally {
      setBusy(false);
    }
  }


  async function restoreRevision(revision: Revision) {
    if (!selected || selected.status !== "published" || !canCreate) return;
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/admin/pages/" + selected.id + "/revisions/" + revision.id + "/restore", { method: "POST" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? tr("تعذرت استعادة الإصدار كمسودة."));
      const draft = payload.data as PageRecord;
      setNotice(tr("تم إنشاء مسودة جديدة من الإصدار المحدد. النسخة المنشورة لم تتغير."));
      await loadPages(false);
      await loadRevisions(draft);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : tr("تعذرت استعادة الإصدار."));
    } finally {
      setBusy(false);
    }
  }

  const titleOf = (page: PageRecord) =>
    page.translations.find((item) => item.locale === "ar")?.title
    ?? page.translations.find((item) => item.locale === "en")?.title
    ?? page.slug;

  return <section className="publishing-module">
    <header className="publishing-head">
      <div><span className="step-tag">PUBLISHING WORKFLOW</span><h2>{tr("النشر والإصدارات")}</h2><p>{tr("متابعة دورة المحتوى من المسودة إلى النشر، مع سجل الإصدارات ومواعيد النشر.")}</p></div>
      <button className="outline-button" onClick={() => void loadPages()} disabled={loading}>{tr("تحديث القائمة ↻")}</button>
    </header>
    {notice && <p className="publishing-notice" role="status">{notice}</p>}
    {!canView ? <p className="publishing-empty">{tr("لا تملك صلاحية عرض الصفحات.")}</p> : <div className="publishing-layout">
      <div className="publishing-list-card">
        <div className="publishing-toolbar">
          <label>{tr("حالة المحتوى")}
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="all">{tr("كل الحالات")}</option>
              {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <span>{pages.length} {tr("عنصر")}</span>
        </div>
        {loading ? <p className="publishing-empty">{tr("جارٍ تحميل المحتوى...")}</p> : pages.length === 0 ? <p className="publishing-empty">{tr("لا توجد عناصر في هذه الحالة.")}</p> : <div className="publishing-items">
          {pages.map((page) => <button key={page.id} className={`publishing-item ${selected?.id === page.id ? "selected" : ""}`} onClick={() => void loadRevisions(page)}>
            <span className={`publishing-status status-${page.status}`}>{statusLabels[page.status] ?? page.status}</span>
            <strong>{titleOf(page)}</strong>
            <small dir="ltr">{page.slug} · {page.market_scope.join(" / ")}</small>
            {page.published_at && <small>{tr("موعد النشر:")} {new Date(page.published_at).toLocaleString("ar-EG")}</small>}
          </button>)}
        </div>}
      </div>
      <div className="publishing-detail-card">
        {!selected ? <div className="publishing-empty detail-empty">{tr("اختر عنصرًا لعرض تفاصيل دورة النشر والإصدارات.")}</div> : <>
          <div className="publishing-detail-head"><div><span className="step-tag">CONTENT #{selected.id}</span><h3>{titleOf(selected)}</h3><p dir="ltr">{selected.slug}</p></div><span className={`publishing-status status-${selected.status}`}>{statusLabels[selected.status] ?? selected.status}</span></div>
          <div className="publishing-actions">
            {selected.status === "draft" && canSubmit && <button className="outline-button" disabled={busy} onClick={() => void perform("submit-review")}>{tr("إرسال للمراجعة")}</button>}
            {selected.status === "in_review" && canApprove && <button className="outline-button" disabled={busy} onClick={() => void perform("approve")}>{tr("اعتماد المحتوى")}</button>}
            {selected.status === "approved" && canPublish && <button className="gold-button" disabled={busy} onClick={() => void perform("publish")}>{tr("نشر الآن")}</button>}
            {selected.status === "approved" && canPublish && <div className="publishing-schedule"><label>{tr("جدولة النشر")}<input type="datetime-local" value={publishAt} onChange={(event) => setPublishAt(event.target.value)} /></label><button className="outline-button" disabled={busy || !publishAt} onClick={() => void perform("schedule")}>{tr("جدولة")}</button></div>}
            {(selected.status === "in_review" || selected.status === "approved") && canApprove && <button className="outline-button" disabled={busy} onClick={() => void perform("return-to-draft")}>{tr("إرجاع إلى مسودة")}</button>}
            {selected.status === "scheduled" && canPublish && <button className="outline-button" disabled={busy} onClick={() => void perform("unschedule")}>{tr("إلغاء الجدولة")}</button>}
            {selected.status === "archived" && canArchive && <button className="outline-button" disabled={busy} onClick={() => void perform("unarchive")}>{tr("استرجاع كمسودة")}</button>}
            {selected.status !== "archived" && canArchive && <button className="danger-button" disabled={busy} onClick={() => void perform("archive")}>{tr("أرشفة")}</button>}
          </div>
          <div className="publishing-revisions-head"><h4>{tr("سجل الإصدارات")}</h4><span>{revisions.length} {tr("إصدار")}</span></div>
          {revisions.length === 0 ? <p className="publishing-empty">{tr("لا توجد إصدارات مسجلة أو لم يتم تحميلها.")}</p> : <div className="publishing-revisions">
            {revisions.map((revision) => <article key={revision.id}><div><strong>{tr("الإصدار")} {revision.version}</strong><span className={`publishing-status status-${revision.status}`}>{statusLabels[revision.status] ?? revision.status}</span></div><small>{new Date(revision.created_at).toLocaleString("ar-EG")}</small><details><summary>{tr("عرض بيانات النسخة")}</summary><pre>{JSON.stringify(revision.snapshot, null, 2)}</pre></details>{selected.status === "published" && canCreate && <button className="outline-button" disabled={busy} onClick={() => void restoreRevision(revision)}>{tr("استعادة كمسودة جديدة")}</button>}</article>)}
          </div>}
        </>}
      </div>
    </div>}
  </section>;
}
