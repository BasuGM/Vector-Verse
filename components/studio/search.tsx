"use client";

import { Search as SearchIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { textSchema } from "@/lib/embedding";
import { corpus, keywordSearch, searchExamples, tokens, type SearchRun } from "@/lib/search";
import { rankByCosine } from "@/lib/vectors";
import { getEmbeddings, useWorkspace } from "@/lib/workspace";

function SearchResults({ mode, run, query, limit }: { mode: "Keyword" | "Semantic"; run: SearchRun | null; query: string; limit: number }) {
  const wanted = tokens(query);

  return <section className="tool-panel search-results">
    <div className="result-heading"><h2>{mode} results</h2>{run && <span className="mono">{run.milliseconds.toFixed(2)} ms ranking</span>}</div>
    {run && (run.results.length ? <ol>
      {run.results.slice(0, limit).map(({ text, score }) => <li key={text}>
        <span>{mode === "Semantic" ? text : text.split(/([\p{L}\p{N}][\p{L}\p{N}\p{M}]*)/gu).map((part, index) =>
          index % 2 === 1 && wanted.has(part.normalize("NFKC").toLowerCase())
            ? <mark key={index}>{part}</mark> : part)}</span>
        <strong className="mono" aria-label={`${mode === "Keyword" ? "Token match score" : "Cosine similarity"} ${score.toFixed(3)}`}>{score.toFixed(3)}</strong>
      </li>)}
    </ol> : <p className="small-empty">No matching keywords.</p>)}
    {!run && <p className="small-empty">Results appear here after a search.</p>}
  </section>;
}

export function SemanticSearch({ example }: { example?: string }) {
  const [query, setQuery] = useState(example === "retrieval" ? searchExamples[0] : "");
  const [searched, setSearched] = useState("");
  const [limit, setLimit] = useState(5);
  const [keyword, setKeyword] = useState<SearchRun | null>(null);
  const [semantic, setSemantic] = useState<(SearchRun & { inferenceMs?: number; model: object | null }) | null>(null);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const model = useWorkspace((state) => state.model);
  const current = semantic?.model === model ? semantic : null;

  async function search() {
    const validated = textSchema.safeParse(query);
    setError("");
    setSemantic(null);
    if (!validated.success) {
      setKeyword(null);
      setError(validated.error.issues[0].message);
      return;
    }
    const text = validated.data;
    setSearched(text);
    const keywordStart = performance.now();
    const results = keywordSearch(text);
    setKeyword({ results, milliseconds: performance.now() - keywordStart });
    setPending(true);
    try {
      const { vectors: [queryVector, ...sampleVectors], inferenceMs } = await getEmbeddings([text, ...corpus],
        (done, total) => setProgress(`${done} / ${total} embeddings available`));
      const start = performance.now();
      const ranked = rankByCosine(queryVector, corpus.map((sentence, index) => ({ text: sentence, vector: sampleVectors[index] })));
      setSemantic({
        results: ranked, milliseconds: performance.now() - start,
        inferenceMs, model: useWorkspace.getState().model,
      });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Semantic search failed. Retry the request.");
    } finally {
      setPending(false);
      setProgress("");
    }
  }

  return <div className="tool-page">
    <h1>Keyword vs. semantic search</h1>
    <p className="muted intro">Ask both methods the same question and compare what they retrieve from {corpus.length} sample sentences.</p>
    <form className="tool-panel search-form" onSubmit={(event) => { event.preventDefault(); void search(); }}>
      <div className="search-fields">
        <label className="field-label">Search query<input value={query} disabled={pending} onChange={(event) => setQuery(event.target.value)} placeholder="For example, discovering distant planets" /></label>
        <label className="field-label">Results<select value={limit} onChange={(event) => setLimit(Number(event.target.value))}>
          {Array.from({ length: 10 }, (_, index) => index + 1).map((count) => <option key={count}>{count}</option>)}
        </select></label>
        <Button disabled={pending}><SearchIcon size={16} />{pending ? "Searching…" : "Search"}</Button>
      </div>
      <div className="chips">{searchExamples.map((example) => <button type="button" className="chip" key={example} disabled={pending} onClick={() => setQuery(example)}>{example}</button>)}</div>
      <div className="search-progress" role="status">{progress || (current?.inferenceMs !== undefined ? `Ollama duration ${current.inferenceMs.toFixed(1)} ms` : "")}</div>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
    <div className="tool-grid search-grid">
      <SearchResults mode="Keyword" run={keyword} query={searched} limit={limit} />
      <SearchResults mode="Semantic" run={current} query={searched} limit={limit} />
    </div>
    <p className="muted search-note">Keyword scores count shared query tokens. Semantic scores compare vector directions, so related phrases can surface without exact wording. Keyword matching can be more useful when an exact term matters.</p>
  </div>;
}
