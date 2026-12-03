"use client";

import type { ReactNode } from "react";
import SiteContentModule from "./site-content";
import type { AdminLocale } from "./admin-i18n";

/** "Pages & content" manages the public site only. The old page editor passed as children is not rendered. */
export default function PagesHub({ permissions, locale }: { permissions: string[]; locale: AdminLocale; children?: ReactNode }) {
  return <SiteContentModule permissions={permissions} locale={locale} />;
}
