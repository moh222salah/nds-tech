"use client";

import { createContext, useContext, type ReactNode, type SyntheticEvent } from "react";
import { logoSrc, logoSrcSet, type Brand } from "./brand-shared";

const BrandContext = createContext<Brand | null>(null);

export function BrandProvider({ brand, children }: { brand: Brand | null; children: ReactNode }) {
  return <BrandContext.Provider value={brand}>{children}</BrandContext.Provider>;
}

export function useBrand(): Brand | null {
  return useContext(BrandContext);
}

function fallback(event: SyntheticEvent<HTMLImageElement>) {
  const el = event.currentTarget;
  if (el.dataset.fb) return;
  el.dataset.fb = "1";
  el.removeAttribute("srcset");
  el.src = "/images/nds-logo.png";
}

/** The site logo: responsive WebP candidates from the uploaded brand, or the built-in PNG when none is set. */
export function BrandLogo({ height, alt, className, priority, sizes }: { height: number; alt: string; className?: string; priority?: boolean; sizes?: string }) {
  const brand = useBrand();
  const width = Math.round(height * (brand?.ratio ?? 3));
  const loading = priority ? { fetchPriority: "high" as const } : { loading: "lazy" as const };
  if (!brand) return <img className={className} src="/images/nds-logo.png" alt={alt} width={width} height={height} decoding="async" {...loading} />;
  return <img className={className} src={logoSrc(brand)} srcSet={logoSrcSet(brand)} sizes={sizes ?? `${width}px`} alt={alt} width={width} height={height} decoding="async" onError={fallback} {...loading} />;
}
