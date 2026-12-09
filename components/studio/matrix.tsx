"use client";

import { useMemo, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { similarityMatrix } from "@/lib/vectors";
import { cachedVector, useWorkspace } from "@/lib/workspace";

const DISPLAY_LIMIT = 20;

export function Matrix() {
  const cache = useWorkspace((state) => state.cache);
  const entries = useWorkspace(useShallow((state) => state.collection.filter(({ text }) => !!cachedVector(state.cache, text))));
  const [selection, setSelection] = useState<string[] | null>(null);
  const [pair, setPair] = useState<[string, string] | null>(null);
  const subset = entries.filter(({ text }) => !selection || selection.includes(text)).slice(0, DISPLAY_LIMIT);
  const picked = subset.map(({ text }) => text);
  const row = pair ? picked.indexOf(pair[0]) : -1;
  const col = pair ? picked.indexOf(pair[1]) : -1;

  const matrix = useMemo(() => similarityMatrix(entries.filter(({ text }) => !selection || selection.includes(text))
    .slice(0, DISPLAY_LIMIT).map(({ text }) => ({ text, vector: cachedVector(cache, text)! }))), [cache, entries, selection]);
  const score = row >= 0 && col >= 0 ? matrix[row][col] : null;

  return <div className="tool-page matrix-page">
    <h1>Similarity matrix</h1>
    <p className="muted intro">Compare pairwise cosine scores across embedded entries in your Explorer collection.</p>
    {entries.length ? <section className="tool-panel">
      <div className="matrix-header">
        <details>
          <summary>Choose entries · {subset.length}/{DISPLAY_LIMIT}</summary>
          <fieldset className="matrix-options"><legend>Entries to display</legend>
            {entries.map(({ text }) => {
              const checked = picked.includes(text);
              return <label key={text} title={text}>
                <input type="checkbox" checked={checked} disabled={!checked && picked.length >= DISPLAY_LIMIT}
                  onChange={(event) => setSelection(event.target.checked ? [...picked, text] : picked.filter((value) => value !== text))} />
                <span>{text}</span>
              </label>;
            })}
          </fieldset>
        </details>
        <div className="matrix-scale mono" aria-label="Colour scale: minus one to plus one"><span>−1</span><span className="matrix-gradient" /><span>+1</span></div>
      </div>
      {subset.length ? <div className="matrix-scroll">
        <table className="matrix-table" aria-label="Pairwise cosine scores">
          <thead><tr><td />{subset.map(({ text }) => <th scope="col" key={text} title={text}><span>{text}</span></th>)}</tr></thead>
          <tbody>{subset.map(({ text: a }, r) => <tr key={a}>
            <th scope="row" title={a}><span>{a}</span></th>
            {subset.map(({ text: b }, c) => {
              const value = matrix[r][c];
              const color = value !== null && value < 0 ? "var(--matrix-negative)" : "var(--matrix-positive)";
              const intensity = value === null ? 0 : Math.abs(value) * 100;
              return <td key={b}><button type="button" aria-pressed={r === row && c === col}
                aria-label={`${a} and ${b}: ${value === null ? "unavailable" : value.toFixed(4)}`}
                onClick={() => setPair([a, b])}
                style={{ backgroundColor: `color-mix(in srgb, ${color} ${intensity}%, var(--matrix-neutral))` }}>
                <span>{value === null ? "–" : value.toFixed(2)}</span>
              </button></td>;
            })}
          </tr>)}</tbody>
        </table>
      </div> : <p className="small-empty">Choose at least one entry.</p>}
      <p className="matrix-inspection muted" role="status">{score !== null && pair ? `${pair[0]} × ${pair[1]} · Cosine ${score.toFixed(4)}` : "Select a cell to inspect its pair."}</p>
    </section> : <section className="tool-panel small-empty">Generate embeddings in Explorer to populate the matrix.</section>}
  </div>;
}
