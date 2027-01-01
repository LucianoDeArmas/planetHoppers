'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../js/sim.js');
function start() {
  const s = H.newGame();
  H.land(s, 0);
  return s;
}
function build(s, kind, x, z) {
  assert.equal(H.build(s, kind, x, z), '');
}
function run(s, seconds) {
  for (let i = 0; i < seconds * 20; i++) H.tick(s, 0.05);
}
function startBase(s) {
  const b = H.current(s);
  if (!s.world) {
    build(s, 'miner', -2, 2);
    build(s, 'foundry', -1, 2);
  }
  const { x, z } = b.nodes[1];
  build(s, 'miner', x, z);
  build(s, 'refinery', x - Math.sign(x), z);
  if (s.world === 0) build(s, 'solar', -3, 0);
}
test('the entire campaign works from starter supplies, including the final return', () => {
  const s = start();
  for (let i = 0; i < H.worlds.length; i++) {
    assert.equal(s.world, i);
    startBase(s);
    s.blueprint = H.suggested(s);
    let time = 0;
    while (!H.sameFrame(H.current(s).frame, s.blueprint) && time < 90) {
      H.assemble(s);
      run(s, 1);
      time++;
    }
    while (!H.preflight(s).ready && time < 90) {
      run(s, 1);
      time++;
    }
    assert.ok(H.preflight(s).ready, H.preflight(s).errors.join(', '));
    assert.ok(H.validSave(JSON.parse(JSON.stringify(s))));
    const before = { ...s.stock },
      flight = H.launch(s);
    assert.ok(flight);
    for (const k of Object.keys(flight.perf.load)) assert.equal(s.stock[k], before[k] - flight.perf.load[k]);
    assert.equal(H.launch(s), null);
    H.finish(s, flight);
    console.log(
      H.worlds[i].name,
      'to',
      H.route({ ...s, world: i, reached: i, target: i + 1 }).dest.name,
      'in',
      time,
      'factory seconds'
    );
  }
  assert.equal(s.won, true);
  assert.equal(s.hops, 5);
  assert.equal(s.bases.length, 5);
  assert.ok(H.validSave(s));
  assert.ok(s.bases[0].age > s.bases[4].age);
});
test('walk routes go around the pad and through the gaps in a crowded factory', () => {
  const s = start(),
    b = H.current(s);
  b.pilot = { x: 0, z: 0 };
  const dest = { x: 2, z: 0 };
  assert.ok(!H.clearPath(b, b.pilot, dest));
  function verify() {
    let origin = b.pilot;
    const path = H.pathTo(b, origin, dest);
    assert.ok(path.length > 1);
    for (const at of path) {
      assert.ok(H.clearPath(b, origin, at));
      origin = at;
    }
    assert.deepEqual(origin, dest);
  }
  verify();
  for (const z of [-1, 1]) for (let x = 0; x < 3; x++) build(s, 'solar', x, z);
  verify();
  assert.deepEqual(H.pathTo(b, b.pilot, { x: 1, z: 0 }), []);
});
test('site restrictions, adjacency, grid load, upgrades and refunds', () => {
  const s = start(),
    b = H.current(s);
  for (const args of [
    ['miner', 0, 1],
    ['foundry', 1, 0],
    ['solar', 2, -2],
    ['solar', 0, -4],
  ])
    assert.ok(H.build(s, ...args));
  assert.equal(s.stock.alloy, 24);
  build(s, 'miner', -2, 2);
  build(s, 'foundry', -1, 2);
  const [m, f] = b.buildings;
  assert.equal(H.partner(b, f), m);
  assert.equal(H.rate(b, f, H.power(b)), 1.5);
  build(s, 'miner', 2, -2);
  build(s, 'refinery', 1, -2);
  assert.equal(H.power(b).ratio, 8 / 11);
  build(s, 'solar', -3, 0);
  assert.equal(H.power(b).ratio, 1);
  assert.equal(H.upgrade(s, m), false);
  assert.equal(H.recycle(s, b.buildings[4]), true);
  assert.ok(H.upgrade(s, m));
  assert.equal(m.level, 2);
  m.active = false;
  assert.equal(H.partner(b, f), null);
  for (const n of [...b.buildings]) assert.ok(H.recycle(s, n));
  assert.equal(s.stock.alloy, 24);
  assert.equal(H.recycle(s, m), false);
});
test('fuel valves conserve 100%, reject locked fuels and enforce thermal and thrust limits', () => {
  const s = start();
  const initial = H.copy(s);
  H.setValve(s, 3, 100);
  assert.deepEqual(s, initial);
  H.setValve(s, 0, 100);
  assert.ok(H.preflight(s).perf.twr < 1.1);
  H.setValve(s, 1, 100);
  assert.ok(H.preflight(s).perf.heat > 100);
  for (let k = 1; k < 5; k++) {
    H.land(s, k);
    for (let i = 0; i < 200; i++) {
      H.setValve(s, i % (k + 2), (i * 17) % 121);
      assert.equal(
        s.blueprint.mix.reduce((a, n) => a + n, 0),
        100
      );
      assert.ok(H.validSave(s));
    }
  }
});
test('locking a propellant preserves its share as the editable balance changes', () => {
  const s = start();
  H.land(s, 1);
  s.blueprint = H.suggested(s);
  const locks = [false, false, true];
  H.setValve(s, 2, 85, locks);
  assert.deepEqual(s.blueprint.mix, [50, 10, 40, 0, 0, 0]);
  H.setValve(s, 0, 100, locks);
  assert.deepEqual(s.blueprint.mix, [60, 0, 40, 0, 0, 0]);
  H.setValve(s, 0, 15, locks);
  assert.deepEqual(s.blueprint.mix, [15, 45, 40, 0, 0, 0]);
  assert.ok(H.validSave(s));
});
test('the power kit makes the first production line self-sufficient', () => {
  const s = H.newGame();
  s.cargo = 'cell';
  H.land(s, 0);
  assert.equal(s.stock.alloy, 20);
  build(s, 'miner', -2, 2);
  build(s, 'foundry', -1, 2);
  build(s, 'miner', 2, -2);
  build(s, 'refinery', 1, -2);
  assert.deepEqual(H.power(H.current(s)), { supply: 12, demand: 11, ratio: 1 });
  run(s, 25);
  assert.ok(H.assemble(s));
  assert.ok(H.preflight(s).ready);
});
test('the valves fill precisely the installed capacity, including half-liters', () => {
  const s = start();
  for (let tanks = 1; tanks <= 5; tanks++)
    for (let pairs = 0; pairs <= 3; pairs++) {
      s.blueprint.tanks = tanks;
      s.blueprint.pairs = pairs;
      for (let pct = 0; pct <= 100; pct += 5) {
        H.setValve(s, 0, pct);
        const perf = H.performanceOf(s);
        assert.equal(
          Object.values(perf.load).reduce((a, v) => a + v, 0),
          perf.volume
        );
      }
    }
  s.blueprint = H.suggested(s);
  H.setValve(s, 0, 65);
  startBase(s);
  run(s, 40);
  H.assemble(s);
  const f = H.launch(s);
  assert.equal(f.perf.load.rime, 19.5);
  assert.equal(f.perf.load.flare, 10.5);
  assert.ok(H.validSave(s));
});
test('no material is lost on a failed launch, refit or scrap', () => {
  const s = start();
  assert.ok(H.assemble(s));
  const initial = H.copy(s);
  assert.equal(H.launch(s), null);
  assert.deepEqual(s, initial);
  s.blueprint.tanks = 2;
  assert.equal(H.price(s), 6);
  assert.ok(H.assemble(s));
  s.blueprint.tanks = 5;
  assert.equal(H.assemble(s), false);
  H.scrapFrame(s);
  H.scrapFrame(s);
  assert.equal(s.stock.alloy, 24);
});
test('revisited factories persist and can send the player back to the frontier', () => {
  const s = start();
  startBase(s);
  run(s, 50);
  const b = H.current(s),
    ore = s.stock.ore;
  H.land(s, 1);
  run(s, 15);
  assert.ok(s.stock.ore >= ore);
  H.land(s, 0);
  assert.equal(H.current(s), b);
  assert.equal(s.target, 1);
  assert.equal(H.route(s, 2), null);
  s.blueprint = H.suggested(s);
  H.assemble(s);
  assert.ok(H.preflight(s).ready);
  H.finish(s, H.launch(s));
  assert.equal(s.world, 1);
  assert.equal(s.target, 2);
  assert.ok(H.validSave(s));
  s.world = 9;
  assert.equal(H.validSave(s), false);
});
test('a full warehouse never overflows, and pausing machines freezes production', () => {
  const s = start();
  startBase(s);
  run(s, 1650);
  for (const value of Object.values(s.stock)) assert.ok(value >= 0 && value <= H.maxStock);
  assert.equal(s.stock.alloy, H.maxStock);
  assert.equal(s.stock.rime, H.maxStock);
  for (const m of H.current(s).buildings) m.active = false;
  const before = { ...s.stock };
  run(s, 5);
  assert.deepEqual(s.stock, before);
});
