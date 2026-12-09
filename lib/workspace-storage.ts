import { z } from "zod";
import { categories, studioTabs, type Entry } from "./content";
import { COLLECTION_LIMIT, modelSchema, textSchema } from "./embedding";
import { isVector } from "./vectors";

export const WORKSPACE_KEY = "vectorverse-workspace";
export const WORKSPACE_VERSION = 1;
export const CACHE_LIMIT = 200;
export const themes = ["dark", "light", "system"] as const;
export type Theme = typeof themes[number];
export type Cache = Record<string, number[]>;
export const themeBootstrap = `try{const w=JSON.parse(localStorage.getItem(${JSON.stringify(WORKSPACE_KEY)})||"null");const t=w?.version===${WORKSPACE_VERSION}?w.state?.theme:"dark";document.documentElement.dataset.theme=(t==="light"||(t==="system"&&matchMedia("(prefers-color-scheme: light)").matches))?"light":"dark"}catch{}`;

const entry = z.object({ text: textSchema, category: z.enum(categories) });
const snapshot = z.object({
  collection: z.array(z.unknown()).catch([]),
  cache: z.unknown(),
  model: modelSchema.nullable().catch(null),
  tab: z.enum(studioTabs).catch("explorer"),
  theme: z.enum(themes).catch("dark"),
  labels: z.boolean().catch(true),
  cacheOrder: z.array(z.string()).catch([]),
});
export const workspaceDefaults = {
  collection: [] as Entry[], cache: {} as Cache, model: null, tab: "explorer" as const, theme: "dark" as const, labels: true,
};

export function restoreWorkspace(raw: unknown) {
  const data = snapshot.safeParse(raw);
  if (!data.success) return { ...workspaceDefaults, collection: [], cacheOrder: [] };
  const seen = new Set<string>();
  const collection = data.data.collection.flatMap((rawEntry) => {
    const result = entry.safeParse(rawEntry);
    if (!result.success || seen.has(result.data.text) || seen.size >= COLLECTION_LIMIT) return [];
    seen.add(result.data.text);
    return [result.data];
  });

  const { cache: rawCache, model, cacheOrder, tab, theme, labels } = data.data;
  const vectors = rawCache && typeof rawCache === "object" && !Array.isArray(rawCache) && model
    ? Object.entries(rawCache) : [];
  const dimensions = vectors.find((entry): entry is [string, number[]] => isVector(entry[1]))?.[1].length;
  const cache: Cache = Object.fromEntries(vectors
    .filter(([text, vector]) => textSchema.safeParse(text).data === text && isVector(vector, dimensions))
    .slice(0, CACHE_LIMIT));

  return { collection, cache, cacheOrder: cacheOrder.filter((text) => Object.hasOwn(cache, text)), model, tab, theme, labels };
}
