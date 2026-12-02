"use client";

import { useEffect } from "react";

type Overview = { sessions?: Array<{ current: boolean; gps?: unknown }> };

/** After sign-in, asks the browser for its real position once for this session and sends it to the API. Renders nothing. */
export default function AdminGeo() {
  useEffect(() => {
    let cancelled = false;
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) return;
    try { if (window.sessionStorage.getItem("nds_geo_denied") === "1") return; } catch { /* storage blocked */ }
    void (async () => {
      try {
        const response = await fetch("/api/auth/security", { cache: "no-store" });
        if (!response.ok) return;
        const payload = await response.json() as { data?: Overview };
        const current = payload.data?.sessions?.find((item) => item.current);
        if (!current || current.gps || cancelled) return;
        navigator.geolocation.getCurrentPosition(
          (position) => {
            if (cancelled) return;
            void fetch("/api/auth/location", {
              method: "POST",
              headers: { "Content-Type": "application/json", Accept: "application/json" },
              body: JSON.stringify({ lat: position.coords.latitude, lng: position.coords.longitude, accuracy: position.coords.accuracy })
            }).catch(() => undefined);
          },
          (error) => {
            if (error.code !== error.PERMISSION_DENIED) return;
            try { window.sessionStorage.setItem("nds_geo_denied", "1"); } catch { /* storage blocked */ }
          },
          { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
        );
      } catch { /* geolocation is optional */ }
    })();
    return () => { cancelled = true; };
  }, []);
  return null;
}
