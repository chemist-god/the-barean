const PHONE = /^[+0-9 ()./-]*$/;

export type DirectoryQuery =
  | { ok: true; search?: string; cursor?: string }
  | { ok: false; message: string };

export type CreatePersonInput =
  | { ok: true; body: { fullName: string; phone?: string } }
  | { ok: false; message: string };

export function parseDirectoryQuery(raw: {
  search?: string | string[];
  cursor?: string | string[];
}): DirectoryQuery {
  const search = first(raw.search);
  const cursor = first(raw.cursor);
  if (search && search.length > 100) {
    return { ok: false, message: "Search for a shorter name." };
  }
  if (cursor && cursor.length > 1000) {
    return { ok: false, message: "This page link is not valid." };
  }
  return { ok: true, search, cursor };
}

export function parseCreatePerson(raw: {
  fullName: string;
  phone: string;
}): CreatePersonInput {
  const fullName = raw.fullName.trim();
  const phone = raw.phone.trim();
  if (fullName.length < 1) return { ok: false, message: "Enter a full name." };
  if (fullName.length > 200) {
    return { ok: false, message: "Use a shorter full name." };
  }
  if (phone.length > 50 || !PHONE.test(phone)) {
    return {
      ok: false,
      message: "Phone can use digits, spaces, and + ( ) . / - only.",
    };
  }
  return phone.length > 0 ? { ok: true, body: { fullName, phone } } : { ok: true, body: { fullName } };
}

export function peopleListPath(query: { search?: string; cursor?: string }): string {
  const params = new URLSearchParams();
  if (query.search) params.set("search", query.search);
  if (query.cursor) params.set("cursor", query.cursor);
  params.set("limit", "25");
  return `/api/v1/people?${params.toString()}`;
}

export function directoryHref(
  orgSlug: string,
  query: { search?: string; cursor?: string } = {},
): string {
  const params = new URLSearchParams();
  if (query.search) params.set("search", query.search);
  if (query.cursor) params.set("cursor", query.cursor);
  const suffix = params.toString();
  const path = `/o/${orgSlug}/people`;
  return suffix ? `${path}?${suffix}` : path;
}

function first(value: string | string[] | undefined): string | undefined {
  const item = Array.isArray(value) ? value[0] : value;
  if (item == null) return undefined;
  const trimmed = item.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}
