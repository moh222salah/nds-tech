export type Brand = {
  v: string;
  ratio: number;
  width: number;
  height: number;
  widths: number[];
  iconCustom: boolean;
  backgroundRemoved: boolean;
  taglineCropped: boolean;
};

export function sanitizeBrand(input: unknown): Brand | null {
  if (!input || typeof input !== "object") return null;
  const i = input as Record<string, unknown>;
  const v = typeof i.version === "string" && /^[0-9a-f]{10}$/.test(i.version) ? i.version : "";
  const ratio = typeof i.ratio === "number" && i.ratio > 0.5 && i.ratio < 20 ? i.ratio : 0;
  const widths = Array.isArray(i.widths)
    ? (i.widths as unknown[]).filter((w): w is number => typeof w === "number" && Number.isInteger(w) && w >= 100 && w <= 1440).sort((a, b) => a - b)
    : [];
  if (!v || !ratio || !widths.length) return null;
  const n = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? Math.round(x) : 0);
  return { v, ratio, width: n(i.width), height: n(i.height), widths, iconCustom: i.icon_custom === true, backgroundRemoved: i.background_removed === true, taglineCropped: i.tagline_cropped === true };
}

export const brandFile = (name: string) => `/api/brand/${name}`;
export const logoSrc = (b: Brand) => brandFile(`logo-${b.v}-${b.widths[b.widths.length - 1]}.png`);
export const logoSrcSet = (b: Brand) => b.widths.map((w) => `${brandFile(`logo-${b.v}-${w}.webp`)} ${w}w`).join(", ");
export const logoMask = (b: Brand) => brandFile(`logo-${b.v}-${[...b.widths].filter((x) => x <= 960).pop() ?? b.widths[0]}.png`);
