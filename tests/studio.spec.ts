import { expect, test } from "@playwright/test";

test("explores a collection, compares texts, and restores the workspace offline", async ({ page }) => {
  const applicationErrors: string[] = [];
  page.on("pageerror", (error) => applicationErrors.push(error.message));

  await page.goto("/studio");
  await expect(page.getByRole("button", { name: "Model online. Refresh connection" })).toBeVisible();
  await page.getByLabel("Preset collection").selectOption("technology");
  await page.getByRole("button", { name: "Load preset" }).click();
  await page.getByRole("button", { name: "Generate embeddings" }).click();

  const canvas = page.getByRole("group", { name: "PCA visualization" });
  await expect(canvas.getByRole("button")).toHaveCount(12);
  const point = canvas.getByRole("button", { name: "Select React from plot", exact: true });
  await point.focus();
  await page.keyboard.press("Enter");
  const inspector = page.getByRole("complementary", { name: "Inspector" });
  await expect(inspector.getByRole("heading", { name: "React", exact: true })).toBeVisible();
  await expect(inspector.locator("ol li")).toHaveCount(5);
  await expect(inspector.getByText("12", { exact: true })).toBeVisible();
  await inspector.getByText("Numerical values").click();
  await expect(inspector.locator("pre")).toBeVisible();

  await page.getByRole("button", { name: "Similarity", exact: true }).click();
  await page.getByRole("textbox", { name: "Text A", exact: true }).fill("React");
  await page.getByRole("textbox", { name: "Text B", exact: true }).fill("Angular");
  await page.getByRole("button", { name: "Compare embeddings" }).click();
  await expect(page.getByText("Cosine similarity", { exact: true })).toBeVisible();
  const cosine = Number(await page.locator(".metrics dd").first().textContent());
  expect(cosine).toBeGreaterThanOrEqual(-1);
  expect(cosine).toBeLessThanOrEqual(1);

  await page.getByLabel("Theme", { exact: true }).selectOption("light");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.route("**/api/health", (route) => route.fulfill({ json: { status: "offline", message: "Ollama is offline." } }));
  await page.route("**/api/embed", (route) => route.abort());
  await page.reload();
  await expect(page.getByRole("heading", { name: "Similarity playground" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.getByRole("button", { name: "Ollama offline. Refresh connection" })).toBeVisible();
  await page.getByRole("button", { name: "Explorer", exact: true }).click();
  await expect(canvas.getByRole("button")).toHaveCount(12);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Collection", exact: true }).click();
  await expect(page.getByRole("complementary", { name: "Collection" })).toBeHidden();
  await page.getByRole("button", { name: "Inspector", exact: true }).click();
  await expect(inspector).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  expect(applicationErrors).toEqual([]);
});
