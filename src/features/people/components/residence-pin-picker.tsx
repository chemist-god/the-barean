"use client";

import "maplibre-gl/dist/maplibre-gl.css";

import maplibregl from "maplibre-gl";
import { useEffect, useLayoutEffect, useRef } from "react";

import { AREA_ATTRIBUTION, GHANA_BOUNDS, GHANA_VIEW } from "@/features/member-map/areas";
import { MAP_STYLE_DARK_URL, MAP_STYLE_URL } from "@/lib/map-tiles";

import { residencePoint, type ResidencePoint } from "../residence";

/**
 * A map to drop or drag one pin. Click (or tap) to place it; drag to adjust;
 * arrow keys nudge the focused pin by about 5 m. Starts at the current pin, or
 * the residence's district or region, or Ghana.
 */
export default function ResidencePinPicker({
  value,
  start,
  onChange,
  label,
}: {
  value: ResidencePoint | null;
  /** Where to look first when there is no pin yet. */
  start: [number, number, number, number] | null;
  onChange: (point: ResidencePoint) => void;
  label: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const changeRef = useRef(onChange);
  useLayoutEffect(() => {
    changeRef.current = onChange;
  });
  const initial = useRef({ value, start });

  useEffect(() => {
    if (!container.current) return;
    const dark = document.documentElement.classList.contains("dark");
    const { value: first, start: area } = initial.current;
    const map = new maplibregl.Map({
      container: container.current,
      style: dark ? MAP_STYLE_DARK_URL : MAP_STYLE_URL,
      ...(first ? { center: [first.longitude, first.latitude] as [number, number], zoom: 16 } : { bounds: area ?? GHANA_VIEW }),
      fitBoundsOptions: { padding: 24 },
      maxBounds: GHANA_BOUNDS,
      maxZoom: 19,
      attributionControl: { compact: true, customAttribution: AREA_ATTRIBUTION },
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
    });
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation();
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
    mapRef.current = map;

    const place = (lng: number, lat: number) => {
      const point = residencePoint(lat, lng);
      if (!point) return;
      changeRef.current(point);
    };
    map.on("click", (event) => place(event.lngLat.lng, event.lngLat.lat));
    return () => {
      markerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // The district's outline arrives after the map: look there while there is no pin.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !start || initial.current.value) return;
    map.fitBounds(start, { padding: 24, duration: 0 });
  }, [start]);

  // Keep one draggable marker in step with the value.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!value) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    if (!markerRef.current) {
      const marker = new maplibregl.Marker({ draggable: true, color: getComputedStyle(document.documentElement).getPropertyValue("--primary").trim() || "#206e8c" })
        .setLngLat([value.longitude, value.latitude])
        .addTo(map);
      const element = marker.getElement();
      element.tabIndex = 0;
      element.setAttribute("role", "button");
      element.setAttribute("aria-label", `${label}. Use the arrow keys to move it`);
      element.addEventListener("keydown", (event) => {
        const step = 0.00005; // about 5 m
        const at = marker.getLngLat();
        const moves: Record<string, [number, number]> = {
          ArrowUp: [0, step],
          ArrowDown: [0, -step],
          ArrowLeft: [-step, 0],
          ArrowRight: [step, 0],
        };
        const move = moves[event.key];
        if (!move) return;
        event.preventDefault();
        const point = residencePoint(at.lat + move[1], at.lng + move[0]);
        if (point) changeRef.current(point);
      });
      marker.on("dragend", () => {
        const at = marker.getLngLat();
        const point = residencePoint(at.lat, at.lng);
        if (point) changeRef.current(point);
        else marker.setLngLat([value.longitude, value.latitude]);
      });
      markerRef.current = marker;
    } else {
      markerRef.current.setLngLat([value.longitude, value.latitude]);
    }
  }, [value, label]);

  return <div ref={container} className="h-full w-full" />;
}
