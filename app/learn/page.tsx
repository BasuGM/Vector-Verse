import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { CosineDemo } from "@/components/angle";
import { Header } from "@/components/header";

export const metadata: Metadata = { title: "Learn" };

const topics = [
  {
    title: "How text becomes a vector",
    text: "An embedding is a sequence of numbers learned during model training. The model breaks text into tokens and processes them into a single vector. all-minilm represents each input with 384 numbers. Meaning is encoded across the vector, so a single dimension has no fixed label.",
  },
  {
    title: "Space, directions, and neighbours",
    text: "Each value adds an axis to the embedding space. Cosine measures how closely two directions align. Nearest-neighbour retrieval uses that score to rank a collection for a chosen text. The score describes relationships learned by this model and can vary across models and contexts.",
  },
  {
    title: "What a PCA plot shows",
    text: "Principal component analysis finds the directions with the most variation in a collection. Explorer shows the first two and reports how much variation they capture. Adding data can rotate or reshape the projection. Use the inspector’s cosine scores for comparisons in the full embedding space.",
  },
  {
    title: "Context and ambiguity",
    text: "A word like “apple” can refer to fruit or a company. Adding context can move the vector because the model processes the full input. Opposites can score highly when they occur in similar contexts. Training data and language coverage also affect what the model represents.",
  },
  {
    title: "Search and retrieval-augmented generation",
    text: "Keyword search finds shared terms. Semantic search compares the query vector with candidate vectors. A retrieval-augmented generation system can pass retrieved material to a language model as context for a response. VectorVerse demonstrates the retrieval step.",
  },
];

const experiments = [
  ["Programming languages", "Load the Technology collection and inspect the neighbours of TypeScript.", "/studio?tab=explorer&experiment=technology"],
  ["Animals and species", "Compare groups of mammals and birds with a short animal collection.", "/studio?tab=explorer&experiment=animals"],
  ["Synonyms and antonyms", "Compare hot and cold, then try happy and joyful.", "/studio?tab=similarity&experiment=antonyms"],
  ["Apple, fruit or company?", "Add context to an ambiguous term and compare the resulting directions.", "/studio?tab=similarity&experiment=context"],
  ["Keyword versus semantic search", "Look for affordable transportation and compare the two result lists.", "/studio?tab=search&experiment=retrieval"],
];

export default function Learn() {
  return <>
    <Header current="learn" />
    <main className="editorial learn">
      <div className="learn-intro">
        <h1>How embeddings work</h1>
        <p>Follow the path from a piece of text to a point in a mathematical space, then put each idea to the test in Studio.</p>
      </div>
      <div className="learn-layout">
        <div className="learn-topics">
          {topics.map(({ title, text }, index) => <section key={title} className="learn-topic">
            <h2>{title}</h2><p>{text}</p>
            {index === 1 && <div className="editorial-demo"><CosineDemo /></div>}
          </section>)}
        </div>
        <aside className="learn-experiments">
          <h2>Guided experiments</h2>
          {experiments.map(([title, description, href]) => <Link key={title} href={href} className="experiment-link">
            <span><strong>{title}</strong><span>{description}</span></span><ArrowUpRight size={17} />
          </Link>)}
        </aside>
      </div>
    </main>
  </>;
}
