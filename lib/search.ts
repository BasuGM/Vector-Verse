export const searchExamples = [
  "Affordable transportation", "Learning to write software", "Enjoying the outdoors",
  "Discovering distant planets", "Preparing healthy meals",
];

export const corpus = [
  "The city bus offers a low-cost way to commute across town.",
  "Cycling saves fuel and makes short trips easier.",
  "A weekend rail pass lets visitors explore nearby towns.",
  "The last ferry leaves the harbour just before sunset.",
  "Hikers follow a shaded trail through a forest of tall pines.",
  "We pitched a tent near a lake and watched the stars come out.",
  "Heavy rainfall caused a river to spill over its banks.",
  "Coral reefs shelter a wide range of marine life.",
  "Bees carry pollen between flowers as they gather nectar.",
  "A beginner can practice coding by building a simple web page.",
  "An experienced developer showed her how to debug a program.",
  "A database stores information so it can be retrieved efficiently.",
  "A cache keeps frequently requested data close at hand.",
  "The teacher introduced the class to variables with a small game.",
  "Astronomers detected an exoplanet orbiting a distant star.",
  "A space telescope captures faint light from early galaxies.",
  "A rover collects rock samples on the Martian surface.",
  "The Moon’s gravity helps drive ocean tides on Earth.",
  "A microscope reveals details that the naked eye cannot see.",
  "Lab researchers compare their observations with a control group.",
  "She chopped vegetables and roasted them with chickpeas.",
  "We planned a balanced dinner with lentils, greens, and brown rice.",
  "Preparing lunch in advance makes weekdays simpler.",
  "The soup simmered slowly while he set the table.",
  "The budget hotel included breakfast and a place to store luggage.",
  "Travellers waited at the station during a signal outage.",
  "Her passport had stamps from several countries.",
  "He prepared a sketch before painting the mountain scene.",
  "Affordable bicycles are available in the shop across the road.",
  "The library lends books, musical scores, and board games.",
];

export type SearchResult = { text: string; score: number };
export type SearchRun = { results: SearchResult[]; milliseconds: number };

export function tokens(text: string) {
  return new Set(text.normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu) ?? []);
}

export function keywordSearch(query: string): SearchResult[] {
  const wanted = tokens(query);
  if (!wanted.size) return [];
  return corpus.flatMap((text) => {
    const available = tokens(text);
    const matched = [...wanted].filter((token) => available.has(token)).length;
    return matched ? [{ text, score: matched / wanted.size }] : [];
  }).sort((a, b) => b.score - a.score);
}
