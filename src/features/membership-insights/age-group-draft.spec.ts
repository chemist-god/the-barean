import { describe, expect, it } from "vitest";

import { problemsOf, rangeText, slugify, toInput, type GroupDraft } from "./age-group-draft";

const g = (key: string, label: string, start: number, children: GroupDraft["children"] = [], id: string | null = null): GroupDraft => ({
  key,
  id,
  label,
  start,
  children,
});

describe("age-group drafts", () => {
  const draft = [
    g("a", "Children", 0, [], "children"),
    g("b", "Youth", 13, [
      { key: "b1", id: null, label: "Teens", start: 13 },
      { key: "b2", id: null, label: "Young adults", start: 20 },
    ]),
    g("c", "Adults", 26),
  ];

  it("derives contiguous bands with an open last band", () => {
    expect(toInput(draft)).toEqual([
      { id: "children", label: "Children", minAge: 0, maxAge: 12, children: [] },
      {
        id: "youth",
        label: "Youth",
        minAge: 13,
        maxAge: 25,
        children: [
          { id: "teens", label: "Teens", minAge: 13, maxAge: 19 },
          { id: "young-adults", label: "Young adults", minAge: 20, maxAge: 25 },
        ],
      },
      { id: "adults", label: "Adults", minAge: 26, maxAge: null, children: [] },
    ]);
    expect(problemsOf(draft).size).toBe(0);
  });

  it("keeps existing keys and makes new keys unique", () => {
    const ids = toInput([g("a", "Adults", 0, [], "adults"), g("b", "Adults", 30)]).map((x) => x.id);
    expect(ids).toEqual(["adults", "adults-2"]);
  });

  it("reports out-of-order starts, sub-groups past their parent and missing names", () => {
    const problems = problemsOf([
      g("a", "Children", 0),
      g("b", "", 13, [
        { key: "b1", id: null, label: "Teens", start: 13 },
        { key: "b2", id: null, label: "Older", start: 40 },
      ]),
      g("c", "Adults", 10),
    ]);
    expect(problems.get("b")).toBe("Give it a name");
    expect(problems.get("c")).toBe("Must start after 13");
    expect(problems.get("b2")).toBe("Must start by 9");
  });

  it("refuses ages past the limit", () => {
    expect(problemsOf([g("a", "All", 0), g("b", "Very old", 151)]).get("b")).toBe("At most 150");
  });

  it("formats ranges and slugs", () => {
    expect(rangeText(26, null)).toBe("26 and above");
    expect(rangeText(5, 5)).toBe("5");
    expect(rangeText(0, 12)).toBe("0–12");
    expect(slugify("Jóvenes adultos!")).toBe("jovenes-adultos");
    expect(slugify("???")).toBe("group");
  });
});
