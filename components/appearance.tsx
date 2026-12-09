"use client";

import { useEffect, useSyncExternalStore } from "react";
import { hydrateWorkspace, useWorkspace } from "@/lib/workspace";

const subscribe = (callback: () => void) => useWorkspace.persist.onFinishHydration(callback);
const hydrated = () => useWorkspace.persist.hasHydrated();

export function WorkspaceAppearance() {
  const theme = useWorkspace((state) => state.theme);
  const ready = useSyncExternalStore(subscribe, hydrated, () => false);

  useEffect(() => { hydrateWorkspace(); }, []);

  useEffect(() => {
    if (!ready) return;
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const apply = () => { document.documentElement.dataset.theme = theme === "system" ? (media.matches ? "light" : "dark") : theme; };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme, ready]);

  return null;
}
