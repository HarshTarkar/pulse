// Captures the README screenshots from a running server (BASE_URL).
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
});
mkdirSync("docs", { recursive: true });

for (const [name, path, scheme, ready] of [
  ["overview-light", "/", "light", "Recent orders"],
  ["overview-dark", "/", "dark", "Recent orders"],
  ["orders-light", "/orders?status=delivered,shipped&range=90d", "light", "loaded"],
  ["orders-dark", "/orders", "dark", "loaded"],
]) {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    colorScheme: scheme,
  });
  await page.goto(base + path);
  await page.getByText(ready).first().waitFor();
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: `docs/${name}.png` });
  await page.close();
}
await browser.close();
