import { checkHealth } from "@/lib/ollama";

export async function GET() {
  return Response.json(await checkHealth(), { headers: { "cache-control": "no-store" } });
}
