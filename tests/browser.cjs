/* Optional, real-browser regression run. Uses Playwright Core and a local Chrome install.
   Set PLAYWRIGHT_CORE to a module location if it is not installed in this directory. */
'use strict';
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const local = pathToFileURL(path.resolve(__dirname, '..', 'index.html')).href;

async function test() {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, hasTouch: true });
    const errors = [];
    page.setDefaultTimeout(14000);
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error' || m.text().includes('INVALID_OPERATION')) errors.push(m.text().slice(0, 850));
    });
    page.on('response', (res) => {
      if (res.status() >= 400) errors.push(res.status() + ' ' + res.url());
    });
    // Capture only the camera's projection so mouse clicks hit the intended grid square.
    // All purchases, movement, flights, saves and restores happen via the normal controls.
    await page.addInitScript(() => {
      let createSurface;
      Object.defineProperty(window, 'Surface', {
        get() {
          return createSurface;
        },
        set(factory) {
          createSurface = function (...args) {
            const field = factory(...args);
            window.screenAt = field.project;
            return field;
          };
        },
      });
    });
    const click = (selector) => page.locator(selector).first().click();
    const key = (key) => page.keyboard.press(key);
    const wait = (t) => page.waitForTimeout(t);
    const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('planet-hoppers.expedition.v1')));
    const phase = (mode) => page.waitForFunction((mode) => document.body.dataset.mode === mode, mode);
    const noErrors = () => assert.deepEqual(errors, []);
    const point = async (x, z) => {
      const xy = await page.evaluate(
        ([x, z]) => {
          const p = screenAt(x, 0.01, z);
          return { x: p.x, y: p.y, id: document.elementFromPoint(p.x, p.y)?.id };
        },
        [x, z]
      );
      assert.equal(xy.id, 'view', 'Grid square is blocked by ' + xy.id);
      await page.mouse.click(xy.x, xy.y);
    };
    const build = async (kind, x, z) => {
      await click('.tool[data-kind=' + kind + ']');
      await point(x, z);
      const s = await state();
      assert.ok(
        s.bases[s.world].buildings.some((m) => m.x === x && m.z === z && m.kind === kind),
        kind + ' not placed'
      );
    };
    const ready = async () =>
      page.waitForFunction(
        () =>
          !document.getElementById('flight-go')?.disabled &&
          document.getElementById('flight-go')?.textContent.trim().length,
        null,
        { timeout: 40000 }
      );
    const rocket = () => click('.rocket-tool');
    async function drop() {
      await phase('drop');
      await click('[data-action=skip]');
      await phase('surface');
      await wait(650);
    }
    await page.goto(process.env.GAME_URL || local);
    await click('#start');
    await phase('hangar');
    await page.keyboard.down('a');
    await wait(225);
    await page.keyboard.up('a');
    await click('[data-name=cell]');
    await click('[data-name=alloy]');
    await click('[data-action=depart]');
    await drop();
    assert.equal((await state()).stock.alloy, 24);
    await click('.speed');
    await click('.speed');
    for (let i = 0; i < 5; i++) {
      const before = await state();
      assert.equal(before.world, i);
      if (i === 0) {
        await build('miner', -2, 2);
        await build('foundry', -1, 2);
      }
      const { x, z } = before.bases[i].nodes[1];
      await build('miner', x, z);
      await build('refinery', x - Math.sign(x), z);
      if (i === 0) {
        await build('solar', -3, 0);
        await wait(950);
        await click('.activity[data-x="-2"][data-z="2"]');
        await click('[data-action=switch]');
        assert.equal((await state()).bases[0].buildings[0].active, false);
        await click('[data-action=switch]');
        await click('[data-action=upgrade]');
        assert.equal((await state()).bases[0].buildings[0].level, 2);
        await key('Escape');
        await click('#settings');
        await click('#overlay [data-action=help]');
        await click('[data-action=manual-page][data-value="1"]');
        await key('Escape');
        await key('Escape');
        await click('.supplies');
        await key('Escape');
      }
      await rocket();
      await click('[data-action=suggest]');
      await ready();
      await click('#flight-go');
      await ready();
      if (i === 0) {
        const valve = page.locator('[data-valve="0"]');
        await valve.press('End');
        assert.ok(await page.locator('#flight-go').isDisabled());
        await valve.press('Home');
        assert.ok(await page.locator('#flight-go').isDisabled());
        await click('[data-action=suggest]');
        await click('[data-action=test]');
        await wait(250);
        await click('#flight-go');
        await phase('ascent');
        const safe = await state();
        assert.equal(safe.hops, 0);
        assert.ok(safe.bases[0].frame);
        await page.reload();
        await click('#start');
        await phase('surface');
        const restored = await state();
        assert.equal(restored.hops, 0);
        assert.ok(restored.bases[0].frame);
        assert.ok(restored.stock.rime >= safe.stock.rime);
        await click('.speed');
        await click('.speed');
        await rocket();
        await ready();
      }
      if (i === 1) {
        await click('[data-action=lock][data-value="2"]');
        await page.locator('[data-valve="1"]').press('End');
        assert.equal(await page.locator('[data-valve="2"]').inputValue(), '40');
        await click('[data-action=suggest]');
        await ready();
      }
      await click('#flight-go');
      await phase('burn');
      if (!i) {
        await click('.burn-controls [data-action=settings]');
        const remaining = await page.locator('#instruments').textContent();
        await wait(430);
        assert.equal(await page.locator('#instruments').textContent(), remaining);
        await key('Escape');
        await page.keyboard.down('Space');
        await wait(1060);
        await page.keyboard.up('Space');
        await wait(430);
        assert.match(await page.locator('#bonus').textContent(), /[1-9]/);
      }
      await click('[data-action=autopilot]');
      if (i < 4) await drop();
      else await phase('won');
      noErrors();
      console.log('Flight', i + 1, 'complete');
    }
    assert.equal((await state()).won, true);
    await click('[data-action=continue]');
    await phase('surface');
    await page.reload();
    await click('#start');
    await phase('surface');
    assert.equal((await state()).won, true);
    await click('.map-tool');
    await click('.route[data-value="0"]');
    await click('[data-action=suggest]');
    await ready();
    await click('#flight-go');
    await ready();
    await click('#flight-go');
    await phase('burn');
    await click('[data-action=autopilot]');
    await drop();
    const revisit = await state();
    assert.equal(revisit.world, 0);
    assert.equal(revisit.bases[0].buildings.length, 5);
    assert.equal(revisit.hops, 6);
    await click('#settings');
    await click('[data-action=reset]');
    await click('[data-action=confirm-reset]');
    await phase('menu');
    assert.equal(await state(), null);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.tap('#start');
    await phase('hangar');
    await page.tap('[data-name=cell]');
    await page.tap('[data-action=depart]');
    await phase('undock');
    await page.tap('.skip');
    await phase('surface');
    assert.equal((await state()).stock.alloy, 20);
    await page.tap('.tool[data-kind="miner"]');
    await page.tap('.deposit-label.recommend');
    assert.equal((await state()).bases[0].buildings[0].kind, 'miner');
    await page.tap('.rocket-tool');
    await page.tap('[data-action=blend]');
    await wait(465);
    assert.ok(await page.locator('#flight-go').isVisible());
    noErrors();
    console.log('Browser campaign, interrupted flight, return visit, reset and touch controls passed.');
  } finally {
    await browser.close();
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
