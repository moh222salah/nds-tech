import { notFound, redirect } from "next/navigation";

type Props = { params: Promise<{ market: string; locale: string }> };

/** The proposal request is a window inside the site now; this address stays so old links open it. */
export default async function RequestProposalPage({ params }: Props) {
  const { market, locale } = await params;
  if ((market !== "sa" && market !== "eg") || (locale !== "ar" && locale !== "en")) notFound();
  // Keep the market and language: a market-less target resolves to 404.
  redirect(`/${market}/${locale}?quote=1`);
}
