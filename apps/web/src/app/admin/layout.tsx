import { SiteShell, siteMetadata } from "@/lib/site-shell";

export const generateMetadata = siteMetadata;

/** Root layout for the admin: its own document, always English and left to right. */
export default function AdminRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <SiteShell lang="en" dir="ltr">
      {children}
    </SiteShell>
  );
}
