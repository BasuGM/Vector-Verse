# VectorVerse

![Next.js 16](https://img.shields.io/badge/Next.js-16-111827?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-0891B2?logo=tailwindcss&logoColor=white)
[![Ollama local inference](https://img.shields.io/badge/Ollama-local_inference-000000?logo=ollama&logoColor=white)](https://ollama.com/)
[![all-minilm embeddings](https://img.shields.io/badge/all--minilm-embeddings-0369A1)](https://ollama.com/library/all-minilm)
[![ml-pca dimensionality reduction](https://img.shields.io/badge/ml--pca-dimensionality_reduction-6D28D9)](https://github.com/mljs/pca)

**Meaning has a shape.** VectorVerse is a local studio for exploring how an embedding model represents words and sentences as vectors. Generate embeddings on your Mac, plot a collection, and inspect the numbers behind each result.

- **Explore semantic space.** Combine presets or enter your own text. Select a point to inspect its category, five nearest neighbours, and raw vector.
- **Compare two texts.** Read their cosine similarity and angle, then compare a whole collection in the Matrix tab.
- **Try two kinds of search.** Enter the same query for keyword matching and semantic ranking and see which sentences each method retrieves.

![VectorVerse Explorer showing Technology and Nature points in the PCA plot. The Inspector displays React’s nearest neighbours and 384-dimensional vector.](docs/images/hero.webp)

**Explorer with real MiniLM embeddings.** The Technology and Nature presets contribute 22 entries to the plot. With React selected, the Inspector shows TypeScript and JavaScript among its nearest neighbours and lets you copy the embedding as JSON.

## Quick start

Use Node.js 22 or later, npm, and [Ollama for macOS](https://ollama.com/download/mac). Open the Ollama app or start `ollama serve` in a separate terminal.

```sh
ollama pull all-minilm
npm ci
npm run dev
```

Open [Studio](http://127.0.0.1:3000/studio). Choose **Technology** under **Preset collection**, select **Load preset**, then select **Generate embeddings**. Add the **Nature** preset to see how the expanded collection changes the PCA projection.

Dependencies, fonts, and model weights download during initial setup. Afterward, VectorVerse runs offline on an Apple Silicon Mac with 8 GB of unified memory. The app and Ollama communicate over loopback.

## Screens

### Landing page

![VectorVerse landing page showing the Meaning has a shape headline, Studio and Learn links, and an illustrative semantic plot.](docs/images/home.webp)

The opening plot illustrates how assigned categories appear in a semantic space. **Start exploring** opens the workspace where you can generate your own points.

### Similarity playground

![Similarity playground comparing Happy and Joyful with a cosine score, angle, embedding dimensions, measured Ollama duration, and two unit vectors.](docs/images/similarity.webp)

Compare **Happy** and **Joyful** to see the angle derived from their actual cosine score. Use the slider below the comparison to explore how the cosine changes between 0° and 180°, even with Ollama stopped.

### Similarity matrix

![Pairwise heatmap of Technology and Nature entries with the React and Angular cell selected.](docs/images/matrix.webp)

Choose up to 20 embedded entries and select a cell to inspect its exact cosine score. This example selects **React × Angular**. The diagonal compares each entry with itself.

### Keyword versus semantic search

![Side-by-side results for Affordable transportation. The keyword list highlights Affordable in a bicycle sentence, while the semantic list starts with a low-cost bus sentence.](docs/images/search.webp)

The keyword result contains **Affordable**. The top semantic result describes a **low-cost way to commute** without using either exact query term. Each list reports its ranking time separately from embedding time.

### Learn and guided experiments

![Learn page showing an explanation of how embeddings work, the cosine diagram, and five guided experiments that link into Studio.](docs/images/learn.webp)

Learn covers embeddings, cosine similarity, PCA, ambiguity, and retrieval. The guided experiments open Studio with a suggested preset, text pair, or query ready to try.

## Embeddings in one diagram

```mermaid
flowchart LR
    accTitle: How VectorVerse uses a text embedding
    accDescr: VectorVerse reuses compatible browser-cached vectors. Uncached text goes through the local Next.js route and Ollama. The browser projects vectors with PCA and uses the original vectors for cosine comparisons and ranking.
    text["Collection, comparison, or query"] --> cache{"Compatible vector cached?"}
    cache -->|Yes| vectors["Original vectors"]
    cache -->|No| route["Next.js embedding route"]
    route --> model["all-minilm via local Ollama"]
    model --> vectors
    vectors --> plot["PCA projection for Explorer"]
    vectors --> scores["Cosine, neighbours, matrix, and semantic ranking"]
```

The embedding route validates text and sends uncached inputs in batches of up to 16 with truncation disabled. PCA gives Explorer a two-dimensional view of the collection. Similarity, nearest neighbours, and semantic search use the original vectors. Keyword search scores shared normalized query tokens.

<details>
<summary>What stays on this computer</summary>

- **Inference.** Ollama serves `all-minilm` on `127.0.0.1:11434`. VectorVerse sends embedding requests to that local address.
- **Workspace.** Versioned browser storage holds the collection, categories, display preferences, and up to 200 cached embeddings. The cache is scoped to the model and its digest when available.
- **Offline use.** Cached collections, landing and Learn pages, and the cosine demonstration still work while Ollama is stopped. **Reset workspace** clears saved collections, vectors, and preferences.

</details>

## Tech stack

### AI, machine learning, and retrieval

| Technology | Role |
| --- | --- |
| **Ollama** | Local inference runtime and HTTP API for model health and embedding requests. |
| **all-minilm** | MiniLM sentence embedding model that maps text inputs to 384-dimensional vectors. |
| **ml-pca** | Principal component analysis library that projects those vectors onto two axes for Explorer. |
| **TypeScript vector math** | Cosine similarity, angular separation, nearest-neighbour ranking, and pairwise matrix scores. |

### Application and tooling

| Layer | Technologies |
| --- | --- |
| Runtime and package management | Node.js and npm with a checked-in lockfile |
| Web app and API | Next.js App Router, React, strict TypeScript, and Next.js Route Handlers |
| Input and API validation | Zod |
| UI and styles | Tailwind CSS via PostCSS, a shadcn-style Button built with Radix Slot and Class Variance Authority, and Lucide icons |
| Visualization | SVG scatter plot, angle and vector charts, and an interactive HTML matrix |
| Typography | Locally bundled Source Sans 3 and Source Code Pro via Fontsource |
| State and persistence | Zustand and the browser’s versioned localStorage |
| Verification | ESLint, the TypeScript compiler, Vitest, and Playwright with Chromium |

## Places

| Route | What you can do |
| --- | --- |
| [`/`](http://127.0.0.1:3000/) | Preview semantic space and try the interactive cosine slider. |
| [`/studio`](http://127.0.0.1:3000/studio) | Generate embeddings, explore a collection, compare texts, and run searches. |
| [`/learn`](http://127.0.0.1:3000/learn) | Read the concepts and open guided experiments. |

## Experiments

| Experiment | What to try |
| --- | --- |
| Programming languages | Load Technology and look at the neighbours of TypeScript. |
| Animals and species | Open the animal collection from Learn and compare the vectors for mammals and birds. |
| Synonyms and antonyms | Compare Happy with Joyful, then Hot with Cold. |
| Context and ambiguity | Compare Apple fruit with Apple computer, or load both into Explorer. |
| Keyword versus semantic search | Run Affordable transportation and inspect why each top result was retrieved. |

## Developer notes

<details>
<summary>Commands and verification</summary>

```sh
npm run typecheck
npm run lint
npm test
npx playwright install chromium
npm run test:e2e
npm run build
```

Run `npm start` after the production build. Playwright starts a development server on port 3101 and a test-only Ollama fixture on port 31142 to check collection generation, keyboard selection, comparison, and offline restoration.

The production build, lint, strict TypeScript, all 10 Vitest tests, and the Playwright smoke test passed. A separate run against the installed Ollama model confirmed 23 finite, 384-dimensional vectors in two batches, PCA coordinates, five neighbours, matching JSON clipboard output, measured comparison time, the matrix, and cached search after a reload. The screenshots were captured from the production app with the local model.

</details>

<details>
<summary>Implementation entry points</summary>

- **Local model.** Health and embedding calls go through Next.js route handlers. [Health route](app/api/health/route.ts) · [Embedding route](app/api/embed/route.ts) · [Ollama integration](lib/ollama.ts)
- **Math and retrieval.** The browser calculates projections, cosine scores, and search rankings. [PCA](lib/projection.ts) · [Vector math](lib/vectors.ts) · [Keyword search](lib/search.ts)
- **Workspace.** Zustand coordinates collection state, embedding batches, and persistence. [Workspace](lib/workspace.ts) · [Storage schema](lib/workspace-storage.ts)

</details>

## Known limitations

- Explorer holds 100 entries with up to 500 characters each. Matrix shows at most 20 entries. Text with dense tokenization can exceed the model’s context window within the character limit.
- The PCA plot can distort distances, and its axes can shift when the collection changes. Use the Inspector’s cosine scores for comparisons in the original space.
- Only compatible cached embeddings can be reused while Ollama is offline. Browser quota or storage restrictions can limit what persists.

README layout adapted from [RAG Studio](https://github.com/BasuGM/RAG-Studio).
