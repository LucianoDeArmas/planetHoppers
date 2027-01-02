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
    const port = (x, z) => '.port-label[data-x="' + x + '"][data-z="' + z + '"]';
    const belt = async (x, z, x2, z2, via) => {
      const s = await state(),
        count = s.bases[s.world].belts.length;
      await click('.tool[data-action=belt]');
      await click(port(x, z));
      if (via) await point(...via);
      await click(port(x2, z2));
      const base = (await state()).bases[s.world];
      assert.equal(base.belts.length, count + 1, 'Belt did not connect');
      const lane = base.belts.at(-1);
      assert.deepEqual(lane.path.at(0), { x, z });
      assert.deepEqual(lane.path.at(-1), { x: x2, z: z2 });
      if (via) assert.ok(lane.path.some((p) => p.x === via[0] && p.z === via[1]));
    };
    const ready = async () =>
      page.waitForFunction(
        () =>
          !document.getElementById('flight-go')?.disabled &&
          document.getElementById('flight-go')?.textContent.trim().length,
        null,
        { timeout: 65000 }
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
    assert.equal(await page.getAttribute('body', 'data-camera'), 'helmet', 'Land in first person');
    assert.equal((await state()).stock.alloy, 24);
    const tech = (id) => '[data-tech="' + id + '"]';
    const purchase = '#overlay [data-action=research]';
    assert.equal(await page.locator('#rp').count(), 1, 'Missing research control on the surface');
    assert.equal(await page.locator('#rp').innerText(), '6');
    await key('k');
    await key('ArrowDown');
    assert.equal(await page.locator(tech('furnaces')).getAttribute('aria-pressed'), 'true');
    assert.ok(await page.locator(purchase).isDisabled());
    await click(tech('drills'));
    assert.deepEqual(await page.locator('.tech-change b').allTextContents(), ['2', '3']);
    await click(purchase);
    assert.ok(await page.locator(purchase).isDisabled());
    assert.deepEqual((await state()).research, ['drills']);
    await click(tech('solar'));
    assert.ok(await page.locator(purchase).isDisabled());
    await key('Escape');
    assert.equal(await page.locator('#rp').innerText(), '0');
    await page.reload();
    await click('#start');
    await phase('surface');
    await click('[data-action=tree]');
    assert.equal(await page.locator(tech('drills')).getAttribute('data-state'), 'owned');
    await key('k');
    await wait(500);
    await click('.speed');
    await click('.speed');
    for (let i = 0; i < 5; i++) {
      const before = await state();
      assert.equal(before.world, i);
      if (i === 0) {
        await page.waitForSelector('body[data-camera=helmet] #reticle');
        await key('Space');
        await page.keyboard.down('d');
        await wait(215);
        await page.keyboard.up('d');
        await click('[data-action=camera]');
        await wait(520);
        await build('miner', -2, 2);
        await build('foundry', -1, 2);
        await click('#objective [data-action=guide]');
        await click(port(-1, 2));
        assert.equal((await state()).bases[0].belts.length, 1);
        await build('press', 0, 2);
        await belt(-1, 2, 0, 2);
        await belt(0, 2, 1, 0, [1, 2]);
      }
      assert.equal(
        await page.getAttribute('body', 'data-camera'),
        'orbit',
        'Remember the chosen view on landing'
      );
      const { x, z } = before.bases[i].nodes[1];
      await build('miner', x, z);
      const processor = x - Math.sign(x);
      await build('refinery', processor, z);
      await belt(x, z, processor, z);
      await belt(processor, z, 1, 0);
      if (i === 0) {
        await build('solar', -3, 0);
        await click('[data-action=tree]');
        await page.waitForFunction(() => Number(document.querySelector('#rp').textContent) > 0);
        await key('Escape');
        await wait(950);
        await click('.activity[data-x="-2"][data-z="2"]');
        await click('[data-action=switch]');
        assert.equal((await state()).bases[0].buildings[0].active, false);
        await click('[data-action=switch]');
        await click('[data-action=upgrade]');
        assert.equal((await state()).bases[0].buildings[0].level, 2);
        await key('Escape');
        await click('.activity[data-x="0"][data-z="2"]');
        await click('[data-action=recipe][data-value=efficient]');
        assert.equal((await state()).bases[0].buildings[2].recipe, 'efficient');
        await click('[data-action=recipe][data-value=standard]');
        await click('[data-action=lane]');
        await click('[data-action=upgrade]');
        assert.ok((await state()).bases[0].belts.some((l) => l.level === 2));
        await key('Escape');
        await click('[data-action=logistics]');
        await click('.tool[data-kind=depot]');
        await key('q');
        await point(2, 1);
        assert.equal((await state()).bases[0].buildings.at(-1).turn, 1);
        await point(2, 1);
        await click('[data-action=recipe][data-value=ore]');
        await click('[data-action=belt-from]');
        await click('[data-action=raise]');
        assert.equal(await page.locator('[data-action=raise]').getAttribute('aria-pressed'), 'true');
        await key('Escape');
        await point(2, 1);
        await click('[data-action=recycle]');
        assert.equal((await state()).bases[0].buildings.length, 6);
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
    assert.equal(revisit.bases[0].buildings.length, 6);
    assert.equal(revisit.bases[0].belts.length, 5);
    assert.ok(revisit.bases[0].belts.every((l) => l.moved > 0));
    assert.equal(revisit.hops, 6);
    assert.deepEqual(revisit.research, ['drills']);
    await rocket();
    await click('[data-action=tree]');
    for (const id of [
      'furnaces',
      'salvage',
      'solar',
      'catalysts',
      'cooling',
      'hulls',
      'pumps',
      'engines',
      'shuttle',
    ]) {
      await click(tech(id));
      if (id === 'hulls')
        assert.deepEqual(await page.locator('.tech-change b').allTextContents(), ['11.4 t', '10.6 t']);
      const range = id === 'engines' ? await page.locator('.tech-change b').allTextContents() : null;
      if (range) assert.equal(range[0], await page.locator('#perf-0').textContent());
      await page.locator(purchase).click({ timeout: 45000 });
      assert.ok((await state()).research.includes(id), id + ' was not saved');
      if (range) assert.equal(range[1], await page.locator('#perf-0').textContent());
    }
    await key('Escape');
    await key('Escape');
    await click('.map-tool');
    await click('[data-action=shuttle][data-value="3"]');
    await phase('surface');
    const visit = await state();
    assert.equal(visit.world, 3);
    assert.equal(visit.hops, 6);
    assert.equal(visit.research.length, 10);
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
    assert.deepEqual((await state()).research, []);
    await page.tap('[data-action=tree]');
    await page.tap(tech('solar'));
    await page.tap(purchase);
    assert.deepEqual((await state()).research, ['solar']);
    await page.tap('#overlay [data-action=back]');
    await page.tap('.tool[data-kind="miner"]');
    await page.tap('.deposit-label.recommend');
    assert.equal((await state()).bases[0].buildings[0].kind, 'miner');
    for (let i = 0; i < 9; i++) {
      await page.tap('[data-action=guide]');
      await page.tap('.quick');
    }
    const touchBase = (await state()).bases[0];
    assert.equal(touchBase.belts.length, 5);
    assert.equal(touchBase.buildings.length, 5);
    assert.equal(await page.locator('[data-stock=power]').innerText(), '12/12');
    await page.tap('[data-action=logistics]');
    await page.tap('.tool[data-kind=splitter]');
    await key('Escape');
    await page.tap('.rocket-tool');
    await page.tap('[data-action=blend]');
    await wait(465);
    assert.ok(await page.locator('#flight-go').isVisible());
    noErrors();
    console.log(
      'Camera, conveyors, recipes, campaign, recovery, all technologies, shuttle, reset and touch controls passed.'
    );
  } finally {
    await browser.close();
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
