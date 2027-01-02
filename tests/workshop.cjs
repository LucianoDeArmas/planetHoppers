'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../js/sim.js');
function land(world = 0) {
  const s = H.newGame();
  for (let i = 0; i <= world; i++) H.land(s, i);
  s.stock.alloy = 100;
  return s;
}
function build(s, kind, x, z) {
  assert.equal(H.build(s, kind, x, z), '');
  return H.getAt(H.current(s), x, z);
}
function line(s, a, b) {
  assert.equal(H.connect(s, a, b), '');
  return H.current(s).belts.at(-1);
}
function blend(s, amounts) {
  s.blueprint.mix = H.fuels.map((f) => amounts[f.id] || 0);
  return H.performanceOf(s);
}
test('original six-fuel saves keep hardware, research, percentages, inventory and machinery', () => {
  const s = land(1);
  H.assemble(s);
  H.research(s, 'drills');
  build(s, 'miner', 2, 2);
  s.stock.rime = 3.5;
  const old = JSON.parse(JSON.stringify(s));
  old.blueprint.mix = old.blueprint.mix.slice(0, 6);
  for (const key of ['wisp', 'kick', 'drift', 'arc', 'helio']) delete old.stock[key];
  const restored = H.loadGame(old);
  assert.equal(H.fuels.length, 11);
  assert.deepEqual(restored, s);
  assert.equal(H.validSave(restored), true);
  assert.equal(old.blueprint.mix.length, 6);
  assert.equal(restored.stock.helio, 0);
  assert.equal(H.availableFuels(s).length, 5);
  H.setValve(s, 10, 50);
  assert.equal(s.blueprint.mix[10], 0);
  H.setValve(s, 7, 50);
  assert.equal(s.blueprint.mix[7], 50);
  assert.equal(H.validSave(s), true);
});
test('six-fuel saves with damaged inventory do not throw during migration', () => {
  const broken = land();
  broken.blueprint.mix = broken.blueprint.mix.slice(0, 6);
  for (const stock of [1, 'bad', null]) {
    broken.stock = stock;
    assert.deepEqual(H.loadGame(broken), H.newGame());
  }
});
test('all 27 engine configurations work with a locked eleven-fuel blend', () => {
  const s = land(4),
    bp = s.blueprint;
  bp.mix = H.fuels.map((_, i) => (i === 0 ? 50 : 5));
  const locks = H.fuels.map((_, i) => i > 1);
  H.setValve(s, 1, 85, locks);
  assert.deepEqual(bp.mix, [0, 55, 5, 5, 5, 5, 5, 5, 5, 5, 5]);
  H.setValve(s, 0, 20, locks);
  const expected = H.performanceOf(s);
  const e = (bp.engine = H.engine.config(bp));
  for (const injector of Object.keys(H.engine.parts.injector))
    for (const chamber of Object.keys(H.engine.parts.chamber))
      for (const nozzle of Object.keys(H.engine.parts.nozzle)) {
        Object.assign(e, { injector, chamber, nozzle });
        e.feeds.fill('main');
        const main = H.performanceOf(s);
        assert.deepEqual(main.load, expected.load);
        assert.ok(main.dv > 0 && main.thrust > 0 && main.wet > main.dry);
        e.feeds.fill('loop');
        const cold = H.performanceOf(s);
        assert.equal(cold.engine.loop, 100);
        assert.ok(cold.thrust < main.thrust && cold.heat < main.heat);
        assert.equal(cold.dv, main.dv);
        assert.ok(H.assemble(s));
        assert.equal(H.price(s), 0);
        assert.ok(H.validSave(s));
        assert.deepEqual(H.loadGame(H.copy(s)), s);
      }
  H.scrapFrame(s);
  assert.equal(s.stock.alloy, 100);
});
test('every alternate propellant can be made on its world, belted into storage and loaded', () => {
  for (const [world, id] of ['wisp', 'kick', 'drift', 'arc', 'helio'].entries()) {
    const s = land(world),
      b = H.current(s),
      { x, z } = b.nodes[1];
    const drill = build(s, 'miner', x, z),
      plant = build(s, 'refinery', x - Math.sign(x), z);
    assert.ok(H.setRecipe(s, plant, id));
    assert.equal(H.setRecipe(s, plant, world ? 'wisp' : 'arc'), false);
    line(s, drill, plant);
    line(s, plant, H.pad);
    H.tick(s, 48);
    assert.ok(s.stock[id] > 0, id);
    assert.ok(H.validSave(s));
    H.setValve(s, 6 + world, 50);
    const p = H.performanceOf(s);
    assert.equal(p.load[id], p.volume * 0.5);
    assert.equal(
      Object.values(p.load).reduce((a, n) => a + n, 0),
      p.volume
    );
  }
});
test('propellant properties affect mass, booster thrust, stability, multi-fuel range and large ships', () => {
  const s = land(4);
  const regular = H.performanceOf(s);
  const wisp = blend(s, { wisp: 100 });
  assert.ok(wisp.wet < regular.wet);
  assert.equal(wisp.volume, regular.volume);
  assert.equal(blend(s, { kick: 100 }).bonus.boost, 0);
  s.blueprint.pairs = 1;
  assert.ok(H.performanceOf(s).bonus.boost > 0);
  assert.ok(blend(s, { drift: 100 }).band[0] < regular.band[0]);
  assert.ok(H.performanceOf(s).band[1] > regular.band[1]);
  assert.equal(blend(s, { arc: 100 }).bonus.arc, 0);
  assert.ok(blend(s, { arc: 40, polar: 30, rime: 30 }).bonus.arc > 0);
  assert.equal(blend(s, { helio: 100 }).bonus.helio, 0);
  s.blueprint.tanks = 5;
  assert.ok(H.performanceOf(s).bonus.helio > 0);
  for (const f of H.fuels) assert.ok(f.trait && f.world >= 0 && f.world < 5);
});
test('exhaust responds to speed, booster fuel, plasma bursts and stabilization', () => {
  const s = land(4);
  s.blueprint.pairs = 1;
  const jets = (amounts) => H.engine.exhaust(blend(s, amounts));
  const regular = jets({ rime: 60, flare: 40 });
  assert.ok(jets({ sol: 100 }).length > regular.length);
  assert.equal(jets({ rime: 40, kick: 60 }).boost, 1.3);
  assert.ok(jets({ drift: 100 }).flicker < regular.flicker);
  assert.ok(jets({ polar: 60, pulse: 40 }).pulse > regular.pulse);
  assert.equal(H.engine.exhaust().length, 1);
});
test('physical engine changes require a refit, valve routes are free and launch uses the design', () => {
  const s = land();
  const original = H.performanceOf(s);
  assert.ok(H.assemble(s));
  const left = s.stock.alloy;
  const custom = H.engine.config(s.blueprint);
  custom.injector = 'twin';
  custom.chamber = 'jacket';
  custom.nozzle = 'vacuum';
  s.blueprint.engine = custom;
  const p = H.performanceOf(s);
  assert.ok(p.twr !== original.twr && p.dv !== original.dv && p.heat < original.heat);
  assert.equal(H.sameFrame(H.current(s).frame, s.blueprint), false);
  const cost = H.price(s);
  assert.ok(cost > 0);
  assert.ok(H.assemble(s));
  assert.equal(s.stock.alloy, left - cost);
  s.blueprint.engine.feeds[0] = 'loop';
  const cooled = H.performanceOf(s);
  assert.equal(H.price(s), 0);
  assert.ok(cooled.heat < p.heat && cooled.twr < p.twr);
  assert.deepEqual(cooled.load, p.load);
  assert.equal(cooled.engine.loop, 60);
  assert.ok(H.validSave(s));
  const saved = H.loadGame(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(saved.blueprint, s.blueprint);
  s.blueprint.engine.feeds[0] = 'main';
  Object.assign(s.stock, p.load);
  assert.ok(H.preflight(s).ready, JSON.stringify(H.preflight(s)));
  const flight = H.launch(s);
  assert.equal(flight.perf.dv, p.dv);
  assert.equal(flight.bp.engine.chamber, 'jacket');
  assert.equal(s.stock.rime, 0);
  assert.equal(s.stock.flare, 0);
});
test('invalid workshop fields do not erase an expedition or enable unknown parts', () => {
  const s = land(1);
  s.blueprint.engine = H.engine.config(s.blueprint);
  s.blueprint.engine.nozzle = 'fake';
  assert.equal(H.validSave(s), false);
  const safe = H.loadGame(s);
  assert.equal(safe.world, 1);
  assert.equal(H.engine.config(safe.blueprint).nozzle, 'bell');
  const next = H.copy(safe);
  next.blueprint.engine = H.engine.config(next.blueprint);
  next.blueprint.engine.feeds[1] = 'bogus';
  assert.equal(H.validSave(next), false);
});

test('wind needs clear approaches, geothermal needs the rim, paused sources leave the grid', () => {
  const s = land(),
    b = H.current(s);
  const turbine = build(s, 'wind', -3, 2);
  assert.equal(H.power(s).supply, 13); // one neighbour is an iron deposit
  build(s, 'foundry', -3, 1);
  assert.equal(H.power(s).supply, 12);
  assert.match(H.checkSite(b, 'geo', 0, 0), /edge|rim/i);
  const g = build(s, 'geo', H.width, 0);
  assert.equal(H.power(s).supply, 25);
  const far = build(s, 'foundry', H.width, 1);
  assert.equal(H.power(s).isolated.has(far), false);
  g.active = false;
  assert.equal(H.power(s).isolated.has(far), true);
  assert.equal(H.power(s).supply, 12);
  assert.ok(H.upgrade(s, turbine));
  assert.equal(H.power(s).supply, 16);
  assert.ok(H.validSave(s));
});
test('full shared tanks do not starve a generator on a split fuel line', () => {
  const s = land();
  const rig = build(s, 'miner', 2, -2);
  const plant = build(s, 'refinery', 1, -2);
  const fork = build(s, 'splitter', 0, -2);
  const gen = build(s, 'burner', -1, -2);
  line(s, rig, plant);
  line(s, plant, fork);
  line(s, fork, H.pad);
  line(s, fork, gen);
  s.stock.rime = H.maxStock;
  s.stock.flare = H.maxStock;
  H.tick(s, 30);
  assert.ok(gen.cycles > 0);
  assert.equal(H.power(s).sources.burner, 20);
  assert.equal(s.stock.rime, H.maxStock);
  assert.equal(H.validSave(s), true);
});
test('a generator burns fuel delivered by conveyor, keeps a reserve, pauses and runs dry', () => {
  const s = land(),
    b = H.current(s);
  const rig = build(s, 'miner', 2, -2);
  const plant = build(s, 'refinery', 1, -2);
  const gen = build(s, 'burner', 0, -2);
  assert.equal(H.power(s).supply, 8);
  assert.ok(H.plan(b, rig, gen).error);
  line(s, rig, plant);
  const belt = line(s, plant, gen);
  H.tick(s, 30);
  assert.ok(belt.moved > 0);
  assert.equal(H.power(s).supply, 28);
  assert.ok(H.validSave(s));
  const resumed = H.loadGame(H.copy(s));
  assert.equal(H.power(resumed).supply, 28);
  gen.active = false;
  const saved = H.copy(gen);
  H.tick(s, 12);
  assert.equal(H.power(s).supply, 8);
  assert.deepEqual(gen, saved);
  gen.active = true;
  H.recycle(s, belt);
  H.tick(s, 130);
  assert.equal(H.power(s).supply, 8);
  assert.ok(H.validSave(s));
});
