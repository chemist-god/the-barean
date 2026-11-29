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

/** Stored codes such as HOUSE_CHURCH read as words. Ordinary labels stay as written. */
export function displayClassification(value: string): string {
  const trimmed = value.trim();
  if (!/^[A-Z0-9]+(?:_[A-Z0-9]+)*$/.test(trimmed)) return trimmed;
  return trimmed
    .toLowerCase()
    .split("_")
    .map((word, index) => (index === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word))
    .join(" ");
}

/** Direct children only. A leaf stays quiet instead of announcing zero. */
export function subUnitLabel(count: number): string | null {
  if (count <= 0) return null;
  return count === 1 ? "1 sub-unit" : `${count} sub-units`;
}

/**
 * When every direct child shares a classification, name that group.
 * Mixed children stay a plain sub-unit count. A leaf stays quiet.
 */
export function childrenSummary(children: readonly { classification: string }[]): string | null {
  if (children.length === 0) return null;
  const labels = new Set(children.map((child) => displayClassification(child.classification)));
  if (labels.size !== 1) return subUnitLabel(children.length);
  const label = [...labels][0];
  if (!label) return subUnitLabel(children.length);
  const word = children.length === 1 ? label.toLowerCase() : pluralLabel(label);
  return `${children.length} ${word}`;
}

/** Words that already end in s stay as written ("Operations"). */
function pluralLabel(label: string): string {
  const lower = label.toLowerCase();
  if (/(?:ch|sh)$/.test(lower)) return `${lower}es`;
  if (/[^aeiou]y$/.test(lower)) return `${lower.slice(0, -1)}ies`;
  if (/(?:s|x|z)$/.test(lower)) return lower;
  return `${lower}s`;
}

export type VisibleUnit = {
  node: UnitNode;
  level: number;
  parentId: string | null;
  isLast: boolean;
  open: boolean;
  children: VisibleUnit[];
};

export function branchIds(nodes: readonly UnitNode[]): string[] {
  return nodes.flatMap((node) => (node.children.length > 0 ? [node.id, ...branchIds(node.children)] : []));
}

function matchesNode(node: UnitNode, needle: string): boolean {
  return `${node.name} ${displayClassification(node.classification)}`.toLowerCase().includes(needle);
}

function matchesBranch(node: UnitNode, needle: string): boolean {
  return matchesNode(node, needle) || node.children.some((child) => matchesBranch(child, needle));
}

/**
 * Units currently drawn. A search keeps matches, their ancestors, and the
 * open contents of a match. Ancestors of a match stay open without changing
 * the stored collapsed set.
 */
export function visibleTree(
  nodes: readonly UnitNode[],
  collapsed: ReadonlySet<string>,
  query: string,
): VisibleUnit[] {
  const needle = query.trim().toLowerCase();
  const walk = (
    items: readonly UnitNode[],
    level: number,
    parentId: string | null,
    ancestorMatched: boolean,
  ): VisibleUnit[] => {
    const included = items.filter((node) => ancestorMatched || needle === "" || matchesBranch(node, needle));
    return included.map((node, index) => {
      const selfMatched = needle !== "" && matchesNode(node, needle);
      const childMatched = needle !== "" && node.children.some((child) => matchesBranch(child, needle));
      const open = node.children.length > 0 && (childMatched || !collapsed.has(node.id));
      return {
        node,
        level,
        parentId,
        isLast: index === included.length - 1,
        open,
        children: open ? walk(node.children, level + 1, node.id, ancestorMatched || selfMatched) : [],
      };
    });
  };
  return walk(nodes, 1, null, false);
}

export function flattenVisible(nodes: readonly VisibleUnit[]): VisibleUnit[] {
  return nodes.flatMap((node) => [node, ...flattenVisible(node.children)]);
}
