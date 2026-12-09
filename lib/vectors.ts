export function magnitude(vector: readonly number[]) {
  return vector.reduce((length, element) => Math.hypot(length, element), 0);
}

export function isVector(value: unknown, dimensions?: number): value is number[] {
  if (!Array.isArray(value) || value.length === 0 ||
      (dimensions !== undefined && value.length !== dimensions) ||
      !Array.from(value).every(Number.isFinite)) return false;

  const length = magnitude(value);
  return length > 0 && Number.isFinite(length);
}

export function dotProduct(a: readonly number[], b: readonly number[]) {
  if (!a.length || a.length !== b.length) return null;
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  return Number.isFinite(dot) ? dot : null;
}

export function cosine(a: readonly number[], b: readonly number[]) {
  if (!isVector(a) || !isVector(b, a.length)) return null;
  const aMagnitude = magnitude(a);
  const bMagnitude = magnitude(b);
  let value = 0;
  for (let i = 0; i < a.length; i++) value += (a[i] / aMagnitude) * (b[i] / bMagnitude);
  return Math.max(-1, Math.min(1, value));
}

export function angleDegrees(value: number) {
  return Number.isFinite(value) ? Math.acos(Math.max(-1, Math.min(1, value))) * 180 / Math.PI : null;
}

export type Embedded = { text: string; vector: number[] };

export function rankByCosine<T extends Embedded>(query: number[], entries: readonly T[]) {
  return entries.flatMap((entry) => {
    const score = cosine(query, entry.vector);
    return score === null ? [] : [{ ...entry, score }];
  }).sort((a, b) => b.score - a.score);
}

export function similarityMatrix(entries: readonly Embedded[]) {
  return entries.map((a) => entries.map((b) => cosine(a.vector, b.vector)));
}
