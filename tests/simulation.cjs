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
function at(s, x, z) {
  return H.getAt(H.current(s), x, z);
}
function connect(s, start, end, waypoints = []) {
  assert.equal(H.connect(s, start, end, waypoints), '');
  return H.current(s).belts.at(-1);
}
function startBase(s) {
  const b = H.current(s);
  if (s.world === 0) {
    build(s, 'miner', -2, 2);
    build(s, 'foundry', -1, 2);
    build(s, 'press', 0, 2);
    connect(s, at(s, -2, 2), at(s, -1, 2));
    connect(s, at(s, -1, 2), at(s, 0, 2));
    connect(s, at(s, 0, 2), H.pad);
  }
  const { x, z } = b.nodes[1];
  const fx = x - Math.sign(x);
  build(s, 'miner', x, z);
  build(s, 'refinery', fx, z);
  connect(s, at(s, x, z), at(s, fx, z));
  connect(s, at(s, fx, z), H.pod);
  if (s.world === 0 && !b.cell) build(s, 'solar', -3, 0);
}
test('first-person previews check clearance, funds and power without spending anything', () => {
  const s = start(),
    b = H.current(s),
    before = JSON.stringify(s);
  const preview = (x, z) => H.buildPreview(s, 'foundry', { x, z });
  assert.match(preview(-1, 1).error, /step back/i);
  assert.match(preview(-2, 2).error, /deposit/);
  assert.equal(preview(0, 2).error, '');
  assert.equal(preview(0, 2).warning, '');
  assert.equal(H.buildPreview(s, 'recycle', { x: 1, z: 0, m: H.pad }).action, undefined);
  assert.match(H.buildPreview(s, 'foundry', null).error, /ground/i);
  assert.equal(JSON.stringify(s), before);
  s.stock.alloy = 0;
  assert.match(preview(0, 2).error, /alloy/);
  s.stock.alloy = 50;
  const remote = preview(H.width, H.depth);
  assert.equal(remote.error, '');
  assert.match(remote.warning, /power/i);
});
test('aimed belt prompts match output, bend, input, layer and demolition rules', () => {
  const s = start();
  build(s, 'miner', -2, 2);
  build(s, 'foundry', 0, 2);
  const source = at(s, -2, 2),
    target = at(s, 0, 2);
  const route = { source, via: [], raised: false };
  const aimed = (x, z, r = route) =>
    H.buildPreview(s, 'belt', { x, z, m: at(s, x, z) || H.beltAt(H.current(s), x, z) }, r);
  assert.equal(aimed(-2, 2, {}).action, 'output');
  assert.equal(aimed(-1, 2).action, 'bend');
  assert.ok(aimed(-2, 2).error);
  assert.ok(aimed(-1, 2, { ...route, via: [{ x: -1, z: 2 }] }).error);
  assert.equal(aimed(0, 2).action, 'connect');
  const planned = aimed(0, 2).path;
  assert.equal(H.current(s).belts.length, 0);
  const lane = connect(s, source, target);
  assert.deepEqual(planned, lane.path);
  assert.ok(aimed(-2, 2, {}).error);
  assert.equal(H.buildPreview(s, 'recycle', { x: -1, z: 2, m: lane }).action, 'recycle');
  build(s, 'press', -1, 3);
  const other = { ...route, source: at(s, -1, 3) };
  assert.ok(aimed(-1, 2, other).error);
  assert.equal(aimed(-1, 2, { ...other, raised: true }).action, 'bend');
});
test('fly every outbound leg on 60% locally refined special fuel with starter supplies', () => {
  const s = start();
  const stages = [
    ['wisp', 'vacuum', 'wisp'],
    ['kick', 'vacuum', 'rime'],
    ['drift', 'bell', 'drift'],
    ['arc', 'bell', 'polar'],
    ['helio', 'bell', 'helio'],
  ];
  for (const [i, [fuel, nozzle, loop]] of stages.entries()) {
    startBase(s);
    const refinery = H.current(s).buildings.find((m) => m.kind === 'refinery');
    H.tick(s, 55);
    assert.ok(H.setRecipe(s, refinery, fuel));
    const bp = (s.blueprint = H.suggested(s));
    bp.engine = H.engine.config(bp);
    bp.engine.nozzle = nozzle;
    if (fuel === 'drift') bp.engine.injector = 'twin';
    bp.engine.feeds[H.items[loop].index] = 'loop';
    H.setValve(s, H.items[fuel].index, 60);
    assert.ok(H.assemble(s));
    for (let j = 0; j < 30 && !H.preflight(s).ready; j++) H.tick(s, 5);
    const check = H.preflight(s);
    assert.ok(check.ready, fuel + ' ' + check.errors.join(', '));
    assert.equal(check.perf.load[fuel], check.perf.volume * 0.6);
    assert.ok(H.setRecipe(s, refinery, 'standard'));
    const left = s.stock[fuel] - check.perf.load[fuel];
    const flight = H.launch(s);
    assert.equal(flight.target, i + 1);
    assert.equal(s.stock[fuel], left);
    H.finish(s, flight);
    assert.ok(H.validSave(s));
  }
  assert.equal(s.won, true);
});
test('the entire campaign works from starter supplies, including the final return', () => {
  const s = start();
  for (let i = 0; i < H.worlds.length; i++) {
    assert.equal(s.world, i);
    startBase(s);
    s.blueprint = H.suggested(s);
    let time = 0;
    while (!H.sameFrame(H.current(s).frame, s.blueprint) && time < 180) {
      H.assemble(s);
      run(s, 1);
      time++;
    }
    while (!H.preflight(s).ready && time < 180) {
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
    const rp = H.researchPoints(s);
    H.finish(s, flight);
    assert.equal(H.researchPoints(s) - rp, i === 4 ? 10 : 6);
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
test('adjacent machines need belts and cannot pull directly from inventory', () => {
  const s = start(),
    b = H.current(s);
  build(s, 'miner', -2, 2);
  build(s, 'foundry', -1, 2);
  build(s, 'press', 0, 2);
  s.stock.ore = 300;
  s.stock.ingot = 300;
  const alloy = s.stock.alloy;
  run(s, 60);
  assert.equal(s.stock.alloy, alloy);
  assert.equal(s.stock.ore, 300);
  assert.equal(at(s, -1, 2).cycles, 0);
  assert.equal(at(s, -2, 2).output.length, 24);
  connect(s, at(s, -2, 2), at(s, -1, 2));
  connect(s, at(s, -1, 2), at(s, 0, 2));
  run(s, 60);
  assert.equal(s.stock.alloy, alloy);
  assert.equal(at(s, 0, 2).output.length, 24);
  connect(s, at(s, 0, 2), H.pad);
  run(s, 4);
  assert.ok(s.stock.alloy > alloy);
  assert.equal(s.stock.ore, 300);
  assert.equal(s.stock.ingot, 300);
});
test('routing respects obstacles, ports, waypoints and machine recipes', () => {
  const s = start(),
    b = H.current(s);
  for (const [kind, x, z] of [
    ['miner', 0, 1],
    ['foundry', 1, 0],
    ['solar', 2, -2],
    ['solar', 0, -7],
  ])
    assert.ok(H.build(s, kind, x, z));
  assert.equal(s.stock.alloy, 24);
  build(s, 'miner', -2, 2);
  build(s, 'foundry', 2, 2);
  build(s, 'solar', 0, 2);
  build(s, 'refinery', -1, 1);
  const drill = at(s, -2, 2),
    oven = at(s, 2, 2);
  assert.ok(H.connect(s, drill, at(s, -1, 1)));
  assert.ok(H.connect(s, oven, drill));
  assert.ok(H.connect(s, drill, oven, [{ x: 0, z: 2 }]));
  const belt = connect(s, drill, oven, [{ x: 0, z: 3 }]);
  assert.ok(belt.path.some((p) => p.x === 0 && p.z === 3));
  assert.ok(!belt.path.some((p) => p.x === 0 && p.z === 2));
  assert.ok(H.build(s, 'solar', 0, 3));
  assert.ok(H.connect(s, drill, H.pad));
  assert.ok(H.connect(s, drill, oven));
  assert.ok(H.validSave(s));
  const invalid = H.copy(s);
  invalid.bases[0].belts[0].path[1].x = 900;
  assert.equal(H.validSave(invalid), false);
  assert.ok(H.unlink(s, belt));
  assert.equal(H.unlink(s, belt), false);
  assert.equal(b.belts.length, 0);
});
test('belts carry real items in flight, preserve them across saves and return cargo on dismantle', () => {
  const s = start();
  build(s, 'miner', -2, 2);
  const drill = at(s, -2, 2);
  const belt = connect(s, drill, H.pad, [
    { x: -2, z: 3 },
    { x: 2, z: 3 },
  ]);
  run(s, 3);
  assert.equal(s.stock.ore, 0);
  assert.equal(belt.cargo.length, 2);
  const loaded = H.loadGame(H.copy(s));
  assert.deepEqual(loaded, s);
  assert.ok(H.upgrade(s, belt));
  assert.ok(H.upgrade(s, drill));
  assert.ok(H.recycle(s, drill));
  assert.equal(H.current(s).belts.length, 0);
  assert.equal(s.stock.ore, 2);
  assert.equal(s.stock.alloy, 24);
  assert.equal(H.recycle(s, drill), false);
  run(loaded, 20);
  assert.ok(loaded.stock.ore > 0);
});
test('inserting a splitter on a working lane preserves cargo and cannot duplicate paid upgrades', () => {
  const s = start(),
    b = H.current(s);
  build(s, 'miner', -2, 2);
  build(s, 'depot', 3, 2);
  const l = connect(s, at(s, -2, 2), at(s, 3, 2));
  assert.ok(H.upgrade(s, l));
  run(s, 3);
  const ore = H.inProcess(b).ore;
  assert.ok(l.cargo.length > 0);
  build(s, 'splitter', 0, 2);
  const hub = at(s, 0, 2);
  assert.equal(b.belts.length, 2);
  assert.deepEqual(
    H.outgoing(b, hub).map((l) => H.endOf(b, l).kind),
    ['depot']
  );
  assert.equal(H.inProcess(b).ore, ore);
  assert.deepEqual(H.loadGame(H.copy(s)), s);
  run(s, 12);
  assert.ok(s.stock.ore > 6);
  assert.equal(H.inProcess(b).ore + s.stock.ore, s.mined);
  for (const m of [...b.buildings]) assert.ok(H.recycle(s, m));
  assert.equal(s.stock.alloy, 24);
  assert.equal(s.stock.ore, s.mined);
});
test('raised conveyors cross ground lanes without sharing cargo or blocking a later ground crossing', () => {
  for (const order of [true, false]) {
    const s = start(),
      b = H.current(s);
    build(s, 'miner', -2, 2);
    build(s, 'depot', 4, 2);
    build(s, 'miner', 2, -2);
    build(s, 'depot', 2, 3);
    const horizontal = [at(s, -2, 2), at(s, 4, 2)];
    const vertical = [at(s, 2, -2), at(s, 2, 3)];
    const mid = [{ x: 2, z: 2 }];
    for (const [from, to, raised] of order
      ? [
          [...vertical, true],
          [...horizontal, false],
        ]
      : [
          [...horizontal, false],
          [...vertical, true],
        ]) {
      if (b.belts.length) assert.ok(H.plan(b, from, to, mid, !raised).error);
      assert.equal(H.connect(s, from, to, mid, raised), '');
    }
    const high = H.beltAt(b, 2, 2, true),
      low = H.beltAt(b, 2, 2, false);
    assert.equal(high.raised, true);
    assert.notEqual(high, low);
    assert.ok(H.build(s, 'merger', 2, 2));
    run(s, 13);
    assert.equal(s.stock.ore, low.moved);
    assert.equal(s.stock.ice, high.moved);
    assert.ok(s.stock.ore > 4 && s.stock.ice > 4);
    assert.deepEqual(H.loadGame(H.copy(s)), s);
    assert.ok(H.unlink(s, high));
    build(s, 'merger', 2, 2);
    assert.ok(H.validSave(s));
  }
});
test('a depot can feed stored raw items, stops at backpressure, and switches only while disconnected', () => {
  const s = start(),
    b = H.current(s);
  build(s, 'depot', 0, 2);
  build(s, 'foundry', 1, 2);
  const sender = at(s, 0, 2),
    smelter = at(s, 1, 2);
  s.stock.ore = 80;
  assert.ok(H.connect(s, sender, smelter));
  assert.ok(H.setRecipe(s, sender, 'ore'));
  run(s, 10);
  assert.equal(s.stock.ore, 80);
  assert.ok(H.connect(s, sender, H.pad));
  const belt = connect(s, sender, smelter);
  assert.ok(!H.setRecipe(s, sender, 'standard'));
  assert.ok(!H.setRecipe(s, sender, 'ice'));
  smelter.active = false;
  run(s, 20);
  assert.equal(s.stock.ore + belt.cargo.length, 80);
  assert.equal(belt.cargo.length, 3);
  smelter.active = true;
  run(s, 10);
  assert.ok(smelter.cycles >= 3);
  assert.equal(s.stock.ore + smelter.input + smelter.output.length + belt.cargo.length, 80);
  assert.deepEqual(H.loadGame(H.copy(s)), s);
  assert.ok(H.unlink(s, belt));
  assert.ok(H.setRecipe(s, sender, 'standard'));
  assert.ok(H.connect(s, sender, smelter));
  assert.ok(H.validSave(s));
});
test('the guide points to a paused machine or junction that stopped a connected line', () => {
  const s = start();
  startBase(s);
  const press = at(s, 0, 2);
  press.active = false;
  assert.equal(H.objective(s)[2], 'inspect');
  assert.equal(H.objective(s)[4], press);
  press.active = true;
  const lane = H.outgoing(H.current(s), press)[0];
  const spot = lane.path[1];
  build(s, 'splitter', spot.x, spot.z);
  const fork = at(s, spot.x, spot.z);
  fork.active = false;
  assert.equal(H.objective(s)[4], fork);
  fork.active = true;
  assert.equal(H.objective(s)[2], 'rocket');
});
test('mission guidance builds working lines with either cargo kit', () => {
  for (const cargo of ['cell', 'alloy']) {
    const s = H.newGame();
    s.cargo = cargo;
    H.land(s, 0);
    for (let i = 0; i < 16; i++) {
      const task = H.objective(s);
      if (task[2] === 'rocket') break;
      if (task[2] === 'belt') connect(s, task[4], task[5]);
      else {
        const spot = H.suggestSite(s, task);
        assert.ok(spot, task.join(','));
        build(s, task[2], spot.x, spot.z);
      }
    }
    assert.equal(H.objective(s)[2], 'rocket');
    assert.equal(H.current(s).belts.length, 5);
    assert.equal(H.power(s).ratio, 1);
    run(s, 60);
    assert.ok(H.assemble(s));
    assert.ok(H.preflight(s).ready);
  }
});
test('a splitter balances working paths and routes around a saturated output', () => {
  const s = start();
  build(s, 'miner', -2, 2);
  build(s, 'splitter', -1, 2);
  build(s, 'depot', 0, 2);
  build(s, 'foundry', -1, 3);
  const a = at(s, -2, 2),
    fork = at(s, -1, 2),
    oven = at(s, -1, 3);
  connect(s, a, fork);
  const left = connect(s, fork, at(s, 0, 2)),
    right = connect(s, fork, oven);
  run(s, 32);
  assert.ok(left.moved > 8 && Math.abs(left.moved - right.moved) <= 1);
  oven.active = false;
  run(s, 80);
  assert.ok(left.moved > right.moved + 25);
  assert.equal(
    s.mined,
    s.stock.ore +
      oven.cycles * 2 +
      oven.input +
      a.output.length +
      fork.output.length +
      H.current(s).belts.reduce((sum, l) => sum + l.cargo.length, 0)
  );
});
test('mergers avoid starvation and logistics loops and mixed feeds cannot corrupt recipes', () => {
  const s = start();
  build(s, 'miner', -2, 2);
  build(s, 'miner', -4, -1);
  build(s, 'merger', -4, 2);
  build(s, 'splitter', -5, 2);
  const join = at(s, -4, 2),
    fork = at(s, -5, 2);
  const one = connect(s, at(s, -2, 2), join),
    two = connect(s, at(s, -4, -1), join);
  connect(s, join, fork);
  assert.ok(H.connect(s, fork, join));
  build(s, 'refinery', -5, 3);
  assert.ok(H.connect(s, fork, at(s, -5, 3)));
  build(s, 'depot', -5, 1);
  connect(s, fork, at(s, -5, 1));
  run(s, 45);
  assert.ok(one.moved > 20 && two.moved > 20 && s.stock.ore > 42);
});
test('the power grid reaches distant machines through relays, responds to pause and refunds upgrades', () => {
  const s = start(),
    b = H.current(s);
  build(s, 'press', 6, 4);
  const press = at(s, 6, 4);
  assert.equal(H.machineState(s, b, press), 'No power');
  build(s, 'relay', 4, 2);
  assert.notEqual(H.machineState(s, b, press), 'No power');
  at(s, 4, 2).active = false;
  assert.equal(H.machineState(s, b, press), 'No power');
  for (const m of [...b.buildings]) assert.ok(H.recycle(s, m));
  assert.equal(s.stock.alloy, 24);
});
test('the player can choose a single-fuel recipe while a line runs', () => {
  const s = start();
  build(s, 'miner', 2, -2);
  build(s, 'refinery', 1, -2);
  const rig = at(s, 2, -2),
    plant = at(s, 1, -2);
  connect(s, rig, plant);
  connect(s, plant, H.pad);
  assert.equal(H.setRecipe(s, plant, 'magma'), false);
  assert.ok(H.setRecipe(s, plant, 'rime'));
  run(s, 22);
  assert.ok(s.stock.rime > 10);
  assert.equal(s.stock.flare, 0);
  assert.ok(H.setRecipe(s, plant, 'flare'));
  run(s, 18);
  assert.ok(s.stock.flare > 0);
  assert.ok(H.validSave(s));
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
  const inactive = Array(H.fuels.length - 3).fill(0);
  assert.deepEqual(s.blueprint.mix, [50, 10, 40, ...inactive]);
  H.setValve(s, 0, 100, locks);
  assert.deepEqual(s.blueprint.mix, [60, 0, 40, ...inactive]);
  H.setValve(s, 0, 15, locks);
  assert.deepEqual(s.blueprint.mix, [15, 45, 40, ...inactive]);
  assert.ok(H.validSave(s));
});
test('the power kit makes the first production line self-sufficient', () => {
  const s = H.newGame();
  s.cargo = 'cell';
  H.land(s, 0);
  assert.equal(s.stock.alloy, 20);
  startBase(s);
  assert.equal(H.power(s).demand, 12);
  assert.equal(H.power(s).ratio, 1);
  run(s, 50);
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
test('first landings and each 50 units made award research, visits and refunds do not', () => {
  const s = H.newGame();
  assert.equal(H.researchPoints(s), 0);
  H.land(s, 0);
  assert.equal(H.researchPoints(s), 6);
  build(s, 'miner', 2, -2);
  build(s, 'refinery', 1, -2);
  connect(s, at(s, 2, -2), at(s, 1, -2));
  connect(s, at(s, 1, -2), H.pad);
  run(s, 20);
  assert.equal(H.researchPoints(s), 6);
  while (s.crafted < 50 && s.elapsed < 45) H.tick(s, 0.05);
  assert.equal(H.researchPoints(s), 7);
  H.recycle(s, H.current(s).buildings[0]);
  H.land(s, 1);
  H.land(s, 0);
  assert.equal(H.researchPoints(s), 13);
});
test('research requires its parent, world and full price and can only be bought once', () => {
  const s = start();
  assert.equal(H.research(s, 'constructor'), false);
  assert.ok(H.research(s, 'drills'));
  assert.equal(H.researchPoints(s), 0);
  assert.equal(H.research(s, 'solar'), false);
  s.crafted = 500;
  assert.equal(H.research(s, 'drills'), false);
  assert.equal(H.research(s, 'furnaces'), false);
  H.land(s, 1);
  assert.equal(H.research(s, 'catalysts'), false);
  assert.equal(H.researchPoints(s), 16);
  assert.ok(H.research(s, 'furnaces'));
  assert.equal(H.researchPoints(s), 6);
  assert.ok(H.research(s, 'solar'));
  assert.equal(H.researchPoints(s), 0);
});
test('a pre-research expedition keeps its factories, earns back credit and saves its purchases', () => {
  const s = start();
  startBase(s);
  H.land(s, 1);
  s.crafted = 249;
  const legacy = H.copy(s);
  delete legacy.research;
  const migrated = H.loadGame(legacy);
  assert.deepEqual(migrated, s);
  assert.equal(H.researchPoints(migrated), 16);
  assert.ok(H.research(migrated, 'drills'));
  const restored = H.loadGame(H.copy(migrated));
  assert.deepEqual(restored, migrated);
  assert.equal(H.researchPoints(restored), 10);
  for (const research of [
    'drills',
    ['__proto__'],
    ['furnaces'],
    ['drills', 'drills'],
    ['drills', 'solar', 'hulls'],
    ['shuttle'],
  ]) {
    const damaged = { ...s, research };
    assert.equal(H.validSave(damaged), false);
    assert.deepEqual(H.loadGame(damaged), s);
  }
  assert.equal(H.validSave({ ...s, crafted: -1 }), false);
});
test('drill and forge upgrades affect older production lines on another world', () => {
  const s = start();
  startBase(s);
  H.land(s, 1);
  s.crafted = 200;
  assert.ok(H.research(s, 'drills'));
  assert.ok(H.research(s, 'furnaces'));
  const alloy = s.stock.alloy;
  run(s, 4);
  assert.equal(s.mined, 12);
  run(s, 18);
  assert.ok(s.stock.alloy > alloy);
  assert.equal(H.flow(s, s.bases[0], { kind: 'press' }).output.alloy, 4);
});
test('solar cells scale with equipment and catalysts use two minerals per fuel batch', () => {
  const s = start();
  startBase(s);
  H.land(s, 1);
  s.crafted = 200;
  assert.ok(H.research(s, 'solar'));
  assert.ok(H.research(s, 'catalysts'));
  H.land(s, 0);
  assert.ok(H.upgrade(s, at(s, -3, 0)));
  assert.equal(H.power(s).supply, 38);
  assert.equal(H.flow(s, H.current(s), at(s, 1, -2)).input.ice, 2);
  run(s, 30);
  assert.ok(s.stock.rime > 0);
});
test('the old automatic buildings convert into working belts without losing flight progress', () => {
  const s = start();
  startBase(s);
  s.version = 1;
  delete s.stock.ingot;
  const b = H.current(s);
  delete b.belts;
  b.buildings = b.buildings
    .filter((m) => m.kind !== 'press')
    .map(({ x, z, kind, source }) => ({
      x,
      z,
      kind,
      source,
      level: 1,
      cycles: 5,
      active: true,
      progress: 0,
    }));
  s.crafted = 500;
  s.hops = 1;
  assert.ok(H.research(s, 'drills'));
  const restored = H.loadGame(H.copy(s));
  assert.equal(restored.version, 2);
  assert.equal(restored.stock.alloy, s.stock.alloy);
  assert.equal(restored.hops, 1);
  assert.deepEqual(restored.research, ['drills']);
  assert.ok(H.validSave(restored));
  run(restored, 70);
  assert.ok(restored.stock.alloy > s.stock.alloy);
  assert.ok(restored.stock.rime > 20);
});
test('rocket research changes lift, heat and range while preserving the fuel load', () => {
  const s = start();
  H.land(s, 1);
  H.land(s, 2);
  s.crafted = 3000;
  s.blueprint = H.suggested(s);
  const before = H.performanceOf(s);
  assert.ok(H.research(s, 'hulls'));
  const light = H.performanceOf(s);
  assert.ok(Math.abs(light.dry - 9.6 * 0.85) < 1e-8);
  assert.ok(light.twr > before.twr && light.dv > before.dv);
  assert.ok(H.research(s, 'pumps'));
  const boosted = H.performanceOf(s);
  assert.ok(Math.abs(boosted.twr - light.twr * 1.15) < 0.02);
  assert.ok(H.research(s, 'engines'));
  assert.ok(Math.abs(H.performanceOf(s).dv - light.dv * 1.12) <= 1);
  for (const id of ['solar', 'catalysts', 'cooling']) assert.ok(H.research(s, id));
  const after = H.performanceOf(s);
  assert.equal(after.heat, before.heat - 12);
  assert.deepEqual(after.load, before.load);
  H.assemble(s);
  s.stock = { ...s.stock, ...after.load };
  const flight = H.launch(s);
  assert.deepEqual(flight.perf, after);
});
test('recovery returns half the launched frame only on arrival, including at Haven', () => {
  const s = start();
  s.crafted = 3200;
  H.land(s, 1);
  H.land(s, 2);
  for (const id of ['drills', 'furnaces', 'salvage']) assert.ok(H.research(s, id));
  for (const cost of [36, 50, 64]) {
    s.blueprint = H.suggested(s);
    s.stock.alloy = 100;
    Object.assign(s.stock, H.performanceOf(s).load);
    assert.ok(H.assemble(s));
    const f = H.launch(s);
    assert.equal(s.stock.alloy, 100 - cost);
    H.finish(s, f, 2);
    assert.equal(s.stock.alloy, 100 - cost / 2 + 2 + (s.won ? 0 : 16));
  }
});
test('the shuttle requires all three branches and only visits known outposts for free', () => {
  const s = start();
  s.crafted = 5000;
  for (let i = 1; i <= 3; i++) H.land(s, i);
  assert.ok(H.assemble(s));
  assert.equal(H.shuttle(s, 1), false);
  for (const id of ['drills', 'furnaces', 'salvage', 'hulls', 'pumps', 'engines', 'solar', 'catalysts'])
    assert.ok(H.research(s, id));
  assert.equal(H.research(s, 'shuttle'), false);
  assert.ok(H.research(s, 'cooling'));
  assert.ok(H.research(s, 'shuttle'));
  const original = H.copy(s);
  for (const i of [-1, 1.5, 3, 4, 5]) assert.equal(H.shuttle(s, i), false);
  assert.deepEqual(s, original);
  assert.ok(H.shuttle(s, 1));
  assert.equal(s.world, 1);
  assert.equal(s.target, 3);
  assert.ok(H.validSave(s));
  assert.ok(H.shuttle(s, 3));
  assert.deepEqual(s, original);
});
