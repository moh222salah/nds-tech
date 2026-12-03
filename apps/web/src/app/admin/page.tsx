import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getAdminSession } from "@/lib/admin-session";
import { ndsTitle } from "@/lib/page-title";
import AdminDashboard from "./admin-dashboard";
import AdminFx from "./admin-fx";
import AdminChrome from "./admin-chrome";
import LeadToast from "./admin-lead-toast";
import "./admin.css";
import "./admin-3d.css";
import "./admin-nav.css";
import "./admin-pro.css";
import "./admin-fit.css";
import "./admin-leads.css";
import "./admin-v3.css";
import "./admin-appearance.css";
import "./admin-logo.css";
import "./admin-redesign.css";

export const metadata: Metadata = {
  title: ndsTitle("Dashboard"),
  description: "NDS Technology website administration workspace.",
  robots: { index: false, follow: false }
};

const prefsScript = 'try{var d=document.documentElement;if(localStorage.getItem("nds_admin_theme")==="dark")d.setAttribute("data-admin-theme","dark");if(localStorage.getItem("nds_admin_collapsed")==="1")d.setAttribute("data-admin-collapsed","1")}catch(e){}';

export default async function AdminPage() {
  const user = await getAdminSession();
  if (!user) redirect("/admin/login");
  if (!["pages.view", "leads.view", "content.view", "media.view", "users.view", "seo.view", "settings.view", "activity.view"].some((permission) => user.permissions.includes(permission))) notFound();

  const initialLocale = (await cookies()).get("nds_admin_locale")?.value === "en" ? "en" : "ar";
  return <><script dangerouslySetInnerHTML={{ __html: prefsScript }} /><AdminDashboard userName={user.name} permissions={user.permissions} initialLocale={initialLocale} /><AdminFx /><AdminChrome /><LeadToast /></>;
}
