"use server";

import { redirect } from "next/navigation";

import { revokeCurrentSession } from "@/server/session";

export async function signOut(): Promise<void> {
  await revokeCurrentSession();
  redirect("/login");
}
