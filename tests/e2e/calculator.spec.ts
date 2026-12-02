import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const screenshotDir = path.resolve(process.cwd(), "docs/screenshots");
fs.mkdirSync(screenshotDir, { recursive: true });

test.describe("lu. Visual, CSS, Functional & Responsive E2E", () => {
  test("verifies computed Tailwind CSS, 3x3 matrix alignment, worked example solution, and 100x100 on desktop", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => consoleErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    await expect(page.getByRole("heading", { name: /LU decomposition, made simple\./i })).toBeVisible();

    // 1. Verify Tailwind CSS & computed styles are actually loaded
    const bodyFont = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
    expect(bodyFont.toLowerCase()).not.toContain("times");

    const calcBtn = page.getByRole("button", { name: /Calculate LU Decomposition/i });
    const btnBg = await calcBtn.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(btnBg).toBe("rgb(8, 60, 47)"); // #083C2F Forest Green

    // 2. Verify 3x3 matrix grid alignment (3 rows, 3 cols)
    const cells = page.locator('[data-matrix-cell]');
    await expect(cells).toHaveCount(9);
    const box00 = await page.locator('[data-matrix-cell="0-0"]').boundingBox();
    const box01 = await page.locator('[data-matrix-cell="0-1"]').boundingBox();
    const box10 = await page.locator('[data-matrix-cell="1-0"]').boundingBox();
    expect(box00 && box01 && box10).toBeTruthy();
    if (box00 && box01 && box10) {
      // Same row shares vertical alignment (y), different x
      expect(Math.abs(box00.y - box01.y)).toBeLessThan(2);
      expect(box01.x).toBeGreaterThan(box00.x);
      // Same column shares horizontal alignment (x), different y
      expect(Math.abs(box00.x - box10.x)).toBeLessThan(2);
      expect(box10.y).toBeGreaterThan(box00.y);
    }

    await page.screenshot({ path: path.join(screenshotDir, "desktop-empty.png") });

    // 3. Calculate default worked example
    await calcBtn.click();
    await expect(page.getByText(/Decomposition verified/i)).toBeVisible();
    await expect(page.getByText("210.353").first()).toBeVisible();
    await page.screenshot({ path: path.join(screenshotDir, "desktop-results.png") });

    // 4. Scroll to Step-by-Step Solution
    const solutionSection = page.locator("#solution");
    await solutionSection.scrollIntoViewIfNeeded();
    await expect(solutionSection).toBeVisible();
    await page.screenshot({ path: path.join(screenshotDir, "desktop-solution.png") });

    // 5. Emulate print media and capture print preview evidence
    await page.emulateMedia({ media: "print" });
    await page.screenshot({ path: path.join(screenshotDir, "print-preview.png") });
    await page.emulateMedia({ media: "screen" });

    // 6. Test 100x100 preset + Web Worker calculation
    await page.getByRole("button", { name: "100×100" }).click();
    await expect(page.getByText(/Virtualized grid \(100×100 = 10,000 cells\)/i)).toBeVisible();
    await calcBtn.click();
    await expect(page.getByText(/Decomposition verified/i)).toBeVisible({ timeout: 20000 });
    await expect(page.getByText("4,950").first()).toBeVisible();
    await page.screenshot({ path: path.join(screenshotDir, "desktop-large-matrix.png") });

    // 7. Tablet 768x1024
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(screenshotDir, "tablet-results.png") });

    expect(consoleErrors).toEqual([]);
  });

  test("verifies mobile 390x844 and 320x640 layouts have no horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.screenshot({ path: path.join(screenshotDir, "mobile-empty.png") });

    await page.getByRole("button", { name: /Calculate LU Decomposition/i }).click();
    await expect(page.getByText(/Decomposition verified/i)).toBeVisible();
    await page.screenshot({ path: path.join(screenshotDir, "mobile-results.png") });

    const scrollW390 = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientW390 = await page.evaluate(() => document.documentElement.clientWidth);
    expect(scrollW390).toBeLessThanOrEqual(clientW390 + 1);

    await page.setViewportSize({ width: 320, height: 640 });
    const scrollW320 = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientW320 = await page.evaluate(() => document.documentElement.clientWidth);
    expect(scrollW320).toBeLessThanOrEqual(clientW320 + 1);
  });
});
