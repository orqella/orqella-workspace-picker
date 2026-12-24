import test from "node:test";
import assert from "node:assert/strict";
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || "playwright");
test("card identifies the visible desktop, pauses and only switches on request", async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport:{width:320,height:260} });
  page.setDefaultTimeout(3000);
  await page.addInitScript(() => {
    window.changes = [];
    window.rows = [];
    const node = {name:"Studio"};
    window.orqella = {
      ready(fn) { fn({node}); }, onContext(fn) { window.update = paused => fn({node,paused}); },
      async call(method, args) {
        if (args.method === "POST") { changes.push(args.body); rows[0].active = true; }
        return {ok:true, available:true, workspaces:rows};
      },
    };
  });
  await page.goto(new URL("../ui/overview.html", import.meta.url).href);
  await page.getByText("No open workspaces").waitFor();
  await page.evaluate(() => { rows.push({id:"1",label:"A"}); });
  await page.click("#refresh");
  const switcher = page.getByRole("button", {name:/Switch visible desktop on Studio/});
  await switcher.click();
  await page.evaluate(() => update(true));
  assert.ok(await switcher.isDisabled());
  await page.evaluate(() => update(false));
  assert.equal(await switcher.getAttribute("aria-pressed"), "true");
  assert.deepEqual(await page.evaluate(() => changes), [{id:"1"}]);
});
