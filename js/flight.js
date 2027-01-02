/* Compact two-body flight playground. Distances and burns are game-scaled.
   Flight state is disposable. Only the campaign controller commits an arrival. */
(function (root) {
  'use strict';
  function install(H) {
    const { clamp } = H,
      PI = Math.PI;
    const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const scale = (v, s) => [v[0] * s, v[1] * s, v[2] * s];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const norm = (v) => Math.hypot(...v);
    const up = [0, 1, 0];
    const unit = (v, fallback = up) => (norm(v) > 1e-8 ? scale(v, 1 / norm(v)) : fallback.slice());
    const angle = (a, b) => Math.acos(clamp(dot(a, b), -1, 1));
    const lerp = (a, b, s) => add(scale(a, 1 - s), scale(b, s));
    const tangent = (a, n) => sub(a, scale(n, dot(a, n)));
    // Resolve the horizon and velocity marker in the local surface frame.
    // At the limb the camera's right axis can point straight through the planet.
    function horizon(f, i, yaw) {
      const c = Math.cos(yaw),
        s = Math.sin(yaw);
      const right = unit(tangent([c, 0, -s], i.normal), cross([-s, 0, -c], i.normal));
      const ahead = cross(i.normal, right);
      const roll = Math.atan2(dot(f.nose, right), dot(f.nose, i.normal));
      const pitch = Math.asin(clamp(dot(f.nose, ahead), -1, 1));
      const v = unit(f.velocity, [0, 0, 0]);
      const across = dot(v, right),
        vertical = dot(v, i.normal);
      const side = across * Math.cos(roll) - vertical * Math.sin(roll);
      const depth =
        dot(v, ahead) * Math.cos(pitch) -
        (vertical * Math.cos(roll) + across * Math.sin(roll)) * Math.sin(pitch);
      return { roll, pitch, side, depth, forward: dot(v, f.nose) >= 0 };
    }
    function turn(nose, aim, radians) {
      const arc = angle(nose, aim);
      if (arc < radians || arc < 1e-6) return aim.slice();
      // Opposite vectors have no unique rotation plane. Pick a stable perpendicular.
      const side = tangent(aim, nose);
      const dir =
        norm(side) > 1e-6 ? unit(side) : unit(tangent(Math.abs(nose[0]) < 0.85 ? [1, 0, 0] : up, nose));
      return add(scale(nose, Math.cos(radians)), scale(dir, Math.sin(radians)));
    }
    const gravity = 5.4;
    const radius = [166, 132, 173, 151, 164];
    const padRadius = 9;
    function world(id, x = 0, z = 0) {
      const station = id === H.worlds.length;
      const w = station ? H.home : H.worlds[id];
      const r = station ? 14 : radius[id],
        g = station ? 0 : gravity * w.gravity;
      return {
        id,
        name: w.name,
        color: w.color,
        station,
        radius: r,
        g,
        mu: g * r * r,
        center: [x, -r, z],
        pad: [x, 0, z],
      };
    }
    // The plateau on the north pole is tangent to the globe, so the runway and
    // the surrounding landing zone are flat. Renderer and collisions share relief.
    function relief(body, n) {
      const [x, y, z] = n,
        r = body.radius;
      const flat = y > 0 ? r * Math.hypot(x, z) : r;
      const blend = clamp((flat - 24) / 19, 0, 1);
      if (blend === 0) return r / y - r;
      if (body.station) return 0;
      const seed = body.id * 2.781;
      const ridges =
        Math.sin(13 * x + 6 * y - seed) * Math.sin(z * 21 + y * 11 + seed) +
        0.46 * Math.cos(25 * x - 8 * y + 9 * z + seed) +
        0.32 * Math.sin(43 * z + 13 * x);
      const terrain = 1.4 + Math.max(-1, ridges) * 1.5 + Math.max(0, ridges - 0.29) ** 2 * 3.3;
      const k = blend * blend * (3 - 2 * blend);
      return k * terrain + (1 - k) * (r / Math.max(y, 0.4) - r);
    }
    function surface(body, pos) {
      const diff = sub(pos, body.center),
        d = norm(diff);
      if (body.station) {
        const edge = Math.max(0, Math.hypot(diff[0], diff[2]) - padRadius - 1);
        return {
          body,
          altitude: edge ? Math.hypot(edge, pos[1]) : Math.max(pos[1], -pos[1] - 1.5),
          normal: up.slice(),
        };
      }
      const radial = unit(diff);
      const flat = radial[1] > 0 && body.radius * Math.hypot(radial[0], radial[2]) < 24;
      return {
        body,
        altitude: flat ? pos[1] : d - body.radius - relief(body, radial),
        normal: flat ? up.slice() : radial,
      };
    }
    function nearest(f, pos = f.pos) {
      const b = surface(f.dest, pos);
      if (!f.origin) return b;
      const a = surface(f.origin, pos);
      return a.altitude < b.altitude ? a : b;
    }
    function pull(body, pos) {
      const diff = sub(body.center, pos);
      return scale(diff, body.mu / Math.max(body.radius, norm(diff)) ** 3);
    }
    function gravityAt(f, pos) {
      const acceleration = pull(f.dest, pos);
      return f.origin ? add(acceleration, pull(f.origin, pos)) : acceleration;
    }
    function forces(f, pos, v, site) {
      const total = gravityAt(f, pos);
      if (site.body.station || site.altitude > 160) return total;
      const drag = Math.min(0.18, norm(v) * 0.0035) * Math.exp(-Math.max(0, site.altitude) / 34);
      return sub(total, scale(v, drag));
    }
    function loaner(from, target = from + 1) {
      const s = H.newGame();
      for (let i = 0; i <= from; i++) H.land(s, i);
      s.target = target;
      s.blueprint = H.suggested(s);
      return { from, target, bp: s.blueprint, perf: H.performanceOf(s), range: H.route(s).dv };
    }
    function create(flight, options = {}) {
      const pod = !flight;
      const approach = pod || !!options.approach;
      const from = flight?.from ?? -1,
        id = flight?.target ?? 0;
      const leg = from < 0 ? 0 : Math.abs(id - from);
      const distance = 782 + Math.max(0, from) * 66 + Math.max(0, leg - 1) * 39;
      const dest = world(id, approach ? 0 : distance, approach ? 0 : [0, 0, 26, -35, 48, 0][id]);
      const origin = approach ? null : world(from);
      const p = flight?.perf;
      const range = flight?.range || H.worlds[from]?.dv;
      const ratio = p ? clamp(p.dv / range, 1, 2.3) : 1;
      const dv = pod ? 174 : 320 * ratio * (1 + 0.025 * Math.max(0, from));
      const capacity = p?.volume || 22;
      const massFraction = p ? clamp(p.dry / p.wet, 0.27, 0.73) : 0.68;
      const start = pod ? 1 : approach ? 0.46 : 1;
      const thrust = pod ? 14.7 : clamp(p.twr, 1.1, 3.25) * H.worlds[from].gravity * gravity;
      const fuel = capacity * start;
      const tolerance = p?.bonus.stability || 0;
      const booster = !!flight?.bp.pairs && !approach;
      return {
        origin,
        dest,
        pod,
        approach,
        from,
        status: 'ready',
        elapsed: 0,
        contact: null,
        pos: approach ? [pod ? -16 : -24, pod ? 90 : 112, pod ? 0 : 4] : [0, 0, 0],
        velocity: approach ? [pod ? 1.15 : 1.8, -6, pod ? 0 : -0.25] : [0, 0, 0],
        nose: up.slice(),
        throttle: 0,
        capacity,
        fuel,
        dv,
        thrust,
        massFraction,
        gear: approach,
        autoGear: true,
        booster,
        staged: false,
        stageThreshold: booster ? 0.77 : 0,
        mode: 'level',
        limits: { down: pod ? 7 : 6, drift: 4.5 + tolerance * 14, angle: 18 + tolerance * 40 },
        lifted: approach,
        braking: false,
        assisting: false,
      };
    }
    function practice(worldId, kind = 'landing') {
      if (kind === 'flight') return create(loaner(worldId));
      if (worldId === 0) return create(null);
      return create(loaner(worldId - 1), { approach: true });
    }
    function mass(f) {
      return f.massFraction + ((1 - f.massFraction) * f.fuel) / f.capacity;
    }
    function available(f) {
      // The last fuel is in the core. A lighter vehicle has more control authority.
      const stage = f.staged ? 0.88 : 1;
      return (f.thrust * stage) / mass(f);
    }
    function deltaV(f) {
      return (f.dv * Math.log(mass(f) / f.massFraction)) / Math.log(1 / f.massFraction);
    }
    function stage(f) {
      if (!f.booster || f.status !== 'flying' || !f.lifted) return false;
      f.booster = false;
      f.staged = true;
      return true;
    }
    function instruments(f) {
      const site = nearest(f),
        n = site.normal;
      const distance = norm(sub(f.pos, f.dest.pad));
      const vertical = dot(f.velocity, n);
      const drift = norm(tangent(f.velocity, n));
      const tilt = (angle(f.nose, n) * 180) / PI;
      const accel = available(f);
      const down = Math.max(0, -vertical);
      const brake = (down * down) / (2 * Math.max(0.25, accel - site.body.g));
      const toPad = sub(f.dest.pad, f.pos);
      const radial = norm(sub(site.body.center, f.pos));
      // Surface speed is relative to the current planet. Use the destination's
      // horizontal plane for course corrections, including at the gravity change.
      const course = unit([toPad[0], 0, toPad[2]], [0, 0, 0]);
      const lateral = [f.velocity[0], 0, f.velocity[2]];
      const closing = dot(course, lateral);
      const cross = norm(sub(lateral, scale(course, closing)));
      return {
        ...site,
        vertical,
        drift,
        tilt,
        distance,
        brake,
        toPad,
        speed: norm(f.velocity),
        accel,
        closing,
        cross,
        gravity: norm(gravityAt(f, f.pos)) / gravity,
        range: deltaV(f),
        orbit: Math.sqrt(site.body.mu / radial),
        miss: Math.hypot(toPad[0], toPad[2]),
        fuel: f.fuel / f.capacity,
      };
    }
    // A flight director points to the next maneuver. Holding Assist drives the
    // very same controls, with no position, velocity or fuel overrides.
    function command(f, site = nearest(f), brake = false) {
      const to = sub(f.dest.pad, f.pos);
      const range = Math.hypot(to[0], to[2]);
      const rise = site.body === f.origin;
      const height = f.pos[1] - f.dest.pad[1];
      // Finish a low-speed approach to the weightless docking deck in a level coast.
      if (
        !brake &&
        f.dest.station &&
        height > 0 &&
        height < 3 &&
        range < 1.4 &&
        f.velocity[1] < -0.5 &&
        norm(f.velocity) < 4
      )
        return { aim: up.slice(), power: 0, desired: f.velocity.slice() };
      const lateral = unit([to[0], 0, to[2]], [0, 0, 0]);
      const ceiling = clamp(range * 0.55, 0, 124);
      const speed =
        Math.min(48, range * 0.48, Math.sqrt(5.4 * range)) * (rise ? clamp((height - 26) / 75, 0, 1) : 1);
      const desired = scale(lateral, speed);
      const sink = Math.min(19, 1.85 + 0.145 * Math.max(0, height));
      desired[1] = clamp((ceiling - height) * 0.72 - (range < 5 ? 2.1 : 0), -sink, 25);
      // Follow the near side of a globe if a manual detour missed the plateau.
      if (!site.body.station && site.normal[1] < 0.78 && site.altitude < 65) {
        const side = tangent(to, site.normal);
        const uphill = unit(side, [1, 0, 0]);
        const recovery = add(
          scale(uphill, 24),
          scale(site.normal, clamp((54 - site.altitude) * 0.65, 1, 26))
        );
        for (let i = 0; i < 3; i++) desired[i] = recovery[i];
      }
      const velocity = brake ? [0, 0, 0] : desired;
      const gravity = forces(f, f.pos, f.velocity, site);
      const a = sub(scale(sub(velocity, f.velocity), brake ? 1.65 : 1.15), gravity);
      const strength = norm(a),
        accel = available(f);
      const aim = strength < 0.1 ? site.normal : unit(a);
      return { aim, power: clamp(strength / accel, 0, 1), desired };
    }
    function control(f, input, site, dt) {
      const { right = 0, forward = 0, yaw = 0, assist = false, brake = false } = input;
      const x = right * Math.cos(yaw) - forward * Math.sin(yaw);
      const z = -right * Math.sin(yaw) - forward * Math.cos(yaw);
      const steer = Math.min(1, Math.hypot(x, z));
      const dir = unit([x, 0, z], [0, 0, 0]);
      let throttle = input.throttle || 0,
        aim;
      const vertical = unit(lerp(site.normal, up, clamp((site.altitude - 18) / 90, 0, 1)));
      f.braking = !!brake;
      f.assisting = !!assist && !brake;
      if (brake || assist) {
        const guidance = command(f, site, brake);
        aim = guidance.aim;
        throttle = guidance.power * Math.max(0, dot(aim, f.nose));
      } else if (f.mode === 'free') {
        // Pitch and yaw around camera-relative axes. Released sticks hold attitude.
        const a = steer * dt * 1.54;
        const horizontal = dot(f.nose, dir);
        const y = f.nose[1];
        aim = add(f.nose, scale(dir, y * Math.sin(a) + horizontal * (Math.cos(a) - 1)));
        aim[1] = y * Math.cos(a) - horizontal * Math.sin(a);
      } else if (steer) {
        const maxTilt = (clamp(24 + site.altitude * 1.06, 24, 88) * PI) / 180;
        const side = unit(tangent(dir, vertical), dir);
        aim = unit(add(scale(vertical, Math.cos(steer * maxTilt)), scale(side, Math.sin(steer * maxTilt))));
      } else if ((f.mode === 'retro' || f.mode === 'pro') && norm(f.velocity) > 0.6) {
        aim = scale(unit(f.velocity), f.mode === 'retro' ? -1 : 1);
      } else aim = vertical;
      if (!f.lifted) aim = up;
      f.nose = unit(turn(f.nose, aim, dt * (assist || brake ? 3.65 : 2.27)));
      f.throttle = f.fuel > 0 ? clamp(throttle, 0, 1) : 0;
    }
    function touch(f, site) {
      const i = instruments(f);
      const onPad = i.miss <= padRadius && site.body === f.dest && f.pos[1] > -1;
      const down = Math.max(0, -i.vertical);
      const reason =
        down > f.limits.down
          ? 'speed'
          : i.drift > f.limits.drift
            ? 'drift'
            : i.tilt > f.limits.angle
              ? 'tilt'
              : !f.gear
                ? 'gear'
                : site.body === f.origin
                  ? 'return'
                  : f.dest.station && !onPad
                    ? 'miss'
                    : '';
      const bonus = onPad ? Math.round(13 + 7 * (1 - Math.min(1, i.miss / padRadius))) : 4;
      f.contact = {
        down,
        drift: i.drift,
        angle: i.tilt,
        miss: i.miss,
        onPad,
        reason,
        bonus: reason ? 0 : bonus,
      };
      f.status = !reason ? 'landed' : reason === 'return' ? 'returned' : 'crashed';
      f.pos = sub(f.pos, scale(site.normal, site.altitude));
      f.velocity = [0, 0, 0];
      f.throttle = 0;
      if (f.status !== 'crashed') f.nose = site.normal.slice();
    }
    function escaped(f) {
      return norm(f.pos) > Math.max(1800, norm(f.dest.pad) + 1250) || f.pos[1] < -1300;
    }
    function integrate(f, dt, input) {
      const site = nearest(f);
      control(f, input, site, dt);
      const a = forces(f, f.pos, f.velocity, site);
      // Convert Δv to a fuel fraction via the same wet/dry mass ratio as the lab.
      const exhaust = f.dv / Math.log(1 / f.massFraction);
      const burn = Math.min(f.throttle * available(f) * dt, Math.max(0, deltaV(f)));
      if (burn > 0) {
        const spent = (mass(f) * (1 - Math.exp(-burn / exhaust))) / (1 - f.massFraction);
        f.fuel = Math.max(0, f.fuel - spent * f.capacity);
        if (f.fuel < 1e-7) f.fuel = 0;
      }
      if (f.booster && f.fuel <= f.capacity * f.stageThreshold) stage(f);
      const dv = add(scale(a, dt), scale(f.nose, burn));
      if (!f.lifted && dv[1] <= 0) {
        // The launch clamp carries the vehicle until thrust beats gravity.
        if (!f.fuel) {
          f.status = 'stranded';
          f.throttle = 0;
        }
        return;
      }
      f.lifted = true;
      f.pos = add(f.pos, scale(add(f.velocity, scale(dv, 0.5)), dt));
      f.velocity = add(f.velocity, dv);
      const end = nearest(f);
      if (f.autoGear) f.gear = end.altitude < 40 && (end.body === f.dest || dot(f.velocity, end.normal) < 0);
      if (end.altitude <= 0) touch(f, end);
      else if (escaped(f)) {
        f.status = 'stranded';
        f.throttle = 0;
      }
    }
    function step(f, dt, input = {}) {
      if (dt <= 0 || !Number.isFinite(dt)) return;
      if (f.status === 'ready' && (input.throttle > 0 || input.assist || input.brake || input.release))
        f.status = 'flying';
      if (f.status !== 'flying') return;
      const count = Math.ceil(dt * 120 - 1e-9);
      for (let i = 0; i < count && f.status === 'flying'; i++) {
        f.elapsed += dt / count;
        integrate(f, dt / count, input);
      }
    }
    // Spent stages and the map follow the same forces as a ship with its engine off.
    function coast(f, pos, velocity, dt) {
      const a = forces(f, pos, velocity, nearest(f, pos));
      return {
        pos: add(pos, scale(add(velocity, scale(a, dt * 0.5)), dt)),
        velocity: add(velocity, scale(a, dt)),
      };
    }
    function trace(f, seconds = 40) {
      let p = f.pos.slice(),
        v = f.velocity.slice();
      const out = [p];
      const h = 0.1;
      for (let j = 1; j <= seconds / h; j++) {
        const next = coast(f, p, v, h);
        p = next.pos;
        v = next.velocity;
        const end = nearest(f, p).altitude <= 0 || escaped({ ...f, pos: p });
        if (end || j % 4 === 0) out.push(p);
        if (end) break;
      }
      return out;
    }
    return {
      create,
      loaner,
      practice,
      step,
      stage,
      instruments,
      horizon,
      coast,
      trace,
      command,
      relief,
      world,
      padRadius,
      nearest,
    };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = install;
  else root.Flight = install;
})(globalThis);
