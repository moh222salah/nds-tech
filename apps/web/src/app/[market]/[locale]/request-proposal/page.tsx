import { notFound, redirect } from "next/navigation";

type Props = { params: Promise<{ market: string; locale: string }> };

/** The proposal request is a window inside the site now; this address stays so old links open it. */
export default async function RequestProposalPage({ params }: Props) {
  const { market, locale } = await params;
  if ((market !== "sa" && market !== "eg") || (locale !== "ar" && locale !== "en")) notFound();
  redirect(locale === "en" ? "/en?quote=1" : "/?quote=1");
}
