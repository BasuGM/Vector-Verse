import { z } from "zod";
import { BATCH_SIZE, MODEL, MODEL_TAG, validBatch, type Health, type Model } from "./embedding";

const modelList = z.object({
  models: z.array(z.object({
    name: z.string(),
    digest: z.string().min(1).optional(),
    details: z.object({ embedding_length: z.number().int().positive().optional() }).optional(),
  })),
});
const upstreamBatch = z.object({
  model: z.enum([MODEL, MODEL_TAG]),
  embeddings: z.array(z.array(z.number())),
  total_duration: z.number().nonnegative().optional(),
});

function endpoint(path: string) {
  const testPort = process.env.NODE_ENV === "development" ? process.env.VECTORVERSE_TEST_OLLAMA_PORT : undefined;
  const port = testPort && /^\d{1,5}$/.test(testPort) ? testPort : "11434";
  return `http://127.0.0.1:${port}${path}`;
}

export class OllamaError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function listModel() {
  let response: Response;
  try {
    response = await fetch(endpoint("/api/tags"), { cache: "no-store", signal: AbortSignal.timeout(3000) });
  } catch {
    throw new OllamaError("Ollama is offline. Open the Ollama app or run ollama serve, then retry.", 503);
  }
  const data = modelList.safeParse(await response.json().catch(() => null));
  if (!response.ok || !data.success) throw new OllamaError("Ollama returned an invalid model list.", 502);
  return data.data.models.find(({ name }) => name === MODEL_TAG || name === MODEL);
}

export async function checkHealth(): Promise<Health> {
  try {
    const model = await listModel();
    return model
      ? { status: "ready", model: { name: MODEL, digest: model.digest } }
      : { status: "missing", message: "Install the local model with ollama pull all-minilm, then retry." };
  } catch (error) {
    if (!(error instanceof OllamaError)) throw error;
    return { status: error.status === 503 ? "offline" : "error", message: error.message };
  }
}

export async function embedBatch(texts: string[]) {
  const installed = await listModel();
  if (!installed) throw new OllamaError("Install the local model with ollama pull all-minilm, then retry.", 503);
  const input = [...new Set(texts)];
  if (!input.length || input.length > BATCH_SIZE) throw new OllamaError("Invalid batch size.", 400);

  let response: Response;
  try {
    response = await fetch(endpoint("/api/embed"), {
      method: "POST",
      cache: "no-store",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model: MODEL, input, truncate: false }),
      signal: AbortSignal.timeout(60000),
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new OllamaError("Embedding timed out. Retry once Ollama is ready.", 504);
    }
    throw new OllamaError("Ollama disconnected. Check the local service and retry.", 503);
  }

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = z.object({ error: z.string() }).safeParse(body);
    if (response.status === 404) throw new OllamaError("The all-minilm model is unavailable. Check Ollama and retry.", 503);
    if (response.status === 400 || (detail.success && /context length|too long/i.test(detail.data.error))) {
      throw new OllamaError("Ollama rejected a text in this batch. Shorten long or densely tokenized entries, then retry.", 422);
    }
    throw new OllamaError("Ollama could not generate embeddings. Check the local service and retry.", 502);
  }

  const batch = upstreamBatch.safeParse(body);
  if (!batch.success || !validBatch(batch.data.embeddings, input.length, installed.details?.embedding_length)) {
    throw new OllamaError("Ollama returned invalid embedding vectors.", 502);
  }

  const vectors = new Map(input.map((text, index) => [text, batch.data.embeddings[index]]));
  const model: Model = { name: MODEL, digest: installed.digest };
  return {
    model,
    embeddings: texts.map((text) => vectors.get(text)!),
    inferenceMs: batch.data.total_duration === undefined ? undefined : batch.data.total_duration / 1e6,
  };
}
