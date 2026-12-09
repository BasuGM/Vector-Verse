"use client";

import { create } from "zustand";
import { persist, type PersistStorage } from "zustand/middleware";
import type { Category, Entry, StudioTab } from "./content";
import {
  BATCH_SIZE, COLLECTION_LIMIT, batchSchema, healthSchema, modelKey, textSchema, validBatch,
  type Health, type Model,
} from "./embedding";

import { CACHE_LIMIT, WORKSPACE_KEY, WORKSPACE_VERSION, restoreWorkspace, workspaceDefaults, type Cache, type Theme } from "./workspace-storage";

export function cachedVector(cache: Cache, text: string) {
  return Object.hasOwn(cache, text) ? cache[text] : undefined;
}

type Workspace = {
  collection: Entry[];
  cache: Cache;
  model: Model | null;
  tab: StudioTab;
  theme: Theme;
  labels: boolean;
  add: (texts: string[], category: Category) => string;
  remove: (text: string) => void;
  clear: () => void;
  categorize: (text: string, category: Category) => void;
  setTab: (tab: StudioTab) => void;
  setTheme: (theme: Theme) => void;
  setLabels: (labels: boolean) => void;
  reset: () => void;
};

type WorkspaceSnapshot = Pick<Workspace, "collection" | "cache" | "model" | "tab" | "theme" | "labels"> & { cacheOrder: string[] };

let workspaceRevision = 0;
const recentlyUsed = new Map<string, true>();
export const useStorageNotice = create<{ message: string }>(() => ({ message: "" }));
const storageError = () => useStorageNotice.setState({ message: "Browser storage is unavailable. This session still works in memory." });

const storage: PersistStorage<WorkspaceSnapshot> = {
  getItem(name) {
    if (typeof window === "undefined") return null;
    try {
      const stored = localStorage.getItem(name);
      return stored === null ? null : JSON.parse(stored);
    } catch {
      storageError();
      return null;
    }
  },
  setItem(name, value) {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(name, JSON.stringify(value));
      if (useStorageNotice.getState().message) useStorageNotice.setState({ message: "" });
    } catch {
      storageError();
    }
  },
  removeItem(name) {
    if (typeof window === "undefined") return;
    try { localStorage.removeItem(name); } catch { storageError(); }
  },
};

export const useWorkspace = create<Workspace>()(persist((set, get) => ({
  ...workspaceDefaults,
  add(texts, category) {
    const proposed = texts.map((text) => text.trim()).filter(Boolean);
    if (!proposed.length) return "Enter a word or sentence first.";
    const invalid = proposed.findIndex((text) => !textSchema.safeParse(text).success);
    if (invalid >= 0) return `Entry ${invalid + 1} exceeds the 500 character limit.`;
    const { collection } = get();
    const existing = new Set(collection.map(({ text }) => text));
    const added = [...new Set(proposed)].filter((text) => !existing.has(text));
    if (collection.length + added.length > COLLECTION_LIMIT) {
      return `You can add ${COLLECTION_LIMIT - collection.length} more entries. The collection limit is 100.`;
    }
    if (added.length) set({ collection: [...collection, ...added.map((text) => ({ text, category }))] });
    const duplicates = proposed.length - added.length;
    return [added.length && `Added ${added.length}.`, duplicates && `Skipped ${duplicates} duplicate${duplicates === 1 ? "" : "s"}.`]
      .filter(Boolean).join(" ");
  },
  remove: (text) => set(({ collection }) => ({ collection: collection.filter((entry) => entry.text !== text) })),
  clear: () => set({ collection: [] }),
  categorize: (text, category) => set(({ collection }) => ({
    collection: collection.map((entry) => entry.text === text ? { ...entry, category } : entry),
  })),
  setTab: (tab) => set({ tab }),
  setTheme: (theme) => set({ theme }),
  setLabels: (labels) => set({ labels }),
  reset: () => {
    workspaceRevision++;
    recentlyUsed.clear();
    set(workspaceDefaults);
  },
}), {
  name: WORKSPACE_KEY, version: WORKSPACE_VERSION, storage, skipHydration: true,
  partialize: ({ collection, cache, model, tab, theme, labels }) =>
    ({ collection, cache, model, tab, theme, labels, cacheOrder: [...recentlyUsed.keys()] }),
  migrate: () => ({ ...workspaceDefaults, cacheOrder: [] }),
  merge(persisted, current) {
    if (persisted === undefined) return current;
    const { cacheOrder, ...restored } = restoreWorkspace(persisted);
    for (const text of cacheOrder) touch(text);
    return { ...current, ...restored };
  },
  onRehydrateStorage: () => (_, error) => {
    if (error) storageError();
  },
}));

export function hydrateWorkspace() {
  if (!useWorkspace.persist.hasHydrated()) void useWorkspace.persist.rehydrate();
}

function updateModel(model: Model) {
  const current = useWorkspace.getState().model;
  if (current && modelKey(current) === modelKey(model)) return;
  recentlyUsed.clear();
  const state = useWorkspace.getState();
  if (state.model) useWorkspace.setState({ model, cache: {} });
  else useWorkspace.setState({ model });
}

export async function refreshHealth(): Promise<Health> {
  const revision = workspaceRevision;
  try {
    const response = await fetch("/api/health", { cache: "no-store", signal: AbortSignal.timeout(5000) });
    const result = healthSchema.parse(await response.json());
    if (revision === workspaceRevision && result.status === "ready") updateModel(result.model);
    return result;
  } catch {
    return { status: "error", message: "The local health check failed. Retry to check Ollama." };
  }
}

function touch(text: string) {
  recentlyUsed.delete(text);
  recentlyUsed.set(text, true);
}

function storeBatch(texts: string[], vectors: number[][], protect: string[]) {
  const { cache, collection } = useWorkspace.getState();
  const next = { ...cache, ...Object.fromEntries(texts.map((text, i) => [text, vectors[i]])) };
  for (const text of texts) touch(text);
  const pinned = new Set([...protect, ...collection.map(({ text }) => text)]);
  const eviction = new Set([...Object.keys(next).filter((text) => !recentlyUsed.has(text)), ...recentlyUsed.keys()]);
  let size = Object.keys(next).length;
  for (const text of eviction) {
    if (size <= CACHE_LIMIT) break;
    if (!pinned.has(text) && Object.hasOwn(next, text)) {
      delete next[text];
      recentlyUsed.delete(text);
      size--;
    }
  }
  useWorkspace.setState({ cache: next });
}

type BatchResult = { vectors: number[][]; inferenceMs?: number };

let queue: Promise<unknown> = Promise.resolve();

export function getEmbeddings(raw: string[], onProgress?: (done: number, total: number) => void): Promise<BatchResult> {
  const revision = workspaceRevision;
  const ensureCurrent = () => {
    if (revision !== workspaceRevision) throw new Error("The workspace was reset. Run the request again.");
  };
  const run = async () => {
    ensureCurrent();
    const texts = raw.map((text) => textSchema.parse(text));
    const unique = [...new Set(texts)];
    let inferenceMs: number | undefined;
    let requestModel: string | undefined;
    while (true) {
      ensureCurrent();
      const { cache, model } = useWorkspace.getState();
      const missing = unique.filter((text) => !cachedVector(cache, text));
      onProgress?.(unique.length - missing.length, unique.length);
      if (!missing.length) {
        for (const text of unique) touch(text);
        return { vectors: texts.map((text) => cachedVector(cache, text)!), inferenceMs };
      }

      const batch = missing.slice(0, BATCH_SIZE);
      const response = await fetch("/api/embed", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ texts: batch }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(typeof body?.error === "string" ? body.error : "Embedding request failed. Retry the batch.");
      const result = batchSchema.safeParse(body);
      if (!result.success || !validBatch(result.data.embeddings, batch.length)) {
        throw new Error("VectorVerse received an invalid embedding batch.");
      }

      ensureCurrent();
      const key = modelKey(result.data.model);
      if (requestModel && key !== requestModel) {
        updateModel(result.data.model);
        throw new Error("The model changed during this request. Retry for a consistent result.");
      }
      const activeModel = useWorkspace.getState().model;
      if (activeModel && model && modelKey(activeModel) !== modelKey(model) && key !== modelKey(activeModel)) {
        throw new Error("The model changed during this request. Retry for a consistent result.");
      }
      if (model && key === modelKey(model)) {
        const existing = Object.values(cache)[0];
        if (existing && !validBatch(result.data.embeddings, batch.length, existing.length)) {
          throw new Error("The returned vectors have a different dimension from the cached model.");
        }
      }

      requestModel = key;
      updateModel(result.data.model);
      storeBatch(batch, result.data.embeddings, unique);
      const duration = result.data.inferenceMs;
      if (duration !== undefined) inferenceMs = (inferenceMs ?? 0) + duration;
    }
  };

  const pending = queue.then(run);
  queue = pending.catch(() => undefined);
  return pending;
}
