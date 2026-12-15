/*
 * Age groups are edited by where each group starts: the end of a group is the
 * start of the next, minus one, and the last group is open ("and above").
 * Sub-groups split their parent the same way. Gaps and overlaps cannot be
 * entered, so the only checks left are order and range (V04-ADR-042).
 */

export const MAX_AGE = 150;
export const MAX_GROUPS = 12;
export const MAX_SUBGROUPS = 8;

export type SubDraft = { key: string; id: string | null; label: string; start: number };
export type GroupDraft = SubDraft & { children: SubDraft[] };

export function endOf(list: { start: number }[], index: number, end: number | null): number | null {
  const next = list[index + 1];
  return next ? next.start - 1 : end;
}

export function rangeText(start: number, end: number | null): string {
  if (end === null) return `${start} and above`;
  if (end < start) return "—";
  return start === end ? `${start}` : `${start}–${end}`;
}

export function slugify(label: string): string {
  const s = label
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return s || "group";
}

/** Problems keyed by draft key; empty when the draft is valid. */
export function problemsOf(groups: GroupDraft[]): Map<string, string> {
  const problems = new Map<string, string>();
  const check = (list: SubDraft[], start: number, end: number | null) => {
    list.forEach((item, i) => {
      const label = item.label.trim();
      if (label.length < 1) problems.set(item.key, "Give it a name");
      else if (label.length > 40) problems.set(item.key, "At most 40 characters");
      else if (i > 0 && !(item.start > list[i - 1]!.start))
        problems.set(item.key, `Must start after ${list[i - 1]!.start}`);
      else if (i > 0 && end !== null && item.start > end) problems.set(item.key, `Must start by ${end}`);
      else if (item.start > MAX_AGE) problems.set(item.key, `At most ${MAX_AGE}`);
      else if (!Number.isInteger(item.start) || item.start < start) problems.set(item.key, "Enter a whole age");
    });
  };
  check(groups, 0, null);
  groups.forEach((g, i) => {
    if (g.children.length > 0) check(g.children, g.start, endOf(groups, i, null));
  });
  return problems;
}

export function toInput(groups: GroupDraft[]) {
  const used = new Set<string>();
  for (const g of groups) {
    if (g.id) used.add(g.id);
    for (const c of g.children) if (c.id) used.add(c.id);
  }
  const idFor = (d: SubDraft) => {
    if (d.id) return d.id;
    const base = slugify(d.label);
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    return id;
  };
  return groups.map((g, i) => {
    const end = endOf(groups, i, null);
    return {
      id: idFor(g),
      label: g.label.trim(),
      minAge: g.start,
      maxAge: end,
      children: g.children.map((c, j) => ({
        id: idFor(c),
        label: c.label.trim(),
        minAge: c.start,
        maxAge: endOf(g.children, j, end),
      })),
    };
  });
}
