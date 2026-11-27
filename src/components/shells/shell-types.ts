import type { BrandLogo } from "@/config/tenants";
import type { Workspace } from "@/lib/nav-model";

/** Serializable shell context passed from the server layout to client islands. */
export type ShellContext = {
  orgSlug: string;
  organizationId: string;
  organizationName: string;
  sessionId: string;
  email: string;
  personId: string | null;
  brand: { displayName: string; logo: BrandLogo };
  workspaces: Workspace[];
  canSearchPeople: boolean;
  canReadPerson: boolean;
};
