/* Flight integration checks over real browser controls and saves. */
'use strict';
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const url = process.env.GAME_URL || pathToFileURL(path.resolve(__dirname, '../index.html')).href;
async function check() {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, hasTouch: true });
    page.setDefaultTimeout(18000);
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.text().includes('INVALID_OPERATION'))
        errors.push(msg.text().slice(0, 450));
    });
    page.on('response', (response) => {
      if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
    });
    const click = (sel) => page.locator(sel).first().click();
    const key = (k) => page.keyboard.press(k);
    const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('planet-hoppers.expedition.v1')));
    const phase = (m) => page.waitForSelector('body[data-mode=' + m + ']');
    const fly = async (held, ms) => {
      await page.keyboard.down(held);
      await page.waitForTimeout(ms);
      await page.keyboard.up(held);
    };
    await page.goto(url);
    await phase('menu');
    assert.ok(
      await page.locator('[data-action=school]').isVisible(),
      'Practice must be reachable without a save'
    );
    await click('[data-action=school]');
    await click('[data-action=practice-flight]');
    await phase('pilot');
    const alt = async () => parseFloat(await page.innerText('#pilot-altitude'));
    const fuel = async () => parseFloat(await page.innerText('#pilot-fuel'));
    const original = await fuel();
    await fly('Space', 2250);
    assert.ok((await alt()) > 1);
    assert.ok((await fuel()) < original);
    await key('m');
    await page.waitForSelector('#pilot-map.expanded');
    await key('m');
    await key('Escape');
    await page.waitForSelector('.pilot-pause');
    const frozen = await alt();
    await page.waitForTimeout(370);
    assert.equal(await alt(), frozen);
    await click('[data-action=pilot-exit]');
    await phase('menu');
    assert.equal(await state(), null);
    console.log('Practice takeoff, fuel, trajectory map and pause work without touching the save.');
    await click('#start');
    await click('[data-name=cell]');
    await click('[data-action=pilot-pod]');
    await phase('pilot');
    await fly('Space', 150);
    await page.waitForSelector('.pilot-result[data-result=crashed]');
    assert.equal(await state(), null);
    await click('[data-action=pilot-retry]');
    await page.keyboard.down('f');
    await page.waitForSelector('.pilot-result[data-result=landed]', { timeout: 45000 });
    await page.keyboard.up('f');
    await click('[data-action=pilot-continue]');
    await phase('surface');
    const s = await state();
    assert.equal(s.world, 0);
    assert.equal(s.stock.alloy, 20);
    assert.equal(s.bases.length, 1);
    assert.equal(s.hops, 0);
    console.log('Hard landing, retry, assisted touchdown and selected starter kit passed.');
    // Two simultaneous touches must steer and fire independently. Use the last
    // loaner to exercise manual separation without spending the expedition frame.
    await page.setViewportSize({ width: 390, height: 844 });
    await key('l');
    await click('[data-action=school-world][data-value="4"]');
    await click('[data-action=practice-flight]');
    await page.waitForSelector('#pilot-ui[data-state=ready]');
    const finger = async (selector, id, offset = 0) => {
      const b = await page.locator(selector).boundingBox();
      return { id, x: b.x + b.width * (0.5 + offset), y: b.y + b.height * 0.5 };
    };
    const screen = await page.context().newCDPSession(page);
    const touch = (type, touchPoints) => screen.send('Input.dispatchTouchEvent', { type, touchPoints });
    const burn = await finger('[data-burn=thrust]', 1);
    const stick = await finger('#pilot-stick', 2, 0.28);
    await touch('touchStart', [burn]);
    await page.waitForFunction(() => parseFloat(document.getElementById('pilot-altitude').textContent) > 1);
    await touch('touchStart', [burn, stick]);
    await page.waitForFunction(() => parseFloat(document.getElementById('pilot-tilt').textContent) > 8);
    await touch('touchEnd', []);
    await page.waitForFunction(() => document.getElementById('pilot-thrust').textContent === '0%');
    await key('j');
    await page.waitForSelector('[data-control=stage]', { state: 'hidden' });
    await click('[data-action=settings]');
    await click('[data-action=pilot-exit]');
    await phase('surface');
    assert.deepEqual((await state()).stock, s.stock);
    console.log('Touch steering, throttle release, booster separation and return to campaign passed.');
    await page.setViewportSize({ width: 1180, height: 720 });
    await key('Escape');
    await click('[data-action=menu]');
    await phase('menu');
    // Seed a legitimate two-outpost save with exactly one fueled rocket. Resetting
    // or retrying it must not refund extra stock, skip a world or double-charge.
    const ready = await page.evaluate(() => {
      const s = Hop.newGame();
      Hop.land(s, 0);
      Hop.land(s, 1);
      s.hops = 1;
      s.blueprint = Hop.suggested(s);
      Hop.add(s, 'alloy', 80);
      Hop.assemble(s);
      for (const [k, n] of Object.entries(Hop.performanceOf(s).load)) Hop.add(s, k, n);
      if (!Hop.preflight(s).ready) throw Error('Test vehicle failed its preflight');
      localStorage.setItem('planet-hoppers.expedition.v1', JSON.stringify(s));
      return s;
    });
    await page.reload();
    await click('#start');
    await phase('surface');
    await key('r');
    await click('#pilot-launch');
    await page.waitForSelector('#pilot-ui[data-state=ready]');
    await key('z');
    await page.waitForFunction(() => parseFloat(document.getElementById('pilot-altitude').textContent) > 1);
    await key('Escape');
    await click('[data-action=pilot-exit]');
    await page.waitForSelector('#pilot-launch:enabled');
    const reverted = await state();
    assert.deepEqual(reverted.stock, ready.stock);
    assert.deepEqual(reverted.bases[1].frame, ready.bases[1].frame);
    assert.deepEqual(reverted.blueprint, ready.blueprint);
    assert.equal(reverted.hops, ready.hops);
    await click('#pilot-launch');
    await page.waitForSelector('#pilot-ui[data-state=ready]');
    await key('g');
    await key('g'); // disable auto gear and retract it
    await page.keyboard.down('f');
    await key('t');
    await key('t');
    await page.waitForSelector('.pilot-result[data-result=crashed]', { timeout: 65000 });
    await page.keyboard.up('f');
    assert.match(await page.innerText('.pilot-result'), /gear was up/i);
    assert.deepEqual((await state()).stock, ready.stock);
    await click('[data-action=pilot-approach]');
    await page.waitForSelector('#pilot-ui[data-state=ready]');
    assert.ok((await alt()) > 40);
    assert.match(await page.innerText('#pilot-cue'), /approach/i);
    await click('#pilot-map');
    await page.waitForSelector('#pilot-map[aria-expanded=true]');
    assert.equal(await page.innerText('#pilot-map-heading'), 'Landing radar');
    assert.match(await page.innerText('#pilot-map-flight'), /m.*m\/s/);
    await key('m');
    await key('g');
    await page.keyboard.down('f');
    await key('t');
    await page.waitForSelector('.pilot-result[data-result=landed]', { timeout: 40000 });
    await page.keyboard.up('f');
    const arrived = await state();
    assert.equal(arrived.world, 2);
    assert.equal(arrived.hops, ready.hops + 1);
    assert.equal(arrived.bases[1].frame, null);
    for (const [k, n] of Object.entries(ready.stock))
      if (k !== 'alloy' && n) assert.equal(arrived.stock[k], 0);
    await key('Escape');
    assert.ok(await page.locator('.pilot-result').isVisible());
    await click('[data-action=pilot-continue]');
    await phase('surface');
    await key('c');
    await page.waitForSelector('#aim[data-tool=miner][data-result=ready]');
    assert.equal((await state()).hops, arrived.hops);
    console.log('Revert, gear crash, approach retry, one successful charge and factory arrival passed.');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
check().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
