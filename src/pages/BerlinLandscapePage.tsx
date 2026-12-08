/**
 * /berlin-landscape — interactive map of Berlin's AI-for-science, AI-safety
 * and AI & frontier-tech orgs. Reached from the Berlin programming page.
 *
 * Data:  src/data/berlinLandscape.ts   (one entry per org)
 * Logos: src/assets/berlin-landscape/logos/<id>.webp  (round, 200×200)
 * Docs:  docs/BERLIN_LANDSCAPE.md
 *
 * The Atlas header stays above this page, so Map and Programming remain one
 * tap away. Pins sit on the same OpenStreetMap tiles as the main Atlas map.
 * Orgs that share a building (CIC) or a street are fanned out in screen space
 * on every zoom, with a thin leader line back to their real address.
 * Logos that are still downloading show initials, never an empty circle.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import { ArrowLeft, Download, Maximize2, Minimize2 } from "lucide-react";
import { APP_NAME } from "../constants/foresight";
import {
  LANDSCAPE_AREAS,
  LANDSCAPE_ORGS,
  type LandscapeOrg,
  type LandscapeTag,
} from "../data/berlinLandscape";
import { cn } from "../components/ui/utils";
import "../styles/berlinLandscape.css";

/* ── Views (the toggles) ─────────────────────────────────────────── */

type ViewId = "all" | "science-safety" | "science" | "safety" | "frontier" | "residency";

const VIEWS: {
  id: ViewId;
  label: string;
  title: string;
  noun: string;
  tags: LandscapeTag[];
}[] = [
  { id: "all", label: "All", title: "The AI landscape in Berlin", noun: "orgs, labs & spaces", tags: ["science", "safety", "frontier", "residency"] },
  { id: "science-safety", label: "Science & Safety", title: "The AI for Science & AI Safety landscape in Berlin", noun: "orgs & institutions", tags: ["science", "safety"] },
  { id: "science", label: "AI for Science", title: "The AI for Science landscape in Berlin", noun: "orgs & institutions", tags: ["science"] },
  { id: "safety", label: "AI Safety", title: "The AI Safety landscape in Berlin", noun: "orgs & institutions", tags: ["safety"] },
  { id: "frontier", label: "AI & Frontier Tech", title: "The AI & Frontier Tech landscape in Berlin", noun: "spaces, labs & communities", tags: ["frontier"] },
  { id: "residency", label: "Residency", title: "Places to land in Berlin", noun: "houses, camps & desks", tags: ["residency"] },
];

const TAG_LABEL: Record<LandscapeTag, string> = {
  science: "AI for Science",
  safety: "AI Safety",
  frontier: "AI & Frontier Tech",
  residency: "Residency",
};

const DOWNLOADS: Record<"science-safety" | "frontier", string> = {
  "science-safety": "map_ai_science_safety_landscape.jpg",
  frontier: "map_ai_frontier_tech_landscape.jpg",
};

/* Logos are bundled so a missing file is caught at build time, not as a broken image. */
const LOGO_URLS: Record<string, string> = Object.fromEntries(
  Object.entries(
    import.meta.glob("../assets/berlin-landscape/logos/*.webp", {
      eager: true,
      query: "?url",
      import: "default",
    }) as Record<string, string>,
  ).map(([path, url]) => [path.split("/").pop()!.replace(".webp", ""), url]),
);

/**
 * First paint used to show empty white circles while the logos were still
 * on the network. Decode them as soon as the module loads, and remember
 * which ones are already in memory so a later zoom does not flash again.
 */
const LOGO_READY = new Set<string>();
for (const url of Object.values(LOGO_URLS)) {
  const img = new Image();
  const mark = () => {
    if (img.naturalWidth > 0) LOGO_READY.add(url);
  };
  img.onload = mark;
  img.src = url;
  if (img.complete) mark();
}

const BERLIN_CENTER: L.LatLngExpression = [52.508, 13.39];

/**
 * The frame of the map. South-west is past Potsdam, north-east is the
 * Berlin city edge. Leipzig and the rest of Germany stay outside it.
 */
const BERLIN_POTSDAM = L.latLngBounds([52.33, 12.95], [52.68, 13.78]);

function inFrame(org: LandscapeOrg): boolean {
  return BERLIN_POTSDAM.contains(L.latLng(org.lat, org.lng));
}

/** Ring colour. A single view paints every pin in that view; All keeps each org's own. */
function pinTone(org: LandscapeOrg, viewId: ViewId): LandscapeTag {
  if (viewId === "science" || viewId === "safety" || viewId === "frontier" || viewId === "residency") return viewId;
  if (org.tags.includes("science")) return "science";
  if (org.tags.includes("safety")) return "safety";
  if (org.tags.includes("frontier")) return "frontier";
  return "residency";
}

function readViewFromUrl(): ViewId {
  if (typeof window === "undefined") return "science-safety";
  const v = new URLSearchParams(window.location.search).get("view");
  return VIEWS.some((x) => x.id === v) ? (v as ViewId) : "science-safety";
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function initials(name: string): string {
  return name
    .replace(/\(.*?\)/g, "")
    .split(/[\s–-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

/**
 * The Berlin Node, and only that pin. A soft halo plus three beads
 * turning slowly, the way the nanoscale wheel on the mark does.
 * prefers-reduced-motion holds them still.
 */
const OURS_HTML = `<span class="bl-ours" aria-hidden="true"><span class="bl-ours-glow"></span><span class="bl-ours-wheel"><i></i><i></i><i></i></span></span>`;

function logoHtml(org: LandscapeOrg): string {
  const letters = escapeHtml(initials(org.name));
  const url = LOGO_URLS[org.id];
  if (!url) return `<span class="bl-pin-fallback">${letters}</span>`;
  const ready = LOGO_READY.has(url) ? " is-in" : "";
  return `<span class="bl-pin-fallback" aria-hidden="true">${letters}</span><img src="${url}" alt="${escapeHtml(org.name)}" draggable="false" decoding="async" class="${ready.trim()}" />`;
}

/** Reveal a logo once it has pixels. Inline onload never fires for HTML Leaflet injects. */
function revealLogo(root: HTMLElement | undefined) {
  const img = root?.querySelector("img");
  if (!img) return;
  const show = () => {
    img.classList.add("is-in");
    if (img.src) LOGO_READY.add(img.src);
  };
  if (img.complete && img.naturalWidth > 0) show();
  else img.addEventListener("load", show, { once: true });
}

/** The name on the button. The path stays in the href, not in the pill. */
function siteLabel(website: string): string {
  try {
    return new URL(website).hostname.replace(/^www\./, "");
  } catch {
    return website.replace(/^https?:\/\/(www\.)?/, "").split(/[/?#]/)[0];
  }
}

function popupHtml(org: LandscapeOrg): string {
  return `
    <div class="bl-card">
      <div class="bl-card-head">
        <span class="bl-card-logo">${logoHtml(org)}</span>
        <div>
          <div class="bl-card-name">${escapeHtml(org.name)}</div>
          <div class="bl-card-tags">${org.tags.map((t) => `<span class="bl-tag bl-tag-${t}">${TAG_LABEL[t]}</span>`).join("")}</div>
        </div>
      </div>
      <p class="bl-card-blurb">${escapeHtml(org.blurb)}</p>
      <p class="bl-card-address">${escapeHtml(org.address)}</p>
      <a class="bl-card-link" href="${escapeHtml(org.website)}" target="_blank" rel="noopener noreferrer">
        <span class="bl-card-host">Visit ${escapeHtml(siteLabel(org.website))}</span>
        <span aria-hidden="true">↗</span>
      </a>
    </div>`;
}

/** Pin diameter in px for a zoom level. */
function pinSize(zoom: number, mobile: boolean): number {
  const base = zoom <= 10 ? 34 : zoom <= 11 ? 44 : zoom <= 12 ? 58 : zoom <= 13 ? 68 : 76;
  return Math.round(mobile ? base * 0.82 : base);
}

/** Push overlapping circles apart while pulling each back toward its address. */
function relax(points: { ax: number; ay: number; x: number; y: number }[], r: number, gap: number) {
  for (let iter = 0; iter < 260; iter++) {
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const a = points[i];
        const b = points[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        if (d < 0.01) {
          // Same address: seed a deterministic fan so the result is stable.
          const ang = (j * 2.399963) % (Math.PI * 2);
          dx = Math.cos(ang);
          dy = Math.sin(ang);
          d = 1;
        }
        const min = 2 * r + gap;
        if (d < min) {
          const push = (min - d) / 2;
          const ux = dx / d;
          const uy = dy / d;
          a.x -= ux * push;
          a.y -= uy * push;
          b.x += ux * push;
          b.y += uy * push;
        }
      }
    }
    for (const p of points) {
      p.x += (p.ax - p.x) * 0.03;
      p.y += (p.ay - p.y) * 0.03;
    }
  }
}

/* ── Imperative pin layer ────────────────────────────────────────── */

function LandscapeLayer({
  orgs,
  mobile,
  fitKey,
  showOutskirts,
  viewId,
}: {
  orgs: LandscapeOrg[];
  mobile: boolean;
  fitKey: string;
  showOutskirts: boolean;
  viewId: ViewId;
}) {
  const map = useMap();
  const groupRef = useRef<L.LayerGroup | null>(null);
  const areasRef = useRef<L.LayerGroup | null>(null);
  const pinnedRef = useRef<string | null>(null);

  // Neighbourhood labels (once).
  useEffect(() => {
    const g = L.layerGroup().addTo(map);
    for (const a of LANDSCAPE_AREAS) {
      if (!a.pin || !a.tone) continue;
      if (a.outskirts && !showOutskirts) continue;
      L.marker([a.lat, a.lng], {
        interactive: false,
        keyboard: false,
        zIndexOffset: -1000,
        icon: L.divIcon({
          className: "bl-area",
          html: `<span class="bl-area-pin" data-tone="${escapeHtml(a.tone)}"><span class="bl-area-label">${escapeHtml(a.name)}</span><svg class="bl-area-needle" viewBox="0 0 16 12" aria-hidden="true"><path d="M1 0h14L8 12z"/></svg></span>`,
          iconSize: [0, 0],
        }),
      }).addTo(g);
    }
    areasRef.current = g;
    const sync = () => {
      const show = map.getZoom() >= 11;
      g.eachLayer((l) => (l as L.Marker).setOpacity(show ? 1 : 0));
    };
    map.on("zoomend", sync);
    sync();
    return () => {
      map.off("zoomend", sync);
      g.remove();
    };
  }, [map, showOutskirts]);

  // Fit to the centre orgs whenever the view changes (or outskirts toggle).
  useEffect(() => {
    const pts = orgs.filter((o) => showOutskirts || !o.outskirts).map((o) => [o.lat, o.lng] as [number, number]);
    if (!pts.length) return;
    const bounds = L.latLngBounds(pts);
    const size = map.getSize();
    if (mobile && !showOutskirts) {
      // Phones: keep logos legible; people pan for the edges.
      const z = Math.max(12, map.getBoundsZoom(bounds, false, L.point(16, 16)));
      const c = bounds.getCenter();
      // Nudge the centre up so the headline card does not cover the pins.
      const pt = map.project(c, z).add([0, -90]);
      map.flyTo(map.unproject(pt, z), Math.min(z, 14), { duration: 0.8 });
      return;
    }
    const topPad = mobile ? 200 : 40;
    const leftPad = mobile ? 24 : Math.min(420, size.x * 0.32);
    map.flyToBounds(bounds, {
      paddingTopLeft: [leftPad, topPad],
      paddingBottomRight: [mobile ? 24 : 60, mobile ? 70 : 60],
      maxZoom: 14,
      duration: 0.8,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, showOutskirts]);

  // Pins: rebuilt on data change and re-laid-out after every zoom.
  useEffect(() => {
    const group = L.layerGroup().addTo(map);
    groupRef.current = group;
    const canHover = typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches;
    let closeTimer: number | undefined;
    const popup = L.popup({
      className: "bl-popup",
      maxWidth: 300,
      minWidth: 240,
      autoPanPadding: [16, 16],
      closeButton: true,
      offset: [0, -4],
    });

    const draw = () => {
      group.clearLayers();
      const zoom = map.getZoom();
      const d = pinSize(zoom, mobile);
      const r = d / 2;
      const pts = orgs.map((o) => {
        const p = map.latLngToLayerPoint([o.lat, o.lng]);
        return { org: o, ax: p.x, ay: p.y, x: p.x, y: p.y };
      });
      relax(pts, r, Math.max(4, d * 0.08));

      for (const p of pts) {
        const moved = Math.hypot(p.x - p.ax, p.y - p.ay) > r * 0.9;
        const home = map.layerPointToLatLng([p.ax, p.ay]);
        const at = map.layerPointToLatLng([p.x, p.y]);
        if (moved) {
          L.polyline([home, at], { color: "#64748b", weight: 1.5, opacity: 0.7, interactive: false }).addTo(group);
          L.circleMarker(home, { radius: 3.5, color: "#64748b", fillColor: "#64748b", fillOpacity: 1, weight: 0, interactive: false }).addTo(group);
        }
        const ours = p.org.id === "foresight";
        const marker = L.marker(at, {
          title: p.org.name,
          alt: p.org.name,
          riseOnHover: true,
          zIndexOffset: ours ? 500 : 0,
          icon: L.divIcon({
            className: ours ? "bl-pin-wrap is-ours" : "bl-pin-wrap",
            html: `${ours ? OURS_HTML : ""}<div class="bl-pin" data-tone="${pinTone(p.org, viewId)}" style="width:${d}px;height:${d}px;--pin:${d}px">${logoHtml(p.org)}</div>`,
            iconSize: [d, d],
            iconAnchor: [r, r],
            popupAnchor: [0, -r],
          }),
        }).addTo(group);
        revealLogo(marker.getElement() ?? undefined);

        const open = () => {
          window.clearTimeout(closeTimer);
          popup.setLatLng(at).setContent(popupHtml(p.org));
          if (!map.hasLayer(popup)) popup.openOn(map);
          revealLogo(popup.getElement() ?? undefined);
          const el = popup.getElement();
          if (el && canHover) {
            el.onmouseenter = () => window.clearTimeout(closeTimer);
            el.onmouseleave = () => scheduleClose();
          }
        };
        const scheduleClose = () => {
          window.clearTimeout(closeTimer);
          closeTimer = window.setTimeout(() => {
            if (!pinnedRef.current) map.closePopup(popup);
          }, 280);
        };
        marker.on("click", () => {
          pinnedRef.current = p.org.id;
          open();
        });
        if (canHover) {
          marker.on("mouseover", () => {
            if (pinnedRef.current && pinnedRef.current !== p.org.id) return;
            open();
          });
          marker.on("mouseout", () => {
            if (pinnedRef.current === p.org.id) return;
            scheduleClose();
          });
        }
      }
    };

    const onPopupClose = () => {
      pinnedRef.current = null;
    };
    map.on("zoomend", draw);
    map.on("popupclose", onPopupClose);
    draw();
    return () => {
      window.clearTimeout(closeTimer);
      map.off("zoomend", draw);
      map.off("popupclose", onPopupClose);
      map.closePopup(popup);
      group.remove();
    };
  }, [map, orgs, mobile, viewId]);

  return null;
}

/** Zooming out stops at Berlin and Potsdam. Panning cannot leave that frame. */
function RegionLock() {
  const map = useMap();
  useEffect(() => {
    map.setMaxBounds(BERLIN_POTSDAM);
    map.options.maxBoundsViscosity = 1;
    const fit = () => {
      const size = map.getSize();
      if (size.x < 40 || size.y < 40) return;
      const z = map.getBoundsZoom(BERLIN_POTSDAM, false);
      // Floor so the whole of Berlin and Potsdam still fits. The next zoom
      // out would open onto Brandenburg.
      if (Number.isFinite(z) && z > 0 && z < 16) map.setMinZoom(Math.floor(z));
    };
    fit();
    map.on("resize", fit);
    return () => {
      map.off("resize", fit);
    };
  }, [map]);
  return null;
}

/* ── Page ────────────────────────────────────────────────────────── */

export function BerlinLandscapePage({ onBackToProgramming }: { onBackToProgramming: () => void }) {
  const [viewId, setViewId] = useState<ViewId>(readViewFromUrl);
  const [showOutskirts, setShowOutskirts] = useState(false);
  const [mobile, setMobile] = useState(() => typeof window !== "undefined" && window.innerWidth < 768);

  useEffect(() => {
    const onResize = () => setMobile(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const previous = document.title;
    document.title = `Berlin landscape · ${APP_NAME}`;
    return () => {
      document.title = previous;
    };
  }, []);

  const view = VIEWS.find((v) => v.id === viewId)!;
  const orgs = useMemo(
    () => LANDSCAPE_ORGS.filter((o) => inFrame(o) && o.tags.some((t) => view.tags.includes(t))),
    [view],
  );
  const outskirtsCount = orgs.filter((o) => o.outskirts).length;

  const chooseView = (id: ViewId) => {
    setViewId(id);
    const url = new URL(window.location.href);
    if (id === "science-safety") url.searchParams.delete("view");
    else url.searchParams.set("view", id);
    window.history.replaceState({}, "", url.pathname + url.search);
  };

  const download =
    viewId === "frontier"
      ? DOWNLOADS.frontier
      : viewId === "science" || viewId === "safety" || viewId === "science-safety"
        ? DOWNLOADS["science-safety"]
        : null;
  const base = import.meta.env.BASE_URL ?? "/";

  return (
    <div className="bl-page relative h-full min-h-0 w-full flex-1 overflow-hidden">
      <MapContainer
        center={BERLIN_CENTER}
        zoom={12}
        minZoom={11}
        maxZoom={17}
        maxBounds={BERLIN_POTSDAM}
        maxBoundsViscosity={1}
        zoomControl={false}
        className="absolute inset-0 h-full w-full"
        style={{ height: "100%", width: "100%" }}
      >
        <RegionLock />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {!mobile ? <ZoomButtons /> : null}
        <LandscapeLayer orgs={orgs} mobile={mobile} fitKey={viewId} showOutskirts={showOutskirts} viewId={viewId} />
      </MapContainer>

      {/* Headline + toggles */}
      <div className="bl-float pointer-events-none absolute inset-x-3 top-3 sm:inset-x-auto sm:left-5 sm:top-5 sm:max-w-[30rem]">
        <div className="pointer-events-auto rounded-2xl border border-gray-200 bg-app-card p-4 shadow-sm sm:p-5">
          <button
            type="button"
            onClick={onBackToProgramming}
            className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-gray-500 transition-colors hover:text-gray-900"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            Back to programming
          </button>
          <h1 className="text-[1.2rem] font-semibold leading-tight tracking-tight text-gray-900 sm:text-[1.55rem]">
            {view.title}
          </h1>
          <p className="mt-1 text-sm font-semibold text-gray-900 sm:text-base">
            <span className="bl-count">{orgs.length}</span> {view.noun}
          </p>
          <div
            role="tablist"
            aria-label="Choose a landscape"
            className="bl-toggles -mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-0.5 sm:mt-4 sm:flex-wrap sm:overflow-visible"
          >
            {VIEWS.map((v) => (
              <button
                key={v.id}
                role="tab"
                aria-selected={v.id === viewId}
                type="button"
                onClick={() => chooseView(v.id)}
                className={cn(
                  "bl-toggle shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm",
                  v.id === viewId && "is-on",
                )}
              >
                {v.label}
              </button>
            ))}
          </div>
          <p className="mt-3 hidden text-xs text-gray-500 sm:block">
            Hover a logo for details · click to keep it open
            {download ? (
              <>
                {" · "}
                <a
                  className="inline-flex items-center gap-1 font-medium text-gray-700 underline-offset-2 hover:text-gray-900 hover:underline"
                  href={`${base}berlin-landscape/${download}`}
                  download
                >
                  <Download className="size-3" /> map image
                </a>
              </>
            ) : null}
          </p>
        </div>
      </div>

      {/* Outskirts toggle */}
      {outskirtsCount > 0 ? (
        <button
          type="button"
          onClick={() => setShowOutskirts((s) => !s)}
          className="bl-float absolute bottom-6 left-3 inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-xs font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 hover:text-gray-900 sm:left-5 sm:text-sm"
        >
          {showOutskirts ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          {showOutskirts ? "Back to the centre" : `Show ${outskirtsCount} outside the centre`}
        </button>
      ) : null}
    </div>
  );
}

function ZoomButtons() {
  const map = useMap();
  useEffect(() => {
    const ctl = L.control.zoom({ position: "topright" });
    ctl.addTo(map);
    return () => {
      ctl.remove();
    };
  }, [map]);
  return null;
}
