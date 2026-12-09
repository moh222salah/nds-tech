import { getApiV1Url } from "@/lib/admin-session";
import { getBrand } from "@/lib/brand";
import { brandFile } from "@/lib/brand-shared";

export const runtime = "nodejs";

const NAME = /^(?:logo-[0-9a-f]{10}-\d{3,4}\.(?:webp|png)|icon-[0-9a-f]{10}-\d{2,3}\.png|apple-[0-9a-f]{10}\.png|maskable-[0-9a-f]{10}-512\.png|favicon-[0-9a-f]{10}\.ico|og-[0-9a-f]{10}\.png)$/;

async function manifest() {
  const b = await getBrand();
  const icons = b
    ? [
        { src: brandFile(`icon-${b.v}-192.png`), sizes: "192x192", type: "image/png", purpose: "any" },
        { src: brandFile(`icon-${b.v}-512.png`), sizes: "512x512", type: "image/png", purpose: "any" },
        { src: brandFile(`maskable-${b.v}-512.png`), sizes: "512x512", type: "image/png", purpose: "maskable" }
      ]
    : [];
  return new Response(
    JSON.stringify({ name: "NDS Technology", short_name: "NDS", start_url: "/", display: "standalone", background_color: "#0a2342", theme_color: "#0a2342", icons }),
    { headers: { "Content-Type": "application/manifest+json; charset=utf-8", "Cache-Control": "public, max-age=300, s-maxage=300" } }
  );
}

export async function GET(_request: Request, context: { params: Promise<{ name: string }> }) {
  const { name } = await context.params;
  if (name === "manifest.webmanifest") return manifest();
  if (!NAME.test(name)) return new Response("Not found", { status: 404 });
  const endpoint = getApiV1Url(`public/brand/file/${name}`);
  if (!endpoint) return new Response("Not found", { status: 404 });
  try {
    const upstream = await fetch(endpoint, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!upstream.ok) return new Response("Not found", { status: upstream.status === 404 ? 404 : 502, headers: { "Cache-Control": "no-store" } });
    return new Response(await upstream.arrayBuffer(), {
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch {
    return new Response("Unavailable", { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
