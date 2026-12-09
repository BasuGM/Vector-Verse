"use client";

import { ArrowRightLeft, MoveRight } from "lucide-react";
import { useState } from "react";
import { AngleDiagram, CosineDemo } from "@/components/angle";
import { Button } from "@/components/ui/button";
import { comparisons } from "@/lib/content";
import { textSchema } from "@/lib/embedding";
import { angleDegrees, cosine } from "@/lib/vectors";
import { getEmbeddings, useWorkspace } from "@/lib/workspace";

type Result = { score: number; angle: number; dimensions: number; inferenceMs?: number; model: object | null };

export function Similarity({ example }: { example?: string }) {
  const pair = example === "antonyms" ? comparisons[5] : example === "context" ? comparisons[4] : comparisons[0];
  const [first, setFirst] = useState<string>(pair[0]);
  const [second, setSecond] = useState<string>(pair[1]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const model = useWorkspace((state) => state.model);
  const current = result?.model === model ? result : null;

  async function compare() {
    setError("");
    setResult(null);
    const texts = [textSchema.safeParse(first), textSchema.safeParse(second)];
    if (!texts[0].success || !texts[1].success) {
      setError(texts.find((text) => !text.success)?.error?.issues[0].message ?? "Enter two texts.");
      return;
    }
    setPending(true);
    try {
      const { vectors: [a, b], inferenceMs } = await getEmbeddings([texts[0].data, texts[1].data]);
      const score = cosine(a, b);
      const angle = score === null ? null : angleDegrees(score);
      if (score === null || angle === null) throw new Error("The two vectors could not be compared.");
      setResult({ score, angle, inferenceMs, dimensions: a.length, model: useWorkspace.getState().model });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Comparison failed. Retry the request.");
    } finally {
      setPending(false);
    }
  }

  return <div className="tool-page">
    <h1>Similarity playground</h1>
    <p className="muted intro">Compare the directions of two texts in the model’s embedding space.</p>
    <div className="tool-grid">
      <form className="tool-panel comparison-form" onSubmit={(event) => { event.preventDefault(); void compare(); }}>
        <label>Text A<textarea rows={3} value={first} disabled={pending} onChange={(event) => { setFirst(event.target.value); setResult(null); }} /></label>
        <label>Text B<textarea rows={3} value={second} disabled={pending} onChange={(event) => { setSecond(event.target.value); setResult(null); }} /></label>
        <div className="actions">
          <Button disabled={pending}><ArrowRightLeft size={16} />{pending ? "Comparing…" : "Compare embeddings"}</Button>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <h2 className="small-heading">Try a comparison</h2>
        <div className="chips">{comparisons.map(([a, b]) => <button className="chip" type="button" key={a} disabled={pending}
          onClick={() => { setFirst(a); setSecond(b); setResult(null); setError(""); }}>{a} <MoveRight size={13} /> {b}</button>)}</div>
      </form>
      <section className="tool-panel compare-result" aria-live="polite">
        <h2>Vector comparison</h2>
        {current ? <>
          <dl className="metrics">
            <div><dt>Cosine similarity</dt><dd>{current.score.toFixed(4)}</dd></div>
            <div><dt>Angle</dt><dd>{current.angle.toFixed(1)}°</dd></div>
            <div><dt>Dimensions</dt><dd>{current.dimensions}</dd></div>
            {current.inferenceMs !== undefined && <div><dt>Ollama duration</dt><dd>{current.inferenceMs.toFixed(1)} ms</dd></div>}
          </dl>
          <AngleDiagram angle={current.angle} />
          <p className="muted">Angle illustration constructed from the cosine of the original vectors.</p>
        </> : <div className="small-empty">{pending ? "Waiting for the local model…" : "Compare two texts to see their scores and angle."}</div>}
      </section>
    </div>
    <section className="tool-panel educational-panel">
      <h2>Explore the cosine scale</h2>
      <p className="muted">A smaller angle gives a higher cosine. Antonyms can score highly when they tend to appear in similar contexts. Cosine measures direction and cannot establish factual equivalence or linguistic opposition.</p>
      <CosineDemo />
    </section>
  </div>;
}
