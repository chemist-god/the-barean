"use client";

import "maplibre-gl/dist/maplibre-gl.css";

import maplibregl, { type GeoJSONSource, type Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { MAP_STYLE_DARK_URL, MAP_STYLE_URL } from "@/lib/map-tiles";

import { AREA_ATTRIBUTION, GHANA_BOUNDS, GHANA_VIEW, type AreaCollection } from "../areas";
import type { Bounds } from "../schemas";

/**
 * The MapLibre engine. Fills, borders, hover and selection are map layers (GPU,
 * cheap at any count); everything the user clicks (area badges, faces) is an
 * HTML marker rendered by React through a portal, so it is a real button with
 * a name, a focus ring and the design system's type.
 */

export type Overlay = {
  id: string;
  longitude: number;
  latitude: number;
  /** Drawn above other overlays (an open spot, the selected person). */
  raised?: boolean;
  /** Area badges only: when two overlap, the higher priority stays visible. */
  priority?: number;
  node: React.ReactNode;
};

export type MapView = { bounds: Bounds; zoom: number };

export type FlyTarget =
  | { kind: "bbox"; bbox: [number, number, number, number]; maxZoom?: number }
  | { kind: "point"; longitude: number; latitude: number; zoom: number };

export type AreaShading = {
  /** Region code to colour for each step, by numeric feature id. */
  regions: Map<number, number | null>;
  districts: Map<number, number | null>;
  ramp: string[];
};

type Props = {
  dark: boolean;
  regions: AreaCollection | null;
  districts: AreaCollection | null;
  shading: AreaShading | null;
  showShading: boolean;
  focusRegion: string | null;
  focusDistrict: string | null;
  overlays: Overlay[];
  fly: { target: FlyTarget; seq: number } | null;
  onView: (view: MapView) => void;
  onAreaClick: (level: "region" | "district", code: string) => void;
  onBackgroundClick: () => void;
  onReady: () => void;
  onTilesFailed: () => void;
};

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function cssVar(name: string, fallback: string) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

/** Shade by feature-state `step` (-1 = not shaded), with hover and selection outlines. */
function fillColor(ramp: string[]): maplibregl.ExpressionSpecification {
  const stops: (number | string)[] = [];
  ramp.forEach((color, i) => stops.push(i, color));
  return ["match", ["coalesce", ["feature-state", "step"], -1], ...stops, "rgba(0,0,0,0)"] as never;
}

export function MapCanvas(props: Props) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  /** Set once the map has loaded: overlays attach to it. */
  const [loadedMap, setLoadedMap] = useState<MapLibreMap | null>(null);
  const latest = useRef(props);
  useLayoutEffect(() => {
    latest.current = props;
  });
  const hovered = useRef<{ source: "regions" | "districts"; id: number } | null>(null);

  /* ------------------------------------------------------------ create once */
  useEffect(() => {
    if (!container.current) return;
    const map = new maplibregl.Map({
      container: container.current,
      style: latest.current.dark ? MAP_STYLE_DARK_URL : MAP_STYLE_URL,
      bounds: GHANA_VIEW,
      fitBoundsOptions: { padding: 24 },
      maxBounds: GHANA_BOUNDS,
      minZoom: 5,
      maxZoom: 18,
      attributionControl: { compact: true, customAttribution: AREA_ATTRIBUTION },
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      // Tile requests carry only this site's origin as referrer (Referrer-Policy), never a page path.
    });
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation();
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
    mapRef.current = map;

    let failed = false;
    map.on("error", (event) => {
      // A failed basemap tile leaves our own layers working; say so once.
      const source = (event as { sourceId?: string }).sourceId;
      if (!failed && source !== "regions" && source !== "districts") {
        failed = true;
        latest.current.onTilesFailed();
        // Without its style the map never loads: stop the spinner, the list still works.
        if (!map.isStyleLoaded()) latest.current.onReady();
      }
    });

    const report = () => {
      const b = map.getBounds();
      latest.current.onView({
        bounds: { west: b.getWest(), south: b.getSouth(), east: b.getEast(), north: b.getNorth() },
        zoom: map.getZoom(),
      });
    };
    map.on("moveend", () => {
      report();
      declutter(map);
    });
    // Feature state set before a boundary file finished loading is applied again here.
    map.on("sourcedata", (event) => {
      if ((event.sourceId === "regions" || event.sourceId === "districts") && event.isSourceLoaded && event.sourceDataType !== "metadata") {
        syncStyle(map, latest.current);
      }
    });
    map.on("style.load", () => {
      installLayers(map);
      syncData(map, latest.current);
      syncStyle(map, latest.current);
    });
    map.once("load", () => {
      setLoadedMap(map);
      report();
      latest.current.onReady();
    });

    for (const source of ["regions", "districts"] as const) {
      const layer = `${source}-fill`;
      map.on("mousemove", layer, (event) => {
        const id = event.features?.[0]?.id;
        if (typeof id !== "number") return;
        if (hovered.current && (hovered.current.id !== id || hovered.current.source !== source)) {
          map.setFeatureState(hovered.current, { hover: false });
        }
        hovered.current = { source, id };
        map.setFeatureState({ source, id }, { hover: true });
        map.getCanvas().style.cursor = "pointer";
      });
      map.on("mouseleave", layer, () => {
        if (hovered.current) map.setFeatureState(hovered.current, { hover: false });
        hovered.current = null;
        map.getCanvas().style.cursor = "";
      });
      map.on("click", layer, (event) => {
        const code = event.features?.[0]?.properties?.code;
        if (typeof code === "string") {
          event.preventDefault();
          latest.current.onAreaClick(source === "regions" ? "region" : "district", code);
        }
      });
    }
    map.on("click", (event) => {
      if (!event.defaultPrevented) latest.current.onBackgroundClick();
    });

    return () => {
      setLoadedMap(null);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  /* ------------------------------------------------------------------ theme */
  const firstTheme = useRef(true);
  useEffect(() => {
    if (firstTheme.current) {
      firstTheme.current = false;
      return;
    }
    // style.load re-adds our layers and data.
    mapRef.current?.setStyle(props.dark ? MAP_STYLE_DARK_URL : MAP_STYLE_URL);
  }, [props.dark]);

  /* -------------------------------------------------------- data and style */
  useEffect(() => {
    const map = mapRef.current;
    if (map?.isStyleLoaded()) syncData(map, props);
  }, [props.regions, props.districts]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const map = mapRef.current;
    if (map?.isStyleLoaded()) syncStyle(map, props);
  }, [props.shading, props.showShading, props.focusRegion, props.focusDistrict, props.dark]); // eslint-disable-line react-hooks/exhaustive-deps

  /* -------------------------------------------------------------- fly to */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !props.fly) return;
    const duration = reducedMotion() ? 0 : 900;
    const target = props.fly.target;
    if (target.kind === "bbox") {
      map.fitBounds(target.bbox, { padding: 48, maxZoom: target.maxZoom ?? 15, duration });
    } else {
      map.flyTo({ center: [target.longitude, target.latitude], zoom: target.zoom, duration, essential: false });
    }
  }, [props.fly]);

  return (
    <>
      {/* MapLibre's CSS makes its container position: relative, so it fills a positioned wrapper. */}
      <div className="absolute inset-0">
        <div ref={container} className="h-full w-full" />
      </div>
      {loadedMap
        ? props.overlays.map((overlay) => <OverlayMarker key={overlay.id} map={loadedMap} overlay={overlay} />)
        : null}
      {loadedMap ? <Declutter map={loadedMap} overlays={props.overlays} /> : null}
    </>
  );
}

/** Re-runs the badge collision pass after overlays change (moves run it on moveend). */
function Declutter({ map, overlays }: { map: MapLibreMap; overlays: Overlay[] }) {
  useEffect(() => {
    const frame = requestAnimationFrame(() => declutter(map));
    return () => cancelAnimationFrame(frame);
  }, [map, overlays]);
  return null;
}

/**
 * Area badges that overlap: the one with more people stays, the other hides
 * (and leaves the accessibility tree; the roll-call list still names every area).
 */
function declutter(map: MapLibreMap) {
  const elements = [...map.getCanvasContainer().querySelectorAll<HTMLElement>(".coh-map-overlay[data-priority]")];
  elements.sort((a, b) => Number(b.dataset.priority) - Number(a.dataset.priority));
  const kept: DOMRect[] = [];
  for (const el of elements) {
    el.style.visibility = "";
    const rect = el.firstElementChild?.getBoundingClientRect() ?? el.getBoundingClientRect();
    const overlaps = kept.some((k) => rect.left < k.right + 2 && rect.right > k.left - 2 && rect.top < k.bottom + 2 && rect.bottom > k.top - 2);
    if (overlaps) {
      el.style.visibility = "hidden";
      el.setAttribute("aria-hidden", "true");
    } else {
      el.removeAttribute("aria-hidden");
      kept.push(rect);
    }
  }
}

/** One HTML marker: its own element, attached to the map while mounted, filled by React. */
function OverlayMarker({ map, overlay }: { map: MapLibreMap; overlay: Overlay }) {
  const [element] = useState(() => {
    const el = document.createElement("div");
    el.className = "coh-map-overlay";
    return el;
  });
  // MapLibre needs a position before the marker joins the map.
  const [marker] = useState(() =>
    new maplibregl.Marker({ element, anchor: "center" }).setLngLat([overlay.longitude, overlay.latitude]),
  );
  useEffect(() => {
    marker.addTo(map);
    // MapLibre marks the wrapper as a button when it joins the map; the real buttons are inside it.
    for (const attribute of ["role", "aria-label", "tabindex"]) marker.getElement().removeAttribute(attribute);
    return () => {
      marker.remove();
    };
  }, [map, marker]);
  useEffect(() => {
    marker.setLngLat([overlay.longitude, overlay.latitude]);
  }, [marker, overlay.longitude, overlay.latitude]);
  useEffect(() => {
    // Raised marks (an open group, the selected person) draw above their neighbours.
    marker.getElement().style.zIndex = overlay.raised ? "3" : "1";
  }, [marker, overlay.raised]);
  useEffect(() => {
    const el = marker.getElement();
    if (overlay.priority === undefined) delete el.dataset.priority;
    else el.dataset.priority = String(overlay.priority);
  }, [marker, overlay.priority]);
  return createPortal(overlay.node, element);
}

/* ---------------------------------------------------------------- layers */

function firstSymbolLayer(map: MapLibreMap): string | undefined {
  return map.getStyle().layers?.find((layer) => layer.type === "symbol")?.id;
}

function installLayers(map: MapLibreMap) {
  if (map.getSource("regions")) return;
  const empty: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };
  map.addSource("regions", { type: "geojson", data: empty });
  map.addSource("districts", { type: "geojson", data: empty });
  const before = firstSymbolLayer(map);
  const line = cssVar("--foreground", "#061e2c");
  // Under the basemap's labels, so town names stay readable over the shading.
  map.addLayer({ id: "regions-fill", type: "fill", source: "regions", paint: { "fill-color": "rgba(0,0,0,0)" } }, before);
  map.addLayer({ id: "districts-fill", type: "fill", source: "districts", paint: { "fill-color": "rgba(0,0,0,0)" } }, before);
  map.addLayer(
    {
      id: "districts-line",
      type: "line",
      source: "districts",
      paint: { "line-color": line, "line-opacity": 0.28, "line-width": 0.6 },
    },
    before,
  );
  map.addLayer(
    {
      id: "regions-line",
      type: "line",
      source: "regions",
      paint: { "line-color": line, "line-opacity": 0.5, "line-width": 1.1 },
    },
    before,
  );
  for (const source of ["regions", "districts"] as const) {
    map.addLayer(
      {
        id: `${source}-hover`,
        type: "line",
        source,
        paint: {
          "line-color": cssVar("--primary", "#206e8c"),
          "line-width": ["case", ["boolean", ["feature-state", "selected"], false], 3, 2],
          "line-opacity": [
            "case",
            ["any", ["boolean", ["feature-state", "hover"], false], ["boolean", ["feature-state", "selected"], false]],
            1,
            0,
          ],
        },
      },
      before,
    );
  }
}

function syncData(map: MapLibreMap, props: Props) {
  if (!map.getSource("regions")) return;
  if (props.regions) (map.getSource("regions") as GeoJSONSource).setData(props.regions);
  if (props.districts) (map.getSource("districts") as GeoJSONSource).setData(props.districts);
}

function syncStyle(map: MapLibreMap, props: Props) {
  if (!map.getLayer("regions-fill")) return;
  const { shading, showShading, focusRegion, focusDistrict } = props;
  const ramp = shading?.ramp ?? [];
  const muted = props.dark ? "rgba(10,17,24,0.55)" : "rgba(246,250,255,0.6)";

  // Country view: regions shaded. Region view: that region's districts shaded,
  // the rest of the country veiled so the focus is obvious.
  map.setPaintProperty(
    "regions-fill",
    "fill-color",
    focusRegion
      ? ["case", ["==", ["get", "code"], focusRegion], "rgba(0,0,0,0)", muted]
      : showShading && ramp.length
        ? fillColor(ramp)
        : "rgba(0,0,0,0)",
  );
  map.setPaintProperty("regions-fill", "fill-opacity", 0.78);
  map.setFilter("districts-fill", focusRegion ? ["==", ["get", "regionCode"], focusRegion] : ["==", ["get", "code"], ""]);
  map.setPaintProperty(
    "districts-fill",
    "fill-color",
    showShading && ramp.length ? fillColor(ramp) : "rgba(0,0,0,0)",
  );
  map.setPaintProperty("districts-fill", "fill-opacity", focusDistrict ? 0.35 : 0.72);
  map.setFilter("districts-line", focusRegion ? ["==", ["get", "regionCode"], focusRegion] : ["==", ["get", "code"], ""]);
  map.setFilter("districts-hover", focusRegion ? ["==", ["get", "regionCode"], focusRegion] : ["==", ["get", "code"], ""]);

  for (const [source, steps] of [
    ["regions", shading?.regions],
    ["districts", shading?.districts],
  ] as const) {
    if (!steps) continue;
    for (const [id, step] of steps) map.setFeatureState({ source, id }, { step: step ?? -1 });
  }
  const features = (collection: AreaCollection | null) => collection?.features ?? [];
  for (const f of features(props.regions)) {
    map.setFeatureState({ source: "regions", id: f.id as number }, { selected: f.properties.code === focusRegion && !focusDistrict });
  }
  for (const f of features(props.districts)) {
    map.setFeatureState({ source: "districts", id: f.id as number }, { selected: f.properties.code === focusDistrict });
  }
}
