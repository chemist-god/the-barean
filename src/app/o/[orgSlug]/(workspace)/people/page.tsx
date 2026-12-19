import { redirect } from "next/navigation";

/** The people list moved into Membership → Directory. Old links keep working. */
export default async function PeopleRedirect({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  redirect(`/o/${encodeURIComponent(orgSlug)}/membership/directory`);
}
