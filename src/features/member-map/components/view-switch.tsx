import { ListIcon, MapIcon } from "lucide-react";

import { ViewLinks } from "@/components/patterns/view-switch";

/** List or Map for the directory: real links, so each view can be bookmarked; filters carry over. */
export function ViewSwitch({ current, listHref, mapHref }: { current: "list" | "map"; listHref: string; mapHref: string }) {
  return (
    <ViewLinks
      label="Directory view"
      items={[
        { href: listHref, label: "List", icon: ListIcon, active: current === "list" },
        { href: mapHref, label: "Map", icon: MapIcon, active: current === "map" },
      ]}
    />
  );
}
