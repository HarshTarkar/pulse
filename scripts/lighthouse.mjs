// Runs Lighthouse on every page and writes docs/lighthouse.png.
//   npm run build && npm start     (in one terminal)
//   npm run lighthouse             (in another)
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const channel = process.platform === "win32" ? "msedge" : undefined;
const out = join(tmpdir(), "pulse-lighthouse");
mkdirSync(out, { recursive: true });

if (process.platform === "win32") {
  process.env.CHROME_PATH ??= "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
}

const rows = [];
for (const [name, path] of [
  ["Overview", "/"],
  ["Orders", "/orders"],
  ["Customers", "/customers"],
]) {
  for (const device of ["Desktop", "Mobile"]) {
    const file = join(out, `${name}-${device}.json`);
    const preset = device === "Desktop" ? "--preset=desktop" : "";
    execSync(
      `npx --yes lighthouse@12 "${base}${path}" ${preset} --quiet --chrome-flags="--headless=new" --output=json --output-path="${file}"`,
      { stdio: "ignore" },
    );
    const report = JSON.parse(readFileSync(file, "utf8"));
    const scores = ["performance", "accessibility", "best-practices", "seo"].map((id) =>
      Math.round(report.categories[id].score * 100),
    );
    rows.push({ name, device, scores, version: report.lighthouseVersion });
    console.log(name.padEnd(10), device.padEnd(8), scores.join("  "));
  }
}

const colour = (s) => (s >= 90 ? "#067647" : s >= 50 ? "#b54708" : "#b42318");
const html = `<body style="margin:0;padding:28px;font:15px system-ui;color:#12141a;background:#fff;width:760px">
<h1 style="margin:0 0 4px;font-size:20px">Lighthouse ${rows[0].version}</h1>
<p style="margin:0 0 16px;color:#565d6b">Production build, run locally on ${new Date().toISOString().slice(0, 10)}</p>
<table style="width:100%;border-collapse:collapse;text-align:center">
<tr>${["Page", "Device", "Performance", "Accessibility", "Best practices", "SEO"].map((h) => `<th style="padding:8px;border-bottom:1px solid #d3d7e0">${h}</th>`).join("")}</tr>
${rows
  .map(
    (r) =>
      `<tr><td style="padding:8px">${r.name}</td><td>${r.device}</td>${r.scores
        .map((s) => `<td style="font-weight:600;color:${colour(s)}">${s}</td>`)
        .join("")}</tr>`,
  )
  .join("")}
</table></body>`;

const browser = await chromium.launch({ channel });
const page = await browser.newPage({ viewport: { width: 816, height: 100 }, deviceScaleFactor: 2 });
await page.setContent(html);
await page.screenshot({ path: "docs/lighthouse.png", fullPage: true });
await browser.close();
