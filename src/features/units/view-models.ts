import type { UnitNode } from "./schemas";

export type FlatUnit = { unit: UnitNode; depth: number; path: string[] };

/** Depth-first flattening; `path` holds ancestor names for labels. */
export function flattenTree(nodes: readonly UnitNode[], depth = 0, path: string[] = []): FlatUnit[] {
  return nodes.flatMap((unit) => [
    { unit, depth, path },
    ...flattenTree(unit.children, depth + 1, [...path, unit.name]),
  ]);
}

export function unitNames(nodes: readonly UnitNode[]): Map<string, string> {
  return new Map(flattenTree(nodes).map(({ unit }) => [unit.id, unit.name]));
}

export function findUnit(nodes: readonly UnitNode[], id: string): FlatUnit | null {
  return flattenTree(nodes).find((entry) => entry.unit.id === id) ?? null;
}

/** The unit and all its descendants: never valid as a move target. */
export function subtreeIds(node: UnitNode): Set<string> {
  return new Set(flattenTree([node]).map(({ unit }) => unit.id));
}

export function countUnits(nodes: readonly UnitNode[]): number {
  return flattenTree(nodes).length;
}
