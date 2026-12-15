"use client";

import { MapPinIcon, TriangleAlertIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

import { FormError } from "@/components/patterns/form-error";
import { newIdempotencyKey, useActionHandler } from "@/components/patterns/use-server-action";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { containsPoint, loadAreas } from "@/features/member-map/areas";
import type { ActionFailure } from "@/lib/action-result";

import { updateResidenceAction } from "../actions";
import type { Residence, ResidenceMapPatch, ResidencePoint } from "../residence";

const PinPicker = dynamic(() => import("./residence-pin-picker"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center text-sm text-muted-foreground" role="status">
      <span className="flex items-center gap-2">
        <Spinner /> Loading the map…
      </span>
    </div>
  ),
});

type Scope = { orgSlug: string };

/**
 * The map part of a residence (MP-6b, V04-ADR-047): an exact pin and "hide
 * from the map". The API keeps the pin only while the place stays the same;
 * coordinates never appear in the audit trail.
 */
export function ResidenceMapDialog({
  scope,
  personId,
  personName,
  residence,
  autoOpen,
}: {
  scope: Scope;
  personId: string;
  personName: string;
  residence: Residence;
  /** Opened from the member map ("Set exact location"). */
  autoOpen: boolean;
}) {
  const [open, setOpen] = useState(autoOpen);
  const [point, setPoint] = useState<ResidencePoint | null>(residence.point);
  const [hidden, setHidden] = useState(residence.mapHidden);
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  const [saving, setSaving] = useState(false);
  const [key, setKey] = useState(newIdempotencyKey);
  const [start, setStart] = useState<[number, number, number, number] | null>(null);
  const [outside, setOutside] = useState<string | null>(null);
  const handle = useActionHandler();

  // Start at the residence's district (or region), and warn when the pin falls outside it.
  const districtCode = residence.district?.code ?? null;
  const regionCode = residence.region?.code ?? null;
  useEffect(() => {
    if (!open) return;
    let alive = true;
    const kind = districtCode ? "districts" : "regions";
    const code = districtCode ?? regionCode;
    if (!code) return;
    loadAreas(kind)
      .then((areas) => {
        if (!alive) return;
        const area = areas.features.find((f) => f.properties.code === code);
        if (!area) return;
        setStart(area.properties.bbox);
        if (point && !containsPoint(area.geometry, point.longitude, point.latitude)) setOutside(area.properties.name);
        else setOutside(null);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [open, districtCode, regionCode, point]);

  const reset = () => {
    setPoint(residence.point);
    setHidden(residence.mapHidden);
    setFailure(null);
  };

  const patch: ResidenceMapPatch = {};
  const samePoint =
    (point === null && residence.point === null) ||
    (point !== null && residence.point !== null && point.latitude === residence.point.latitude && point.longitude === residence.point.longitude);
  if (!samePoint) patch.point = point;
  if (hidden !== residence.mapHidden) patch.mapHidden = hidden;
  const dirty = Object.keys(patch).length > 0;
  const placed = Boolean(residence.region || residence.district || residence.locality || residence.localityText);

  async function save() {
    if (!dirty) {
      setOpen(false);
      return;
    }
    setSaving(true);
    setFailure(null);
    const result = await handle(
      () => updateResidenceAction(scope.orgSlug, personId, patch, key),
      patch.point === null ? "Pin removed." : "Map location saved.",
    );
    setSaving(false);
    if (result.ok) {
      setKey(newIdempotencyKey());
      setOpen(false);
    } else setFailure(result);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (saving) return;
        setOpen(next);
        if (next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant="outline">
          <MapPinIcon aria-hidden /> {residence.point ? "Move pin" : "Set exact location"}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Exact location</DialogTitle>
          <DialogDescription>
            Click the map where {personName} lives, then drag the pin to adjust it. Only people allowed to see the member map
            will see it.
          </DialogDescription>
        </DialogHeader>
        {failure ? <FormError message={failure.message} correlationId={failure.correlationId} /> : null}
        {!placed ? (
          <p className="rounded-md border border-warning bg-warning-surface px-3 py-2 text-sm">
            Record the region, district or locality first, so the map can start in the right place.
          </p>
        ) : null}
        <div className="relative h-[min(56dvh,420px)] overflow-hidden rounded-lg border bg-muted">
          <PinPicker value={point} start={start} onChange={setPoint} label={`Home of ${personName}`} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <p className="text-muted-foreground tabular-nums" aria-live="polite">
            {point ? `Pin at ${point.latitude.toFixed(5)}, ${point.longitude.toFixed(5)}` : "No pin yet"}
          </p>
          {point ? (
            <Button type="button" variant="ghost" size="sm" onClick={() => setPoint(null)}>
              Remove pin
            </Button>
          ) : null}
        </div>
        {outside && point ? (
          <p className="flex items-start gap-2 rounded-md border border-warning bg-warning-surface px-3 py-2 text-sm" role="status">
            <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
            This pin is outside {outside}, where the residence is recorded. Check the pin or the district.
          </p>
        ) : null}
        <label className="flex cursor-pointer items-start justify-between gap-4 rounded-lg border p-3">
          <span className="flex flex-col gap-0.5">
            <span className="text-sm font-medium">Hide from the map</span>
            <span className="text-sm text-muted-foreground">
              {personName} still counts in area totals, but is never shown as a face or found by map search.
            </span>
          </span>
          <Switch checked={hidden} onCheckedChange={setHidden} aria-label="Hide from the member map" />
        </label>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={saving}>
            Cancel
          </Button>
          <Button type="button" onClick={save} disabled={saving}>
            {saving ? <Spinner /> : null}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
