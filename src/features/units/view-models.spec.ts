import { describe, expect, it } from "vitest";

import type { UnitNode } from "./schemas";
import {
  childrenSummary,
  countUnits,
  displayClassification,
  findUnit,
  flattenTree,
  flattenVisible,
  subUnitLabel,
  subtreeIds,
  unitNames,
  visibleTree,
} from "./view-models";

const node = (id: string, name: string, children: UnitNode[] = []): UnitNode => ({
  id,
  name,
  parentId: null,
  classification: "Department",
  status: "ACTIVE",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  children,
});

const tree = [node("a", "Media", [node("b", "Photography", [node("c", "Drone")])]), node("d", "Music")];

describe("unit tree helpers", () => {
  it("flattens depth-first with ancestor paths", () => {
    expect(flattenTree(tree).map((f) => `${f.depth}:${f.unit.name}:${f.path.join("/")}`)).toEqual([
      "0:Media:",
      "1:Photography:Media",
      "2:Drone:Media/Photography",
      "0:Music:",
    ]);
    expect(countUnits(tree)).toBe(4);
  });

  it("maps names and excludes a subtree from move targets", () => {
    expect(unitNames(tree).get("c")).toBe("Drone");
    expect([...subtreeIds(findUnit(tree, "a")!.unit)].sort()).toEqual(["a", "b", "c"]);
    expect(findUnit(tree, "zzz")).toBeNull();
  });

  it("turns classification codes into words and counts only real sub-units", () => {
    expect(displayClassification("HOUSE_CHURCH")).toBe("House church");
    expect(displayClassification("Test group")).toBe("Test group");
    expect(subUnitLabel(0)).toBeNull();
    expect(subUnitLabel(1)).toBe("1 sub-unit");
    expect(subUnitLabel(8)).toBe("8 sub-units");
    expect(childrenSummary([])).toBeNull();
    expect(childrenSummary([{ classification: "CELL" }, { classification: "CELL" }])).toBe("2 cells");
    expect(childrenSummary([{ classification: "HOUSE_CHURCH" }])).toBe("1 house church");
    expect(childrenSummary([{ classification: "Department" }, { classification: "CELL" }])).toBe("2 sub-units");
    expect(childrenSummary([{ classification: "Operations" }, { classification: "Operations" }])).toBe("2 operations");
  });

  it("starts at the top level and reveals a match with its ancestors", () => {
    const cell = (id: string, name: string, children: UnitNode[] = []): UnitNode => ({
      ...node(id, name, children),
      classification: "CELL",
    });
    const roots = [
      node("m", "Children's Ministry", [
        cell("h", "House of David", [cell("c1", "Cell 1"), cell("c2", "Cell 2")]),
        node("t", "Choir"),
      ]),
    ];
    const collapsed = new Set(["m", "h"]);
    expect(flattenVisible(visibleTree(roots, collapsed, "")).map((row) => row.node.id)).toEqual(["m"]);

    const found = visibleTree(roots, collapsed, "cell 1");
    expect(flattenVisible(found).map((row) => row.node.id)).toEqual(["m", "h", "c1"]);
    expect(found[0]?.children.map((row) => row.node.id)).toEqual(["h"]);
  });
});
