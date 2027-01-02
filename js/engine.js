/* Interchangeable, fictional rocket parts. Used by the workshop, lab and flight simulation. */
(function (root) {
  'use strict';
  const slots = ['injector', 'chamber', 'nozzle'];
  const standard = { injector: 'plate', chamber: 'single', nozzle: 'bell' };
  const parts = {
    injector: {
      plate: { name: 'Shower plate', tip: 'Balanced feed', cost: 0 },
      twin: { name: 'Twin jet', tip: '+16% thrust · +9 heat', thrust: 16, heat: 9, cost: 2 },
      swirl: { name: 'Swirl head', tip: '+7% speed · −6% thrust', speed: 7, thrust: -6, cost: 2 },
    },
    chamber: {
      single: { name: 'Single core', tip: 'Standard reaction', cost: 0 },
      jacket: { name: 'Ice jacket', tip: '−18 heat · +0.5 t', heat: -18, mass: 0.5, cost: 2 },
      pulse: { name: 'Pulse core', tip: '+9% speed · +14 heat', speed: 9, heat: 14, cost: 4 },
    },
    nozzle: {
      bell: { name: 'Bell', tip: 'Balanced flight', cost: 0 },
      lift: { name: 'Short bell', tip: '+14% thrust · −6% speed', thrust: 14, speed: -6, cost: 2 },
      vacuum: { name: 'Expansion bell', tip: '+12% speed · −9% thrust', speed: 12, thrust: -9, cost: 2 },
    },
  };
  function valid(bp, count, hardwareOnly = false) {
    const e = bp?.engine;
    if (e === undefined) return true;
    if (!e || !slots.every((slot) => typeof e[slot] === 'string' && Object.hasOwn(parts[slot], e[slot])))
      return false;
    if (hardwareOnly && e.feeds === undefined) return true;
    return (
      Array.isArray(e.feeds) &&
      e.feeds.length === count &&
      e.feeds.every((path) => path === 'main' || path === 'loop')
    );
  }
  const hardware = (bp) =>
    Object.fromEntries(slots.map((slot) => [slot, bp.engine?.[slot] || standard[slot]]));
  function config(bp) {
    return { ...hardware(bp), feeds: bp.engine?.feeds?.slice() || bp.mix.map(() => 'main') };
  }
  const same = (a, b) =>
    slots.every((slot) => (a.engine?.[slot] || standard[slot]) === (b.engine?.[slot] || standard[slot]));
  const installed = (bp) => slots.map((slot) => parts[slot][bp.engine?.[slot] || standard[slot]]);
  const cost = (bp) => installed(bp).reduce((a, p) => a + p.cost, 0);
  function stats(bp, fuels) {
    const e = config(bp),
      fittings = installed(bp);
    const total = (k) => fittings.reduce((a, p) => a + (p[k] || 0), 0);
    let loop = 0,
      cooling = 0;
    bp.mix.forEach((v, i) => {
      if (e.feeds[i] === 'loop') {
        loop += v;
        cooling += (v * fuels[i].cooling) / 100;
      }
    });
    // The loop returns to the chamber. Routing affects thrust and heat, not liters.
    return {
      loop,
      cooling,
      thrust: 1 + (total('thrust') - 0.18 * loop) / 100,
      heat: total('heat') - cooling,
      speed: 1 + total('speed') / 100,
      mass: total('mass'),
      cost: cost(bp),
    };
  }
  // Visual response for the launchpad and flight. A station pod has no custom engine.
  function exhaust(perf) {
    if (!perf) return { length: 1, boost: 1, flicker: 1, pulse: 0 };
    return {
      length: 0.9 + Math.min(0.46, perf.speed / 24500),
      boost: 1 + perf.bonus.kick,
      flicker: 1 - 8.5 * perf.bonus.stability,
      pulse: (0.32 * (perf.load.pulse || 0)) / perf.volume,
    };
  }
  const engine = { parts, slots, standard, hardware, valid, config, stats, cost, same, exhaust };
  if (typeof module !== 'undefined' && module.exports) module.exports = engine;
  else root.Engine = engine;
})(globalThis);
