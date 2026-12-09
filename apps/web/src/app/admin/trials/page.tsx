import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getAdminSession } from "@/lib/admin-session";
import { ndsTitle } from "@/lib/page-title";
import TrialsAdmin from "./trials-admin";
import "./trials-admin.css";

export const metadata: Metadata = {
  title: ndsTitle("Free trials"),
  robots: { index: false, follow: false }
};

const prefsScript = 'try{if(localStorage.getItem("nds_admin_theme")==="dark")document.documentElement.setAttribute("data-admin-theme","dark")}catch(e){}';

export default async function AdminTrialsPage() {
  const user = await getAdminSession();
  if (!user) redirect("/admin/login");
  if (!user.permissions.includes("trials.view")) notFound();

  const locale = (await cookies()).get("nds_admin_locale")?.value === "en" ? "en" : "ar";
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: prefsScript }} />
      <TrialsAdmin locale={locale} canManage={user.permissions.includes("trials.manage")} />
    </>
  );
}
