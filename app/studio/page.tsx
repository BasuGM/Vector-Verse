import type { Metadata } from "next";
import { Studio } from "@/components/studio/studio";
import { studioTabs, type StudioTab } from "@/lib/content";

export const metadata: Metadata = { title: "Studio" };

export default async function StudioPage({ searchParams }: { searchParams: Promise<{ tab?: string; experiment?: string }> }) {
  const { tab, experiment } = await searchParams;
  const initialTab = studioTabs.includes(tab as StudioTab) ? tab as StudioTab : undefined;
  return <Studio initialTab={initialTab} example={typeof experiment === "string" ? experiment : undefined} />;
}
