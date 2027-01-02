/* Planet Hoppers | Local factory simulation, port routing and cargo transfer. */
(function (root) {
  'use strict';
  function install(H) {
    const {
      machines,
      worlds,
      fuels,
      items,
      pad,
      pod,
      current,
      grade,
      researched,
      inside,
      adjacent,
      getAt,
      add,
      maxStock,
    } = H;
    const buffer = 24,
      junctionCapacity = 8,
      reach = 5;
    const nextTo = (p) => [
      { x: p.x + 1, z: p.z },
      { x: p.x, z: p.z + 1 },
      { x: p.x - 1, z: p.z },
      { x: p.x, z: p.z - 1 },
    ];
    const square = (p) => p.x + ',' + p.z;
    const distance = (p, q) => Math.abs(p.x - q.x) + Math.abs(p.z - q.z);
    const position = ({ x, z }) => ({ x, z });
    const junction = (m) => m.kind === 'splitter' || m.kind === 'merger';
    const exporting = (m) => m.kind === 'depot' && m.recipe !== 'standard';
    const terminal = (m) => m === pad || m === pod || (m.kind === 'depot' && !exporting(m));
    const title = (m) =>
      m === pad
        ? 'Launchpad'
        : m === pod
          ? 'Command pod'
          : m.kind === 'belt'
            ? 'Conveyor'
            : machines[m.kind].name;
    const ports = (m) =>
      terminal(m) ? { inputs: 4, outputs: 0 } : exporting(m) ? { inputs: 0, outputs: 1 } : machines[m.kind];
    const maxInput = (m) => (junction(m) ? junctionCapacity : 12);
    const maxOutput = (m) => (m.kind === 'burner' ? 4 : junction(m) ? junctionCapacity : buffer);
    const startOf = (b, l) => getAt(b, l.path[0].x, l.path[0].z);
    const endOf = (b, l) => getAt(b, l.path.at(-1).x, l.path.at(-1).z);
    const topology = new WeakMap();
    // Only the endpoints and static geometry are cached. Buffers, timers and cargo live in the save.
    function network(b) {
      if (topology.has(b)) return topology.get(b);
      const inputs = new Map(),
        outputs = new Map(),
        tiles = new Map(),
        bridges = new Map();
      for (const m of [pod, pad, ...b.buildings]) {
        inputs.set(m, []);
        outputs.set(m, []);
      }
      for (const l of b.belts) {
        outputs.get(startOf(b, l)).push(l);
        inputs.get(endOf(b, l)).push(l);
        for (const p of l.path.slice(1, -1)) (l.raised ? bridges : tiles).set(square(p), l);
      }
      const result = { inputs, outputs, tiles, bridges };
      topology.set(b, result);
      return result;
    }
    const incoming = (b, m) => network(b).inputs.get(m) || [];
    const outgoing = (b, m) => network(b).outputs.get(m) || [];
    function beltAt(b, x, z, raised = null) {
      const key = square({ x, z }),
        { tiles, bridges } = network(b);
      if (raised === null) return tiles.get(key) || bridges.get(key);
      return (raised ? bridges : tiles).get(key);
    }
    function checkSite(b, kind, x, z) {
      if (!inside(x, z)) return 'Choose a square in the construction zone.';
      if (kind === 'geo' && Math.abs(x) !== H.width && Math.abs(z) !== H.depth)
        return 'Build geothermal on the outer edge of the grid.';
      const at = getAt(b, x, z);
      if (at && at.kind !== 'node') return 'This square is occupied.';
      if (beltAt(b, x, z, true)) return 'Choose a square without an overhead conveyor.';
      if (beltAt(b, x, z, false) && !junction({ kind })) return 'Move the conveyor first.';
      if (kind === 'miner' && !at) return 'Choose an iron or mineral deposit.';
      if (kind !== 'miner' && at) return 'Reserve deposits for drill rigs.';
      return '';
    }
    function machine(b, kind, x, z, turn = 0) {
      const source = kind === 'miner' ? getAt(b, x, z).item : null;
      const m = {
        kind,
        x,
        z,
        turn,
        level: 1,
        active: true,
        progress: 0,
        cycles: 0,
        source,
        input: 0,
        output: [],
        recipe: 'standard',
        send: 0,
        receive: 0,
      };
      b.buildings.push(m);
      topology.delete(b);
      return m;
    }
    function buildError(s, kind, x, z) {
      const b = current(s);
      if (!b || !Object.hasOwn(machines, kind)) return 'Select a machine.';
      const reason = checkSite(b, kind, x, z);
      if (reason) return reason;
      const short = machines[kind].cost - s.stock.alloy;
      return short > 0 ? 'Need ' + short + ' more alloy. Dismantle equipment for a refund.' : '';
    }
    function build(s, kind, x, z, turn = 0) {
      const reason = buildError(s, kind, x, z);
      if (reason) return reason;
      const b = current(s);
      s.stock.alloy -= machines[kind].cost;
      const segment = beltAt(b, x, z, false);
      machine(b, kind, x, z, turn);
      if (segment) {
        // Insert a hub between two halves without unloading either side. The input half
        // keeps paid upgrades and the new outlet starts at Mk 1.
        const at = segment.path.findIndex((p) => p.x === x && p.z === z);
        const forward = segment.cargo.filter((c) => c.p >= at).map((c) => ({ item: c.item, p: c.p - at }));
        b.belts.push({
          kind: 'belt',
          path: segment.path.slice(at),
          level: 1,
          raised: false,
          cargo: forward,
          moved: 0,
        });
        segment.path = segment.path.slice(0, at + 1);
        segment.cargo = segment.cargo.filter((c) => c.p < at);
      }
      return '';
    }
    function recipeOptions(b, m) {
      if (m.kind === 'refinery') {
        const choices = { standard: b.id ? fuels[b.id + 1].name : 'Blend' };
        for (const f of H.localFuels(b.id)) if (!b.id || f.alt) choices[f.id] = f.name;
        return choices;
      }
      if (m.kind === 'press') return { standard: 'Standard', efficient: 'Precision' };
      if (m.kind === 'depot')
        return { standard: 'Store', ore: 'Iron', ingot: 'Ingots', [worlds[b.id].ore]: worlds[b.id].mineral };
      return null;
    }
    function setRecipe(s, m, key) {
      const b = current(s);
      if (!b.buildings.includes(m) || !Object.hasOwn(recipeOptions(b, m) || {}, key) || key === m.recipe)
        return false;
      if (m.kind === 'depot' && (incoming(b, m).length || outgoing(b, m).length)) return false;
      m.recipe = key;
      m.progress = 0;
      return true;
    }
    const cycleTime = (m) => (m.kind === 'press' && m.recipe === 'efficient' ? 4 : machines[m.kind].time);
    function flow(s, b, m) {
      switch (m.kind) {
        case 'miner':
          return { input: {}, output: { [m.source]: researched(s, 'drills') ? 3 : 2 } };
        case 'foundry':
          return { input: { ore: 2 }, output: { ingot: 2 } };
        case 'press':
          return {
            input: { ingot: 2 },
            output: { alloy: 3 + (researched(s, 'furnaces') ? 1 : 0) + (m.recipe === 'efficient' ? 1 : 0) },
          };
        case 'refinery': {
          const recipe = m.recipe === 'standard' ? (b.id ? fuels[b.id + 1].id : null) : m.recipe;
          const amount = recipe && items[recipe].alt ? 6 : 8;
          return {
            input: { [worlds[b.id].ore]: researched(s, 'catalysts') ? 2 : 3 },
            output: recipe ? { [recipe]: amount } : { rime: 6, flare: 4 },
          };
        }
        default:
          return { input: {}, output: {} };
      }
    }
    const ingredient = (b, m) => ({ foundry: 'ore', press: 'ingot', refinery: worlds[b.id].ore })[m.kind];
    const cargoType = (b, m) =>
      exporting(m)
        ? m.recipe
        : m.kind === 'miner'
          ? m.source
          : m.kind === 'foundry'
            ? 'ingot'
            : m.kind === 'press'
              ? 'alloy'
              : m.kind === 'refinery'
                ? 'fuel'
                : null;
    function relatives(b, start, forward, includeStart = false, activeOnly = false) {
      const found = new Set([start]);
      for (const m of found) {
        if (activeOnly && m.active === false) continue;
        if (!(includeStart && m === start) && !junction(m)) continue;
        for (const l of (forward ? outgoing : incoming)(b, m)) found.add((forward ? endOf : startOf)(b, l));
      }
      return found;
    }
    function sourceError(b, from) {
      if (!network(b).outputs.has(from) || !ports(from)?.outputs)
        return 'Start at a drill, processor, splitter or merger.';
      if (outgoing(b, from).length >= ports(from).outputs)
        return 'Output occupied. Add a splitter to branch this belt.';
      return '';
    }
    function linkError(b, from, to) {
      const error = sourceError(b, from);
      if (error) return error;
      if (from === to) return 'Choose a different destination.';
      if (!network(b).inputs.has(to) || !ports(to)?.inputs)
        return 'Choose a machine input, depot, pod or launchpad.';
      if (incoming(b, to).length >= ports(to).inputs) return 'Input occupied. Use a merger to combine belts.';
      const after = relatives(b, to, true);
      if (after.has(from)) return 'This belt would form a loop.';
      if (outgoing(b, from).some((l) => endOf(b, l) === to)) return 'These ports are already connected.';
      const types = new Set();
      for (const m of relatives(b, from, false)) {
        if (exporting(m) && [...after].some(terminal)) return 'Send stored resources to a processor.';
        if (!junction(m)) types.add(cargoType(b, m));
        else {
          for (const k of m.output) types.add(items[k].speed ? 'fuel' : k);
          for (const l of incoming(b, m))
            for (const c of l.cargo) types.add(items[c.item].speed ? 'fuel' : c.item);
        }
      }
      for (const dest of after) {
        if (dest.kind === 'burner' && [...types].some((t) => t !== 'fuel'))
          return 'Fuel generators accept fuel canisters only.';
        const needed = ingredient(b, dest);
        if (needed && [...types].some((t) => t !== needed))
          return title(dest) + ' needs ' + items[needed].name + '.';
      }
      return '';
    }
    function edgeKey(a, b) {
      const k = square(a),
        q = square(b);
      return k < q ? k + '|' + q : q + '|' + k;
    }
    // Find a short orthogonal route, preferring straight runs and avoiding every existing lane.
    function trace(b, from, to, via = [], raised = false) {
      const occupied = new Set([...b.buildings, ...b.nodes, pad, pod].map(square));
      const used = new Set();
      for (const l of b.belts)
        for (let i = 1; i < l.path.length; i++) {
          if (!!l.raised === raised && i < l.path.length - 1) occupied.add(square(l.path[i]));
          used.add(edgeKey(l.path[i - 1], l.path[i]));
        }
      if (via.some((p) => !inside(p.x, p.z) || occupied.has(square(p)))) return null;
      const goals = [...via, to],
        path = [position(from)];
      const ends = new Set(goals.map(square));
      if (ends.size !== goals.length) return null;
      for (const goal of goals) {
        const a = path.at(-1);
        const todo = [{ p: a, prev: null, dx: 0, dz: 0 }];
        const visited = new Set([square(a)]);
        let last;
        for (const spot of todo) {
          const { p } = spot;
          if (square(p) === square(goal)) {
            last = spot;
            break;
          }
          const rank = (n) =>
            distance(n, goal) * 3 + (n.x - p.x === spot.dx && n.z - p.z === spot.dz ? 0 : 1);
          for (const next of nextTo(p).sort((x, y) => rank(x) - rank(y))) {
            const k = square(next);
            if (!inside(next.x, next.z) || visited.has(k) || used.has(edgeKey(p, next))) continue;
            if (k !== square(goal) && (occupied.has(k) || ends.has(k))) continue;
            visited.add(k);
            todo.push({ p: next, prev: spot, dx: next.x - p.x, dz: next.z - p.z });
          }
        }
        if (!last) return null;
        const leg = [];
        while (last.prev) {
          leg.push(position(last.p));
          occupied.add(square(last.p));
          last = last.prev;
        }
        path.push(...leg.reverse());
      }
      return path;
    }
    function plan(b, from, to, via = [], raised = false) {
      const error = linkError(b, from, to);
      if (error) return { error };
      const path = trace(b, from, to, via, raised);
      return path
        ? { path, error: '' }
        : { error: 'No clear route. Raise the belt or choose a different path.' };
    }
    // The reticle, hologram and confirm action all resolve the same target.
    // This is a read-only query. Costs and connections are committed by build / connect.
    function buildPreview(s, kind, hit, route = {}) {
      const b = current(s);
      if (!hit)
        return {
          error:
            kind === 'recycle'
              ? 'Aim at a machine or belt.'
              : kind === 'belt'
                ? 'Aim at equipment or open ground.'
                : 'Aim at ground inside the factory grid.',
        };
      const { x, z, m } = hit;
      if (kind === 'recycle') {
        if (!b.buildings.includes(m) && !b.belts.includes(m)) return { error: 'Aim at a machine or belt.' };
        const attached = m.kind === 'belt' ? [] : [...incoming(b, m), ...outgoing(b, m)];
        const alloy = attached.reduce((sum, l) => sum + refund(l), refund(m));
        return { action: 'recycle', error: '', alloy, attached: attached.length };
      }
      if (kind === 'belt') {
        const { source, via = [], raised = false } = route;
        if (!source) {
          const error = sourceError(b, m);
          return error ? { error } : { action: 'output', error: '' };
        }
        if (m && m.kind !== 'belt') {
          const result = plan(b, source, m, via, raised);
          return result.error ? result : { ...result, action: 'connect' };
        }
        if (beltAt(b, x, z, raised) || getAt(b, x, z))
          return { error: 'Switch belt height or choose a free square.' };
        const path = trace(b, source, { x, z }, via, raised);
        return path
          ? { action: 'bend', path, error: '' }
          : { error: 'Choose a free square with a clear route.' };
      }
      const error = buildError(s, kind, x, z);
      if (error) return { error };
      if (Math.abs(x - b.pilot.x) < 0.5 && Math.abs(z - b.pilot.z) < 0.5)
        return { error: 'Step back to build here.' };
      const grid = power(s, b);
      const need = machinePower(s, { kind, x, z, level: 1 });
      let warning = '';
      if ((need > 0 || kind === 'relay') && !grid.taps.some((t) => separation(t, hit) <= reach))
        warning = 'No power here · Extend the grid';
      else if (need > 0 && grid.demand + need > grid.supply) warning = 'Low power · Add a solar array';
      return { action: 'build', error: '', warning, produces: Math.max(0, -need) };
    }
    function connect(s, from, to, via = [], raised = false) {
      const b = current(s);
      const { path, error } = plan(b, from, to, via, raised);
      if (error) return error;
      b.belts.push({ kind: 'belt', path, level: 1, raised, cargo: [], moved: 0 });
      topology.delete(b);
      return '';
    }
    const upgradeCost = (m) => (m.kind === 'belt' ? grade(m) : machines[m.kind].cost * grade(m));
    const refund = (m) => (m.kind === 'belt' ? grade(m) - 1 : upgradeCost(m));
    const canUpgrade = (m) => (m.kind === 'belt' || machines[m.kind].power !== 0) && m.level < 3;
    function upgrade(s, m) {
      const b = current(s);
      if (
        !(m.kind === 'belt' ? b.belts : b.buildings).includes(m) ||
        !canUpgrade(m) ||
        s.stock.alloy < upgradeCost(m)
      )
        return false;
      s.stock.alloy -= upgradeCost(m);
      m.level++;
      return true;
    }
    function unlink(s, l) {
      const b = current(s),
        i = b.belts.indexOf(l);
      if (i < 0) return false;
      b.belts.splice(i, 1);
      topology.delete(b);
      for (const c of l.cargo) add(s, c.item, 1);
      add(s, 'alloy', refund(l));
      return true;
    }
    function recycle(s, m) {
      if (m.kind === 'belt') return unlink(s, m);
      const b = current(s),
        idx = b.buildings.indexOf(m);
      if (idx < 0) return false;
      for (const l of [...incoming(b, m), ...outgoing(b, m)]) unlink(s, l);
      b.buildings.splice(idx, 1);
      topology.delete(b);
      if (m.input) add(s, ingredient(b, m), m.input);
      for (const k of m.output) add(s, k, 1);
      add(s, 'alloy', refund(m));
      return true;
    }
    const generator = (m) => machines[m.kind]?.power < 0;
    const burnerOn = (m) => m.progress > 0 || m.output?.length > 0;
    function machinePower(s, m, b = current(s)) {
      let mw = machines[m.kind].power;
      if (m.kind === 'solar' && researched(s, 'solar')) mw = -15;
      if (m.kind === 'wind') {
        const free = nextTo(m).filter((q) => !getAt(b, q.x, q.z)).length;
        mw = -2 - free;
      }
      if (m.kind === 'burner' && !burnerOn(m)) mw = 0;
      return mw * grade(m);
    }
    const separation = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    function power(s, b = current(s)) {
      let supply = b.cell ? 12 : 8,
        demand = 0;
      const isolated = new Set(),
        wires = [],
        taps = [pod, pad],
        sources = { pod: supply, solar: 0, wind: 0, geo: 0, burner: 0 };
      const closest = (m) => taps.reduce((a, t) => (separation(m, t) < separation(m, a) ? t : a));
      for (const m of b.buildings) {
        if (!m.active || !generator(m)) continue;
        const produced = -machinePower(s, m, b);
        if (!produced) continue;
        supply += produced;
        sources[m.kind] += produced;
        wires.push([closest(m), m]);
        taps.push(m);
      }
      const pending = new Set(b.buildings.filter((m) => m.kind === 'relay' && m.active));
      for (const t of taps) {
        for (const m of pending)
          if (separation(m, t) <= reach) {
            wires.push([t, m]);
            pending.delete(m);
            taps.push(m);
          }
      }
      for (const m of pending) isolated.add(m);
      for (const m of b.buildings) {
        if (!m.active || machines[m.kind].power <= 0) continue;
        const t = closest(m);
        if (separation(m, t) > reach) {
          isolated.add(m);
          continue;
        }
        wires.push([t, m]);
        demand += machinePower(s, m, b);
      }
      return { supply, demand, ratio: demand > supply ? supply / demand : 1, isolated, wires, taps, sources };
    }
    const rate = (m, p) => (p.isolated.has(m) ? 0 : grade(m) * p.ratio);
    const outputCount = (flow) => Object.values(flow.output).reduce((sum, n) => sum + n, 0);
    const feedCount = (flow) => Object.values(flow.input)[0] || 0;
    function storageFull(s, b, m, f) {
      if (m.kind !== 'press' && m.kind !== 'refinery') return false;
      if (Object.keys(f.output).some((k) => s.stock[k] < maxStock)) return false;
      // Generators are local consumers. They need canisters even when the shared
      // bins are full. Follow active splitter and merger branches to the queue.
      return (
        m.kind !== 'refinery' ||
        ![...relatives(b, m, true, true, true)].some(
          (dest) => dest.kind === 'burner' && dest.active && dest.output.length < maxOutput(dest)
        )
      );
    }
    function machineState(s, b, m, p = power(s, b)) {
      if (!m.active) return 'Paused';
      if (m.kind === 'burner' && !burnerOn(m))
        return incoming(b, m).length ? 'Waiting for fuel' : 'Belt in fuel';
      if (generator(m)) return 'Generating';
      if (p.isolated.has(m)) return 'No power';
      if (m.kind === 'relay') return 'Connected';
      if (exporting(m)) {
        if (!outgoing(b, m).length) return 'Connect output';
        if (!s.stock[m.recipe]) return 'Out of ' + items[m.recipe].name.toLowerCase();
        return canSend(outgoing(b, m)[0]) ? 'Supplying' : 'Backed up';
      }
      if (m.kind === 'depot') return incoming(b, m).length ? 'Receiving' : 'Connect an input';
      if (!outgoing(b, m).length) return m.output.length >= maxOutput(m) ? 'Output full' : 'Connect output';
      if (!incoming(b, m).length && m.kind !== 'miner') return 'Connect input';
      if (junction(m)) return m.output.length === junctionCapacity ? 'Backed up' : 'Routing';
      const f = flow(s, b, m);
      if (m.output.length + outputCount(f) > buffer) return 'Backed up';
      if (m.input < feedCount(f)) return 'Waiting for ' + items[ingredient(b, m)].name;
      if (storageFull(s, b, m, f)) return 'Storage full';
      return 'Producing';
    }
    const capacity = (l) => 150 * grade(l); // items per minute
    const spacing = 0.5;
    function receive(s, b, m, l) {
      const c = l.cargo[0];
      if (!c || c.p < l.path.length - 1 - 1e-7 || m.active === false) return false;
      if (terminal(m)) {
        // A full stock bin discards only its own surplus, so mixed canisters can still unload.
        add(s, c.item, 1);
      } else if (junction(m) || m.kind === 'burner') {
        if (m.kind === 'burner' && !items[c.item]?.speed) return false;
        if (m.output.length >= maxOutput(m)) return false;
        m.output.push(c.item);
      } else {
        if (m.input >= maxInput(m) || ingredient(b, m) !== c.item) return false;
        m.input++;
      }
      l.cargo.shift();
      l.moved++;
      return true;
    }
    function transport(s, b, dt) {
      // Lanes move before machines run. The downstream queue sets the limit for every item behind it.
      for (const l of b.belts) {
        const step = (dt * spacing * capacity(l)) / 60;
        let stop = l.path.length - 1;
        for (const c of l.cargo) {
          c.p = Math.max(0, Math.min(stop, c.p + step));
          stop = c.p - spacing;
        }
      }
      for (const [m, lines] of network(b).inputs) {
        if (!lines.length) continue;
        const turn = m.receive || 0;
        for (let i = 0; i < lines.length; i++) {
          const j = (turn + i) % lines.length;
          if (receive(s, b, m, lines[j]) && m.kind === 'merger') m.receive = (j + 1) % lines.length;
        }
      }
    }
    const canSend = (l) => !l.cargo.length || l.cargo.at(-1).p >= spacing - 1e-7;
    function dispatch(b, m) {
      const lines = outgoing(b, m);
      const turn = m.send;
      for (let i = 0; i < lines.length && m.output.length; i++) {
        const j = (i + turn) % lines.length,
          l = lines[j];
        if (!canSend(l)) continue;
        l.cargo.push({ item: m.output.shift(), p: 0 });
        m.send = (j + 1) % lines.length;
      }
    }
    function tick(s, dt) {
      if (s.world < 0 || !Number.isFinite(dt) || dt <= 0) return;
      // No item should be able to skip a slot on a Mk 3 belt.
      while (dt > 0.1000001) {
        tick(s, 0.1);
        dt -= 0.1;
      }
      s.elapsed += dt;
      for (const b of s.bases) {
        b.age += dt;
        const p = power(s, b);
        transport(s, b, dt);
        for (const m of b.buildings) {
          if (!m.active || p.isolated.has(m)) continue;
          // A canister is spent when the burn starts. The queue contains only intact
          // canisters, so pausing, saving or dismantling never duplicates a spent one.
          if (m.kind === 'burner') {
            if (!m.progress && m.output.length) {
              m.output.shift();
              m.progress = 1;
              m.cycles++;
            }
            m.progress = Math.max(0, m.progress - dt / 10);
            continue;
          }
          if (cycleTime(m)) {
            const f = flow(s, b, m),
              cost = feedCount(f),
              count = outputCount(f);
            const full = storageFull(s, b, m, f);
            if (!full && m.input >= cost && m.output.length + count <= buffer) {
              m.progress += (dt * rate(m, p)) / cycleTime(m);
              if (m.progress >= 1 - 1e-9) {
                m.input -= cost;
                for (const [k, n] of Object.entries(f.output)) for (let j = 0; j < n; j++) m.output.push(k);
                m.progress = Math.max(0, m.progress - 1);
                m.cycles++;
                if (m.kind === 'miner') s.mined += count;
                if (m.kind === 'press' || m.kind === 'refinery') s.crafted += count;
              }
            }
          }
          if (exporting(m)) {
            const l = outgoing(b, m)[0];
            if (l && s.stock[m.recipe] && canSend(l)) {
              s.stock[m.recipe]--;
              l.cargo.push({ item: m.recipe, p: 0 });
              m.cycles++;
            }
          } else if (m.output.length) dispatch(b, m);
        }
      }
    }
    function validFactory(b) {
      if (!Array.isArray(b.belts) || !Array.isArray(b.buildings) || b.belts.length > 3 * b.buildings.length)
        return false;
      const seen = new Set([square(pod), square(pad)]);
      for (const n of b.nodes) {
        if (
          !inside(n.x, n.z) ||
          n.kind !== 'node' ||
          ![worlds[b.id].ore, 'ore'].includes(n.item) ||
          seen.has(square(n))
        )
          return false;
        seen.add(square(n));
      }
      const validItem = (k) => typeof k === 'string' && Object.hasOwn(items, k);
      const integer = (x, max) => Number.isInteger(x) && x >= 0 && x <= max;
      const occupied = new Set();
      for (const m of b.buildings) {
        const n = b.nodes.find((q) => square(q) === square(m));
        if (
          !inside(m.x, m.z) ||
          !Object.hasOwn(machines, m.kind) ||
          occupied.has(square(m)) ||
          (m.kind === 'miner' ? !n || m.source !== n.item : seen.has(square(m))) ||
          ![1, 2, 3].includes(m.level) ||
          !integer(m.turn, 3) ||
          !Number.isFinite(m.progress) ||
          m.progress < 0 ||
          m.progress >= 1 ||
          !integer(m.input, ingredient(b, m) ? maxInput(m) : 0) ||
          !Array.isArray(m.output) ||
          m.output.length > maxOutput(m) ||
          !m.output.every(validItem) ||
          (m.kind === 'burner' && !m.output.every((k) => items[k].speed)) ||
          (m.kind === 'geo' && Math.abs(m.x) !== H.width && Math.abs(m.z) !== H.depth) ||
          !integer(m.send, 3) ||
          !integer(m.receive, 3) ||
          typeof m.active !== 'boolean' ||
          !integer(m.cycles, Number.MAX_SAFE_INTEGER) ||
          (m.recipe !== 'standard' && !Object.hasOwn(recipeOptions(b, m) || {}, m.recipe))
        )
          return false;
        occupied.add(square(m));
      }
      const test = { ...b, belts: [] },
        edges = new Set(),
        lanes = new Set();
      for (const l of b.belts) {
        if (
          l.kind !== 'belt' ||
          typeof l.raised !== 'boolean' ||
          !Array.isArray(l.path) ||
          l.path.length < 2 ||
          l.path.length > (2 * H.width + 1) * (2 * H.depth + 1) ||
          ![1, 2, 3].includes(l.level) ||
          !integer(l.moved, Number.MAX_SAFE_INTEGER) ||
          !Array.isArray(l.cargo)
        )
          return false;
        for (let i = 0; i < l.path.length; i++) {
          const q = l.path[i],
            k = square(q);
          if (!inside(q.x, q.z)) return false;
          if (i > 0) {
            const e = edgeKey(l.path[i - 1], q);
            if (!adjacent(l.path[i - 1], q) || edges.has(e)) return false;
            edges.add(e);
          }
          if (i && i !== l.path.length - 1) {
            const tile = l.raised + '|' + k;
            if (occupied.has(k) || seen.has(k) || lanes.has(tile)) return false;
            lanes.add(tile);
          }
        }
        let limit = l.path.length - 1;
        for (const c of l.cargo) {
          if (!validItem(c.item) || !Number.isFinite(c.p) || c.p < 0 || c.p > limit + 1e-6) return false;
          limit = c.p - spacing;
        }
        const a = startOf(test, l),
          d = endOf(test, l);
        if (!a || !d || linkError(test, a, d)) return false;
        test.belts.push(l);
        topology.delete(test);
      }
      return true;
    }
    // Build real lanes for v1 factories. Keep the player's sites, levels, frames and inventory.
    function importLegacy(s) {
      const world = s.world;
      s.stock.ingot = 0;
      for (const b of s.bases) {
        s.world = b.id;
        b.belts = [];
        const old = b.buildings;
        b.buildings = [];
        for (const m of old) {
          const n = machine(b, m.kind, m.x, m.z);
          for (const k of ['level', 'active', 'progress', 'cycles']) n[k] = m[k];
        }
        const nearest = (m, list) => list.slice().sort((a, c) => distance(a, m) - distance(c, m));
        const cells = [];
        for (let x = -H.width; x <= H.width; x++)
          for (let z = -H.depth; z <= H.depth; z++) cells.push({ x, z });
        for (const m of [...b.buildings]) {
          const feed = ingredient(b, m);
          if (!feed) continue;
          const drill = nearest(
            m,
            b.buildings.filter((n) => n.source === feed)
          ).find((n) => !plan(b, n, m).error);
          if (drill) connect(s, drill, m);
          let output = m;
          if (m.kind === 'foundry') {
            const site = nearest(m, cells).find(
              ({ x, z }) => !checkSite(b, 'press', x, z) && trace(b, m, { x, z })
            );
            if (site) {
              output = machine(b, 'press', site.x, site.z);
              output.level = m.level;
              connect(s, m, output);
            }
          }
          const terminal = nearest(output, [pod, pad]).find((d) => !plan(b, output, d).error);
          if (terminal) connect(s, output, terminal);
          else {
            const site = nearest(output, cells).find(
              ({ x, z }) => !checkSite(b, 'depot', x, z) && trace(b, output, { x, z })
            );
            if (site) connect(s, output, machine(b, 'depot', site.x, site.z));
          }
        }
      }
      s.world = world;
      s.version = 2;
      return s;
    }
    function inProcess(b) {
      const counts = Object.fromEntries(Object.keys(items).map((k) => [k, 0]));
      for (const m of b.buildings) {
        if (m.input) counts[ingredient(b, m)] += m.input;
        for (const item of m.output) counts[item]++;
      }
      for (const belt of b.belts) for (const c of belt.cargo) counts[c.item]++;
      return counts;
    }
    // A suggested blueprint never spends alloy. Players can also choose any open square.
    function suggestSite(s, task = objective(s)) {
      const b = current(s),
        [, , kind, item, from] = task;
      if (!machines[kind]) return null;
      if (kind === 'miner') return b.nodes.find((m) => m.item === item && getAt(b, m.x, m.z) === m);
      const origin = from || pod;
      const aim = kind === 'solar' ? { x: -3, z: 0 } : { x: origin.x + (origin.x > 0 ? -2 : 2), z: origin.z };
      const taps = power(s, b).taps,
        choices = [];
      for (let x = -H.width; x <= H.width; x++)
        for (let z = -H.depth; z <= H.depth; z++) {
          if (checkSite(b, kind, x, z)) continue;
          const spot = { x, z };
          if (kind !== 'solar' && !taps.some((t) => separation(t, spot) <= reach)) continue;
          if (kind === 'relay' && separation(spot, origin) > reach) continue;
          choices.push(spot);
        }
      choices.sort(
        (a, c) => distance(a, aim) - distance(c, aim) || distance(a, origin) - distance(c, origin)
      );
      return choices.find(
        (spot) => !from || kind === 'relay' || trace(b, from, spot) || trace(b, from, spot, [], true)
      );
    }
    function objective(s) {
      const b = current(s),
        w = worlds[s.world],
        p = power(s);
      const stockyard = [pad, pod, ...b.buildings.filter((m) => terminal(m) && m.active)];
      const stopped = (m) => [
        'Enable the ' + title(m).toLowerCase(),
        'This line is paused. Select Enable to resume.',
        'inspect',
        null,
        m,
      ];
      const line = (source, steps) => {
        let upstream = b.buildings.filter((m) => m.kind === 'miner' && m.active && m.source === source);
        if (!upstream.length) {
          const disabled = b.buildings.find((m) => m.kind === 'miner' && m.source === source && !m.active);
          if (disabled) return stopped(disabled);
          return [
            'Mine ' + items[source].name.toLowerCase(),
            'Place a drill rig on the highlighted deposit.',
            'miner',
            source,
          ];
        }
        for (const kind of [...steps, 'store']) {
          const receivers =
            kind === 'store' ? stockyard : b.buildings.filter((m) => m.kind === kind && m.active);
          const paths = new Set(upstream.flatMap((m) => [...relatives(b, m, true, true, true)]));
          const next = receivers.filter((m) => paths.has(m));
          if (next.length) {
            upstream = next;
            continue;
          }
          const paused = [...paths].find(
            (m) => m.active === false && (junction(m) || m.kind === kind || (kind === 'store' && terminal(m)))
          );
          if (paused) return stopped(paused);
          const from =
            [...paths].find((m) => !sourceError(b, m) && !junction(m)) ||
            [...paths].find((m) => !sourceError(b, m));
          if (!from)
            return [
              'Check ' + title(upstream[0]),
              'Reroute the output or add a splitter.',
              'inspect',
              null,
              upstream[0],
            ];
          const target =
            receivers.find((t) => !plan(b, from, t).error) ||
            receivers.find((t) => !plan(b, from, t, [], true).error);
          if (target) {
            return [
              'Connect a belt',
              title(from) + ' → ' + title(target) + (kind === 'store' ? ' for storage.' : '.'),
              'belt',
              null,
              from,
              target,
            ];
          }
          const tool = kind === 'store' ? 'depot' : kind;
          const hint = {
            foundry: 'Turn iron into ingots.',
            press: 'Stamp ingots into alloy.',
            refinery: 'Turn ' + w.mineral + ' into fuel.',
            depot: 'Send products into shared storage.',
          };
          return [
            'Place a ' + machines[tool].name.toLowerCase(),
            hint[tool] + ' Leave room for a belt.',
            tool,
            source,
            from,
          ];
        }
      };
      const offline = [...p.isolated].find((m) => m.kind !== 'relay');
      if (offline)
        return [
          'Extend power',
          'Place a power pole between the grid and the ' + title(offline).toLowerCase() + '.',
          'relay',
          null,
          offline,
        ];
      if (!s.world && !s.hops) {
        const goal = line('ore', ['foundry', 'press']);
        if (goal) return goal;
      }
      const fuelGoal = line(w.ore, ['refinery']);
      if (fuelGoal) return fuelGoal;
      if (p.ratio < 1)
        return ['Boost your grid', 'Build solar, wind, geothermal or a fuel generator.', 'solar'];
      if (s.won) return ['Free exploration', 'Keep building or fly to another world.', 'atlas'];
      if (s.world < s.reached)
        return [
          'Return to ' + worlds[s.reached].name,
          'Depart from the frontier to explore farther.',
          researched(s, 'shuttle') ? 'atlas' : 'rocket',
        ];
      if (!b.frame) return ['Build your rocket', 'Open Rocket to size and assemble your frame.', 'rocket'];
      return [
        'Depart for ' + H.route(s).dest.name,
        'Tune the fuel blend and pass the flight checks.',
        'rocket',
      ];
    }
    return {
      buffer,
      reach,
      inProcess,
      suggestSite,
      exporting,
      ports,
      terminal,
      junction,
      title,
      maxInput,
      maxOutput,
      incoming,
      outgoing,
      startOf,
      endOf,
      beltAt,
      checkSite,
      buildPreview,
      build,
      recipeOptions,
      setRecipe,
      cycleTime,
      flow,
      ingredient,
      feedCount,
      outputCount,
      sourceError,
      linkError,
      plan,
      trace,
      connect,
      upgradeCost,
      refund,
      canUpgrade,
      upgrade,
      unlink,
      recycle,
      generator,
      machinePower,
      power,
      rate,
      machineState,
      capacity,
      tick,
      validFactory,
      importLegacy,
      objective,
    };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = install;
  else root.Logistics = install;
})(globalThis);
