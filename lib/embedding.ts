import { z } from "zod";
import { isVector } from "./vectors";

export const MODEL = "all-minilm";
export const MODEL_TAG = "all-minilm:latest";
export const BATCH_SIZE = 16;
export const COLLECTION_LIMIT = 100;
export const TEXT_LIMIT = 500;

export const textSchema = z.string().trim().min(1, "Enter some text first.")
  .refine((text) => [...text].length <= TEXT_LIMIT, "Each entry must be 500 characters or fewer.");
export const requestSchema = z.object({ texts: z.array(textSchema).min(1).max(BATCH_SIZE) }).strict();
export const modelSchema = z.object({ name: z.literal(MODEL), digest: z.string().min(1).optional() });
export const healthSchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("ready"), model: modelSchema }),
  z.object({ status: z.enum(["offline", "missing", "error"]), message: z.string() }),
]);
export const batchSchema = z.object({
  model: modelSchema,
  embeddings: z.array(z.array(z.number())),
  inferenceMs: z.number().nonnegative().optional(),
});

export type Model = z.infer<typeof modelSchema>;
export type Health = z.infer<typeof healthSchema>;

export function modelKey(model: Model) {
  return model.digest ? `${model.name}@${model.digest}` : model.name;
}

export function validBatch(vectors: number[][], count: number, dimensions = vectors[0]?.length) {
  return count > 0 && vectors.length === count && !!dimensions &&
    vectors.every((vector) => isVector(vector, dimensions));
}
