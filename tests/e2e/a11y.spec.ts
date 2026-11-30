import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const PAGES = [
  { name: "overview", path: "/", ready: "Recent orders" },
  { name: "orders", path: "/orders", ready: "loaded" },
  { name: "customers", path: "/customers", ready: "Load more" },
  { name: "order sheet", path: "/orders", ready: "loaded", open: '[data-index="0"]' },
  { name: "customer sheet", path: "/customers?customer=CUS-00003", ready: "Order history" },
];

async function violations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  // A compact summary makes failures readable.
  return results.violations.map((v) => ({
    id: v.id,
    targets: v.nodes.slice(0, 5).map((n) => n.target.join(" ")),
    summary: v.nodes[0]?.failureSummary,
  }));
}

for (const colorScheme of ["light", "dark"] as const) {
  for (const { name, path, ready, open } of PAGES) {
    test(`${name} has no accessibility violations (${colorScheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto(path);
      await expect(page.getByText(ready).first()).toBeVisible();
      await page.waitForLoadState("networkidle");
      if (open) {
        await page.locator(open).click();
        await expect(page.getByRole("dialog")).toBeVisible();
      }
      expect(await violations(page)).toEqual([]);
    });
  }
}
