'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../js/sim.js');
const F = H.flight;

const go = (f, time, input = {}) => {
  for (let t = 0; t < Math.round(60 * time); t++) F.step(f, 1 / 60, input);
  return f;
};
const trip = (world = 0, landing = false) => F.create(F.loaner(world), { approach: landing });

test('a player can arm a rocket, lift off on throttle and coast without spending propellant', () => {
  assert.ok(F, 'Player flight controls are missing');
  const f = trip();
  const liters = f.fuel;
  go(f, 5);
  assert.equal(f.status, 'ready');
  assert.equal(f.fuel, liters);
  go(f, 4, { throttle: 1 });
  assert.equal(f.status, 'flying');
  assert.ok(f.pos[1] > 10);
  assert.ok(f.velocity[1] > 0);
  assert.ok(f.fuel < liters);
  const v = f.velocity[1],
    fuel = f.fuel;
  go(f, 0.5);
  assert.equal(f.fuel, fuel);
  assert.ok(f.velocity[1] < v && f.velocity[1] > 0);
});
test('steering redirects real thrust on both axes and includes inertia after cutoff', () => {
  const fly = (right, forward) => {
    const f = go(trip(), 6, { throttle: 1 });
    go(f, 1, { right, forward, throttle: 1 });
    return go(f, 0.5);
  };
  assert.ok(fly(1, 0).velocity[0] > 2);
  assert.ok(fly(-1, 0).velocity[0] < -2);
  assert.ok(fly(0, 1).velocity[2] < -2);
  assert.ok(fly(0, -1).velocity[2] > 2);
});
test('both worlds attract a coasting ship and an orbital trajectory curves back on itself', () => {
  const f = trip();
  const body = f.origin;
  const r = body.radius + 94;
  const v = Math.sqrt(body.mu / r);
  f.status = 'flying';
  f.lifted = true;
  f.pos = [0, 94, 0];
  f.velocity = [v, 0, 0];
  const points = F.trace(f, 90);
  assert.ok(points.some((p) => p[0] > 100));
  assert.ok(points.some((p) => p[1] < -body.radius));
  assert.ok(points.some((p) => p[0] < -100));
  assert.deepEqual(f.pos, [0, 94, 0]);
  f.pos = [f.dest.center[0] - 80, 40, 0];
  f.velocity = [0, 0, 0];
  go(f, 0.4);
  assert.ok(f.velocity[0] > 0 && f.velocity[1] < 0);
});
test('a falling vehicle cannot arrive on a timer or survive a hard impact', () => {
  const f = trip(0, true);
  go(f, 30);
  assert.equal(f.status, 'ready');
  go(f, 0.2, { throttle: 0.25 });
  go(f, 30);
  assert.equal(f.status, 'crashed');
  assert.equal(f.contact.reason, 'speed');
  assert.ok(f.contact.down > f.limits.down);
  const done = H.copy(f);
  go(f, 3, { assist: true });
  assert.deepEqual(f, done);
});
test('landing checks distinguish tilt, sideways drift, missing landing gear and safe off-pad arrivals', () => {
  const impact = (drift = 0, angle = 0, gear = true, offset = 0) => {
    const f = trip(1, true);
    f.pos = [f.dest.pad[0] + offset, f.dest.pad[1] + 0.01, f.dest.pad[2]];
    f.velocity = [drift, -2, 0];
    f.nose = [Math.sin(angle), Math.cos(angle), 0];
    f.status = 'flying';
    f.autoGear = false;
    f.gear = gear;
    return go(f, 0.1);
  };
  assert.equal(impact(9).contact.reason, 'drift');
  assert.equal(impact(0, 1).contact.reason, 'tilt');
  assert.equal(impact(0, 0, false).contact.reason, 'gear');
  const precise = impact(),
    field = impact(0, 0, true, 18);
  assert.equal(precise.status, 'landed');
  assert.equal(field.status, 'landed');
  assert.ok(precise.contact.bonus > field.contact.bonus);
});
test('using a short burn can land a free-falling ship without guidance', () => {
  const f = trip(0, true);
  f.pos = [f.dest.pad[0], f.dest.pad[1] + 3.8, f.dest.pad[2]];
  f.velocity = [0, -7, 0];
  f.status = 'flying';
  f.gear = true;
  go(f, 0.5, { throttle: 1 });
  go(f, 2);
  assert.equal(f.status, 'landed');
  assert.ok(f.contact.down < 6);
});
test('empty tanks cannot fire, even with assistance or braking', () => {
  const f = trip(1, true);
  f.fuel = 0;
  go(f, 20, { assist: true, brake: true, throttle: 1 });
  assert.equal(f.status, 'crashed');
  assert.equal(f.throttle, 0);
  assert.equal(f.fuel, 0);
});
test('guidance flies the same physics from takeoff to touchdown on every route', () => {
  for (let i = 0; i < 5; i++) {
    const f = trip(i);
    let coast = false;
    for (let j = 0; j < 9000 && !f.contact; j++) {
      F.step(f, 1 / 60, { assist: true });
      if (f.pos[1] > 70 && f.pos[0] > 100) coast = true;
    }
    assert.ok(coast);
    assert.equal(f.status, 'landed', JSON.stringify([i, f.contact, f.pos, f.velocity]));
    assert.ok(f.contact.onPad);
    assert.ok(f.fuel > 0);
    assert.ok(f.fuel < f.capacity);
    assert.equal(f.dest.station, i === 4);
  }
});
test('pod landing, practice and failed approaches leave the expedition untouched', () => {
  const s = H.newGame();
  const pod = F.create(null);
  assert.equal(pod.dest.id, 0);
  assert.equal(pod.pod, true);
  go(pod, 45, { assist: true });
  assert.equal(pod.status, 'landed');
  assert.deepEqual(s, H.newGame());
  for (let i = 0; i < 5; i++) {
    const f = F.practice(i, 'landing');
    assert.equal(f.dest.id, i);
    go(f, 45, { assist: true });
    assert.equal(f.status, 'landed');
    assert.ok(f.contact.onPad);
  }
});

test('pilot flies Verdant to Cinder using only steering, engine cutoff and full thrust', () => {
  const f = trip();
  go(f, 5, { throttle: 1 });
  go(f, 5, { right: 1, throttle: 1 });
  const tanks = f.fuel;
  go(f, 14.4);
  assert.equal(f.fuel, tanks);
  assert.equal(F.nearest(f).body, f.dest);
  go(f, 0.75, { right: -1 });
  go(f, 4, { right: -1, throttle: 1 });
  go(f, 1.5);
  assert.ok(f.velocity[1] < -15);
  assert.ok(f.gear);
  go(f, 3, { throttle: 1 });
  assert.equal(f.status, 'landed');
  assert.ok(f.contact.onPad);
  assert.ok(f.contact.down < 4);
  assert.equal(f.assisting, false);
  assert.equal(f.braking, false);
});
test('braking brings a falling pod to a hover and release restores free fall', () => {
  const f = F.create(null);
  go(f, 5, { brake: true });
  const hover = F.instruments(f);
  assert.ok(hover.speed < 0.15);
  assert.ok(f.throttle > 0 && f.throttle < 1);
  assert.ok(f.fuel < f.capacity);
  const liters = f.fuel;
  go(f, 1);
  assert.equal(f.fuel, liters);
  assert.ok(F.instruments(f).vertical < -1);
});
test('booster separation is available after liftoff and can happen only once', () => {
  const f = trip(4);
  assert.ok(f.booster);
  assert.equal(F.stage(f), false);
  go(f, 2, { throttle: 1 });
  const initial = F.instruments(f).accel;
  assert.equal(F.stage(f), true);
  assert.ok(F.instruments(f).accel < initial);
  assert.equal(F.stage(f), false);
  const auto = trip(4);
  go(auto, 24, { assist: true });
  assert.ok(auto.staged && !auto.booster);
});
test('attitude hold preserves pitch and retrograde turns against motion', () => {
  const f = go(trip(), 6, { throttle: 1 });
  f.mode = 'free';
  go(f, 0.5, { right: 1 });
  const tilted = f.nose.slice();
  go(f, 1);
  tilted.forEach((c, j) => assert.ok(Math.abs(f.nose[j] - c) < 1e-6));
  f.mode = 'retro';
  go(f, 2);
  assert.ok(f.velocity.reduce((sum, v, i) => sum + f.nose[i] * v, 0) < -0.98 * Math.hypot(...f.velocity));
});
test('a pilot can travel between previously discovered worlds in either direction', () => {
  for (let from = 0; from < H.worlds.length; from++) {
    for (let to = 0; to < H.worlds.length; to++) {
      if (from === to) continue;
      const s = H.newGame();
      for (let n = 0; n < H.worlds.length; n++) H.land(s, n);
      H.land(s, from);
      s.target = to;
      s.blueprint = H.suggested(s);
      H.add(s, 'alloy', 100);
      H.assemble(s);
      for (const k of Object.keys(H.performanceOf(s).load)) H.add(s, k, 200);
      if (!H.preflight(s).ready) continue;
      const flight = H.launch(s);
      const f = F.create(flight);
      go(f, 80, { assist: true });
      assert.equal(f.status, 'landed', from + ' to ' + to);
      H.finish(s, flight, f.contact.bonus);
      assert.equal(s.world, to);
      assert.equal(s.hops, 1);
    }
  }
});
test('flight instruments separate closing speed from lateral drift and compare local gravity', () => {
  const f = trip();
  const pad = F.instruments(f);
  assert.ok(Math.abs(pad.gravity - 1) < 0.03);
  f.pos = [150, 125, 0];
  f.velocity = [32, -2, 5];
  const i = F.instruments(f);
  assert.equal(i.closing, 32);
  assert.equal(i.cross, 5);
  assert.ok(i.gravity < 0.5 && i.gravity > 0);
  f.pos = [815, 55, 0];
  f.velocity = [9, -3, -1];
  assert.equal(F.instruments(f).closing, -9);
});
test('an approach checkpoint can be re-armed without consuming fuel or changing velocity', () => {
  const f = trip();
  for (let j = 0; j < 600 && F.instruments(f).distance > 147; j++) F.step(f, 0.1, { assist: true });
  assert.ok(f.lifted);
  const retry = H.copy(f);
  retry.status = 'ready';
  retry.throttle = 0;
  const snapshot = H.copy(retry);
  go(retry, 3);
  assert.deepEqual(retry, snapshot);
  go(retry, 40, { assist: true });
  assert.equal(retry.status, 'landed');
  assert.ok(retry.contact.onPad);
});
test('detached boosters and the predicted coast follow the same gravity and drag as the ship', () => {
  const f = go(trip(4), 6, { throttle: 1 });
  const start = H.copy(f);
  const debris = F.coast(f, f.pos, f.velocity, 1 / 120);
  assert.deepEqual(start, f);
  F.step(f, 1 / 120);
  for (let j = 0; j < 3; j++) {
    assert.ok(Math.abs(f.velocity[j] - debris.velocity[j]) < 1e-7);
    assert.ok(Math.abs(f.pos[j] - debris.pos[j]) < 1e-7);
  }
  const predicted = F.trace(start, 0.4)[1];
  let motion = start;
  for (let j = 0; j < 4; j++) motion = F.coast(start, motion.pos, motion.velocity, 0.1);
  assert.deepEqual(predicted, motion.pos);
});
test('the navball uses the local horizon at the pole, limb and underside', () => {
  const ship = trip();
  const yaw = 0.35;
  for (const n of [
    [0, 1, 0],
    [1, 0, 0],
    [0, -1, 0],
    [Math.cos(yaw), 0, -Math.sin(yaw)],
  ]) {
    ship.pos = n.map((v, j) => ship.origin.center[j] + v * (ship.origin.radius + 50));
    ship.nose = n;
    ship.velocity = n.map((v) => -2 * v);
    const i = F.instruments(ship),
      ball = F.horizon(ship, i, yaw);
    assert.ok(Math.abs(ball.roll) < 1e-6 && Math.abs(ball.pitch) < 1e-6);
    assert.ok(Math.abs(ball.side) < 1e-6 && Math.abs(ball.depth) < 1e-6);
    assert.equal(ball.forward, false);
  }
});
test('a factory-built flight preserves the effect of the chosen fuel blend', () => {
  const vehicle = (id) => {
    const s = H.newGame();
    for (let t = 0; t < 5; t++) H.land(s, t);
    s.target = 1;
    s.blueprint.tanks = 2;
    s.blueprint.pairs = 1;
    s.blueprint.mix = H.fuels.map((f) => (f.id === id ? 90 : f.id === 'rime' ? 10 : 0));
    assert.ok(H.assemble(s));
    for (const [k, units] of Object.entries(H.performanceOf(s).load)) H.add(s, k, units);
    assert.ok(H.preflight(s).ready, id);
    return F.create(H.launch(s));
  };
  const drift = vehicle('drift'),
    kick = vehicle('kick'),
    wisp = vehicle('wisp');
  assert.ok(drift.limits.drift > kick.limits.drift);
  assert.ok(drift.limits.angle > kick.limits.angle);
  assert.ok(wisp.massFraction > kick.massFraction);
  assert.ok(F.instruments(kick).accel > F.instruments(drift).accel);
  go(kick, 2, { throttle: 1 });
  go(drift, 2, { throttle: 1 });
  assert.ok(F.instruments(kick).altitude > F.instruments(drift).altitude);
});
