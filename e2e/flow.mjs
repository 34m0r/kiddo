import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE_URL ?? "http://localhost:4173";
mkdirSync("e2e/shots", { recursive: true });
// End-to-end demo on testnet with a virtual passkey authenticator.
// Usage: pnpm --filter @kiddo/web build && pnpm --filter @kiddo/web exec vite preview --port 4173
//        SHOP=<shop G address> node e2e/flow.mjs
const proxy = process.env.HTTPS_PROXY;
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: proxy ? [`--proxy-server=${proxy}`, "--proxy-bypass-list=localhost;127.0.0.1"] : [],
});
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, ignoreHTTPSErrors: true });
await ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

async function withAuthenticator(page) {
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true },
  });
}
const shot = (p, n) => p.screenshot({ path: `e2e/shots/${n}.jpg`, type: "jpeg", quality: 70, fullPage: true });
const waitNotice = async (p, n) => {
  const ok = p.locator("div.bg-\\[\\#e8f5ee\\]").first();
  const bad = p.locator("div.bg-\\[\\#fbeaea\\]").first();
  await Promise.race([ok.waitFor({ timeout: 120000 }), bad.waitFor({ timeout: 120000 })]);
  const t = (await ok.isVisible()) ? "OK: " + (await ok.innerText()) : "FAIL: " + (await bad.innerText());
  log(n, t);
  await shot(p, n);
  return t.startsWith("OK");
};

const parent = await ctx.newPage();
parent.on("console", (m) => m.type() === "error" && log("parent console:", m.text().slice(0, 300)));
await withAuthenticator(parent);
await parent.goto(`${BASE}/parent`);
await parent.getByText("Create with a passkey").click();
await parent.getByText("Your balance").waitFor({ timeout: 120000 });
const parentAddr = await parent.locator("header button[title]").first().getAttribute("title");
log("parent wallet", parentAddr);

await parent.getByText(/Add demo money/).click();
await waitNotice(parent, "1-drip");

const teen = await ctx.newPage();
teen.on("console", (m) => m.type() === "error" && log("teen console:", m.text().slice(0, 300)));
await withAuthenticator(teen);
await teen.goto(`${BASE}/teen?parent=${parentAddr}`);
await teen.getByText("Create with a passkey").click();
try { await teen.getByText("Balance").first().waitFor({ timeout: 90000 }); } catch (e) { await shot(teen, "teen-fail"); log("teen text:", (await teen.locator("main").innerText()).slice(0, 600)); throw e; }
const teenAddr = await teen.locator("button[title^='C']").first().getAttribute("title");
log("teen wallet", teenAddr);

await parent.bringToFront();
await parent.getByPlaceholder("C…").fill(teenAddr);
await parent.getByText("Link teen").click();
await parent.getByRole("button", { name: "Create" }).click();
await waitNotice(parent, "2-plan");
await parent.locator("button:has(svg.lucide-plus)").first().click();
await waitNotice(parent, "3-fund");
await parent.locator("button:has(svg.lucide-send)").first().click();
await waitNotice(parent, "4-send");

await teen.bringToFront();
await teen.reload();
await teen.waitForTimeout(6000);
await shot(teen, "5-teen");
const shopUri = `web+stellar:pay?destination=${process.env.SHOP}&amount=4.5&asset_code=EURK`;
await teen.getByPlaceholder("or paste a payment link").fill(shopUri);
await teen.getByRole("button", { name: "Review" }).click();
await teen.getByRole("button", { name: "Pay" }).click();
await waitNotice(teen, "6-pay");
await teen.waitForTimeout(8000);
await shot(teen, "7-teen-after");
await parent.bringToFront();
await parent.waitForTimeout(8000);
await shot(parent, "8-parent-after");
await b.close();
