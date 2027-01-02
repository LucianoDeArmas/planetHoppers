/* Walk-up construction, from station departure through running a factory.
   Run with the same Playwright Core, GAME_URL and BROWSER_CHANNEL options as browser.cjs. */
'use strict';
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const url = process.env.GAME_URL || pathToFileURL(path.resolve(__dirname, '../index.html')).href;

async function test() {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, hasTouch: true });
    const errors = [];
    page.setDefaultTimeout(12000);
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error' || m.text().includes('INVALID_OPERATION')) errors.push(m.text().slice(0, 750));
    });
    const click = (selector) => page.locator(selector).first().click();
    const key = (key) => page.keyboard.press(key);
    const wait = (ms) => page.waitForTimeout(ms);
    const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('planet-hoppers.expedition.v1')));
    const base = async () => (await state()).bases[0];
    const helmet = async () => assert.equal(await page.getAttribute('body', 'data-camera'), 'helmet');
    const aim = (tool, result) =>
      page.waitForSelector('#aim[data-tool="' + tool + '"][data-result="' + result + '"]');
    const play = async () => {
      await page.goto(url);
      await click('#start');
      await click('[data-name=alloy]');
      await click('[data-action=depart]');
      await click('[data-action=skip]');
      await page.waitForSelector('body[data-mode=surface] #tools');
    };
    // Read the real camera, then steer by dragging the canvas like a player.
    // No game state, camera or buildings are set by the test.
    await page.addInitScript(() => {
      let createSurface;
      Object.defineProperty(window, 'Surface', {
        get: () => createSurface,
        set(make) {
          createSurface = (...args) => {
            const field = make(...args);
            window.pose = () => {
              const { x, y, z } = field.camera.position;
              return { x, y, z, yaw: field.view.yaw, pitch: field.view.pitch };
            };
            return field;
          };
        },
      });
    });
    const face = async (x, z, h = 0) => {
      const p = await page.evaluate(() => pose());
      const dx = p.x - x * 3.4,
        dz = p.z - z * 3.4;
      const turn = Math.atan2(dx, dz) - p.yaw;
      const look = Math.atan2(p.y - h, Math.hypot(dx, dz)) - p.pitch;
      const horizontal = -Math.atan2(Math.sin(turn), Math.cos(turn)) / 0.006;
      const vertical = look / 0.005;
      await page.mouse.move(683, 370);
      await page.mouse.down();
      await page.mouse.move(683 + horizontal, 370 + vertical, { steps: 3 });
      await page.mouse.up();
      await wait(280);
    };
    await play();
    await helmet();
    const start = (await state()).stock.alloy;
    // Keep the pointer well away from the reticle. Ghost, click and E must agree even at rest.
    await key('q');
    await click('#overlay [data-kind=miner]');
    await aim('miner', 'ready');
    await page.mouse.move(292, 340);
    await page.mouse.wheel(0, 100);
    await wait(450);
    await page.mouse.click(292, 340);
    await aim('miner', 'blocked');
    assert.match(await page.locator('#aim').innerText(), /built/i);
    let m = (await base()).buildings[0];
    assert.deepEqual([m.kind, m.x, m.z, m.turn], ['miner', -2, 2, 1]);
    await key('e');
    assert.equal((await state()).stock.alloy, start - 3);
    await page.mouse.click(287, 336, { button: 'right' });
    await key('f');
    await aim('recycle', 'ready');
    await key('e');
    await wait(700);
    assert.equal((await base()).buildings.length, 1, 'A tap should never dismantle anything');
    await page.keyboard.down('e');
    await page.waitForFunction(
      () => !JSON.parse(localStorage.getItem('planet-hoppers.expedition.v1')).bases[0].buildings.length
    );
    await page.keyboard.up('e');
    assert.equal((await state()).stock.alloy, start);
    await key('f');
    console.log('Crosshair placement, snap rotation, occupied cells and hold to dismantle passed.');

    const lock = (enabled) =>
      page.waitForFunction((enabled) => !!document.pointerLockElement === enabled, enabled, {
        timeout: 3500,
      });
    await click('#look');
    await lock(true);
    await key('Tab');
    await lock(false);
    await page.mouse.move(683, 370);
    await key('Tab');
    await lock(true);
    const a = await page.evaluate(() => pose());
    await page.mouse.move(720, 393);
    await wait(200);
    const b = await page.evaluate(() => pose());
    assert.ok(b.yaw < a.yaw && b.pitch > a.pitch, 'Mouse look turns right and down');
    await key('q');
    await lock(false);
    await key('1');
    await lock(true);
    await key('Tab');
    await lock(false);
    await face(-2, 2, 0.55);
    await aim('miner', 'ready');
    await key('Tab');
    await lock(true);
    await page.mouse.down();
    await page.mouse.up();
    await aim('miner', 'blocked');
    await key('Tab');
    await lock(false);
    await wait(800);
    await key('2');
    await face(0, 2);
    await aim('foundry', 'ready');
    await key('q');
    await key('e');
    assert.ok(
      (await base()).buildings.some((m) => m.kind === 'foundry' && m.turn === 1 && m.x === 0 && m.z === 2)
    );
    await key('b');
    await face(-2, 2, 1);
    await aim('belt', 'ready');
    await key('e');
    await key('q');
    await face(-1, 3);
    await aim('belt', 'ready');
    await key('e');
    await page.waitForSelector('[data-action=undo-bend]');
    await page.mouse.click(236, 340, { button: 'right' });
    assert.equal(await page.locator('[data-action=undo-bend]').count(), 0);
    await key('e');
    await face(0, 2, 1);
    await aim('belt', 'ready');
    await key('e');
    const line = (await base()).belts[0];
    assert.ok(line.raised && line.path.some((p) => p.x === -1 && p.z === 3));
    console.log('Mouse look, drag building, freehand belt bends, undo and elevated routing passed.');
    // C equips and faces the next mission target. It must never do construction for us.
    const steps = ['press', 'belt', 'belt', 'miner', 'refinery', 'belt', 'belt', 'solar'];
    for (const kind of steps) {
      const before = await base();
      await key('c');
      await aim(kind, 'ready');
      const target = await base();
      assert.equal(target.buildings.length, before.buildings.length);
      assert.equal(target.belts.length, before.belts.length);
      await key('e');
      await helmet();
      const b = await base();
      if (kind === 'belt') assert.equal(b.belts.length, before.belts.length + 1);
      else {
        assert.equal(b.buildings.length, before.buildings.length + 1);
        assert.equal(b.buildings.at(-1).kind, kind);
      }
    }
    await key('Escape');
    await key('t');
    await key('t');
    await page.waitForFunction(
      () =>
        JSON.parse(localStorage.getItem('planet-hoppers.expedition.v1')).bases[0].belts.every(
          (l) => l.moved > 0
        ),
      null,
      { timeout: 55000 }
    );
    console.log('Alloy and propellant production lines delivering from first person.');
    await page.reload();
    await click('#start');
    await page.waitForSelector('body[data-mode=surface] #tools');
    await helmet();
    assert.equal((await base()).belts.length, 5);
    await key('v');
    await page.reload();
    await click('#start');
    await page.waitForSelector('body[data-mode=surface] #tools');
    assert.equal(await page.getAttribute('body', 'data-camera'), 'orbit');
    await key('v');
    await helmet();
    // Alternate angles, one tool. Copy, rotate, place twice, inspect on foot.
    await key('9');
    await face(0, 1);
    await aim('relay', 'ready');
    await key('q');
    await key('e');
    await aim('relay', 'blocked');
    await key('Escape');
    await page.mouse.click(681, 366, { button: 'middle' });
    await aim('relay', 'blocked');
    await face(-1, 0);
    await aim('relay', 'ready');
    await key('e');
    const poles = (await base()).buildings.filter((m) => m.kind === 'relay');
    assert.deepEqual(
      poles.map((m) => m.turn),
      [1, 1]
    );
    await key('Escape');
    await key('e');
    await page.waitForSelector('#panel:not([hidden])');
    await key('Escape');
    assert.deepEqual(errors, []);
    console.log('First-person construction, working routes and camera preferences passed.');
    // Simulate a device without pointer lock. The same world controls must still
    // work with both thumbs on the glass, including when movement overlaps a swipe.
    await page.close();
    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
    mobile.on('pageerror', (e) => errors.push(e.message));
    await mobile.addInitScript(() => {
      HTMLElement.prototype.requestPointerLock = undefined;
    });
    await mobile.goto(url);
    const tap = (selector) => mobile.locator(selector).first().tap();
    await tap('#start');
    await tap('[data-name=alloy]');
    await tap('[data-action=depart]');
    await tap('[data-action=skip]');
    await mobile.waitForSelector('body[data-camera=helmet] #stick');
    await tap('#tools [data-action=catalog]');
    await tap('.blueprint[data-kind=miner]');
    await tap('[data-action=rotate]');
    await tap('#aim[data-result=ready]');
    const saved = () =>
      mobile.evaluate(() => JSON.parse(localStorage.getItem('planet-hoppers.expedition.v1')).bases[0]);
    assert.equal((await saved()).buildings[0].turn, 1);
    await tap('[data-action=assist]');
    await tap('#aim[data-tool=foundry][data-result=ready]');
    await tap('[data-action=assist]');
    await tap('#aim[data-tool=belt][data-result=ready]');
    assert.equal((await saved()).belts.length, 1);
    await tap('[data-action=cancel]');
    const before = (await saved()).pilot;
    const session = await mobile.context().newCDPSession(mobile);
    const box = await mobile.locator('#stick').boundingBox();
    const move = { x: box.x + box.width * 0.85, y: box.y + box.height * 0.5, id: 1 };
    const touch = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
    await touch('touchStart', [move]);
    await touch('touchStart', [move, { x: 225, y: 346, id: 2 }]);
    await touch('touchMove', [move, { x: 299, y: 396, id: 2 }]);
    await mobile.waitForTimeout(500);
    await touch('touchEnd', []);
    await tap('#settings');
    const after = (await saved()).pilot;
    assert.ok(Math.hypot(after.x - before.x, after.z - before.z) > 0.1);
    await tap('#overlay [data-action=back]');
    await mobile.keyboard.press('Tab');
    await mobile.waitForSelector('#toast.visible');
    assert.match(await mobile.locator('#toast').innerText(), /Drag/);
    assert.deepEqual(errors, []);
    console.log('Phone building, belt, simultaneous walk and swipe, and mouse-look fallback passed.');
  } finally {
    await browser.close();
  }
}
test().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
