"use client";

import { cn } from "@/lib/utils";
import { formatCount } from "@/lib/format";

import { initials, ringOffsets, SIDE_BY_SIDE, type Mark, type Spot } from "../people-layout";
import type { MapPerson } from "../schemas";

/**
 * What the map draws for people and areas. Each is a button. An exact pin has
 * a solid ring; a person placed only by their locality has a dashed ring and
 * the group says "approximate", so nobody mistakes a town centre for a house.
 * Initials stand in for headshots until profile photos exist.
 */

const FACE = "size-9 text-[0.8125rem]";

/** A stable, theme-safe tint per person: two brand tones, never colour-only meaning. */
function tone(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h) % 2 === 0 ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground";
}

export function Face({
  person,
  selected,
  pulse,
  onSelect,
  className,
}: {
  person: MapPerson;
  selected?: boolean;
  pulse?: boolean;
  onSelect: (person: MapPerson) => void;
  className?: string;
}) {
  const approximate = person.precision === "LOCALITY";
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onSelect(person);
      }}
      aria-label={`${person.fullName}${approximate ? `, approximate: ${person.localityName ?? "locality"}` : ", exact pin"}`}
      aria-pressed={selected}
      className={cn(
        "relative grid shrink-0 cursor-pointer place-items-center rounded-full font-semibold shadow-sm ring-offset-2 ring-offset-background transition-transform outline-none select-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:hover:scale-110",
        FACE,
        tone(person.personId),
        approximate ? "border-2 border-dashed border-background" : "border-2 border-background",
        selected && "ring-3 ring-ring",
        className,
      )}
    >
      <span aria-hidden>{initials(person.fullName)}</span>
      {pulse ? (
        <span aria-hidden className="pointer-events-none absolute -inset-1 rounded-full border-2 border-primary motion-safe:animate-ping" />
      ) : null}
    </button>
  );
}

/** A spot: one face, up to four side by side, or a stack that opens as a ring. */
export function SpotMark({
  spot,
  open,
  selectedId,
  pulseId,
  onSelect,
  onToggle,
}: {
  spot: Spot;
  open: boolean;
  selectedId: string | null;
  pulseId: string | null;
  onSelect: (person: MapPerson) => void;
  onToggle: (key: string | null) => void;
}) {
  const approximate = spot.precision === "LOCALITY";
  const count = spot.people.length;
  const place = approximate ? (spot.localityName ?? "This locality") : null;

  if (count === 1 && !approximate) {
    const person = spot.people[0];
    return <Face person={person} selected={selectedId === person.personId} pulse={pulseId === person.personId} onSelect={onSelect} />;
  }

  if (count > SIDE_BY_SIDE && open) {
    const offsets = ringOffsets(count);
    return (
      <div role="group" aria-label={`${formatCount(count)} people${place ? ` in ${place}, approximate` : " at this pin"}`} className="relative size-0">
        <svg aria-hidden className="pointer-events-none absolute overflow-visible">
          {offsets.map(([x, y], i) => (
            <line key={i} x1={0} y1={0} x2={x} y2={y} className="stroke-foreground/30" strokeWidth={1} />
          ))}
        </svg>
        {spot.people.map((person, i) => (
          <div key={person.personId} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: offsets[i][0], top: offsets[i][1] }}>
            <Face person={person} selected={selectedId === person.personId} pulse={pulseId === person.personId} onSelect={onSelect} />
          </div>
        ))}
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onToggle(null);
          }}
          className="absolute grid size-7 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full border bg-popover text-xs font-semibold text-popover-foreground shadow outline-none focus-visible:ring-3 focus-visible:ring-ring"
          aria-label="Close this group"
        >
          ×
        </button>
      </div>
    );
  }

  // Side by side (2–4), or a closed stack (5+) that opens on click.
  const shown = count > SIDE_BY_SIDE ? spot.people.slice(0, 3) : spot.people;
  const label = place ? `${place} · ${formatCount(count)}` : `${formatCount(count)} here`;
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 rounded-full bg-popover/95 py-1 pr-2.5 pl-1 text-popover-foreground shadow-md backdrop-blur-sm",
        approximate ? "border-2 border-dashed border-primary/70" : "border border-border",
      )}
    >
      <div className={cn("flex", count > SIDE_BY_SIDE ? "-space-x-3" : "gap-0.5")}>
        {shown.map((person) => (
          <Face
            key={person.personId}
            person={person}
            selected={selectedId === person.personId}
            pulse={pulseId === person.personId}
            onSelect={count > SIDE_BY_SIDE ? () => onToggle(spot.key) : onSelect}
            className="size-8"
          />
        ))}
      </div>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onToggle(count > SIDE_BY_SIDE ? spot.key : null);
        }}
        className="cursor-pointer rounded-sm text-xs font-semibold whitespace-nowrap tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-ring"
        aria-label={`${label}${approximate ? ", approximate locations" : ""}${count > SIDE_BY_SIDE ? ". Show everyone" : ""}`}
      >
        {label}
        {approximate ? <span className="sr-only"> approximate</span> : null}
      </button>
    </div>
  );
}

/** Several spots close together: three faces and the total, zooms in on click. */
export function ClusterMark({ mark, onOpen }: { mark: Extract<Mark, { kind: "cluster" }>; onOpen: () => void }) {
  const allApproximate = mark.approximate === mark.size;
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onOpen();
      }}
      aria-label={`${formatCount(mark.size)} people${mark.approximate ? `, ${formatCount(mark.approximate)} approximate` : ""}. Zoom in`}
      className={cn(
        "flex cursor-pointer items-center gap-1.5 rounded-full bg-popover/95 py-1 pr-2.5 pl-1 text-popover-foreground shadow-md backdrop-blur-sm outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:hover:scale-105",
        allApproximate ? "border-2 border-dashed border-primary/70" : "border border-border",
      )}
    >
      <span aria-hidden className="flex -space-x-3">
        {mark.faces.map((person) => (
          <span
            key={person.personId}
            className={cn(
              "grid size-8 place-items-center rounded-full border-2 border-popover text-[0.75rem] font-semibold",
              tone(person.personId),
            )}
          >
            {initials(person.fullName)}
          </span>
        ))}
      </span>
      <span className="text-sm font-semibold tabular-nums">{formatCount(mark.size)}</span>
    </button>
  );
}

/** Count badge at an area's label point; the area name is in its accessible label. */
export function AreaBadge({
  name,
  label,
  active,
  compact,
  onOpen,
}: {
  name: string;
  label: string;
  active: boolean;
  compact: boolean;
  onOpen: () => void;
}) {
  const suppressed = label === "<5";
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onOpen();
      }}
      aria-label={`${name}: ${suppressed ? "fewer than 5 people" : `${label} ${label === "1" ? "person" : "people"}`}`}
      aria-current={active ? "true" : undefined}
      className={cn(
        "flex cursor-pointer flex-col items-center rounded-lg border bg-popover/95 px-2 py-0.5 text-center text-popover-foreground shadow-sm backdrop-blur-sm outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:hover:-translate-y-0.5",
        active && "border-primary ring-2 ring-primary/40",
      )}
    >
      {compact ? null : <span className="max-w-32 truncate text-[0.6875rem] leading-4 text-muted-foreground">{name}</span>}
      <span className={cn("text-sm leading-5 font-semibold tabular-nums", suppressed && "text-muted-foreground")}>{label}</span>
    </button>
  );
}
