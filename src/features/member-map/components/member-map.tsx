"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ListIcon,
  LocateFixedIcon,
  MapPinOffIcon,
  SearchIcon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScopeFilters, type ScopeOptions } from "@/features/membership-insights/components/scope-filters";
import { useDebounced } from "@/features/people/use-people-search";
import { formatCount, formatDateTime } from "@/lib/format";
import { tenantKey } from "@/lib/tenant-key";
import { cn } from "@/lib/utils";

import { indexAreas, loadAreas, searchAreas, type AreaCollection, type AreaProperties } from "../areas";
import { shadeBreaks, shadeOf, shadeRamp } from "../choropleth";
import { indexSpots, marksIn, spotsOf, type Mark } from "../people-layout";
import {
  boundsQuery,
  covers,
  fetchBounds,
  mapQuery,
  PEOPLE_MIN_ZOOM,
  type Bounds,
  type MapAreas,
  type MapFilters,
  type MapPeople,
  type MapPerson,
  type MapSearch,
  type MapUnplaced,
} from "../schemas";
import { MapCanvas, type AreaShading, type FlyTarget, type MapView, type Overlay } from "./map-canvas";
import { AreaBadge, ClusterMark, SpotMark } from "./marks";

type Scope = { orgSlug: string; organizationId: string; sessionId: string };

export type MemberMapProps = {
  scope: Scope;
  initialFilters: MapFilters;
  initialFocus: { region: string | null; district: string | null };
  initialAreas: MapAreas | null;
  options: ScopeOptions;
  can: {
    /** membership_insight.read: area totals and shading. */
    areas: boolean;
    /** person_location.read: people on the map. */
    people: boolean;
    /** residence.update: "Set exact location" from the needs-a-better-location list. */
    place: boolean;
  };
  hrefs: { list: string; personBase: string };
};

class BffError extends Error {
  constructor(
    readonly kind: string,
    readonly code: string | null,
  ) {
    super(kind);
  }
}

async function bff<T>(url: string, init: RequestInit & { signal?: AbortSignal } = {}): Promise<T> {
  const response = await fetch(url, { credentials: "same-origin", cache: "no-store", ...init });
  const body = (await response.json().catch(() => ({}))) as T & { kind?: string; code?: string | null };
  if (!response.ok) throw new BffError(body.kind ?? "unavailable", body.code ?? null);
  return body;
}

function useDarkMode() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  useEffect(() => {
    const observer = new MutationObserver(() => setDark(document.documentElement.classList.contains("dark")));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);
  return dark;
}

function useWide() {
  const [wide, setWide] = useState(() => window.matchMedia("(min-width: 1024px)").matches);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const listener = () => setWide(query.matches);
    query.addEventListener("change", listener);
    return () => query.removeEventListener("change", listener);
  }, []);
  return wide;
}

const PRECISION_NOTE: Record<MapPerson["precision"], string> = {
  EXACT: "Exact pin",
  LOCALITY: "Approximate: shown at the centre of their locality",
};

export default function MemberMap({ scope, initialFilters, initialFocus, initialAreas, options, can, hrefs }: MemberMapProps) {
  const dark = useDarkMode();
  const wide = useWide();
  const [filters, setFilters] = useState<MapFilters>(initialFilters);
  const [focus, setFocus] = useState(initialFocus);
  const [view, setView] = useState<MapView | null>(null);
  const [box, setBox] = useState<Bounds | null>(null);
  const [regions, setRegions] = useState<AreaCollection | null>(null);
  const [districts, setDistricts] = useState<AreaCollection | null>(null);
  const [areasFailed, setAreasFailed] = useState(false);
  const [tilesFailed, setTilesFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [showShading, setShowShading] = useState(true);
  const [showPeople, setShowPeople] = useState(true);
  const [selected, setSelected] = useState<MapPerson | null>(null);
  const [openSpot, setOpenSpot] = useState<string | null>(null);
  const [pulseId, setPulseId] = useState<string | null>(null);
  const [fly, setFly] = useState<{ target: FlyTarget; seq: number } | null>(null);
  const [tab, setTab] = useState<"areas" | "people" | "fix">("areas");
  const [panelOpen, setPanelOpen] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const flySeq = useRef(0);

  const flyTo = useCallback((target: FlyTarget) => {
    flySeq.current += 1;
    setFly({ target, seq: flySeq.current });
  }, []);

  /* ---------------------------------------------------------- boundaries */
  useEffect(() => {
    let alive = true;
    loadAreas("regions")
      .then((data) => alive && setRegions(data))
      .catch(() => alive && setAreasFailed(true));
    // Districts are needed for any focus and for area search; fetch them right after.
    loadAreas("districts")
      .then((data) => alive && setDistricts(data))
      .catch(() => alive && setAreasFailed(true));
    return () => {
      alive = false;
    };
  }, []);
  const areaIndex = useMemo(() => indexAreas(regions, districts), [regions, districts]);

  /* ------------------------------------------------------------ URL state */
  useEffect(() => {
    const params = new URLSearchParams(mapQuery(filters));
    if (focus.region) params.set("region", focus.region);
    if (focus.district) params.set("district", focus.district);
    const query = params.toString();
    window.history.replaceState(window.history.state, "", query ? `${window.location.pathname}?${query}` : window.location.pathname);
  }, [filters, focus]);

  // The first view: the area in the URL, once its shape is known.
  const initialFlown = useRef(false);
  useEffect(() => {
    if (initialFlown.current || !ready) return;
    const area = (focus.district && areaIndex.districts.get(focus.district)) || (focus.region && areaIndex.regions.get(focus.region));
    if (area) {
      initialFlown.current = true;
      flyTo({ kind: "bbox", bbox: area.bbox, maxZoom: 13 });
    } else if (!focus.region && !focus.district) initialFlown.current = true;
  }, [ready, areaIndex, focus, flyTo]);

  /* ------------------------------------------------------------- queries */
  const filterKey = mapQuery(filters);
  const initialKey = mapQuery(initialFilters);
  const areasQuery = useQuery({
    queryKey: tenantKey(scope.organizationId, scope.sessionId, "map-areas", filterKey),
    enabled: can.areas,
    initialData: filterKey === initialKey && initialAreas ? initialAreas : undefined,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    queryFn: ({ signal }) => bff<MapAreas>(`/api/o/${scope.orgSlug}/map/areas${filterKey ? `?${filterKey}` : ""}`, { signal }),
  });
  const areas = areasQuery.data ?? null;

  const zoom = view?.zoom ?? 0;
  const peopleVisible = can.people && showPeople && zoom >= PEOPLE_MIN_ZOOM;

  // Ask for a wider box than the view; only a pan or zoom past it needs a new request.
  if (view && peopleVisible && (!box || !covers(box, view.bounds))) setBox(fetchBounds(view.bounds));

  const peopleQuery = useQuery({
    queryKey: tenantKey(scope.organizationId, scope.sessionId, "map-people", filterKey, box ? Object.values(box).join(",") : ""),
    enabled: peopleVisible && box !== null,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: ({ signal }) => {
      const params = new URLSearchParams(filterKey);
      for (const [k, v] of Object.entries(boundsQuery(box!))) params.set(k, v);
      return bff<MapPeople>(`/api/o/${scope.orgSlug}/map/people?${params.toString()}`, { signal });
    },
  });
  const people = peopleVisible ? (peopleQuery.data ?? null) : null;

  const unplacedQuery = useQuery({
    queryKey: tenantKey(scope.organizationId, scope.sessionId, "map-unplaced"),
    enabled: can.people && tab === "fix",
    staleTime: 60_000,
    queryFn: ({ signal }) => bff<MapUnplaced>(`/api/o/${scope.orgSlug}/map/unplaced?limit=50`, { signal }),
  });

  /* ------------------------------------------------------------- shading */
  const shading = useMemo<AreaShading | null>(() => {
    if (!areas || !regions) return null;
    const style = getComputedStyle(document.documentElement);
    const ramp = shadeRamp(style.getPropertyValue("--primary") || "#206e8c", style.getPropertyValue("--background") || "#ffffff");
    const regionCounts = new Map(areas.regions.map((r) => [r.code, r.count]));
    const districtCounts = new Map(areas.districts.map((d) => [d.code, d.count]));
    const level = focus.region ? areas.districts.filter((d) => d.regionCode === focus.region) : areas.regions;
    const breaks = shadeBreaks(Math.max(0, ...level.map((a) => a.count ?? 0)));
    const steps = (collection: AreaCollection | null, counts: Map<string, number | null>) =>
      new Map((collection?.features ?? []).map((f) => [f.id as number, shadeOf(counts.get(f.properties.code), breaks).step]));
    return { regions: steps(regions, regionCounts), districts: steps(districts, districtCounts), ramp };
    // Dark mode changes the CSS variables the ramp reads.
  }, [areas, regions, districts, focus.region, dark]); // eslint-disable-line react-hooks/exhaustive-deps

  /* --------------------------------------------------------------- marks */
  const spotIndex = useMemo(() => (people ? indexSpots(spotsOf(people.items)) : null), [people]);
  const marks = useMemo<Mark[]>(() => {
    if (!spotIndex || !view) return [];
    const { west, south, east, north } = view.bounds;
    const padX = (east - west) * 0.1;
    const padY = (north - south) * 0.1;
    return marksIn(spotIndex, [west - padX, south - padY, east + padX, north + padY], view.zoom);
  }, [spotIndex, view]);

  const inView = useMemo(() => {
    if (!people || !view) return [];
    const { west, south, east, north } = view.bounds;
    return people.items.filter((p) => p.longitude >= west && p.longitude <= east && p.latitude >= south && p.latitude <= north);
  }, [people, view]);

  /* ------------------------------------------------------------- actions */
  const openArea = useCallback(
    (level: "region" | "district", code: string) => {
      const area = level === "region" ? areaIndex.regions.get(code) : areaIndex.districts.get(code);
      if (!area) return;
      setSelected(null);
      setOpenSpot(null);
      setFocus(level === "region" ? { region: code, district: null } : { region: area.regionCode ?? null, district: code });
      flyTo({ kind: "bbox", bbox: area.bbox, maxZoom: level === "district" ? 13.5 : 10 });
    },
    [areaIndex, flyTo],
  );

  const back = useCallback(() => {
    setSelected(null);
    setOpenSpot(null);
    if (focus.district && focus.region) {
      const region = areaIndex.regions.get(focus.region);
      setFocus({ region: focus.region, district: null });
      if (region) flyTo({ kind: "bbox", bbox: region.bbox, maxZoom: 10 });
    } else {
      setFocus({ region: null, district: null });
      flyTo({ kind: "bbox", bbox: [-3.3, 4.7, 1.2, 11.2], maxZoom: 7 });
    }
  }, [focus, areaIndex, flyTo]);

  const selectPerson = useCallback((person: MapPerson) => {
    setSelected(person);
    setPulseId(null);
  }, []);

  const goToPerson = useCallback(
    (person: MapPerson) => {
      setSelected(person);
      setOpenSpot(null);
      setPulseId(person.personId);
      setSheetOpen(false);
      if (person.districtCode) setFocus({ region: person.regionCode, district: person.districtCode });
      flyTo({ kind: "point", longitude: person.longitude, latitude: person.latitude, zoom: person.precision === "EXACT" ? 16 : 14 });
    },
    [flyTo],
  );

  useEffect(() => {
    if (!pulseId) return;
    const timer = window.setTimeout(() => setPulseId(null), 4000);
    return () => window.clearTimeout(timer);
  }, [pulseId]);

  /* ------------------------------------------------------------ overlays */
  const overlays = useMemo<Overlay[]>(() => {
    if (peopleVisible && people) {
      return marks.map((mark): Overlay => {
        if (mark.kind === "cluster") {
          return {
            id: mark.id,
            longitude: mark.longitude,
            latitude: mark.latitude,
            node: (
              <ClusterMark
                mark={mark}
                onOpen={() => {
                  const next = spotIndex?.index.getClusterExpansionZoom(mark.clusterId) ?? zoom + 2;
                  flyTo({ kind: "point", longitude: mark.longitude, latitude: mark.latitude, zoom: Math.min(next + 0.5, 17) });
                }}
              />
            ),
          };
        }
        const hasSelected = mark.spot.people.some((p) => p.personId === selected?.personId);
        return {
          id: mark.id,
          longitude: mark.longitude,
          latitude: mark.latitude,
          raised: openSpot === mark.spot.key || hasSelected,
          node: (
            <SpotMark
              spot={mark.spot}
              open={openSpot === mark.spot.key}
              selectedId={selected?.personId ?? null}
              pulseId={pulseId}
              onSelect={selectPerson}
              onToggle={setOpenSpot}
            />
          ),
        };
      });
    }
    if (!areas) return [];
    // Area badges: regions in the country view, the focused region's districts inside it.
    const level = focus.region
      ? areas.districts.filter((d) => d.regionCode === focus.region).map((d) => ({ ...d, props: areaIndex.districts.get(d.code), kind: "district" as const }))
      : areas.regions.map((r) => ({ ...r, props: areaIndex.regions.get(r.code), kind: "region" as const }));
    return level
      .filter((a): a is typeof a & { props: AreaProperties } => Boolean(a.props) && a.count !== 0)
      .map((a) => ({
        id: `area-${a.code}`,
        longitude: a.props.label[0],
        latitude: a.props.label[1],
        raised: a.code === focus.district,
        // Suppressed totals (1–4) rank below any shown total.
        priority: a.code === focus.district ? 1e9 : (a.count ?? 2.5),
        node: (
          <AreaBadge
            name={a.props.name}
            label={a.count === null ? "<5" : formatCount(a.count)}
            active={a.code === focus.district || a.code === focus.region}
            compact={a.kind === "district" && zoom < 8.5}
            onOpen={() => openArea(a.kind, a.code)}
          />
        ),
      }));
  }, [peopleVisible, people, marks, areas, focus, areaIndex, zoom, openSpot, selected, pulseId, selectPerson, openArea, flyTo, spotIndex]);

  /* ---------------------------------------------------------------- view */
  const placement = areas?.placement ?? null;
  const focusName = focus.district ? areaIndex.districts.get(focus.district)?.name : focus.region ? areaIndex.regions.get(focus.region)?.name : null;
  const regionName = focus.region ? areaIndex.regions.get(focus.region)?.name : null;

  const panel = (
    <SidePanel
      tab={tab}
      onTab={setTab}
      can={can}
      areas={areas}
      areaIndex={areaIndex}
      focus={focus}
      onArea={openArea}
      peopleVisible={peopleVisible}
      inView={inView}
      truncated={people?.truncated ?? false}
      loadingPeople={peopleQuery.isFetching}
      onPerson={goToPerson}
      unplaced={unplacedQuery.data ?? null}
      unplacedLoading={unplacedQuery.isLoading}
      unplacedFailed={unplacedQuery.isError}
      personBase={hrefs.personBase}
      zoomIn={() => {
        if (focus.district) {
          const area = areaIndex.districts.get(focus.district);
          if (area) flyTo({ kind: "bbox", bbox: area.bbox, maxZoom: 13.5 });
        }
      }}
    />
  );

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <MapSearch scope={scope} canPeople={can.people} areaIndex={areaIndex} onArea={openArea} onPerson={goToPerson} />
        <ScopeFilters value={filters} options={options} onChange={(next) => setFilters(next)} className="min-w-0 flex-1" />
      </div>

      <div className="relative isolate h-[calc(100dvh-15rem)] min-h-[420px] overflow-hidden rounded-xl border bg-muted lg:flex lg:h-[calc(100dvh-13rem)]">
        {wide && panelOpen ? (
          <aside aria-label="Map list" className="relative z-10 flex w-[340px] shrink-0 flex-col border-r bg-background">
            {panel}
          </aside>
        ) : null}

        <div className="relative min-w-0 flex-1 max-lg:h-full">
          <MapCanvas
            dark={dark}
            regions={regions}
            districts={districts}
            shading={shading}
            showShading={showShading && can.areas}
            focusRegion={focus.region}
            focusDistrict={focus.district}
            overlays={overlays}
            fly={fly}
            onView={setView}
            onAreaClick={(level, code) => {
              if (focus.region && level === "region" && code !== focus.region) openArea("region", code);
              else if (!focus.region && level === "region") openArea("region", code);
              else if (focus.region && level === "district") openArea("district", code);
            }}
            onBackgroundClick={() => {
              setOpenSpot(null);
              setSelected(null);
            }}
            onReady={() => setReady(true)}
            onTilesFailed={() => setTilesFailed(true)}
          />

          {/* Top bar: where you are, back, layers. */}
          <div className="pointer-events-none absolute inset-x-2 top-2 z-10 flex items-start justify-between gap-2">
            <div className="pointer-events-auto flex min-w-0 items-center gap-1 rounded-lg border bg-popover/95 p-1 shadow-sm backdrop-blur-sm">
              {wide ? (
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  onClick={() => setPanelOpen((o) => !o)}
                  aria-label={panelOpen ? "Hide the list" : "Show the list"}
                  aria-expanded={panelOpen}
                >
                  {panelOpen ? <ChevronLeftIcon aria-hidden /> : <ChevronRightIcon aria-hidden />}
                </Button>
              ) : (
                <Button variant="ghost" size="sm" className="h-9" onClick={() => setSheetOpen(true)}>
                  <ListIcon aria-hidden /> List
                </Button>
              )}
              <nav aria-label="Map area" className="flex min-w-0 items-center gap-1 px-1 text-sm">
                {focus.region ? (
                  <button type="button" onClick={() => { setFocus({ region: null, district: null }); flyTo({ kind: "bbox", bbox: [-3.3, 4.7, 1.2, 11.2], maxZoom: 7 }); }} className="cursor-pointer rounded-sm text-muted-foreground underline-offset-2 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring">
                    Ghana
                  </button>
                ) : (
                  <span className="font-medium">Ghana</span>
                )}
                {regionName ? (
                  <>
                    <span aria-hidden className="text-muted-foreground">/</span>
                    {focus.district ? (
                      <button type="button" onClick={back} className="cursor-pointer truncate rounded-sm text-muted-foreground underline-offset-2 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring">
                        {regionName}
                      </button>
                    ) : (
                      <span className="truncate font-medium" aria-current="location">{regionName}</span>
                    )}
                  </>
                ) : null}
                {focus.district && focusName ? (
                  <>
                    <span aria-hidden className="text-muted-foreground">/</span>
                    <span className="truncate font-medium" aria-current="location">{focusName}</span>
                  </>
                ) : null}
              </nav>
            </div>
            <div className="pointer-events-auto flex flex-col gap-1 rounded-lg border bg-popover/95 p-2 text-sm shadow-sm backdrop-blur-sm">
              {can.areas ? (
                <label className="flex cursor-pointer items-center justify-between gap-3">
                  <span>Shading</span>
                  <Switch checked={showShading} onCheckedChange={setShowShading} aria-label="Shade areas by number of people" />
                </label>
              ) : null}
              {can.people ? (
                <label className="flex cursor-pointer items-center justify-between gap-3">
                  <span>People</span>
                  <Switch checked={showPeople} onCheckedChange={setShowPeople} aria-label="Show people when zoomed in" />
                </label>
              ) : null}
            </div>
          </div>

          {/* Legend for the shading. */}
          {can.areas && showShading && shading && !peopleVisible ? (
            <Legend ramp={shading.ramp} level={focus.region ? "district" : "region"} />
          ) : null}

          {/* Selected person. */}
          {selected ? (
            <PersonCard
              person={selected}
              districtName={selected.districtCode ? areaIndex.districts.get(selected.districtCode)?.name ?? null : null}
              regionName={selected.regionCode ? areaIndex.regions.get(selected.regionCode)?.name ?? null : null}
              href={`${hrefs.personBase}/${selected.personId}`}
              canPlace={can.place}
              onClose={() => setSelected(null)}
            />
          ) : null}

          {/* Notices. */}
          <div className="pointer-events-none absolute inset-x-2 top-16 z-10 flex flex-col items-center gap-2" role="status" aria-live="polite">
            {can.people && showPeople && !peopleVisible && ready && zoom > 0 ? (
              <p className="pointer-events-auto rounded-full border bg-popover/95 px-3 py-1.5 text-sm shadow-sm backdrop-blur-sm">
                <LocateFixedIcon aria-hidden className="mr-1.5 inline size-4 align-[-3px]" />
                Zoom in to a town to see people
              </p>
            ) : null}
            {people?.truncated ? (
              <p className="pointer-events-auto rounded-full border border-warning bg-warning-surface px-3 py-1.5 text-sm shadow-sm">
                Showing the first {formatCount(people.items.length)}. Zoom in to see everyone here.
              </p>
            ) : null}
            {peopleQuery.isError && peopleVisible ? (
              <p className="pointer-events-auto rounded-full border border-destructive bg-destructive-surface px-3 py-1.5 text-sm shadow-sm">
                {peopleQuery.error instanceof BffError && peopleQuery.error.kind === "forbidden"
                  ? "You can't see people on the map."
                  : "People could not be loaded. Try again in a moment."}
              </p>
            ) : null}
            {tilesFailed ? (
              <p className="pointer-events-auto rounded-full border bg-popover/95 px-3 py-1.5 text-sm shadow-sm">
                The street map is not loading. Use the list to browse areas and people.
              </p>
            ) : null}
            {areasFailed ? (
              <p className="pointer-events-auto rounded-full border border-destructive bg-destructive-surface px-3 py-1.5 text-sm shadow-sm">
                Area outlines could not be loaded. Reload the page to try again.
              </p>
            ) : null}
          </div>

          {/* Status strip. */}
          <StatusStrip
            placement={placement}
            peopleVisible={peopleVisible}
            inView={inView}
            loading={peopleQuery.isFetching || areasQuery.isFetching}
            generatedAt={areas?.generatedAt ?? null}
          />
        </div>

        {!ready ? (
          <div className="absolute inset-0 z-20 grid place-items-center bg-muted/60" role="status">
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              <Spinner /> Loading the map…
            </span>
          </div>
        ) : null}
      </div>

      {!wide ? (
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetContent side="bottom" className="max-h-[75dvh] gap-0 p-0">
            <SheetHeader className="border-b">
              <SheetTitle>{focusName ?? "Ghana"}</SheetTitle>
            </SheetHeader>
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{panel}</div>
          </SheetContent>
        </Sheet>
      ) : null}

      {!wide && peopleVisible && inView.length > 0 ? (
        <CardStrip people={inView} selectedId={selected?.personId ?? null} onPerson={goToPerson} />
      ) : null}
    </div>
  );
}

/* ================================================================ pieces */

function Legend({ ramp, level }: { ramp: string[]; level: "region" | "district" }) {
  return (
    <div className="pointer-events-none absolute bottom-12 left-2 z-10 rounded-lg border bg-popover/95 px-2.5 py-2 text-xs shadow-sm backdrop-blur-sm max-sm:hidden">
      <p className="mb-1 font-medium">People by {level}</p>
      <div className="flex items-center gap-1.5">
        <span className="text-muted-foreground">Fewer</span>
        <span className="flex overflow-hidden rounded-sm border">
          {ramp.map((color) => (
            <span key={color} className="block h-3 w-5" style={{ backgroundColor: color }} />
          ))}
        </span>
        <span className="text-muted-foreground">More</span>
      </div>
      <p className="mt-1 text-muted-foreground">“&lt;5” keeps small numbers private</p>
    </div>
  );
}

function StatusStrip({
  placement,
  peopleVisible,
  inView,
  loading,
  generatedAt,
}: {
  placement: MapAreas["placement"] | null;
  peopleVisible: boolean;
  inView: MapPerson[];
  loading: boolean;
  generatedAt: string | null;
}) {
  const approximate = inView.filter((p) => p.precision === "LOCALITY").length;
  return (
    <div className="absolute inset-x-0 bottom-0 z-10 flex flex-wrap items-center gap-x-4 gap-y-1 border-t bg-background/95 px-3 py-1.5 pr-12 text-xs text-muted-foreground backdrop-blur-sm sm:pr-36">
      {peopleVisible ? (
        <span>
          <strong className="font-semibold text-foreground tabular-nums">{formatCount(inView.length)}</strong> in view
          {approximate ? <> · {formatCount(approximate)} approximate</> : null}
        </span>
      ) : null}
      {placement ? (
        <span className="max-sm:hidden">
          <strong className="font-semibold text-foreground tabular-nums">{formatCount(placement.exact)}</strong> exact pins ·{" "}
          <span className="tabular-nums">{formatCount(placement.locality)}</span> by locality ·{" "}
          <span className="tabular-nums">{formatCount(placement.district + placement.notPlaced)}</span> need a better location
          {placement.hidden ? <> · <span className="tabular-nums">{formatCount(placement.hidden)}</span> hidden from the map</> : null}
        </span>
      ) : null}
      {generatedAt ? <span className="max-md:hidden">Counted {formatDateTime(generatedAt)}</span> : null}
      {loading ? <Spinner className="size-3" aria-label="Updating" /> : null}
    </div>
  );
}

function PersonCard({
  person,
  districtName,
  regionName,
  href,
  canPlace,
  onClose,
}: {
  person: MapPerson;
  districtName: string | null;
  regionName: string | null;
  href: string;
  canPlace: boolean;
  onClose: () => void;
}) {
  const place = [person.localityName, districtName, regionName].filter(Boolean).join(", ");
  return (
    <section
      aria-label={person.fullName}
      className="absolute z-20 rounded-xl border bg-popover p-4 text-popover-foreground shadow-lg max-lg:inset-x-2 max-lg:bottom-10 lg:top-14 lg:right-2 lg:w-80"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-heading text-base font-semibold">{person.fullName}</h2>
          {person.memberCode || person.status ? (
            <p className="text-sm text-muted-foreground">
              {[person.memberCode ? `Member ${person.memberCode}` : null, person.status ? statusLabel(person.status) : null]
                .filter(Boolean)
                .join(" · ")}
            </p>
          ) : null}
        </div>
        <Button variant="ghost" size="icon" className="-mt-1 -mr-1 size-8" onClick={onClose} aria-label="Close">
          <XIcon aria-hidden />
        </Button>
      </div>
      <dl className="mt-3 grid gap-1 text-sm">
        {place ? (
          <div>
            <dt className="sr-only">Lives in</dt>
            <dd>{place}</dd>
          </div>
        ) : null}
        <div>
          <dt className="sr-only">Location</dt>
          <dd className={cn("text-muted-foreground", person.precision === "LOCALITY" && "italic")}>{PRECISION_NOTE[person.precision]}</dd>
        </div>
      </dl>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button asChild size="sm">
          <Link href={href}>Open profile</Link>
        </Button>
        {canPlace && person.precision === "LOCALITY" ? (
          <Button asChild size="sm" variant="outline">
            <Link href={`${href}/details?residence=pin`}>Set exact location</Link>
          </Button>
        ) : null}
      </div>
    </section>
  );
}

function statusLabel(status: NonNullable<MapPerson["status"]>) {
  return status === "ACTIVE" ? "Active member" : status === "PENDING" ? "Registration pending" : "Former member";
}

function CardStrip({ people, selectedId, onPerson }: { people: MapPerson[]; selectedId: string | null; onPerson: (p: MapPerson) => void }) {
  const shown = [...people].sort((a, b) => a.fullName.localeCompare(b.fullName)).slice(0, 60);
  return (
    <ul aria-label="People in view" className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
      {shown.map((person) => (
        <li key={person.personId} className="snap-start">
          <button
            type="button"
            onClick={() => onPerson(person)}
            aria-pressed={selectedId === person.personId}
            className={cn(
              "flex w-44 cursor-pointer flex-col items-start rounded-lg border bg-card px-3 py-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring",
              selectedId === person.personId && "border-primary",
            )}
          >
            <span className="w-full truncate text-sm font-medium">{person.fullName}</span>
            <span className="w-full truncate text-xs text-muted-foreground">
              {person.precision === "LOCALITY" ? `${person.localityName ?? "Locality"} (approximate)` : "Exact pin"}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------ side panel */

/** The stock trigger's 60% text fails contrast on the muted track; use the token. */
const TAB = "text-muted-foreground data-active:text-foreground";

function SidePanel({
  tab,
  onTab,
  can,
  areas,
  areaIndex,
  focus,
  onArea,
  peopleVisible,
  inView,
  truncated,
  loadingPeople,
  onPerson,
  unplaced,
  unplacedLoading,
  unplacedFailed,
  personBase,
  zoomIn,
}: {
  tab: "areas" | "people" | "fix";
  onTab: (tab: "areas" | "people" | "fix") => void;
  can: MemberMapProps["can"];
  areas: MapAreas | null;
  areaIndex: ReturnType<typeof indexAreas>;
  focus: { region: string | null; district: string | null };
  onArea: (level: "region" | "district", code: string) => void;
  peopleVisible: boolean;
  inView: MapPerson[];
  truncated: boolean;
  loadingPeople: boolean;
  onPerson: (person: MapPerson) => void;
  unplaced: MapUnplaced | null;
  unplacedLoading: boolean;
  unplacedFailed: boolean;
  personBase: string;
  zoomIn: () => void;
}) {
  return (
    <Tabs value={tab} onValueChange={(v) => onTab(v as typeof tab)} className="flex min-h-0 flex-1 flex-col gap-0">
      <TabsList className="m-2 grid grid-cols-3">
        <TabsTrigger value="areas" className={TAB}>
          Areas
        </TabsTrigger>
        <TabsTrigger value="people" disabled={!can.people} className={TAB}>
          In view
        </TabsTrigger>
        <TabsTrigger value="fix" disabled={!can.people} className={TAB}>
          To fix
        </TabsTrigger>
      </TabsList>

      <TabsContent value="areas" className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {can.areas ? (
          areas ? (
            <AreaRollCall areas={areas} areaIndex={areaIndex} focus={focus} onArea={onArea} />
          ) : (
            <p className="p-3 text-sm text-muted-foreground">Loading areas…</p>
          )
        ) : (
          <p className="p-3 text-sm text-muted-foreground">Area totals need permission to read membership statistics.</p>
        )}
      </TabsContent>

      <TabsContent value="people" className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {!peopleVisible ? (
          <div className="flex flex-col items-start gap-2 p-3 text-sm text-muted-foreground">
            <p>Zoom in to a town to list the people there.</p>
            {focus.district ? (
              <Button size="sm" variant="outline" onClick={zoomIn}>
                Zoom to this district
              </Button>
            ) : null}
          </div>
        ) : inView.length === 0 ? (
          <p className="p-3 text-sm text-muted-foreground">{loadingPeople ? "Loading people…" : "Nobody placed here matches these filters."}</p>
        ) : (
          <>
            <p className="px-2 pb-1 text-xs text-muted-foreground">
              {formatCount(inView.length)} {inView.length === 1 ? "person" : "people"}
              {truncated ? " (zoom in for more)" : ""}
            </p>
            <ul className="flex flex-col">
              {[...inView]
                .sort((a, b) => a.fullName.localeCompare(b.fullName))
                .slice(0, 300)
                .map((person) => (
                  <li key={person.personId}>
                    <button
                      type="button"
                      onClick={() => onPerson(person)}
                      className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-2 text-left text-sm outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring"
                    >
                      <span className="truncate">{person.fullName}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {person.precision === "LOCALITY" ? `${person.localityName ?? ""} ≈` : "pin"}
                      </span>
                    </button>
                  </li>
                ))}
            </ul>
          </>
        )}
      </TabsContent>

      <TabsContent value="fix" className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {unplacedLoading ? (
          <p className="p-3 text-sm text-muted-foreground">Loading…</p>
        ) : unplacedFailed || !unplaced ? (
          <p className="p-3 text-sm text-muted-foreground">This list could not be loaded.</p>
        ) : unplaced.items.length === 0 ? (
          <p className="p-3 text-sm text-muted-foreground">Everyone on the map has an exact pin.</p>
        ) : (
          <>
            <p className="px-2 pb-2 text-xs text-muted-foreground">
              {formatCount(unplaced.total)} {unplaced.total === 1 ? "person has" : "people have"} no exact pin. Best known place first.
            </p>
            <ul className="flex flex-col gap-0.5">
              {unplaced.items.map((item) => (
                <li key={item.personId} className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent">
                  <span className="min-w-0">
                    <span className="block truncate">{item.fullName}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {item.precision === "NONE" ? (
                        <>
                          <MapPinOffIcon aria-hidden className="mr-1 inline size-3 align-[-2px]" />
                          No residence recorded
                        </>
                      ) : (
                        `${item.placeName ?? "Unknown"} · ${item.precision === "LOCALITY" ? "locality" : item.precision === "DISTRICT" ? "district only" : "region only"}`
                      )}
                    </span>
                  </span>
                  {unplaced.canPlace ? (
                    <Button asChild size="sm" variant="ghost" className="shrink-0">
                      <Link href={`${personBase}/${item.personId}/details?residence=pin`} aria-label={`Set the exact location of ${item.fullName}`}>
                        Place
                      </Link>
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          </>
        )}
      </TabsContent>
    </Tabs>
  );
}

/** Every region with its total; the focused region opens to its districts. */
function AreaRollCall({
  areas,
  areaIndex,
  focus,
  onArea,
}: {
  areas: MapAreas;
  areaIndex: ReturnType<typeof indexAreas>;
  focus: { region: string | null; district: string | null };
  onArea: (level: "region" | "district", code: string) => void;
}) {
  const counts = new Map(areas.regions.map((r) => [r.code, r.count]));
  const regions = [...areaIndex.regions.values()]
    // A suppressed total (1–4) is null and must stay "<5", never become 0.
    .map((r) => ({ ...r, count: counts.has(r.code) ? (counts.get(r.code) ?? null) : 0 }))
    .sort((a, b) => (b.count ?? 2.5) - (a.count ?? 2.5) || a.name.localeCompare(b.name));
  const label = (count: number | null) => (count === null ? "<5" : formatCount(count));
  return (
    <ul className="flex flex-col">
      {regions.map((region) => {
        const open = focus.region === region.code;
        const districts = open
          ? areas.districts
              .filter((d) => d.regionCode === region.code)
              .map((d) => ({ ...d, name: areaIndex.districts.get(d.code)?.name ?? d.code }))
              .sort((a, b) => (b.count ?? 2.5) - (a.count ?? 2.5) || a.name.localeCompare(b.name))
          : [];
        return (
          <li key={region.code}>
            <button
              type="button"
              onClick={() => onArea("region", region.code)}
              aria-expanded={open}
              aria-current={open && !focus.district ? "location" : undefined}
              className={cn(
                "flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-2 text-left text-sm outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring",
                open && "font-semibold",
                region.count === 0 && "text-muted-foreground",
              )}
            >
              <span className="truncate">{region.name}</span>
              <span className="shrink-0 tabular-nums">{label(region.count)}</span>
            </button>
            {open ? (
              <ul className="mb-1 ml-3 border-l pl-1">
                {districts.length === 0 ? <li className="px-2 py-1.5 text-xs text-muted-foreground">Nobody recorded by district here.</li> : null}
                {districts.map((d) => (
                  <li key={d.code}>
                    <button
                      type="button"
                      onClick={() => onArea("district", d.code)}
                      aria-current={focus.district === d.code ? "location" : undefined}
                      className={cn(
                        "flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring",
                        focus.district === d.code && "bg-accent font-semibold",
                      )}
                    >
                      <span className="truncate">{d.name}</span>
                      <span className="shrink-0 tabular-nums">{label(d.count)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

/* ---------------------------------------------------------------- search */

function MapSearch({
  scope,
  canPeople,
  areaIndex,
  onArea,
  onPerson,
}: {
  scope: Scope;
  canPeople: boolean;
  areaIndex: ReturnType<typeof indexAreas>;
  onArea: (level: "region" | "district", code: string) => void;
  onPerson: (person: MapPerson) => void;
}) {
  const [input, setInput] = useState("");
  const [open, setOpen] = useState(false);
  const term = useDebounced(input.trim(), 250);
  const areaMatches = useMemo(() => searchAreas(areaIndex, term), [areaIndex, term]);
  const peopleQuery = useQuery({
    queryKey: tenantKey(scope.organizationId, scope.sessionId, "map-search", term),
    enabled: canPeople && term.length >= 2 && term.length <= 100,
    staleTime: 30_000,
    queryFn: ({ signal }) =>
      bff<MapSearch>(`/api/o/${scope.orgSlug}/map/search`, {
        method: "POST",
        signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: term }),
      }),
  });
  const people = term.length >= 2 ? (peopleQuery.data?.items ?? []) : [];
  const showList = open && term.length >= 2;
  const close = () => {
    setOpen(false);
    setInput("");
  };

  return (
    <div className="relative w-full sm:w-80">
      <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        value={input}
        onChange={(e) => {
          setInput(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Escape") close();
        }}
        placeholder={canPeople ? "Find a person, district or region" : "Find a district or region"}
        role="combobox"
        aria-autocomplete="list"
        aria-label={canPeople ? "Find a person, district or region on the map" : "Find a district or region on the map"}
        aria-expanded={showList}
        aria-controls="map-search-results"
        autoComplete="off"
        maxLength={100}
        className="h-11 pl-9 lg:h-9"
      />
      {showList ? (
        <div
          id="map-search-results"
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-80 overflow-y-auto rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg"
          onKeyDown={(e) => {
            if (e.key === "Escape") close();
          }}
        >
          {areaMatches.length > 0 ? (
            <SearchGroup heading="Areas">
              {areaMatches.map((area) => (
                <SearchItem
                  key={area.code}
                  onClick={() => {
                    onArea(area.level, area.code);
                    close();
                  }}
                  primary={area.name}
                  secondary={area.level === "region" ? "Region" : `District · ${areaIndex.regions.get(area.regionCode ?? "")?.name ?? ""}`}
                />
              ))}
            </SearchGroup>
          ) : null}
          {canPeople ? (
            <SearchGroup heading="People">
              {peopleQuery.isFetching && people.length === 0 ? <p className="px-2 py-1.5 text-sm text-muted-foreground">Searching…</p> : null}
              {!peopleQuery.isFetching && people.length === 0 ? (
                <p className="px-2 py-1.5 text-sm text-muted-foreground">Nobody on the map by that name.</p>
              ) : null}
              {people.map((person) => (
                <SearchItem
                  key={person.personId}
                  onClick={() => {
                    onPerson(person);
                    close();
                  }}
                  icon={<UsersIcon aria-hidden className="size-4 text-muted-foreground" />}
                  primary={person.fullName}
                  secondary={[person.memberCode, person.precision === "LOCALITY" ? `${person.localityName ?? "Locality"} (approximate)` : "Exact pin"]
                    .filter(Boolean)
                    .join(" · ")}
                />
              ))}
            </SearchGroup>
          ) : null}
          {areaMatches.length === 0 && !canPeople ? <p className="px-2 py-1.5 text-sm text-muted-foreground">No area by that name.</p> : null}
        </div>
      ) : null}
    </div>
  );
}

function SearchGroup({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={heading} className="py-1">
      <p className="px-2 pb-1 text-xs font-medium text-muted-foreground">{heading}</p>
      {children}
    </div>
  );
}

function SearchItem({ primary, secondary, icon, onClick }: { primary: string; secondary?: string; icon?: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-left text-sm outline-none hover:bg-accent focus-visible:bg-accent focus-visible:ring-3 focus-visible:ring-ring"
    >
      {icon}
      <span className="min-w-0">
        <span className="block truncate">{primary}</span>
        {secondary ? <span className="block truncate text-xs text-muted-foreground">{secondary}</span> : null}
      </span>
    </button>
  );
}
