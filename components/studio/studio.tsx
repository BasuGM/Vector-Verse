"use client";

import { AudioLines, Grid2X2, Palette, RotateCcw, RotateCw, ScanLine, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Header } from "@/components/header";
import { studioTabs, type StudioTab } from "@/lib/content";
import { MODEL, type Health } from "@/lib/embedding";
import { hydrateWorkspace, refreshHealth, useStorageNotice, useWorkspace } from "@/lib/workspace";
import type { Theme } from "@/lib/workspace-storage";
import { Explorer } from "./explorer";
import { Matrix } from "./matrix";
import { SemanticSearch } from "./search";
import { Similarity } from "./similarity";

const icons = { explorer: ScanLine, similarity: AudioLines, matrix: Grid2X2, search: Search };
const labels = { explorer: "Explorer", similarity: "Similarity", matrix: "Matrix", search: "Search" };

export function Studio({ initialTab, example }: { initialTab?: StudioTab; example?: string }) {
  const tab = useWorkspace((state) => state.tab);
  const setTab = useWorkspace((state) => state.setTab);
  const [health, setHealth] = useState<Health | null>(null);
  const [checking, setChecking] = useState(false);
  const theme = useWorkspace((state) => state.theme);
  const setTheme = useWorkspace((state) => state.setTheme);
  const reset = useWorkspace((state) => state.reset);
  const [workspaceKey, setWorkspaceKey] = useState(0);
  const storageIssue = useStorageNotice((state) => state.message);

  async function reconnect() {
    setChecking(true);
    setHealth(await refreshHealth());
    setChecking(false);
  }

  useEffect(() => {
    hydrateWorkspace();
    if (initialTab) setTab(initialTab);
  }, [initialTab, setTab]);

  useEffect(() => {
    let alive = true;
    const check = () => { void refreshHealth().then((result) => { if (alive) setHealth(result); }); };
    check();
    const timer = window.setInterval(check, 15000);
    return () => { alive = false; window.clearInterval(timer); };
  }, []);

  const status = checking || !health ? "Checking Ollama" : {
    ready: "Model online", offline: "Ollama offline", missing: "Model missing", error: "Connection error",
  }[health.status];

  return <div className="studio-shell">
    <Header current="studio">
      <span className="model-name mono">{MODEL}</span>
      <button type="button" onClick={() => void reconnect()} className="connection" aria-label={`${status}. Refresh connection`}>
        <span className={`connection-dot ${health?.status ?? ""}`} />{status}<RotateCw size={13} />
      </button>
      <label className="theme-control">
        <Palette size={15} aria-hidden="true" />
        <select aria-label="Theme" title="Theme" value={theme} onChange={(event) => setTheme(event.target.value as Theme)}>
          <option value="dark">Dark</option><option value="light">Light</option><option value="system">System</option>
        </select>
      </label>
    </Header>
    {health && health.status !== "ready" && <div className="health-banner" role="status">{health.message}</div>}
    {storageIssue && <div className="health-banner" role="status">{storageIssue}</div>}
    <nav className="studio-toolbar" aria-label="Studio tools">
      {studioTabs.map((item) => {
        const Icon = icons[item];
        return <button type="button" key={item} aria-current={tab === item ? "page" : undefined} onClick={() => setTab(item)}>
          <Icon size={16} /> {labels[item]}
        </button>;
      })}
      <button type="button" className="workspace-reset" title="Reset workspace" aria-label="Reset workspace" onClick={() => {
        if (window.confirm("Reset the collection, cached embeddings, and workspace preferences?")) {
          reset();
          setWorkspaceKey((key) => key + 1);
        }
      }}><RotateCcw size={14} /><span>Reset workspace</span></button>
    </nav>
    <main className="studio-main" key={`${workspaceKey}:${example}`}>
      {tab === "explorer" && <Explorer example={example} />}
      {tab === "similarity" && <Similarity example={example} />}
      {tab === "matrix" && <Matrix />}
      {tab === "search" && <SemanticSearch example={example} />}
    </main>
  </div>;
}
