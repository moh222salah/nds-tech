/** One place for the browser-tab title format: "NDS | <screen>". */
export const TITLE_BRAND = "NDS";

export function ndsTitle(screen: string): string {
  return `${TITLE_BRAND} | ${screen}`;
}

/** Admin dashboard screens, keyed like the dashboard's section keys. */
export const ADMIN_SCREEN_TITLES: Record<string, string> = {
  overview: "Dashboard",
  appearance: "Site Appearance",
  pages: "Pages & Content",
  navigation: "Menus & Footer",
  services: "Services",
  industries: "Industries",
  projects: "Projects",
  news: "News",
  media: "Media Library",
  leads: "Leads",
  trials: "Free Trials",
  seo: "SEO Optimization & Digital Visibility",
  markets: "Markets & Languages",
  users: "Users & Roles",
  publishing: "Publishing",
  activity: "Activity Log",
  security: "Security",
  pipeline: "Sales Pipeline",
  contacts: "Contacts",
  reports: "Reports",
  calendar: "Content Calendar",
  health: "Site Health"
};
