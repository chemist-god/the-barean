import { describe, expect, it } from "vitest";

import type { UnitNode } from "./schemas";
import { countUnits, findUnit, flattenTree, subtreeIds, unitNames } from "./view-models";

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
});
