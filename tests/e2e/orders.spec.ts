import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

const resultCount = (page: Page) => page.getByTestId("result-count");
const dataRows = (page: Page) => page.locator('[role="grid"] [data-index]');

async function openOrders(page: Page, query = "") {
  await page.goto(`/orders${query}`);
  await expect(resultCount(page)).toBeVisible();
}

test("renders only a small window of the 100,000 rows", async ({ page }) => {
  await openOrders(page);
  await expect(resultCount(page)).toHaveText("100,000");
  await expect(page.getByRole("grid")).toHaveAttribute("aria-rowcount", "100001");
  expect(await dataRows(page).count()).toBeLessThan(40);
});

test("loads more rows while scrolling", async ({ page }) => {
  await openOrders(page);
  await expect(page.getByTestId("loaded-count")).toHaveText("200");
  await page
    .getByRole("grid")
    .locator("..")
    .evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await expect(page.getByTestId("loaded-count")).toHaveText("400");
});

test("keeps filters in the URL and restores them from a shared link", async ({ page }) => {
  await openOrders(page);

  await page
    .getByRole("search")
    .getByRole("button", { name: /^Status/ })
    .click();
  await page.getByRole("menuitemcheckbox", { name: "Refunded" }).click();
  await page.keyboard.press("Escape");
  // Wait for the response to the combined filters before reading the count.
  const combined = page.waitForResponse(
    (r) => r.url().includes("status=refunded") && r.url().includes("q=yoga"),
  );
  await page.getByRole("searchbox").fill("yoga");
  const { total } = (await (await combined).json()) as { total: number };
  await expect(page).toHaveURL(/status=refunded/);
  await expect(page).toHaveURL(/q=yoga/);
  const filtered = total.toLocaleString("en-US");
  await expect(resultCount(page)).toHaveText(filtered);

  await page.reload();
  await expect(page.getByRole("searchbox")).toHaveValue("yoga");
  await expect(resultCount(page)).toHaveText(filtered);

  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(resultCount(page)).toHaveText("100,000");
  await expect(page.getByRole("searchbox")).toHaveValue("");
  await expect(page).toHaveURL(/\/orders$/);
});

test("sorts on the server and reflects it in the header and URL", async ({ page }) => {
  await openOrders(page);
  const header = page.getByRole("columnheader", { name: "Total" });
  await header.getByRole("button").click();
  await expect(page).toHaveURL(/sort=total\.desc/);
  await expect(header).toHaveAttribute("aria-sort", "descending");
  // The sort button keeps focus, so a keyboard user can toggle it again.
  await expect(header.getByRole("button")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/sort=total\.asc/);
});

test("can be driven entirely from the keyboard", async ({ page }) => {
  await openOrders(page);
  const row = (index: number) => page.locator(`[role="grid"] [data-index="${index}"]`);

  await row(0).focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(row(2)).toBeFocused();

  await page.keyboard.press("End");
  await expect(row(199)).toBeFocused();
  await expect(row(199)).toBeInViewport();

  await page.keyboard.press("Home");
  await expect(row(0)).toBeFocused();
  await expect(row(0)).toBeInViewport();

  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(row(0)).toBeFocused();
});

test("keeps one tab stop even when the active row scrolls away", async ({ page }) => {
  await openOrders(page);
  await page.locator('[role="grid"] [data-index="3"]').focus();
  await page
    .getByRole("grid")
    .locator("..")
    .evaluate((el) => el.scrollTo(0, 5_000));
  await expect(page.locator('[role="grid"] [tabindex="0"]')).toHaveAttribute("data-index", "3");
  await expect(page.locator('[role="grid"] [data-index="3"]')).toBeFocused();
});

test("exports exactly the filtered rows as CSV", async ({ page }) => {
  await openOrders(page, "?status=refunded&range=90d");
  const expected = Number((await resultCount(page).innerText()).replaceAll(",", ""));

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^pulse-orders-\d{4}-\d{2}-\d{2}\.csv$/);

  const lines = (await readFile(await download.path(), "utf8")).trim().split("\r\n");
  expect(lines[0]).toContain("Order ID");
  expect(lines).toHaveLength(expected + 1);
  expect(lines.slice(1).every((line) => line.includes(",refunded,"))).toBe(true);
});

test("shows an empty state with a way out", async ({ page }) => {
  await page.goto("/orders?q=nothing-matches-this");
  await expect(page.getByText("No orders match these filters")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).last().click();
  await expect(resultCount(page)).toHaveText("100,000");
});

test("shows an error state and recovers on retry", async ({ page }) => {
  let broken = true;
  await page.route("**/api/orders?*", (route) =>
    broken ? route.fulfill({ status: 500, json: { error: "Boom" } }) : route.continue(),
  );
  await page.goto("/orders");
  await expect(page.getByRole("alert").filter({ hasText: "Couldn't load orders" })).toBeVisible();
  broken = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(resultCount(page)).toHaveText("100,000");
});
