import { chromium } from "@playwright/test";
import assert from "node:assert/strict";

const browser = await chromium.launch();
const baseURL = process.env.ACADEMY_URL || "http://127.0.0.1:18891";

try {
  // Server isolation: API and terminal endpoints must always return 404.
  for (const endpoint of ["/api", "/api/tracks", "/terminal", "/terminal/ws"]) {
    const res = await fetch(baseURL + endpoint);
    assert.equal(res.status, 404, endpoint + " expected 404, got " + res.status);
  }

  for (const width of [1280, 375]) {
    const context = await browser.newContext({ baseURL, viewport: { width, height: 820 } });
    // Seed legacy Academy localStorage to verify seamless progress & theme migration.
    await context.addInitScript(() => {
      if (!localStorage.getItem("__seeded")) {
        localStorage.setItem(
          "kubedojo_academy_v1",
          JSON.stringify({ completed: ["cka/workloads-scheduling"], lastLesson: "cka/workloads-scheduling" }),
        );
        localStorage.setItem("kubedojo_academy_theme_v1", "light");
        localStorage.setItem("__seeded", "1");
      }
    });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", (e) => {
      console.error(e.message);
      errors.push(e.message);
    });
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("request", (r) => {
      if (new URL(r.url()).origin !== new URL(baseURL).origin || /\/(api|terminal)(\/|$)/.test(r.url()))
        errors.push(r.url());
    });

    async function open(path) {
      await page.goto(path);
      await page.locator("h1, main").first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth), path + " overflows " + width);
    }
    const click = (name) => page.getByRole("button", { name, exact: true }).click();

    await open("/");
    await page.getByText("Created by Mistral N").waitFor();
    // Verify migrated light theme and toggle to dark theme cleanly.
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "light");
    await page.getByRole("button", { name: "Dark theme" }).click();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "dark");
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth), "dark theme overflows " + width);

    // Verify migrated lesson shows as Continue with CKA on Home.
    await page.getByRole("link", { name: "Continue with CKA" }).waitFor();

    // Verify collapsible local labs on CKA do not change progress percentage.
    await open("/t/cka");
    const progressBefore = await page.locator("main").innerText();
    await page.getByText(/More labs with kubedojo/).click();
    await page.getByText(/kubedojo up/).waitFor();
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth), "/t/cka local labs overflow " + width);
    const pctBefore = progressBefore.match(/\d+%/)?.[0];
    const pctAfter = (await page.locator("main").innerText()).match(/\d+%/)?.[0];
    assert.equal(pctAfter, pctBefore, "Opening local labs must not change progress percentage");

    for (const id of ["linux", "cka", "ckad", "kcna", "kcsa", "cks"]) {
      await open("/t/" + id);
      await page
        .getByRole("link", { name: /^Lesson:/ })
        .first()
        .click();
      await page.getByText(/lesson complete/i).waitFor();
      const markBtn = page.getByRole("button", { name: "Mark lesson complete", exact: true });
      if (await markBtn.isVisible()) await markBtn.click();
    }

    // Navigate to On Call via the Academy header link and verify HUD + incident queue.
    await page.getByRole("link", { name: "On Call" }).click();
    await page.locator("h1", { hasText: "On Call" }).waitFor();
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth), "/on-call intro overflows " + width);
    await click("Start shift");
    await page.locator(".node[aria-pressed=true]").waitFor();
    await page.locator(".queue-chip").first().waitFor();
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth), "/on-call active overflows " + width);
    await click("Pause");
    await click("Resume");
    await page.keyboard.press("1");

    // Verify browser lab solution flow on desktop & mobile tabs.
    await open("/t/cka/q/pending-pod-unschedulable");
    if (width < 768) await page.getByRole("tab", { name: "Terminal" }).click();
    const cmd = page.getByLabel("Terminal command", { exact: true });
    for (const line of ["k label node worker2 disk=ssd", "k set resources deploy indexer --requests=cpu=100m"]) {
      await cmd.fill(line);
      await cmd.press("Enter");
    }
    if (width < 768) await page.getByRole("tab", { name: "Task" }).click();
    await click("Check my solution");
    await page.getByText("All checks passed", { exact: true }).first().waitFor();

    // Verify timed short exam persistence across reload and grading.
    await open("/t/kcna/exam");
    await click("Start exam");
    await page.getByText("Submit exam").waitFor();
    await page.reload();
    await click("Submit exam");
    await click("Submit now");
    await page.getByText("Start another exam").waitFor();

    assert.deepEqual(errors, []);
    console.log("Academy verified at " + width);
    await context.close();
  }
} finally {
  await browser.close();
}
