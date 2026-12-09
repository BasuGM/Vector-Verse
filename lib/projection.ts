import { PCA } from "ml-pca";
import { isVector } from "./vectors";

type Point = { x: number; y: number };
type Projection = {
  points: Point[];
  variance: [number, number] | null;
  state: "empty" | "single" | "constant" | "ready" | "invalid";
};

export function project(vectors: number[][]): Projection {
  if (!vectors.length) return { points: [], variance: null, state: "empty" };
  if (!vectors.every((vector) => isVector(vector, vectors[0].length))) {
    return { points: [], variance: null, state: "invalid" };
  }
  if (vectors.length === 1) return { points: [{ x: 0, y: 0 }], variance: null, state: "single" };
  if (vectors.every((vector) => vector.every((value, index) => value === vectors[0][index]))) {
    return { points: vectors.map(() => ({ x: 0, y: 0 })), variance: null, state: "constant" };
  }

  const pca = new PCA(vectors, { center: true, scale: false, method: "SVD" });
  const [first, second = 0] = pca.getExplainedVariance();
  if (!Number.isFinite(first) || !Number.isFinite(second)) {
    return { points: vectors.map(() => ({ x: 0, y: 0 })), variance: null, state: "constant" };
  }
  const count = Math.min(2, vectors[0].length, vectors.length);
  const points = pca.predict(vectors, { nComponents: count }).to2DArray()
    .map(([x, y = 0]) => ({ x, y: second < 1e-12 ? 0 : y }));
  return { points, variance: [first, second], state: "ready" };
}
