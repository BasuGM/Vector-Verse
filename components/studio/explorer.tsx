"use client";

import { Check, ChevronDown, Crosshair, LibraryBig, LocateFixed, Plus, Scan, Trash2, X, ZoomIn } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { Button } from "@/components/ui/button";
import { animalExperiment, categories, groupColor, presets, type Category, type Entry, type Preset } from "@/lib/content";
import { COLLECTION_LIMIT } from "@/lib/embedding";
import { project } from "@/lib/projection";
import { magnitude, rankByCosine } from "@/lib/vectors";
import { cachedVector, getEmbeddings, useWorkspace } from "@/lib/workspace";

type EmbeddedEntry = Entry & { vector: number[] };
type Point = { x: number; y: number };

function Collection({ selected, select, example }: { selected: string | null; select: (text: string) => void; example?: Preset }) {
  const entries = useWorkspace((state) => state.collection);
  const cache = useWorkspace((state) => state.cache);
  const add = useWorkspace((state) => state.add);
  const remove = useWorkspace((state) => state.remove);
  const clear = useWorkspace((state) => state.clear);
  const [input, setInput] = useState("");
  const [category, setCategory] = useState<Category>("Custom");
  const [preset, setPreset] = useState(example?.id ?? "");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [progress, setProgress] = useState("");
  const [busy, setBusy] = useState(false);
  const ready = entries.filter(({ text }) => cachedVector(cache, text)).length;
  const availablePresets = example?.id === "animals" ? [...presets, animalExperiment] : presets;

  function addEntries(texts: string[], group: Category) {
    const message = add(texts, group);
    const accepted = /^(Added|Skipped)/.test(message);
    setNote(accepted ? message : "");
    setError(accepted ? "" : message);
    return message.startsWith("Added");
  }

  async function generate() {
    setBusy(true);
    setError("");
    try {
      const { collection } = useWorkspace.getState();
      if (!collection.length) return;
      await getEmbeddings(collection.map(({ text }) => text), (done, total) => setProgress(`${done} / ${total} embedded`));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Embedding failed. Check Ollama and retry.");
    } finally {
      setBusy(false);
      setProgress("");
    }
  }

  return <aside id="explorer-collection" className="workspace-panel collection-panel" aria-label="Collection">
    <div className="panel-title"><h2><LibraryBig size={17} /> Collection</h2><span className="panel-counter">{entries.length}/{COLLECTION_LIMIT}</span></div>
    <div className="panel-section">
      <form onSubmit={(event) => { event.preventDefault(); if (addEntries(input.split(/\r?\n/), category)) setInput(""); }}>
        <label className="field-label">Add text<textarea placeholder="One word or sentence per line" rows={3} value={input} onChange={(event) => setInput(event.target.value)} /></label>
        <div className="inline-fields">
          <select aria-label="New entry category" value={category} onChange={(event) => setCategory(event.target.value as Category)}>
            {categories.map((group) => <option key={group}>{group}</option>)}
          </select>
          <Button variant="outline"><Plus size={15} /> Add</Button>
        </div>
      </form>
    </div>
    <div className="panel-section preset-section">
      <label className="field-label">Preset collection
        <select value={preset} onChange={(event) => setPreset(event.target.value)}>
          <option value="">Choose a preset</option>
          {availablePresets.map((option) => <option key={option.id} value={option.id}>{option.name} · {option.texts.length}</option>)}
        </select>
      </label>
      <Button type="button" className="full-width" variant="outline" disabled={!preset || busy} onClick={() => {
        const choice = availablePresets.find((item) => item.id === preset);
        if (choice) addEntries(choice.texts, choice.category);
      }}>Load preset</Button>
    </div>
    <div className="collection-items">
      <div className="section-label"><span>Text entries</span>
        {entries.length > 0 && <button type="button" className="quiet-button" onClick={() => {
          clear(); setNote(""); setError("");
        }}><Trash2 size={14} /> Clear</button>}
      </div>
      {!entries.length && <p className="empty-note">Add your own text or load a preset to begin.</p>}
      <ul aria-label="Collection entries">
        {entries.map(({ text, category }) => <li key={text} className={selected === text ? "entry is-selected" : "entry"}>
          <button type="button" className="entry-select" title={text} aria-pressed={selected === text} onClick={() => select(text)}>
            <span className="group-dot" style={{ backgroundColor: groupColor(category) }} /><span className="entry-text">{text}</span>
            {cachedVector(cache, text) ? <Check size={13} aria-label="Embedded" /> : <span className="entry-pending" title="Waiting for embedding">·</span>}
          </button>
          <button type="button" className="icon-button remove-entry" aria-label={`Remove ${text}`} onClick={() => remove(text)}><X size={14} /></button>
        </li>)}
      </ul>
    </div>
    <div className="panel-section collection-footer">
      {(error || note) && <p className={error ? "error" : "muted"} role={error ? "alert" : "status"}>{error || note}</p>}
      <Button type="button" className="full-width" disabled={busy || !entries.length || ready === entries.length}
        onClick={() => void generate()}><Scan size={16} />{busy ? "Generating…" : "Generate embeddings"}</Button>
      <p className="mono status-line" role="status">{busy ? progress || "Starting local inference…" : `${ready} / ${entries.length} embedded`}</p>
    </div>
  </aside>;
}

function ProjectionCanvas({ entries, points, state, variance, selected, neighbours, select }: {
  entries: EmbeddedEntry[];
  points: Point[];
  state: ReturnType<typeof project>["state"];
  variance: ReturnType<typeof project>["variance"];
  selected: string | null;
  neighbours: Set<string>;
  select: (text: string) => void;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const labels = useWorkspace((workspace) => workspace.labels);
  const setLabels = useWorkspace((workspace) => workspace.setLabels);
  const grid = useId();
  const plot = useRef<HTMLDivElement>(null);
  const [zoomedPoints, setZoomedPoints] = useState<Point[] | null>(null);
  const zoomed = zoomedPoints === points;
  const extreme = Math.max(0, ...points.flatMap(({ x, y }) => [Math.abs(x) / 250, Math.abs(y) / 170]));
  const scale = extreme ? (zoomed ? 1.45 : 1) / extreme : 0;
  const positioned = points.map((point, index) => {
    const entry = entries[index];
    const x = 320 + point.x * scale;
    const y = 220 - point.y * scale;
    const label = entry.text.length > 23 ? entry.text.slice(0, 22) + "…" : entry.text;
    const right = x < 465;
    return { entry, x, y, label, right, priority: entry.text === selected || entry.text === hovered };
  });
  const visibleLabels = new Set<string>();
  const boxes: { left: number; right: number; top: number; bottom: number }[] = [];
  for (const point of [...positioned].sort((a, b) => Number(b.priority) - Number(a.priority))) {
    if (!labels && !point.priority) continue;
    const width = point.label.length * 7.8;
    const left = point.right ? point.x + 11 : point.x - 11 - width;
    const box = { left, right: left + width, top: point.y - 22, bottom: point.y - 4 };
    if (point.priority || !boxes.some((other) => box.left < other.right && other.left < box.right &&
        box.top < other.bottom && other.top < box.bottom)) {
      visibleLabels.add(point.entry.text);
      boxes.push(box);
    }
  }
  const projectionMessage = state === "single" ? "Add another embedded entry to calculate PCA."
    : state === "constant" ? "These vectors have no variance to project."
    : state === "invalid" ? "These vectors could not be projected." : null;

  return <section className="projection" aria-label="Semantic space">
    <div className="canvas-toolbar">
      <div><h1>Semantic space</h1><p>Principal component analysis</p></div>
      <div className="canvas-actions">
        <label className="label-toggle"><input type="checkbox" checked={labels} onChange={(event) => setLabels(event.target.checked)} /> Labels</label>
        <Button type="button" variant="outline" aria-label="Zoom in" title="Zoom in" disabled={!extreme || zoomed} onClick={() => setZoomedPoints(points)}><ZoomIn size={15} /></Button>
        <Button type="button" variant="outline" disabled={!points.length} onClick={() => {
          setZoomedPoints(null);
          setHovered(null);
          plot.current?.scrollIntoView({ block: "nearest" });
        }}><LocateFixed size={15} /><span>Fit view</span></Button>
      </div>
    </div>
    <div className="plot-frame" ref={plot}>
      {points.length > 0 ? <svg className="pca-plot" viewBox="0 0 640 440" role="group" aria-label="PCA visualization">
        <defs><pattern id={grid} width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="var(--graph-grid)" /></pattern></defs>
        <rect width="640" height="440" fill={`url(#${grid})`} />
        <path d="M20 220 H620 M320 20 V420" stroke="var(--graph-axis)" strokeDasharray="4 6" opacity=".7" />
        <text x="607" y="209" className="axis-label">PC1</text><text x="329" y="25" className="axis-label">PC2</text>
        {positioned.map(({ entry, x, y, label, right }) => {
          const active = selected === entry.text;
          const near = neighbours.has(entry.text);
          const hot = hovered === entry.text;
          return <g key={entry.text} className="plot-point" tabIndex={0} role="button" aria-label={`Select ${entry.text} from plot`}
            aria-pressed={active} transform={`translate(${x}, ${y})`} onClick={() => select(entry.text)}
            onPointerEnter={() => setHovered(entry.text)} onPointerLeave={() => setHovered(null)}
            onFocus={() => setHovered(entry.text)} onBlur={() => setHovered(null)}
            onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); select(entry.text); } }}>
            <title>{entry.text} · {entry.category}</title>
            <circle r="13" fill="transparent" />
            {(active || near || hot) && <circle r={active ? 11 : 8} fill="none" stroke={active ? "var(--foreground)" : groupColor(entry.category)} opacity=".85" />}
            <circle r={active || hot ? 5.7 : 4} fill={groupColor(entry.category)} stroke="var(--canvas)" />
            {visibleLabels.has(entry.text) && <text className="point-label" x={right ? 11 : -11} y="-8"
              textAnchor={right ? "start" : "end"}>{label}</text>}
          </g>;
        })}
      </svg> : <div className="canvas-empty">
        <div className="empty-mark"><Crosshair size={28} strokeWidth={1.3} /></div>
        <h2>Plot your first embeddings</h2>
        <p>Add text or load a preset, then generate embeddings to see how the model places them in semantic space.</p>
      </div>}
      {projectionMessage && <div className="plot-message" role="status">{projectionMessage}</div>}
    </div>
    <div className="canvas-footer">
      <div className="canvas-stats mono">
        <span>{entries.length} plotted</span>
        {entries[0] && <span>{entries[0].vector.length} dimensions</span>}
        {variance && <span>PC1 {(variance[0] * 100).toFixed(1)}% · PC2 {(variance[1] * 100).toFixed(1)}% variance</span>}
      </div>
      <p>PCA shows a 2D approximation. Neighbours use cosine similarity in the original space.</p>
    </div>
  </section>;
}

function Inspector({ entry, vector, neighbours, select }: {
  entry?: Entry;
  vector?: number[];
  neighbours: ReturnType<typeof rankByCosine<EmbeddedEntry>>;
  select: (text: string) => void;
}) {
  const categorize = useWorkspace((state) => state.categorize);
  const model = useWorkspace((state) => state.model);
  const [copy, setCopy] = useState<{ text: string; message: string } | null>(null);
  const largest = vector ? Math.max(...vector.map(Math.abs)) : 0;
  return <aside id="explorer-inspector" className="workspace-panel inspector" aria-label="Inspector">
    <div className="panel-title"><h2><Crosshair size={17} /> Inspector</h2></div>
    {!entry ? <div className="inspector-empty"><Scan size={23} strokeWidth={1.4} /><p>Select a text entry or point to inspect it.</p></div> : <>
      <div className="panel-section inspector-summary">
        <h3>{entry.text}</h3>
        <label className="field-label">Category
          <select value={entry.category} onChange={(event) => categorize(entry.text, event.target.value as Category)}>
            {categories.map((category) => <option key={category}>{category}</option>)}
          </select>
        </label>
        {vector ? <dl className="inspector-stats">
          <div><dt>Model</dt><dd>{model?.name}</dd></div>
          <div><dt>Dimensions</dt><dd>{vector.length}</dd></div>
          <div><dt>Magnitude</dt><dd>{magnitude(vector).toFixed(4)}</dd></div>
        </dl> : <p className="muted">Generate embeddings to inspect this entry.</p>}
      </div>
      {vector && <>
        <div className="panel-section">
          <h3 className="small-heading">Nearest neighbours</h3>
          {neighbours.length ? <ol className="neighbour-list">
            {neighbours.map(({ text, category, score }) => <li key={text}><button type="button" onClick={() => select(text)} title={text}>
              <span className="group-dot" style={{ backgroundColor: groupColor(category) }} /><span>{text}</span><strong className="mono">{score.toFixed(3)}</strong>
            </button></li>)}
          </ol> : <p className="muted">Embed another entry to see neighbours.</p>}
        </div>
        <div className="panel-section vector-section">
          <h3 className="small-heading">Raw vector</h3>
          <svg viewBox={`0 0 ${vector.length} 64`} preserveAspectRatio="none" role="img" aria-label="Embedding dimension values" className="raw-vector">
            <path d={`M0 32 H${vector.length}`} stroke="var(--graph-axis)" />
            {vector.map((value, i) => <line key={i} x1={i + .5} x2={i + .5} y1={32} y2={32 - value / largest * 30}
              stroke={value >= 0 ? "var(--group-technology)" : "var(--group-emotion)"} strokeWidth=".74" />)}
          </svg>
          <details><summary><ChevronDown size={14} /> Numerical values</summary><pre>{JSON.stringify(vector, null, 2)}</pre></details>
          <Button type="button" className="full-width" variant="outline" onClick={async () => {
            try {
              await navigator.clipboard.writeText(JSON.stringify(vector));
              setCopy({ text: entry.text, message: "Embedding copied." });
            } catch {
              setCopy({ text: entry.text, message: "Clipboard unavailable. Use Numerical values to copy manually." });
            }
          }}>Copy embedding as JSON</Button>
          {copy?.text === entry.text && <p className="muted" role="status">{copy.message}</p>}
        </div>
      </>}
    </>}
  </aside>;
}

export function Explorer({ example }: { example?: string }) {
  const collection = useWorkspace((state) => state.collection);
  const vectors = useWorkspace(useShallow((state) => state.collection
    .map(({ text }) => cachedVector(state.cache, text)).filter((vector): vector is number[] => vector !== undefined)));
  const view = useMemo(() => project(vectors), [vectors]);
  const embedded = useWorkspace(useShallow((state) => state.collection.filter(({ text }) => !!cachedVector(state.cache, text))));
  const points = embedded.map((entry, index) => ({ ...entry, vector: vectors[index] }));
  const [selection, select] = useState<string | null>(null);
  const [mobilePanel, setMobilePanel] = useState<"collection" | "inspector" | null>("collection");
  const entry = collection.find(({ text }) => text === selection);
  const vector = points.find(({ text }) => text === selection)?.vector;
  const neighbours = vector ? rankByCosine(vector, points.filter(({ text }) => text !== selection)).slice(0, 5) : [];
  const preset = example === "animals" ? animalExperiment : presets.find(({ id }) => id === example);

  return <div className="explorer" data-mobile-panel={mobilePanel ?? undefined}>
    <div className="mobile-panels">
      <Button type="button" variant="outline" aria-expanded={mobilePanel === "collection"} aria-controls="explorer-collection"
        onClick={() => setMobilePanel(mobilePanel === "collection" ? null : "collection")}><LibraryBig size={15} /> Collection</Button>
      <Button type="button" variant="outline" aria-expanded={mobilePanel === "inspector"} aria-controls="explorer-inspector"
        onClick={() => setMobilePanel(mobilePanel === "inspector" ? null : "inspector")}><Crosshair size={15} /> Inspector</Button>
    </div>
    <Collection selected={entry?.text ?? null} select={select} example={preset} />
    <ProjectionCanvas entries={points} points={view.points} state={view.state} variance={view.variance}
      select={select} selected={entry?.text ?? null} neighbours={new Set(neighbours.map(({ text }) => text))} />
    <Inspector entry={entry} vector={vector} neighbours={neighbours} select={select} />
  </div>;
}
