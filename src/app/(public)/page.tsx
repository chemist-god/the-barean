import { redirect } from "next/navigation";

/** The entry point is the organization chooser. */
export default function EntryPage() {
  redirect("/login");
}
