import { expect, test } from "@playwright/test";

test("navy theme is consistent across study surfaces", async ({ page }) => {
  for (const path of ["/", "/curriculum", "/labs", "/assessment", "/account"]) {
    await page.goto(path);
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(244, 246, 250)");
    await expect(page.locator("body")).toHaveCSS("color", "rgb(20, 35, 58)");
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--accent").trim())).toBe("#244b79");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
  }
  await page.goto("/");
  await expect(page.locator(".sidebar")).toHaveCSS("background-color", "rgb(20, 39, 67)");
  await page.goto("/account");
  await expect(page.locator(".library-back").first()).toHaveCSS("color", "rgb(36, 75, 121)");
});
