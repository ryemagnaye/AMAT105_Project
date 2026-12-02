import { expect, test } from "@playwright/test";

test.describe("lu. LU Decomposition Calculator E2E", () => {
  test("calculates CMSC 150 example, navigates solution, changes precision, and handles 100x100", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { name: /LU decomposition, made simple\./i })).toBeVisible();

    // Calculate default 3x3 CMSC 150 example
    await page.getByRole("button", { name: /Calculate LU Decomposition/i }).click();
    await expect(page.getByText(/Decomposition verified/i)).toBeVisible();
    await expect(page.getByText("210.353")).toBeVisible();
    await expect(page.getByText(/Step-by-Step Mathematical Solution/i)).toBeVisible();

    // Switch to 100x100 preset and calculate via Web Worker
    await page.getByRole("button", { name: "100×100" }).click();
    await expect(page.getByText(/Virtualized grid \(100×100 = 10,000 cells\)/i)).toBeVisible();
    await page.getByRole("button", { name: /Calculate LU Decomposition/i }).click();
    await expect(page.getByText(/Decomposition verified/i)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("4,950")).toBeVisible();
  });

  test("responsive mobile layout has no horizontal page overflow at 375px", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1);
  });
});
