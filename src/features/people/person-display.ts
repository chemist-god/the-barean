/** Initials from a display name. Stable for one name; not a colour. */
export function personInitials(name: string): string {
  const parts = name
    .trim()
    .split(/[\s-]+/)
    .filter((part) => part.length > 0);
  if (parts.length === 0) return "?";
  const first = [...parts[0]!];
  const last = parts.length > 1 ? [...parts[parts.length - 1]!] : first;
  const start = first[0] ?? "?";
  const end = parts.length > 1 ? (last[0] ?? "") : (first[1] ?? "");
  return (start + end).toLocaleUpperCase();
}

/**
 * A small set of existing brand surfaces. The index comes from the record id,
 * so the same person keeps the same tone across renders.
 */
const AVATAR_TONES = [
  "bg-primary/15 text-primary",
  "bg-secondary text-secondary-foreground",
  "bg-accent text-accent-foreground",
  "bg-muted text-foreground",
] as const;

export function personAvatarTone(id: string): string {
  let hash = 0;
  for (const char of id) hash = (hash + char.charCodeAt(0)) % AVATAR_TONES.length;
  return AVATAR_TONES[hash] ?? AVATAR_TONES[0];
}

/**
 * Display formatting only. Incomplete or irregular numbers stay as stored.
 * A Ghana number may be written with spaces or a leading zero; both display
 * in one readable form when the digit count is complete.
 */
export function formatPhoneDisplay(stored: string): string {
  const compact = stored.trim();
  const digits = compact.replace(/\D/g, "");
  if (/^233\d{9}$/.test(digits)) {
    return `+233 ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`;
  }
  if (/^0\d{9}$/.test(digits)) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  return compact;
}

/** Whole years between a `YYYY-MM-DD` birth date and `today` (`YYYY-MM-DD`). */
export function ageOn(dateOfBirth: string, today: string): number {
  const [by, bm, bd] = dateOfBirth.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  const hadBirthday = tm! > bm! || (tm === bm && td! >= bd!);
  return ty! - by! - (hadBirthday ? 0 : 1);
}

const GENDER_LABELS = { FEMALE: "Female", MALE: "Male" } as const;

export function genderLabel(gender: keyof typeof GENDER_LABELS | null): string | null {
  return gender ? GENDER_LABELS[gender] : null;
}
