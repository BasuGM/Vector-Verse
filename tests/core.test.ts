import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/embed/route";
import { checkHealth } from "@/lib/ollama";
import { validBatch } from "@/lib/embedding";
import { project } from "@/lib/projection";
import { angleDegrees, cosine, dotProduct, isVector, magnitude, rankByCosine, similarityMatrix } from "@/lib/vectors";
import { getEmbeddings, refreshHealth, useWorkspace } from "@/lib/workspace";
import { restoreWorkspace } from "@/lib/workspace-storage";

afterEach(() => {
  useWorkspace.getState().reset();
  vi.unstubAllGlobals();
});

describe("vector math", () => {
  it("computes the dot product, norm, cosine and clamped angle", () => {
    expect(dotProduct([1, 2], [3, 4])).toBe(11);
    expect(magnitude([3, 4])).toBe(5);
    expect(cosine([1, 0], [2, 0])).toBe(1);
    expect(cosine([1, 0], [0, 2])).toBe(0);
    expect(cosine([1, 0], [-2, 0])).toBe(-1);
    expect(angleDegrees(1.001)).toBe(0);
    expect(angleDegrees(0)).toBe(90);
    expect(angleDegrees(-1.001)).toBe(180);
  });

  it("handles incompatible, zero, nonfinite and empty vectors", () => {
    for (const bad of [[1], [0, 0], [NaN, 1], [Infinity, 1], []]) {
      expect(cosine([1, 0], bad)).toBeNull();
    }
    expect(isVector(Array(3))).toBe(false);
    expect(angleDegrees(NaN)).toBeNull();
    expect(validBatch([[1, 0], [0, 1]], 2, 2)).toBe(true);
    expect(validBatch([[1, 0], [0, 1]], 1)).toBe(false);
    expect(validBatch([[1, 0], [1]], 2)).toBe(false);
  });

  it("ranks on original vectors and computes a symmetric matrix", () => {
    const entries = [{ text: "away", vector: [-1, 0] }, { text: "beside", vector: [0, 1] }, { text: "along", vector: [1, 0] }];
    expect(rankByCosine([1, 0], entries).map(({ text }) => text)).toEqual(["along", "beside", "away"]);
    expect(similarityMatrix(entries)).toEqual([[1, 0, -1], [0, 1, 0], [-1, 0, 1]]);
  });
});

describe("PCA", () => {
  it("handles empty, one-point, overlapping and invalid input", () => {
    expect(project([]).state).toBe("empty");
    expect(project([[1, 2]]).points).toEqual([{ x: 0, y: 0 }]);
    expect(project([[1, 2], [1, 2]]).state).toBe("constant");
    expect(project([[1, 2], [3]]).state).toBe("invalid");
  });

  it("uses one or two components and keeps duplicate coordinates coincident", () => {
    const line = project([[1, 2, 3], [2, 3, 4]]);
    expect(line.points.every(({ y }) => y === 0)).toBe(true);
    expect(line.variance?.[0]).toBeCloseTo(1);
    const plane = project([[1, 0, 1, 0], [0, 1, 1, 0], [1, 2, 1, 0], [1, 0, 1, 0]]);
    expect(plane.points[0]).toEqual(plane.points[3]);
    expect(plane.points.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y))).toBe(true);
    expect(plane.variance?.reduce((sum, value) => sum + value, 0)).toBeCloseTo(1);
  });
});

describe("Ollama routes", () => {
  const request = (texts: string[]) => new Request("http://localhost/api/embed", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://127.0.0.1", host: "127.0.0.1" },
    body: JSON.stringify({ texts }),
  });

  it("validates before inference, deduplicates and preserves order", async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(Response.json({ models: [{ name: "all-minilm:latest", digest: "digest", details: { embedding_length: 2 } }] }))
      .mockResolvedValueOnce(Response.json({ model: "all-minilm", embeddings: [[1, 0], [0, 1]], total_duration: 2500000 }));
    vi.stubGlobal("fetch", fetcher);
    expect((await POST(request(["x".repeat(501)]))).status).toBe(400);
    expect(fetcher).not.toHaveBeenCalled();
    const response = await POST(request([" a ", "b", "a"]));
    expect(response.status).toBe(200);
    expect(JSON.parse(fetcher.mock.calls[1][1].body)).toEqual({ model: "all-minilm", input: ["a", "b"], truncate: false });
    expect(await response.json()).toEqual({
      model: { name: "all-minilm", digest: "digest" }, embeddings: [[1, 0], [0, 1], [1, 0]], inferenceMs: 2.5,
    });
  });

  it("reports offline, missing and invalid vectors", async () => {
    const fetcher = vi.fn().mockRejectedValueOnce(new TypeError("offline"))
      .mockResolvedValueOnce(Response.json({ models: [] }))
      .mockResolvedValueOnce(Response.json({ models: [{ name: "all-minilm:latest" }] }))
      .mockResolvedValueOnce(Response.json({ model: "all-minilm", embeddings: [[0, 0]] }));
    vi.stubGlobal("fetch", fetcher);
    expect((await checkHealth()).status).toBe("offline");
    expect((await checkHealth()).status).toBe("missing");
    expect((await POST(request(["a"]))).status).toBe(502);
  });
});

describe("embedding cache", () => {
  it("keeps successful batches when a later batch fails and retries only misses", async () => {
    const texts = Array.from({ length: 17 }, (_, index) => String(index));
    const model = { name: "all-minilm", digest: "test" };
    const fetcher = vi.fn()
      .mockResolvedValueOnce(Response.json({ model, embeddings: texts.slice(0, 16).map(() => [1, 0]) }))
      .mockResolvedValueOnce(Response.json({ error: "Unavailable" }, { status: 503 }))
      .mockResolvedValueOnce(Response.json({ model, embeddings: [[0, 1]], inferenceMs: 3 }));
    vi.stubGlobal("fetch", fetcher);
    await expect(getEmbeddings(texts)).rejects.toThrow("Unavailable");
    expect(Object.keys(useWorkspace.getState().cache)).toHaveLength(16);
    const retry = await getEmbeddings(texts);
    expect(JSON.parse(fetcher.mock.calls[2][1].body)).toEqual({ texts: ["16"] });
    expect(retry.vectors.at(-1)).toEqual([0, 1]);
    expect(retry.inferenceMs).toBe(3);
  });
});

describe("workspace restoration", () => {
  it("restores valid fields and rejects cache vectors without a compatible shape or model", () => {
    const snapshot = {
      collection: [{ text: "React", category: "Technology" }, { text: "React", category: "Science" }, { text: "bad", category: "Unknown" }],
      cache: { React: [1, 0], zero: [0, 0], mismatch: [1], infinity: [Infinity, 0] },
      cacheOrder: ["React", "zero"],
      model: { name: "all-minilm", digest: "abc" },
      tab: "matrix",
      theme: "light",
      labels: false,
    };
    expect(restoreWorkspace(snapshot)).toEqual({
      collection: [{ text: "React", category: "Technology" }],
      cache: { React: [1, 0] },
      cacheOrder: ["React"],
      model: snapshot.model,
      tab: "matrix",
      theme: "light",
      labels: false,
    });
    expect(restoreWorkspace({ ...snapshot, model: { name: "different" } }).cache).toEqual({});
  });

  it("invalidates cached vectors when Ollama reports a new digest", async () => {
    useWorkspace.setState({ model: { name: "all-minilm", digest: "old" }, cache: { React: [1, 0] } });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({
      status: "ready", model: { name: "all-minilm", digest: "new" },
    })));
    await refreshHealth();
    expect(useWorkspace.getState().cache).toEqual({});
    expect(useWorkspace.getState().model?.digest).toBe("new");
  });
});
