import { requestSchema } from "@/lib/embedding";
import { embedBatch, OllamaError } from "@/lib/ollama";

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type")?.split(";")[0]?.trim();
  if (contentType !== "application/json") return Response.json({ error: "Send JSON embedding input." }, { status: 415 });
  const origin = request.headers.get("origin");
  const url = new URL(request.url);
  const host = request.headers.get("host") ?? url.host;
  if (origin && (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) || origin !== `${url.protocol}//${host}`)) {
    return Response.json({ error: "Use the local VectorVerse page to generate embeddings." }, { status: 403 });
  }
  const json = await request.json().catch(() => null);
  const input = requestSchema.safeParse(json);
  if (!input.success) {
    return Response.json({ error: input.error.issues[0]?.message ?? "Invalid embedding input." }, { status: 400 });
  }

  try {
    return Response.json(await embedBatch(input.data.texts), { headers: { "cache-control": "no-store" } });
  } catch (error) {
    if (error instanceof OllamaError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Embedding generation failed. Check Ollama and retry." }, { status: 500 });
  }
}
