/* Planet Hoppers | Deterministic factory and vehicle simulation. */
(function (root) {
  'use strict';
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const fuels = [
    {
      id: 'rime',
      name: 'Rime',
      color: '#61dffc',
      speed: 2600,
      force: 0.66,
      heat: 22,
      trait: 'Cools the chamber and sustains long burns.',
    },
    {
      id: 'flare',
      name: 'Flare',
      color: '#ff9550',
      speed: 1700,
      force: 1.75,
      heat: 142,
      trait: 'A hot kick for liftoff. Temper it with Rime.',
    },
    {
      id: 'magma',
      name: 'Magma',
      color: '#ff6057',
      speed: 3700,
      force: 1.65,
      heat: 130,
      trait: 'High thrust and range. Needs a cooler partner.',
    },
    {
      id: 'polar',
      name: 'Polar',
      color: '#80f5c2',
      speed: 5550,
      force: 0.74,
      heat: 48,
      trait: 'An icy, efficient burn with low initial thrust.',
    },
    {
      id: 'pulse',
      name: 'Pulse',
      color: '#cc91ff',
      speed: 7700,
      force: 1.83,
      heat: 158,
      trait: 'Fierce plasma bursts. Polar stabilizes the heat.',
    },
    {
      id: 'sol',
      name: 'Sol',
      color: '#ffda66',
      speed: 9400,
      force: 1.5,
      heat: 76,
      trait: 'A steady, powerful burn for the trip home.',
    },
    {
      id: 'wisp',
      name: 'Wisp',
      color: '#aeed65',
      speed: 2510,
      force: 0.99,
      heat: 52,
      trait: 'Light propellant. At full flow it weighs 40% less, trading range for easier liftoff.',
    },
    {
      id: 'kick',
      name: 'Kick',
      color: '#ffbb36',
      speed: 2910,
      force: 1.25,
      heat: 105,
      trait: 'Drives the side boosters harder. At full flow each pair adds 50% more thrust.',
    },
    {
      id: 'drift',
      name: 'Drift',
      color: '#839aff',
      speed: 4590,
      force: 0.94,
      heat: 54,
      trait: 'Steadies orbital thrust. Widens the green boost band by up to 20 percentage points.',
    },
    {
      id: 'arc',
      name: 'Arc',
      color: '#ff7cce',
      speed: 6430,
      force: 1.28,
      heat: 106,
      trait: 'Reacts with up to four other fuels. Each partner adds 15% exhaust speed times the Arc share.',
    },
    {
      id: 'helio',
      name: 'Helio',
      color: '#fff4b6',
      speed: 8650,
      force: 1.25,
      heat: 91,
      trait: 'Scales with the rocket. At full flow each tank after the first adds 6% exhaust speed.',
    },
  ];
  const engine = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.Engine;
  // Preserve the six launch-era indices in old tanks and stock. Alternatives are appended.
  const originalCount = 6;
  const cooling = [34, 9, 10, 40, 7, 18, 26, 10, 29, 13, 15];
  fuels.forEach((f, i) => {
    f.index = i;
    f.alt = i >= originalCount;
    f.world = f.alt ? i - originalCount : Math.max(0, i - 1);
    f.cooling = cooling[i];
  });
  const availableFuels = (s) => fuels.filter((f) => f.world <= s.reached);
  const localFuels = (world) => fuels.filter((f) => f.world === world);
  // Distances are delta-v budgets for the next leg, including orbital insertion.
  const worlds = [
    {
      name: 'Verdant',
      biome: 'Meadow basin',
      ore: 'ice',
      mineral: 'Ice',
      gravity: 1,
      dv: 1600,
      color: '#78e3b2',
      angle: 0.7,
      r: 0.84,
      note: 'Ice splits into cool Rime and hot Flare.',
    },
    {
      name: 'Cinder',
      biome: 'Basalt ridges',
      ore: 'basalt',
      mineral: 'Firestone',
      gravity: 1.09,
      dv: 3180,
      color: '#ff9060',
      angle: 2.8,
      r: 0.65,
      note: 'Firestone produces high-thrust Magma.',
    },
    {
      name: 'Borealis',
      biome: 'Glacial shelf',
      ore: 'frost',
      mineral: 'Frostglass',
      gravity: 0.94,
      dv: 4700,
      color: '#8deaff',
      angle: 4.2,
      r: 0.78,
      note: 'Frostglass produces efficient Polar fuel.',
    },
    {
      name: 'Umbra',
      biome: 'Amethyst valley',
      ore: 'shard',
      mineral: 'Void shard',
      gravity: 1.13,
      dv: 7800,
      color: '#ce9bff',
      angle: 5.6,
      r: 0.6,
      note: 'Void shards produce volatile Pulse fuel.',
    },
    {
      name: 'Solara',
      biome: 'Golden plateau',
      ore: 'sun',
      mineral: 'Sunstone',
      gravity: 1.07,
      dv: 11700,
      color: '#ffcf5d',
      angle: 1.7,
      r: 0.78,
      note: 'Sunstone yields the energy to reach Haven.',
    },
  ];
  const home = { name: 'Haven Station', color: '#fff', biome: 'Home orbit' };
  const items = {
    ore: { name: 'Iron', color: '#e69f77' },
    ingot: { name: 'Ingot', color: '#ffcd80' },
    alloy: { name: 'Alloy', color: '#c4dcf6' },
  };
  worlds.forEach((w, i) => (items[w.ore] = { name: w.mineral, color: i === 0 ? '#75dbff' : w.color }));
  fuels.forEach((f) => (items[f.id] = f));
  const machines = {
    miner: {
      name: 'Drill rig',
      key: '1',
      cost: 3,
      power: 2,
      time: 2,
      inputs: 0,
      outputs: 1,
      tip: 'Extract iron or a local mineral from a deposit.',
    },
    foundry: {
      name: 'Smelter',
      key: '2',
      cost: 3,
      power: 2,
      time: 2,
      inputs: 1,
      outputs: 1,
      tip: 'Melt iron into ingots for your press.',
    },
    press: {
      name: 'Press',
      key: '3',
      cost: 4,
      power: 2,
      time: 2,
      inputs: 1,
      outputs: 1,
      tip: 'Stamp ingots into alloy for rockets and machines.',
    },
    refinery: {
      name: 'Fuel plant',
      key: '4',
      cost: 5,
      power: 4,
      time: 4,
      inputs: 1,
      outputs: 1,
      tip: 'Process local minerals into fuel canisters.',
    },
    solar: {
      name: 'Solar array',
      key: '5',
      cost: 4,
      power: -9,
      time: 0,
      inputs: 0,
      outputs: 0,
      tip: 'Generate power and extend your grid.',
    },
    splitter: {
      name: 'Splitter',
      key: '6',
      cost: 1,
      power: 0,
      time: 0,
      inputs: 1,
      outputs: 3,
      tip: 'Send one belt to as many as three destinations.',
    },
    merger: {
      name: 'Merger',
      key: '7',
      cost: 1,
      power: 0,
      time: 0,
      inputs: 3,
      outputs: 1,
      tip: 'Combine up to three belts into one.',
    },
    depot: {
      name: 'Depot',
      key: '8',
      cost: 2,
      power: 0,
      time: 0,
      inputs: 4,
      outputs: 0,
      tip: 'Store products or dispatch stored materials to a processor.',
    },
    relay: {
      name: 'Power pole',
      key: '9',
      cost: 1,
      power: 0,
      time: 0,
      inputs: 0,
      outputs: 0,
      tip: 'Extend the grid by five squares.',
    },
    wind: {
      name: 'Wind turbine',
      key: '0',
      cost: 3,
      power: -6,
      time: 0,
      inputs: 0,
      outputs: 0,
      tip: '2 MW plus 1 MW for each open side.',
    },
    geo: {
      name: 'Geothermal',
      key: 'J',
      cost: 6,
      power: -13,
      time: 0,
      inputs: 0,
      outputs: 0,
      tip: '13 MW on the outer edge of the grid.',
    },
    burner: {
      name: 'Fuel generator',
      key: 'N',
      cost: 5,
      power: -20,
      time: 0,
      inputs: 1,
      outputs: 0,
      tip: 'Belt in any fuel. One canister gives 20 MW for 10 seconds.',
    },
  };
  const recipes = [
    { tanks: 1, pairs: 0, mix: [60, 40, 0, 0, 0, 0] },
    { tanks: 2, pairs: 1, mix: [50, 10, 40, 0, 0, 0] },
    { tanks: 3, pairs: 1, mix: [15, 15, 25, 45, 0, 0] },
    { tanks: 4, pairs: 2, mix: [0, 0, 0, 60, 40, 0] },
    { tanks: 5, pairs: 3, mix: [0, 0, 0, 10, 10, 80] },
  ].map((bp) => ({ ...bp, mix: fuels.map((f) => bp.mix[f.index] || 0) }));
  const pad = { x: 1, z: 0, kind: 'pad' },
    pod = { x: -2, z: 0, kind: 'pod' };
  const maxStock = 999;
  const rewards = { landing: 6, home: 10, batch: 50 };
  // Each row becomes available on a new world. The three branches meet at the shuttle.
  const technologies = {
    drills: {
      name: 'Deep drills',
      cost: 6,
      world: 0,
      requires: [],
      effect: 'Drill rigs extract 3 units per cycle, up from 2.',
    },
    solar: {
      name: 'Solar cells',
      cost: 6,
      world: 0,
      requires: [],
      effect: 'Each solar array generates 15 MW at Mk 1, up from 9 MW. Upgrades double that output.',
    },
    hulls: {
      name: 'Light hulls',
      cost: 6,
      world: 0,
      requires: [],
      effect: 'Cut dry mass by 15% for better lift and range with the same fuel load.',
    },
    furnaces: {
      name: 'Hot forging',
      cost: 10,
      world: 1,
      requires: ['drills'],
      effect: 'Press 2 ingots into 4 alloy per cycle, up from 3 alloy.',
    },
    catalysts: {
      name: 'Catalysts',
      cost: 10,
      world: 1,
      requires: ['solar'],
      effect: 'Fuel plants use 2 minerals per batch, down from 3. Fuel output stays the same.',
    },
    pumps: {
      name: 'Turbopumps',
      cost: 10,
      world: 1,
      requires: ['hulls'],
      effect: 'Boost engine and booster thrust by 15% to lift heavier rockets.',
    },
    salvage: {
      name: 'Recovery',
      cost: 14,
      world: 2,
      requires: ['furnaces'],
      effect: 'Recover half the alloy in your rocket frame after every successful flight.',
    },
    cooling: {
      name: 'Cryogenics',
      cost: 14,
      world: 2,
      requires: ['catalysts'],
      effect: 'Reduce chamber heat by 12 percentage points to fly hotter fuel blends.',
    },
    engines: {
      name: 'Ion engines',
      cost: 14,
      world: 2,
      requires: ['pumps'],
      effect: 'Extend rocket range by 12% without extra tanks or fuel.',
    },
    shuttle: {
      name: 'Shuttle network',
      cost: 18,
      world: 3,
      requires: ['salvage', 'cooling', 'engines'],
      effect: 'Use the star map to travel freely between your outposts. Your rockets stay on their pads.',
    },
  };
  const researched = (s, id) => s.research.includes(id);
  // Derive the balance from lifetime totals, so old saves get full credit and
  // neither reloading a checkpoint nor revisiting a world can repeat a reward.
  function researchPoints(s) {
    const earned =
      s.bases.length * rewards.landing + Math.floor(s.crafted / rewards.batch) + (s.won ? rewards.home : 0);
    return earned - s.research.reduce((spent, id) => spent + technologies[id].cost, 0);
  }
  function eligible(s, id) {
    const tech = technologies[id];
    return s.reached >= tech.world && tech.requires.every((parent) => researched(s, parent));
  }
  function techState(s, id, points = researchPoints(s)) {
    if (researched(s, id)) return 'owned';
    if (!eligible(s, id)) return 'locked';
    return points < technologies[id].cost ? 'short' : 'ready';
  }
  function research(s, id) {
    if (typeof id !== 'string' || !Object.hasOwn(technologies, id) || techState(s, id) !== 'ready')
      return false;
    s.research.push(id);
    return true;
  }
  const copy = (x) => JSON.parse(JSON.stringify(x));
  const grade = (m) => 2 ** (m.level - 1);
  const width = 6,
    depth = 4;
  const inside = (x, z) =>
    Number.isInteger(x) && Number.isInteger(z) && Math.abs(x) <= width && Math.abs(z) <= depth;
  const same = (a, x, z) => a.x === x && a.z === z;
  const adjacent = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.z - b.z) === 1;
  const distinctStock = () => Object.fromEntries(Object.keys(items).map((id) => [id, 0]));
  function newGame() {
    return {
      version: 2,
      world: -1,
      target: 1,
      reached: -1,
      cargo: 'alloy',
      bases: [],
      stock: distinctStock(),
      blueprint: copy(recipes[0]),
      elapsed: 0,
      hops: 0,
      won: false,
      best: 0,
      mined: 0,
      crafted: 0,
      research: [],
    };
  }
  function baseFor(i) {
    const spots = [
      [
        [-2, 2],
        [2, -2],
        [-4, -1],
        [4, 1],
      ],
      [
        [-3, -1],
        [2, 2],
        [4, -2],
        [-3, 2],
      ],
      [
        [2, 2],
        [-2, -2],
        [-4, 1],
        [4, -1],
      ],
      [
        [1, -2],
        [-2, 2],
        [4, 1],
        [-4, -1],
      ],
      [
        [-3, 1],
        [2, -2],
        [4, 2],
        [-3, -2],
      ],
    ][i];
    return {
      id: i,
      buildings: [],
      belts: [],
      frame: null,
      age: 0,
      // Step clear of the pod's solar panel when facing the Frostglass deposit.
      pilot: { x: i === 2 ? -0.78 : -1.08, z: 0.86 },
      nodes: spots.map(([x, z], n) => ({ kind: 'node', x, z, item: n % 2 === 0 ? 'ore' : worlds[i].ore })),
    };
  }
  function current(s) {
    return s.bases[s.world];
  }
  function getAt(b, x, z) {
    return (
      b.buildings.find((m) => same(m, x, z)) || [pad, pod, ...b.nodes].find((m) => same(m, x, z)) || null
    );
  }
  // Walk along the gaps between machines, cutting straight across empty lots when possible.
  function free(b, x, z) {
    if (Math.abs(x) > width + 0.391 || Math.abs(z) > depth + 0.391) return false;
    const item = getAt(b, Math.round(x), Math.round(z));
    return !item || Math.abs(x - item.x) > 0.389 || Math.abs(z - item.z) > 0.389;
  }
  function clearPath(b, a, c) {
    const dx = c.x - a.x,
      dz = c.z - a.z;
    const steps = 1 + Math.ceil(Math.hypot(dx, dz) * 26);
    for (let i = 0; i <= steps; i++)
      if (!free(b, a.x + (dx * i) / steps, a.z + (dz * i) / steps)) return false;
    return true;
  }
  function pathTo(b, start, end) {
    if (!free(b, end.x, end.z)) return [];
    if (clearPath(b, start, end)) return [end];
    // Each grid intersection has horizontal and vertical walkways to its neighbors.
    const points = [start, end];
    for (let z = -depth - 0.5; z <= depth + 0.5; z++)
      for (let x = -width - 0.5; x <= width + 0.5; x++) {
        const node = { x: clamp(x, -width - 0.39, width + 0.39), z: clamp(z, -depth - 0.39, depth + 0.39) };
        if (free(b, node.x, node.z)) points.push(node);
      }
    const cost = points.map(() => Infinity),
      via = [],
      open = new Set([0]);
    const dist = (i, j) => Math.hypot(points[i].x - points[j].x, points[i].z - points[j].z);
    cost[0] = 0;
    while (open.size) {
      let k = -1,
        score = Infinity;
      for (const i of open)
        if (cost[i] + dist(i, 1) < score) {
          score = cost[i] + dist(i, 1);
          k = i;
        }
      if (k === 1) {
        const path = [end];
        for (let j = via[1]; j > 0; j = via[j]) path.unshift(points[j]);
        return path;
      }
      open.delete(k);
      for (let j = 1; j < points.length; j++) {
        const d = dist(k, j);
        if (k > 1 && j > 1 && d > 1.42) continue;
        if (cost[k] + d >= cost[j] || !clearPath(b, points[k], points[j])) continue;
        cost[j] = cost[k] + d;
        via[j] = k;
        open.add(j);
      }
    }
    return [];
  }
  function add(s, k, n) {
    s.stock[k] = clamp(s.stock[k] + n, 0, maxStock);
  }
  function land(s, index, bonus = 0) {
    if (index < 0 || index >= worlds.length || index > s.reached + 1) return false;
    if (!s.bases[index]) {
      s.bases.push(baseFor(index));
      const cell = index === 0 && s.cargo === 'cell';
      s.bases[index].cell = cell;
      add(s, 'alloy', index === 0 ? (cell ? 20 : 24) : 16);
      s.reached = index;
    }
    add(s, 'alloy', bonus);
    s.world = index;
    s.target = index === s.reached ? index + 1 : s.reached;
    return true;
  }
  function shuttle(s, target) {
    if (!researched(s, 'shuttle') || !Number.isInteger(target) || target === s.world || !s.bases[target])
      return false;
    return land(s, target);
  }
  function route(s, target = s.target) {
    if (target < 0 || target === s.world || target > s.reached + 1 || target > worlds.length) return null;
    const outbound = target > s.reached;
    const from = worlds[s.world];
    if (!from || (outbound && s.world !== s.reached)) return null;
    return {
      dest: worlds[target] || home,
      target,
      outbound,
      dv: outbound ? from.dv : Math.round(880 + Math.abs(target - s.world) * 155),
    };
  }
  function suggested(s) {
    const r = route(s);
    return copy(recipes[r && r.outbound ? s.world : 0]);
  }
  function frameCost(bp) {
    return 10 + bp.tanks * 6 + bp.pairs * 8 + engine.cost(bp);
  }
  function sameFrame(a, b) {
    return !!a && a.tanks === b.tanks && a.pairs === b.pairs && engine.same(a, b);
  }
  function price(s) {
    const frame = current(s).frame;
    return frameCost(s.blueprint) - (frame ? frameCost(frame) : 0);
  }
  function assemble(s) {
    const cost = price(s);
    if (cost > s.stock.alloy) return false;
    const { tanks, pairs } = s.blueprint;
    add(s, 'alloy', -cost);
    current(s).frame = { tanks, pairs };
    if (engine.cost(s.blueprint)) current(s).frame.engine = engine.hardware(s.blueprint);
    return true;
  }
  function scrapFrame(s) {
    const b = current(s);
    if (!b.frame) return;
    add(s, 'alloy', frameCost(b.frame));
    b.frame = null;
  }
  // Set one valve in 5% increments. Preserve the other valves' proportions and total exactly 100%.
  function setValve(s, index, value, locks = []) {
    if (
      !Number.isInteger(index) ||
      !fuels[index] ||
      fuels[index].world > s.reached ||
      locks[index] ||
      !Number.isFinite(value)
    )
      return;
    const mix = s.blueprint.mix,
      others = mix.map((v, i) => i).filter((i) => i !== index && fuels[i].world <= s.reached && !locks[i]);
    if (!others.length) return;
    const sum = others.reduce((a, i) => a + mix[i], 0),
      available = sum + mix[index];
    value = clamp(Math.round(value / 5) * 5, 0, available);
    mix[index] = value;
    if (sum <= 0) {
      mix[others[0]] = available - value;
      return;
    }
    const raw = others.map((i) => ((available - value) * mix[i]) / sum / 5);
    for (let j = 0; j < others.length; j++) mix[others[j]] = Math.floor(raw[j]) * 5;
    let remaining = 100 - mix.reduce((a, n) => a + n, 0);
    while (remaining > 0) {
      const i = raw.map((v, j) => ({ j, rem: v - mix[others[j]] / 5 })).sort((a, b) => b.rem - a.rem)[0].j;
      mix[others[i]] += 5;
      remaining -= 5;
    }
  }
  function performanceOf(s, bp = s.blueprint) {
    const { tanks, pairs, mix } = bp;
    const fitted = engine.stats(bp, fuels);
    const share = (id) => (mix[items[id].index] || 0) / 100;
    const dry = (4 + 1.4 * tanks + 1.4 * pairs + fitted.mass) * (researched(s, 'hulls') ? 0.85 : 1);
    const propellant = tanks * 6 + pairs * 4;
    const kick = pairs ? 0.5 * share('kick') : 0;
    const bonus = {
      mass: 0.4 * share('wisp') * propellant,
      kick,
      boost: pairs * 17 * kick,
      stability: 0.1 * share('drift'),
      arc: 0.15 * share('arc') * clamp(mix.filter(Boolean).length - 1, 0, 4),
      helio: 0.06 * share('helio') * (tanks - 1),
    };
    const band = [0.46 - bonus.stability, 0.736 + bonus.stability];
    const wet = dry + propellant - bonus.mass;
    const blend = (field) => mix.reduce((sum, n, i) => sum + (n * fuels[i][field]) / 100, 0);
    const match = Math.min(mix[0] / 60, mix[1] / 40);
    const resonance = Math.min(mix[3] / 60, mix[4] / 40);
    const speed =
      blend('speed') * (1 + match * 0.08 + resonance * 0.05 + bonus.arc + bonus.helio) * fitted.speed;
    const dv = Math.round(speed * Math.log(wet / dry) * (researched(s, 'engines') ? 1.12 : 1));
    const thrust =
      blend('force') * (15 + pairs * 17 + bonus.boost) * fitted.thrust * (researched(s, 'pumps') ? 1.15 : 1);
    const twr = Math.floor((thrust / wet / worlds[s.world].gravity) * 100) / 100;
    const heat = Math.max(
      0,
      Math.round(blend('heat') + fitted.heat - pairs * 2 - resonance * 8) -
        (researched(s, 'cooling') ? 12 : 0)
    );
    const volume = propellant * 5,
      load = {};
    mix.forEach((v, i) => {
      if (v) load[fuels[i].id] = (volume * v) / 100;
    });
    return {
      dry,
      wet,
      dv,
      twr,
      heat,
      volume,
      load,
      match,
      resonance,
      thrust,
      speed,
      band,
      bonus,
      engine: fitted,
    };
  }
  function preflight(s) {
    const r = route(s),
      perf = performanceOf(s),
      b = current(s),
      errors = [];
    if (!r) errors.push('Choose a reachable destination.');
    if (!sameFrame(b.frame, s.blueprint)) errors.push('Assemble the selected frame.');
    if (perf.heat > 100)
      errors.push(s.reached >= 2 ? 'Chamber too hot. Add Rime or Polar.' : 'Chamber too hot. Add Rime.');
    if (perf.twr < 1.1) errors.push('Low thrust. Add boosters or hotter fuel.');
    if (r && perf.dv < r.dv) errors.push('Short on range. Add a tank or a more efficient fuel.');
    const missing = Object.keys(perf.load).filter((k) => s.stock[k] < perf.load[k]);
    if (missing.length)
      errors.push(
        'Need ' + missing.map((k) => perf.load[k] - s.stock[k] + ' ' + items[k].name).join(', ') + '.'
      );
    return { r, perf, errors, missing, ready: !errors.length };
  }
  function recovery(s) {
    return researched(s, 'salvage') ? frameCost(s.blueprint) / 2 : 0;
  }
  function launch(s) {
    const result = preflight(s);
    if (!result.ready) return null;
    for (const k in result.perf.load) s.stock[k] -= result.perf.load[k];
    current(s).frame = null;
    s.hops++;
    s.best = Math.max(s.best, result.perf.dv);
    return {
      from: s.world,
      target: s.target,
      range: result.r.dv,
      bp: copy(s.blueprint),
      perf: result.perf,
      recovery: recovery(s),
      discovery: result.r.outbound && !s.won,
    };
  }
  function finish(s, flight, bonus = 0) {
    bonus += flight.recovery;
    if (flight.target === worlds.length) {
      s.won = true;
      add(s, 'alloy', bonus);
      return;
    }
    land(s, flight.target, bonus);
  }
  function loadGame(data) {
    if (data?.version === 1) {
      try {
        data = api.importLegacy(copy(data));
      } catch (_) {
        return newGame();
      }
    }
    if (data?.version === 2 && data.blueprint && Array.isArray(data.bases)) {
      if (
        Array.isArray(data.blueprint.mix) &&
        data.blueprint.mix.length === originalCount &&
        data.stock &&
        typeof data.stock === 'object'
      ) {
        data = copy(data);
        for (const f of fuels.slice(originalCount)) {
          data.blueprint.mix.push(0);
          data.stock[f.id] = 0;
        }
      }
      // Missing engines use the original hardware. Bad part IDs reset only that engine.
      if (
        !engine.valid(data.blueprint, fuels.length) ||
        data.bases.some((b) => !engine.valid(b?.frame, fuels.length, true))
      ) {
        data = copy(data);
        if (!engine.valid(data.blueprint, fuels.length)) delete data.blueprint.engine;
        for (const b of data.bases) if (!engine.valid(b?.frame, fuels.length, true)) delete b.frame.engine;
      }
    }
    if (validSave(data)) return data;
    // Earlier expeditions have no research field. A damaged research list can
    // also be reset independently, returning the points to the player.
    const restored = { ...data, research: [] };
    return validSave(restored) ? restored : newGame();
  }
  function validSave(s) {
    try {
      if (
        !s ||
        s.version !== 2 ||
        !Number.isInteger(s.world) ||
        s.world < 0 ||
        s.world > s.reached ||
        s.reached >= worlds.length ||
        s.bases.length !== s.reached + 1 ||
        !Number.isSafeInteger(s.crafted) ||
        s.crafted < 0 ||
        typeof s.won !== 'boolean' ||
        !Array.isArray(s.research) ||
        new Set(s.research).size !== s.research.length ||
        !s.research.every(
          (id) => typeof id === 'string' && Object.hasOwn(technologies, id) && eligible(s, id)
        ) ||
        researchPoints(s) < 0 ||
        !route(s)
      )
        return false;
      if (
        !Object.keys(items).every(
          (k) =>
            Number.isFinite(s.stock[k]) &&
            Number.isInteger(s.stock[k] * (items[k].speed ? 2 : 1)) &&
            s.stock[k] >= 0 &&
            s.stock[k] <= maxStock
        )
      )
        return false;
      const bp = s.blueprint,
        validFrame = (f) =>
          Number.isInteger(f.tanks) &&
          f.tanks >= 1 &&
          f.tanks <= 5 &&
          Number.isInteger(f.pairs) &&
          f.pairs >= 0 &&
          f.pairs <= 3;
      if (
        !validFrame(bp) ||
        !engine.valid(bp, fuels.length) ||
        bp.mix.length !== fuels.length ||
        !bp.mix.every(
          (n, i) => Number.isInteger(n) && n >= 0 && n % 5 === 0 && (fuels[i].world <= s.reached || n === 0)
        ) ||
        bp.mix.reduce((a, n) => a + n, 0) !== 100
      )
        return false;
      return s.bases.every(
        (b, i) =>
          b.id === i &&
          b.nodes.length === 4 &&
          (!b.frame || (validFrame(b.frame) && engine.valid(b.frame, fuels.length, true))) &&
          Number.isFinite(b.pilot.x) &&
          Number.isFinite(b.pilot.z) &&
          api.validFactory(b)
      );
    } catch (_) {
      return false;
    }
  }
  const api = {
    clamp,
    fuels,
    engine,
    availableFuels,
    localFuels,
    worlds,
    home,
    items,
    machines,
    recipes,
    pad,
    pod,
    maxStock,
    rewards,
    technologies,
    researched,
    researchPoints,
    techState,
    research,
    copy,
    grade,
    inside,
    adjacent,
    newGame,
    loadGame,
    current,
    getAt,
    width,
    depth,
    add,
    baseFor,
    land,
    shuttle,
    route,
    suggested,
    frameCost,
    price,
    sameFrame,
    assemble,
    scrapFrame,
    setValve,
    performanceOf,
    preflight,
    recovery,
    launch,
    finish,
    validSave,
  };
  Object.assign(api, { free, pathTo, clearPath });
  const simulation =
    typeof module !== 'undefined' && module.exports ? require('./logistics.js') : root.Logistics;
  Object.assign(api, simulation(api));
  const flightModel = typeof module !== 'undefined' && module.exports ? require('./flight.js') : root.Flight;
  api.flight = flightModel(api);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Hop = api;
})(globalThis);
