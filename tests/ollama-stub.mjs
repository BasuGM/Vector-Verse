import { createHash } from "node:crypto";
import { createServer } from "node:http";

const dimension = 12;
const model = { name: "all-minilm:latest", digest: "playwright-fixture", details: { embedding_length: dimension } };

const server = createServer(async (request, response) => {
  response.setHeader("content-type", "application/json");
  if (request.method === "GET" && request.url === "/api/tags") {
    response.end(JSON.stringify({ models: [model] }));
    return;
  }

  if (request.method === "POST" && request.url === "/api/embed") {
    try {
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      const { input, model: requested, truncate } = JSON.parse(Buffer.concat(chunks).toString());
      if (requested !== "all-minilm" || truncate !== false || !Array.isArray(input) || input.length > 16) throw new Error("Invalid request");
      const embeddings = input.map((text) => {
        const bytes = createHash("sha256").update(text).digest().subarray(0, dimension);
        return Array.from(bytes, (byte) => (byte - 128) / 128);
      });
      response.end(JSON.stringify({ model: "all-minilm", embeddings }));
      return;
    } catch {
      response.writeHead(400);
      response.end(JSON.stringify({ error: "Invalid fixture request" }));
      return;
    }
  }

  response.writeHead(404);
  response.end(JSON.stringify({ error: "Unknown fixture route" }));
});

server.listen(Number(process.env.OLLAMA_STUB_PORT), "127.0.0.1");
