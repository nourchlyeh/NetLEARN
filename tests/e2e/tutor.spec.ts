import { expect, test } from "@playwright/test";

test("student can select Darija, explore a lesson, simplify it and reset", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Démonstration Phase 0", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Darija", exact: true }).click();
  await page.getByRole("button", { name: /TCP et UDP/ }).last().click();
  await expect(page.getByRole("log")).toContainText("kay3ti transport fiable");
  await page.getByRole("button", { name: "Simplifier" }).click();
  await expect(page.getByRole("log")).toContainText("TCP b7al colis");
  await page.getByLabel("Ta question").fill("Quelle est la différence entre switch et hub ?");
  await page.getByRole("button", { name: "Envoyer la question" }).click();
  await expect(page.getByRole("log")).toContainText("Switch kayt3ellem");
  await page.getByRole("button", { name: /Nouvelle conversation/ }).click();
  await expect(page.getByRole("heading", { name: /Comprends les réseaux/ })).toBeVisible();
  await expect(page.getByRole("log")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
});
