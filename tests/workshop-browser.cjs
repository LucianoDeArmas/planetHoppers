/* Browser coverage for the 2D engine, custom hardware, industrial fuels and power. */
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
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.text().includes('INVALID_OPERATION'))
        errors.push(msg.text().slice(0, 750));
    });
    page.on('response', (res) => {
      if (res.status() >= 400) errors.push(res.status() + ' ' + res.url());
    });
    const click = (sel) => page.locator(sel).first().click();
    const key = (k) => page.keyboard.press(k);
    const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('planet-hoppers.expedition.v1')));
    await page.addInitScript(() => {
      let surface;
      Object.defineProperty(window, 'Surface', {
        get: () => surface,
        set: (fn) => {
          surface = (...args) => {
            const field = fn(...args);
            window.project = field.project;
            return field;
          };
        },
      });
    });
    await page.goto(url);
    await click('#start');
    await click('[data-name=alloy]');
    await click('[data-action=depart]');
    await click('[data-action=skip]');
    await page.waitForSelector('body[data-mode=surface] #tools');
    await key('r');
    await click('#panel [data-action=engine]');
    const stock = (await state()).stock;
    const heat = async () => Number.parseInt(await page.locator('#engine-heat').innerText(), 10);
    const start = await heat();
    await page.locator('[data-part=twin]').dragTo(page.locator('[data-socket=injector]'));
    assert.ok((await heat()) > start);
    await click('[data-part=plate]');
    assert.equal(await heat(), start);
    const center = async (target) => {
      const rect = await target.boundingBox();
      return [rect.x + rect.width / 2, rect.y + rect.height / 2];
    };
    await page.mouse.move(...(await center(page.locator('[data-tank="0"]'))));
    await page.mouse.down();
    await page.mouse.move(...(await center(page.locator('svg .inlet').last())), { steps: 8 });
    await page.mouse.up();
    assert.equal(await page.getAttribute('[data-flow="0"]', 'aria-pressed'), 'true');
    assert.ok((await heat()) < start);
    await click('[data-flow="0"]');
    assert.equal(await heat(), start);
    await click('[data-part=twin]');
    assert.ok((await heat()) > start);
    await click('[data-part=jacket]');
    await click('[data-part=vacuum]');
    const main = await heat();
    await click('[data-flow="0"]');
    assert.ok((await heat()) < main);
    await page.locator('[data-mix="6"]').press('ArrowRight');
    assert.equal(await page.locator('[data-mix="6"]').inputValue(), '5');
    assert.match(await page.innerText('.feed-explain'), /m\/s/);
    assert.equal(
      await page.evaluate(() =>
        [...document.querySelectorAll('[data-mix]')].reduce((n, i) => n + Number(i.value), 0)
      ),
      100
    );
    await click('#engine-test');
    await page.waitForSelector('#workshop.firing');
    await key('Escape');
    assert.deepEqual((await state()).stock, stock);
    assert.equal((await state()).blueprint.engine, undefined);
    await key('x');
    await click('[data-part=twin]');
    await click('[data-part=jacket]');
    await click('[data-part=vacuum]');
    await click('[data-flow="0"]');
    await click('#engine-apply');
    assert.equal((await state()).blueprint.engine.feeds[0], 'loop');
    assert.equal((await state()).stock.alloy, 24);
    await click('#flight-go');
    assert.equal((await state()).stock.alloy, 2);
    assert.equal((await state()).bases[0].frame.engine.injector, 'twin');
    await page.reload();
    await click('#start');
    await key('x');
    await page.waitForSelector('[data-part=jacket][aria-pressed=true]');
    await page.waitForSelector('[data-flow="0"][aria-pressed=true]');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.tap('[data-jump=parts]');
    await page.tap('[data-part=plate]');
    await page.tap('[data-jump=fuels]');
    await page.tap('[data-flow="1"]');
    await page.tap('[data-jump=engine]');
    await page.setViewportSize({ width: 844, height: 390 });
    const diagram = await page.locator('.schematic').boundingBox();
    assert.ok(diagram.y + diagram.height < 390);
    assert.ok(diagram.height > 190);
    assert.ok(
      await page.evaluate(() => {
        const list = document.querySelector('.feed-list');
        return (
          list.lastElementChild.getBoundingClientRect().bottom <=
          document.querySelector('.feed-explain').getBoundingClientRect().top
        );
      }),
      'Landscape fuel details must follow the last valve'
    );
    await page.setViewportSize({ width: 390, height: 844 });
    await page.tap('#engine-apply');
    assert.equal((await state()).blueprint.engine.injector, 'plate');
    await click('#panel [data-action=scrap]');
    await key('Escape');
    await page.setViewportSize({ width: 1366, height: 768 });
    console.log('Blueprint changes, free burn, cancellation, refit, reload and phone editing passed.');
    await key('p');
    assert.match(await page.innerText('.power-budget'), /8 MW spare/);
    for (const k of ['wind', 'geo', 'burner'])
      assert.equal(await page.locator('#overlay [data-kind=' + k + ']').count(), 1);
    await key('Escape');
    await key('v');
    await page.waitForTimeout(900);
    const place = async (keyName, x, z) => {
      await key(keyName);
      const pt = await page.evaluate(([x, z]) => project(x, 0, z), [x, z]);
      await page.mouse.click(pt.x, pt.y);
      const b = (await state()).bases[0];
      assert.ok(
        b.buildings.some((m) => m.x === x && m.z === z),
        keyName + ' did not place'
      );
    };
    await place('0', 0, -1);
    await place('j', -1, -4);
    await place('n', -3, 1);
    await key('i');
    await page.waitForSelector('[data-source=wind]');
    assert.equal(await page.locator('[data-source=geo]').innerText(), '13 MW');
    await key('Escape');
    await place('1', 2, -2);
    await place('4', 0, -2);
    await click('.activity[data-x="0"][data-z="-2"]');
    await click('[data-action=recipe][data-value=wisp]');
    assert.equal((await state()).bases[0].buildings.at(-1).recipe, 'wisp');
    await key('Escape');
    await key('t');
    await key('t');
    const belt = async (from, to) => {
      await key('b');
      for (const [x, z] of [from, to]) {
        const pt = await page.evaluate(([x, z]) => project(x, 0, z), [x, z]);
        await page.mouse.click(pt.x, pt.y);
      }
    };
    await belt([2, -2], [0, -2]);
    await belt([0, -2], [-3, 1]);
    assert.equal((await state()).bases[0].belts.length, 2);
    await key('i');
    await page.waitForFunction(() => document.querySelector('[data-source=burner]')?.innerText === '20 MW');
    assert.match(await page.innerText('#grid-status'), /full speed/);
    await key('Escape');
    await key('x');
    assert.equal(await page.locator('[data-mix="6"]').count(), 1);
    assert.equal(await page.locator('[data-mix="7"]').count(), 0);
    assert.deepEqual(errors, []);
    console.log('All new generators, power readout, and local fuel recipes passed.');
  } finally {
    await browser.close();
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
