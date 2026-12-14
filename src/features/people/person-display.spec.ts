import { describe, expect, it } from "vitest";

import { ageOn, formatPhoneDisplay, genderLabel, personInitials } from "./person-display";

describe("personInitials", () => {
  it("uses the first and last name", () => {
    expect(personInitials("Abena Osei")).toBe("AO");
  });

  it("uses two letters of a single name and splits hyphenated parts", () => {
    expect(personInitials("Abena")).toBe("AB");
    expect(personInitials("Mary-Jane Doe")).toBe("MD");
  });

  it("falls back when the name is blank", () => {
    expect(personInitials("   ")).toBe("?");
  });
});

describe("formatPhoneDisplay", () => {
  it("formats a complete Ghana number from equivalent spellings", () => {
    expect(formatPhoneDisplay("+233200000006")).toBe("+233 20 000 0006");
    expect(formatPhoneDisplay("020 000 0006")).toBe("020 000 0006");
    expect(formatPhoneDisplay("233200000006")).toBe("+233 20 000 0006");
  });

  it("keeps an irregular stored value unchanged", () => {
    expect(formatPhoneDisplay("+233 576001")).toBe("+233 576001");
  });
});

describe("age and gender display (MP-1)", () => {
  it("counts whole years, turning on the birthday", () => {
    expect(ageOn("1990-03-06", "2026-03-05")).toBe(35);
    expect(ageOn("1990-03-06", "2026-03-06")).toBe(36);
    expect(ageOn("2000-02-29", "2026-02-28")).toBe(25);
    expect(ageOn("2026-12-14", "2026-12-14")).toBe(0);
  });

  it("labels gender and leaves an unrecorded one empty", () => {
    expect(genderLabel("FEMALE")).toBe("Female");
    expect(genderLabel(null)).toBeNull();
  });
});
