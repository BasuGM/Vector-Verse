export const categories = ["Technology", "Science", "Nature", "Emotion", "Culture", "Language", "Objects", "Custom"] as const;
export type Category = typeof categories[number];
export type Entry = { text: string; category: Category };
export type Preset = { id: string; name: string; category: Category; texts: string[] };

export const presets: Preset[] = [
  { id: "technology", name: "Technology", category: "Technology", texts: ["React", "Angular", "Vue", "JavaScript", "TypeScript", "Python", "Java", "PostgreSQL", "Docker", "Kubernetes", "software engineering", "web development"] },
  { id: "nature", name: "Nature", category: "Nature", texts: ["Forest", "tree", "leaf", "ocean", "river", "mountain", "lake", "rain", "desert", "flower"] },
  { id: "space", name: "Space", category: "Science", texts: ["Planet", "galaxy", "universe", "star", "nebula", "black hole", "moon", "asteroid", "telescope", "solar system"] },
  { id: "emotions", name: "Emotions", category: "Emotion", texts: ["Happiness", "joy", "sadness", "anger", "fear", "excitement", "hope", "love", "anxiety", "peace"] },
  { id: "context", name: "Context and ambiguity", category: "Language", texts: ["Apple fruit", "Apple computer", "Java coffee", "Java programming language", "Python snake", "Python programming language", "mouse animal", "computer mouse"] },
];

export const animalExperiment: Preset = {
  id: "animals", name: "Animals and species", category: "Nature",
  texts: ["wolf", "dog", "fox", "tiger", "domestic cat", "eagle", "hawk", "sparrow", "whale", "dolphin"],
};

export const comparisons = [
  ["Happy", "Joyful"], ["Car", "Automobile"], ["React", "Angular"], ["JavaScript", "TypeScript"],
  ["Apple fruit", "Apple computer"], ["Hot", "Cold"], ["Mountain", "Database"],
  ["I enjoy programming", "Writing software is enjoyable"],
] as const;

export const studioTabs = ["explorer", "similarity", "matrix", "search"] as const;
export type StudioTab = typeof studioTabs[number];

export function groupColor(category: Category) {
  return `var(--group-${category.toLowerCase()})`;
}
