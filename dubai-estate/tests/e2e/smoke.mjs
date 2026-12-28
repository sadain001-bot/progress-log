/**
 * End-to-end smoke tests (Playwright, no test runner needed).
 * Usage: start the app (npm run build && SESSION_SECRET=... npm start), then
 *   BASE_URL=http://localhost:3000 node tests/e2e/smoke.mjs
 * Exercises the core journeys, forms, admin workflow and security controls.
 */
import fs from "node:fs";
import { createRequire } from "node:module";

// Uses a locally installed playwright (npm i -D playwright) or a globally available one.
const { chromium } = await import("playwright").catch(() => createRequire(import.meta.url)("playwright"));

const BASE = process.env.BASE_URL || "http://localhost:3000";
const SHOTS = process.env.SHOTS_DIR;
const results = [];
const check = async (name, fn) => {
  try { await fn(); results.push([name, "PASS"]); console.log(`  ✓ ${name}`); }
  catch (e) { results.push([name, "FAIL", e.message]); console.log(`  ✗ ${name}\n      ${e.message.split("\n")[0]}`); }
};
const assert = (c, m) => { if (!c) throw new Error(m); };
const shot = async (page, n) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: `${SHOTS}/${n}.png` }); } };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const pageErrors = [];
page.on("pageerror", (e) => pageErrors.push(e.message));

console.log("Public pages");
for (const path of ["/", "/buy", "/rent", "/sell", "/map", "/dubai/areas", "/dubai/areas/dubai-south", "/dubai/buildings", "/dubai/projects", "/dubai/projects/burj-khalifa", "/dubai/developers", "/dubai/developers/emaar", "/insights", "/calculator", "/assistant", "/about", "/data-sources", "/legal/disclaimer", "/login", "/compare", "/saved", "/sitemap.xml", "/robots.txt"]) {
  await check(`GET ${path} → 200`, async () => { const r = await page.request.get(BASE + path); assert(r.status() === 200, `status ${r.status()}`); });
}
await check("unknown listing → 404", async () => { const r = await page.request.get(`${BASE}/dubai/property/DXB-S-0`); assert(r.status() === 404, `status ${r.status()}`); });

console.log("Search & APIs");
await check("autocomplete suggests Dubai South", async () => {
  const d = await (await page.request.get(`${BASE}/api/search/suggest?q=dubai so`)).json();
  assert(d.items.some((i) => i.label === "Dubai South"), JSON.stringify(d.items));
});
await check("search API filters correctly", async () => {
  const d = await (await page.request.get(`${BASE}/api/properties?transaction=sale&community=dubai-south&beds=2&maxPrice=1300000`)).json();
  assert(d.items.every((p) => p.tx === "sale" && p.beds === 2 && p.price <= 1300000 && p.communitySlug === "dubai-south"), "filter mismatch");
});
await check("AI search parses the brief's example query", async () => {
  await page.goto(`${BASE}/search?nl=${encodeURIComponent("Find me a 2-bedroom apartment in Dubai South under AED 1.3 million with good rental potential")}`);
  await page.getByText("AI search understood").first().waitFor();
  const txt = await page.textContent("body");
  assert(txt.includes("Area: Dubai South") && txt.includes("Bedrooms: 2"), "explanation missing");
});
await check("buy page: split view and bedroom filter", async () => {
  await page.goto(`${BASE}/buy`);
  await page.getByRole("button", { name: "Split", exact: true }).click();
  await page.getByRole("group", { name: "Bedrooms" }).getByRole("button", { name: "3" }).click();
  await page.waitForURL(/beds=3/);
  await shot(page, "buy-split");
});

console.log("Map journey (city → Dubai South → building → listing)");
await check("map journey works end to end", async () => {
  await page.goto(`${BASE}/map`);
  await page.locator('button[aria-label="Select Dubai South"]').click();
  await page.getByRole("heading", { name: "Dubai South" }).waitFor();
  await shot(page, "map-area");
  await page.locator("aside").getByRole("button").filter({ hasText: /for sale/ }).first().click();
  await page.getByText("Open full building page & analytics").waitFor();
  await shot(page, "map-building");
  await page.locator("aside article a[href^='/dubai/property/']").first().click();
  await page.waitForURL(/\/dubai\/property\/DXB-/);
  await page.getByText("Financial information").waitFor();
});

console.log("Listing page interactions");
await check("calculator recomputes on input", async () => {
  await page.goto(`${BASE}/calculator`);
  const out = page.getByTestId("calc-Gross rental yield");
  const before = await out.textContent();
  await page.getByLabel("Annual rental income").fill("200000");
  await page.waitForTimeout(150);
  assert((await out.textContent()) !== before, "did not update");
});
let propId = "";
await check("enquiry form submits", async () => {
  propId = (await (await page.request.get(`${BASE}/api/properties?transaction=sale&pageSize=1`)).json()).items[0].id;
  await page.goto(`${BASE}/dubai/property/${propId}`);
  await page.getByPlaceholder("Full name").fill("Test Buyer");
  await page.getByPlaceholder("Email").first().fill("buyer@example.com");
  await page.getByText("I agree my details").click();
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await page.getByText("Request sent").waitFor();
});
await check("save + compare buttons work", async () => {
  await page.getByRole("button", { name: "Save", exact: true }).first().click();
  await page.getByRole("button", { name: "Compare", exact: true }).first().click();
  await page.goto(`${BASE}/compare?ids=${propId}`);
  await page.getByText("Price per sq ft").waitFor();
});
await check("sell form → approval queue", async () => {
  await page.goto(`${BASE}/sell`);
  await page.locator('select[name="communityId"]').selectOption({ label: "Dubai South" });
  await page.locator('input[name="price"]').fill("950000");
  await page.locator('input[name="sizeSqft"]').fill("1050");
  await page.locator('textarea[name="description"]').fill("Bright two-bedroom unit near the park, vacant, well maintained.");
  await page.locator('input[name="ownerName"]').fill("Owner Test");
  await page.locator('input[name="ownerEmail"]').fill("owner@example.com");
  await page.locator('input[name="ownerPhone"]').fill("+971500000999");
  await page.locator('input[name="consent"]').check();
  await page.getByRole("button", { name: "Submit for review" }).click();
  await page.getByText("Submission received").waitFor();
});
await check("assistant answers grounded question", async () => {
  await page.goto(`${BASE}/assistant`);
  await page.getByRole("button", { name: "Is Dubai South a good area for investment?" }).click();
  await page.getByText("Risks and considerations").waitFor({ timeout: 20000 });
});

console.log("Security controls");
await check("anonymous /admin redirects to login", async () => { await page.goto(`${BASE}/admin`); assert(page.url().includes("/login"), page.url()); });
await check("admin API rejects anonymous", async () => {
  const r = await page.request.patch(`${BASE}/api/admin/properties`, { data: { id: "x", action: "status", status: "published" }, headers: { origin: BASE } });
  assert(r.status() === 401, `status ${r.status()}`);
});
await check("cross-origin mutation blocked (CSRF)", async () => {
  const r = await page.request.post(`${BASE}/api/enquiries`, { data: {}, headers: { origin: "https://evil.example" } });
  assert(r.status() === 403, `status ${r.status()}`);
});
await check("invalid enquiry rejected server-side", async () => {
  const r = await page.request.post(`${BASE}/api/enquiries`, { data: { name: "<script>", email: "nope", message: "x", type: "enquiry", consent: true }, headers: { origin: BASE } });
  assert(r.status() === 422, `status ${r.status()}`);
});
await check("upload path traversal blocked", async () => { const r = await page.request.get(`${BASE}/api/uploads/..%2F..%2Fpackage.json`); assert(r.status() === 404, `status ${r.status()}`); });
await check("security headers present", async () => {
  const h = (await page.request.get(BASE + "/")).headers();
  assert(h["content-security-policy"] && h["x-frame-options"] === "DENY" && h["x-content-type-options"] === "nosniff", JSON.stringify(h));
});
await check("registered user cannot access admin", async () => {
  const c2 = await browser.newContext();
  const p2 = await c2.newPage();
  await p2.request.post(`${BASE}/api/auth/login`, { data: { email: "user@demo.ae", password: "Demo@12345" }, headers: { origin: BASE } });
  const r = await p2.request.get(`${BASE}/api/admin/export`);
  assert(r.status() === 403, `status ${r.status()}`);
  await c2.close();
});

console.log("Admin workflow");
await check("admin login → dashboard", async () => {
  await page.goto(`${BASE}/login`);
  await page.getByPlaceholder("Email").fill("admin@demo.ae");
  await page.getByPlaceholder("Password").fill("Demo@12345");
  await page.getByRole("button", { name: "Log in" }).last().click();
  await page.waitForURL(/\/admin/);
  await page.getByRole("heading", { name: "Dashboard" }).waitFor();
  await shot(page, "admin");
});
await check("approve submission with permit → published listing", async () => {
  await page.goto(`${BASE}/admin/submissions`);
  await page.getByRole("button", { name: "Approve…" }).first().click();
  await page.getByPlaceholder("Trakheesi permit no.").fill("7654321");
  await page.getByRole("button", { name: "Confirm approval" }).click();
  await page.getByText(/Reviewed by admin@demo.ae/).first().waitFor();
});
await check("update price via API is audit-logged", async () => {
  const r = await page.request.patch(`${BASE}/api/admin/properties`, { data: { id: propId, action: "price", price: 1234567 }, headers: { origin: BASE } });
  assert(r.ok(), `status ${r.status()}`);
  await page.goto(`${BASE}/admin/audit`);
  await page.getByText("property.price").first().waitFor();
});
await check("CSV dry-run catches bad rows", async () => {
  const csv = "title,description,transaction,propertyType,completion,price,bedrooms,bathrooms,sizeSqft,furnishing,communitySlug,buildingSlug,agentId,status\n" +
    "Good 1BR in Marina,Nice unit with view,sale,apartment,ready,1500000,1,1,800,unfurnished,dubai-marina,,agt-1,pending\n" +
    "Bad row,Too cheap,sale,apartment,ready,1000,1,1,800,unfurnished,atlantis,,agt-1,pending\n";
  const d = await (await page.request.post(`${BASE}/api/admin/import?dryRun=1`, { multipart: { file: { name: "t.csv", mimeType: "text/csv", buffer: Buffer.from(csv) } }, headers: { origin: BASE } })).json();
  assert(d.valid === 1 && d.rejected === 1, JSON.stringify(d));
});
await check("export CSV downloads", async () => {
  const r = await page.request.get(`${BASE}/api/admin/export`);
  assert(r.ok() && (await r.text()).startsWith("\uFEFFid,title"), "bad csv");
});

console.log("Mobile");
await check("mobile homepage + menu", async () => {
  const m = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  const mp = await m.newPage();
  await mp.goto(BASE + "/");
  await mp.getByRole("button", { name: "Menu" }).click();
  await mp.getByRole("navigation", { name: "Mobile" }).getByText("Market Insights").waitFor();
  assert(!(await mp.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)), "horizontal overflow on mobile");
  await m.close();
});

await check("no uncaught client errors", async () => { assert(!pageErrors.length, pageErrors.join(" | ")); });

await browser.close();
const failed = results.filter((r) => r[1] === "FAIL");
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
