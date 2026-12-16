"use client";

import { TableIcon, ChartLineIcon } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";

import { monthLabel, type TrendPoint } from "../schemas";

const LINE_HEIGHT = 200;
const COLUMN_HEIGHT = 96;
const PAD = { top: 16, right: 44, bottom: 24, left: 40 };

/** Width of the element, tracked; charts draw in real pixels so text stays crisp. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry!.contentRect.width)));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Clean axis ticks: 0 and up to three round steps above the maximum. */
function ticks(max: number): number[] {
  if (max <= 0) return [0, 1];
  const rough = max / 3;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough) ?? power * 10;
  const out: number[] = [];
  for (let v = 0; v <= max + step * 0.999; v += step) out.push(Math.round(v));
  return out;
}

const compact = new Intl.NumberFormat("en-GH", { notation: "compact", maximumFractionDigits: 1 });
const tickLabel = (v: number) => (v >= 10_000 ? compact.format(v) : formatCount(v));

/**
 * Membership over time. Active members at each month end as a single line,
 * joined and ended per month as paired columns on their own axis below
 * (two measures, two charts; never a second y-axis). A crosshair snaps to the
 * month; arrow keys move it; the table view carries every value.
 */
export function TrendChart({ points, title }: { points: TrendPoint[]; title: string }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const id = useId();

  const n = points.length;
  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const x = (i: number) => PAD.left + (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const maxActive = Math.max(0, ...points.map((p) => p.active));
  const yTicks = ticks(maxActive);
  const yMax = yTicks.at(-1) ?? 1;
  const lineH = LINE_HEIGHT - PAD.top - PAD.bottom;
  const y = (v: number) => PAD.top + lineH - (v / yMax) * lineH;

  const maxFlow = Math.max(1, ...points.map((p) => Math.max(p.joined, p.ended)));
  const flowTicks = ticks(maxFlow);
  const flowMax = flowTicks.at(-1) ?? 1;
  const colH = COLUMN_HEIGHT - 8 - 20;
  const band = n > 0 ? plotW / n : 0;
  const barW = Math.max(2, Math.min(10, band / 2 - 3));

  const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.active).toFixed(1)}`).join("");
  const area = n > 0 ? `${line}L${x(n - 1).toFixed(1)},${y(0)}L${x(0).toFixed(1)},${y(0)}Z` : "";
  const last = points.at(-1);
  const labelEvery = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(plotW / 56))));

  const nearest = (clientX: number, element: Element) => {
    const rect = element.getBoundingClientRect();
    const local = clientX - rect.left - PAD.left;
    const i = n <= 1 ? 0 : Math.round((local / plotW) * (n - 1));
    return Math.min(n - 1, Math.max(0, i));
  };

  const focus = active ?? null;
  const shown = focus !== null ? points[focus] : null;
  const summary =
    n > 0 && last
      ? `${title}: ${formatCount(points[0]!.active)} active members at the end of ${monthLabel(points[0]!.month)}, ${formatCount(last.active)} at the end of ${monthLabel(last.month)}.`
      : `${title}: no data.`;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-4 text-xs text-muted-foreground" aria-hidden={table}>
          {!table ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 rounded-full bg-viz-a" /> Active members
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-[3px] bg-viz-a" /> Joined
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-[3px] bg-viz-b" /> Ended
              </span>
            </>
          ) : null}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setTable((v) => !v)}
          aria-pressed={table}
          className="text-muted-foreground"
        >
          {table ? <ChartLineIcon aria-hidden /> : <TableIcon aria-hidden />}
          {table ? "Show chart" : "Show table"}
        </Button>
      </div>

      {table ? (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm tabular-nums">
            <caption className="sr-only">{title}</caption>
            <thead className="bg-muted/40 text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2 text-left font-medium">Month</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Active at month end</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Joined</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Ended</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {points.map((p) => (
                <tr key={p.month}>
                  <th scope="row" className="px-3 py-2 text-left font-normal">{monthLabel(p.month)}</th>
                  <td className="px-3 py-2 text-right">{formatCount(p.active)}</td>
                  <td className="px-3 py-2 text-right">{formatCount(p.joined)}</td>
                  <td className="px-3 py-2 text-right">{formatCount(p.ended)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          ref={ref}
          className="relative touch-pan-y outline-none focus-visible:rounded-lg focus-visible:ring-2 focus-visible:ring-ring"
          tabIndex={0}
          role="group"
          aria-roledescription="chart"
          aria-label={summary}
          aria-describedby={`${id}-readout`}
          onKeyDown={(event) => {
            if (n === 0) return;
            if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
              event.preventDefault();
              const step = event.key === "ArrowRight" ? 1 : -1;
              setActive((current) => Math.min(n - 1, Math.max(0, (current ?? (step > 0 ? -1 : n)) + step)));
            } else if (event.key === "Escape") setActive(null);
          }}
          onBlur={() => setActive(null)}
        >
          {width > 0 && n > 0 ? (
            <>
              <svg
                width={width}
                height={LINE_HEIGHT}
                className="block overflow-visible"
                aria-hidden
                onPointerMove={(event) => setActive(nearest(event.clientX, event.currentTarget))}
                onPointerLeave={() => setActive(null)}
              >
                {yTicks.map((t) => (
                  <g key={t}>
                    <line x1={PAD.left} x2={PAD.left + plotW} y1={y(t)} y2={y(t)} className="stroke-border" strokeWidth={1} />
                    <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
                      {tickLabel(t)}
                    </text>
                  </g>
                ))}
                <path d={area} className="fill-viz-a/10" />
                <path d={line} className="fill-none stroke-viz-a" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                {last ? (
                  <g>
                    <circle cx={x(n - 1)} cy={y(last.active)} r={4} className="fill-viz-a stroke-card" strokeWidth={2} />
                    <text x={x(n - 1) + 8} y={y(last.active)} dy="0.32em" className="fill-foreground text-xs font-semibold tabular-nums">
                      {formatCount(last.active)}
                    </text>
                  </g>
                ) : null}
                {points.map((p, i) =>
                  i % labelEvery === 0 || i === n - 1 ? (
                    <text
                      key={p.month}
                      x={x(i)}
                      y={LINE_HEIGHT - 6}
                      textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"}
                      className="fill-muted-foreground text-[11px]"
                    >
                      {monthLabel(p.month, true)}
                    </text>
                  ) : null,
                )}
                {focus !== null ? (
                  <g>
                    <line x1={x(focus)} x2={x(focus)} y1={PAD.top} y2={y(0)} className="stroke-muted-foreground/60" strokeWidth={1} />
                    <circle cx={x(focus)} cy={y(points[focus]!.active)} r={4.5} className="fill-viz-a stroke-card" strokeWidth={2} />
                  </g>
                ) : null}
              </svg>
              <svg
                width={width}
                height={COLUMN_HEIGHT}
                className="mt-3 block"
                aria-hidden
                onPointerMove={(event) => setActive(nearest(event.clientX, event.currentTarget))}
                onPointerLeave={() => setActive(null)}
              >
                {flowTicks
                  .filter((_, i, all) => i === 0 || i === all.length - 1)
                  .map((t) => {
                    const ty = 8 + colH - (t / flowMax) * colH;
                    return (
                      <g key={t}>
                        <line x1={PAD.left} x2={PAD.left + plotW} y1={ty} y2={ty} className="stroke-border" strokeWidth={1} />
                        <text x={PAD.left - 8} y={ty} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
                          {tickLabel(t)}
                        </text>
                      </g>
                    );
                  })}
                {points.map((p, i) => {
                  const cx = x(i);
                  const base = 8 + colH;
                  const hJ = (p.joined / flowMax) * colH;
                  const hE = (p.ended / flowMax) * colH;
                  return (
                    <g key={p.month} opacity={focus === null || focus === i ? 1 : 0.45}>
                      {hJ > 0 ? <ColumnBar x={cx - barW - 1} width={barW} base={base} height={hJ} className="fill-viz-a" /> : null}
                      {hE > 0 ? <ColumnBar x={cx + 1} width={barW} base={base} height={hE} className="fill-viz-b" /> : null}
                    </g>
                  );
                })}
                <text x={PAD.left} y={COLUMN_HEIGHT - 4} className="fill-muted-foreground text-[11px]">
                  Joined and ended each month
                </text>
              </svg>
              {shown && focus !== null ? (
                <div
                  className="pointer-events-none absolute top-1 z-10 min-w-36 rounded-lg border bg-popover px-3 py-2 text-xs shadow-overlay"
                  style={{
                    left: Math.min(Math.max(x(focus) - 72, 0), Math.max(0, width - 152)),
                  }}
                >
                  <p className="mb-1 font-medium text-muted-foreground">{monthLabel(shown.month)}</p>
                  <TooltipRow swatch="line" label="Active at month end" value={shown.active} />
                  <TooltipRow swatch="joined" label="Joined" value={shown.joined} />
                  <TooltipRow swatch="ended" label="Ended" value={shown.ended} />
                </div>
              ) : null}
            </>
          ) : (
            <div style={{ height: LINE_HEIGHT + COLUMN_HEIGHT }} />
          )}
          <p id={`${id}-readout`} className="sr-only" aria-live="polite">
            {shown
              ? `${monthLabel(shown.month)}: ${formatCount(shown.active)} active, ${formatCount(shown.joined)} joined, ${formatCount(shown.ended)} ended.`
              : "Use the left and right arrow keys to read each month."}
          </p>
        </div>
      )}
    </div>
  );
}

/** A column with a 4px rounded top and a square base. */
function ColumnBar({ x, width, base, height, className }: { x: number; width: number; base: number; height: number; className: string }) {
  const r = Math.min(4, width / 2, height);
  const top = base - height;
  const d = `M${x},${base}V${top + r}Q${x},${top} ${x + r},${top}H${x + width - r}Q${x + width},${top} ${x + width},${top + r}V${base}Z`;
  return <path d={d} className={className} />;
}

function TooltipRow({ swatch, label, value }: { swatch: "line" | "joined" | "ended"; label: string; value: number }) {
  return (
    <p className="flex items-center justify-between gap-4 py-0.5">
      <span className="inline-flex items-center gap-1.5 text-muted-foreground">
        <span
          className={cn(
            swatch === "line" ? "h-0.5 w-3 rounded-full bg-viz-a" : "size-2 rounded-[2px]",
            swatch === "joined" && "bg-viz-a",
            swatch === "ended" && "bg-viz-b",
          )}
        />
        {label}
      </span>
      <span className="font-semibold text-foreground tabular-nums">{formatCount(value)}</span>
    </p>
  );
}
