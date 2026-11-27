import "server-only";

import { getPerson } from "@/features/people/api";

/**
 * Names for a set of person ids, joined from reads the caller may make
 * (lock v0.1 §2.6). There is no batch endpoint; ids are deduplicated and
 * capped. A person the caller cannot read is simply absent from the map.
 */
export async function personNames(ids: Iterable<string>, limit = 200): Promise<Map<string, string>> {
  const unique = [...new Set(ids)].slice(0, limit);
  const results = await Promise.all(unique.map((id) => getPerson(id)));
  const names = new Map<string, string>();
  results.forEach((result, index) => {
    if (result.ok) names.set(unique[index], result.data.fullName);
  });
  return names;
}
