import { expect, test } from "@playwright/test";

test("overview shows KPIs and puts the date range in the URL", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Average order value" })).toBeVisible();

  await page.getByRole("button", { name: /^Date range/ }).click();
  await page.getByRole("button", { name: "Last 90 days" }).click();
  await expect(page).toHaveURL(/range=90d/);
  await expect(page.getByRole("button", { name: "Date range: Last 90 days" })).toBeVisible();
});

test("customers can be searched and opened, and focus returns", async ({ page }) => {
  await page.goto("/customers");
  const cards = page.getByRole("list", { name: /Customers/ }).getByRole("button");
  await expect(cards).toHaveCount(24);
  await page.getByRole("button", { name: "Load more" }).click();
  await expect(cards).toHaveCount(48);

  await page.getByRole("searchbox").fill("CUS-00003");
  await expect(cards).toHaveCount(1);
  await cards.first().click();
  await expect(page).toHaveURL(/customer=CUS-00003/);
  await expect(page.getByRole("dialog").getByText("Order history")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(cards.first()).toBeFocused();
});

test("command menu opens with Ctrl+K and navigates", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Recent orders" })).toBeVisible();
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox").fill("orders");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/orders/);
});

test("theme choice persists across reloads", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "Toggle dark mode" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
});

for (const path of ["/", "/orders", "/customers"]) {
  test(`${path} does not scroll sideways on a phone`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
