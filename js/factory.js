/* Powered machines, mineral clusters, animated freight and automatic connections. */
(function (root) {
  'use strict';
  const {
    T,
    PI,
    TAU,
    colors: C,
    random,
    group,
    pivot,
    box,
    cyl,
    ball,
    rock,
    torus,
    rod,
    tube,
    plane,
    glow,
    unlit,
    batch,
    shadow,
  } = Art;
  const paint = { miner: 0xff9a17, foundry: 0xf76637, refinery: 0x17c9c4, solar: 0x5a99fa };
  function base(g, color) {
    shadow(g, 4.08, 4.08);
    box(g, 2.22, 0.193, 2.22, C.ink, 0, 0.146, 0);
    box(g, 2.118, 0.15, 2.131, C.steel, 0, 0.299, 0);
    for (const s of [-1, 1])
      for (const j of [-1, 1]) {
        box(g, 0.416, 0.293, 0.425, C.dark, s * 0.929, 0.239, j * 0.928);
        box(g, 0.354, 0.091, 0.356, color, s * 0.939, 0.408, j * 0.932);
      }
  }
  function deposit(parent, item, seed = 1) {
    const g = group(parent),
      rnd = random(seed * 6648 + 87),
      iron = item === 'ore';
    const color = new T.Color(Hop.items[item].color),
      dark = color.clone().multiplyScalar(0.4),
      light = color.clone().lerp(new T.Color(0xffffff), 0.36);
    shadow(g, 3.5, 3.35);
    for (let i = 0; i < 21; i++) {
      const r = 0.36 + rnd() * 1.02,
        theta = rnd() * TAU;
      const s = rnd() * 0.33 + 0.174;
      const m = rock(
        g,
        s,
        s * (0.644 + rnd() * 0.358),
        s,
        i % 2 === 0 ? 0x536478 : 0x788592,
        r * Math.cos(theta),
        0.068,
        r * Math.sin(theta)
      );
      m.rotation.set(rnd() * 4, rnd() * 5, rnd() * 4);
    }
    for (let j = 0; j < 12; j++) {
      const theta = (j / 12) * TAU,
        r = rnd() * 0.75 + 0.237;
      const p = group(g, r * Math.cos(theta), 0.1, r * Math.sin(theta));
      p.rotation.y = -theta;
      const size = 0.224 + rnd() * 0.352;
      const shade = j % 4 === 0 ? dark.getHex() : j % 4 === 1 ? light.getHex() : color.getHex();
      if (iron) {
        const m = rock(p, size, size * 0.93, size * 0.85, shade, 0, size * 0.37, 0);
        m.rotation.set(rnd() * 3, rnd() * 2, rnd());
        if (j % 4 === 0) rock(p, 0.198, 0.267, 0.203, 0xffcea0, 0.023, size * 0.84, 0.08);
      } else {
        const h = size * 2.8;
        p.rotation.z = -0.105 - rnd() * 0.524;
        cyl(p, size * 0.49, size * 0.619, h * 0.74, shade, 0, h * 0.34, 0, 5);
        cyl(p, 0.008, size * 0.491, h * 0.35, j % 2 ? shade : light.getHex(), 0, h * 0.888, 0, 5);
      }
    }
    if (!iron) glow(g, color.getHex(), 2.15, 0, 0.69, 0.35, 0.29);
    batch(g);
    return g;
  }
  function miner(g) {
    const paint = 0xffa52a;
    for (const x of [-0.792, 0.792]) {
      box(g, 0.414, 1.633, 0.774, C.ink, x, 1.167, -0.2);
      box(g, 0.235, 1.338, 0.788, C.hull, x, 1.167, -0.197);
      box(g, 0.476, 0.572, 0.892, paint, x, 0.617, -0.197);
      cyl(g, 0.075, 0.087, 1.614, C.steel, x, 1.284, 0.301, 10);
      for (let j = 0; j < 4; j++) box(g, 0.297, 0.065, 0.089, C.ink, x, 0.484 + j * 0.108, 0.257);
      rod(g, [x, 0.431, 0.842], [x, 1.27, 0.168], 0.099, C.steel, 8);
    }
    box(g, 2.181, 0.387, 1.187, paint, 0, 2.114, -0.135);
    box(g, 1.783, 0.172, 0.971, C.ink, 0, 2.35, -0.135);
    for (let j = -2; j < 3; j++)
      box(g, 0.147, 0.216, 0.137, C.ink, 0.254 * j, 2.1, 0.419).rotation.z = -0.395;
    cyl(g, 0.443, 0.531, 0.35, C.steel, 0, 2.528, 0, 12);
    cyl(g, 0.294, 0.34, 0.194, C.ink, 0, 2.792, 0, 12);
    const shaft = pivot(g, 0, 1.195, 0.146);
    cyl(shaft, 0.169, 0.182, 1.971, C.steel, 0, 0.289, 0, 12);
    cyl(shaft, 0.402, 0.367, 0.285, C.ink, 0, 0.3, 0, 10);
    cyl(shaft, 0.452, 0.201, 0.695, 0xa5b3ca, 0, -0.274, 0, 10);
    for (let i = 0; i < 4; i++) {
      const tooth = group(shaft);
      tooth.rotation.y = (PI / 2) * i;
      box(tooth, 0.197, 0.54, 0.24, paint, 0, -0.286, 0.343).rotation.set(0.29, 0, 0.26);
    }
    batch(shaft);
    return (t, on) => {
      if (on) {
        shaft.position.y = 1.145 + Math.sin(t * 4.3) * 0.19;
        shaft.rotation.y = t * 6.74;
      }
    };
  }
  function foundry(g) {
    for (const s of [-1, 1]) {
      const pipe = group(g, 0.68 * s, 0, -0.632);
      cyl(pipe, 0.27, 0.348, 1.388, C.dark, 0, 1.04, 0, 12);
      cyl(pipe, 0.222, 0.256, 0.88, C.hull, 0, 2.037, 0, 12);
      cyl(pipe, 0.295, 0.295, 0.197, C.ink, 0, 2.479, 0, 12);
      cyl(pipe, 0.228, 0.228, 0.153, C.orange, 0, 2.188, 0, 12);
      cyl(pipe, 0.192, 0.189, 0.028, C.black, 0, 2.595, 0, 12);
      tube(
        g,
        [
          [s * 0.645, 1.452, -0.629],
          [s * 0.916, 1.437, -0.09],
          [s * 0.922, 0.766, 0.267],
          [s * 0.712, 0.69, 0.438],
        ],
        0.084,
        C.hull,
        9
      );
    }
    cyl(g, 0.849, 0.885, 1.135, 0xe2552d, 0, 0.947, 0.16, 12);
    cyl(g, 0.891, 0.902, 0.237, C.ink, 0, 0.535, 0.16, 12);
    cyl(g, 0.903, 0.9, 0.195, C.steel, 0, 1.487, 0.16, 12);
    cyl(g, 0.647, 0.84, 0.37, C.ink, 0, 1.702, 0.16, 12);
    cyl(g, 0.61, 0.686, 0.218, C.orange, 0, 1.931, 0.16, 12);
    cyl(g, 0.57, 0.571, 0.051, C.dark, 0, 2.047, 0.16, 12);
    box(g, 1.125, 0.672, 0.319, C.dark, 0, 0.919, 0.909);
    box(g, 0.902, 0.416, 0.188, C.black, 0, 0.913, 1.003);
    const melt = pivot(g);
    box(melt, 0.847, 0.334, 0.036, unlit(0xff951c), 0, 0.921, 1.102);
    for (let j = 0; j < 4; j++) box(g, 0.079, 0.513, 0.071, C.ink, j * 0.2 - 0.306, 0.932, 1.142);
    cyl(melt, 0.479, 0.483, 0.055, unlit(0xffac2b), 0, 2.08, 0.16, 12);
    const light = glow(melt, 0xff9738, 2.68, 0, 2.176, 0.24, 0.71);
    glow(melt, 0xff7318, 1.854, 0, 0.912, 1.235, 0.89);
    const smoke = pivot(g);
    for (let i = 0; i < 5; i++) {
      const m = rock(smoke, 0.11, 0.11, 0.11, i % 2 ? 0x95a5b3 : 0xc8d3d6, 0, 0, 0);
      m.castShadow = false;
    }
    return (t, on) => {
      melt.visible = smoke.visible = on;
      if (!on) return;
      light.scale.setScalar(2.35 + 0.245 * Math.sin(t * 8.22));
      smoke.children.forEach((m, i) => {
        const f = (t * 0.544 + i * 0.21) % 1;
        m.scale.setScalar((0.119 + 0.196 * f) * Math.min(1, 5 * (1 - f)));
        m.position.set(
          (i % 2 ? 0.672 : -0.672) + f * f * 0.46,
          2.545 + f * 1.464,
          -0.623 + Math.sin(i + t) * 0.085
        );
      });
    };
  }
  function refinery(g, id) {
    const color = new T.Color(Hop.fuels[id === 0 ? 0 : id + 1].color);
    for (let j = 0; j < 2; j++) {
      const x = j === 0 ? -0.456 : 0.456,
        z = j === 0 ? 0.233 : -0.196;
      const tower = group(g, x, 0, z);
      const h = 1.21 + j * 0.549;
      cyl(tower, 0.488, 0.523, 0.393, C.ink, 0, 0.575, 0, 16);
      cyl(tower, 0.414, 0.44, h, C.hull, 0, 0.718 + h / 2, 0, 16);
      cyl(tower, 0.448, 0.46, h * 0.69, 0x207083, 0, 0.753 + h / 2, 0, 16);
      const c = j > 0 && id === 0 ? 0xff9631 : color.getHex();
      cyl(tower, 0.462, 0.462, h * 0.523, c, 0, 0.68 + h / 2, 0, 16);
      for (let i = 0; i < 4; i++) {
        const p = group(tower);
        p.rotation.y = (PI / 2) * i + 0.61;
        box(p, 0.079, h + 0.044, 0.125, C.white, 0, 0.72 + h / 2, 0.441);
      }
      cyl(tower, 0.486, 0.479, 0.167, C.dark, 0, 0.729 + h, 0, 16);
      ball(tower, 0.423, 0.272, 0.42, C.white, 0, 0.836 + h, 0, 16);
      cyl(tower, 0.216, 0.263, 0.159, 0x16a7a8, 0, 1.074 + h, 0, 12);
      for (let i = 0; i < 4; i++) box(tower, 0.173, 0.047, 0.067, C.white, 0, 0.976 + i * 0.118, 0.449);
    }
    tube(
      g,
      [
        [-0.46, 1.86, 0.23],
        [-0.4, 2.617, 0.23],
        [-0.15, 2.78, 0.23],
        [0.4, 2.817, -0.199],
        [0.447, 2.5, -0.199],
      ],
      0.083,
      C.steel,
      16
    );
    tube(
      g,
      [
        [0.58, 0.903, -0.165],
        [0.894, 1.26, 0.046],
        [0.897, 1.106, 0.724],
        [0.604, 0.732, 0.844],
      ],
      0.108,
      0x24c4ae,
      12
    );
    box(g, 0.718, 0.579, 0.568, C.dark, 0.477, 0.683, 0.751);
    box(g, 0.51, 0.257, 0.089, 0x11c4ac, 0.477, 0.698, 1.045);
    const fan = pivot(g, 0.484, 1.012, 0.706);
    cyl(fan, 0.236, 0.218, 0.081, C.ink, 0, 0, 0, 12);
    for (let i = 0; i < 3; i++) box(fan, 0.36, 0.057, 0.069, C.hull, 0, 0.044, 0).rotation.y = (i * PI) / 3;
    batch(fan);
    const light = glow(g, color.getHex(), 1.896, -0.43, 1.263, 0.673, 0.37);
    return (t, on) => {
      light.visible = on;
      if (on) fan.rotation.y = t * 9;
    };
  }
  function solar(g) {
    cyl(g, 0.498, 0.727, 0.323, C.steel, 0, 0.518, 0, 12);
    cyl(g, 0.242, 0.26, 0.994, C.hull, 0, 1.083, 0, 12);
    cyl(g, 0.284, 0.284, 0.185, C.gold, 0, 1.214, 0, 12);
    const swivel = pivot(g, 0, 1.426, 0);
    const surface = group(swivel);
    surface.rotation.x = -1.045;
    for (const z of [-0.26, 0.26]) rod(surface, [0, 0, -0.136], [z * 4, 0, -0.136], 0.11, C.steel);
    for (const x of [-0.704, 0.704])
      for (const y of [-0.519, 0.519]) Photovoltaic(surface, x, y, 0.003, 1.273, 0.913);
    batch(surface);
    return (t, on) => {
      if (on) swivel.rotation.y = 0.17 * Math.sin(t * 0.212) - 0.15;
    };
  }
  function machine(parent, m, id = 0) {
    const g = group(parent),
      color = paint[m.kind];
    base(g, color);
    const work = { miner, foundry, refinery, solar }[m.kind](g, id);
    const beacon = group(g, -0.91, 0.586, 0.902);
    cyl(beacon, 0.107, 0.114, 0.371, C.dark, 0, 0, 0, 8);
    const led = ball(beacon, 0.108, 0.098, 0.108, unlit(0x6affbc), 0, 0.203, 0, 10);
    for (let i = 1; i < m.level; i++)
      box(g, 0.222, 0.096, 0.078, C.gold, (i - 1) * 0.301 - 0.149, 0.27, 1.098);
    batch(g);
    return {
      g,
      animate(t, on) {
        led.material = unlit(!m.active ? 0xf2573b : on ? 0x51ffb9 : 0xffc04a);
        work(t, on);
      },
    };
  }
  function conveyor(parent, from, to, tile) {
    const g = group(parent, from.x * tile, 0, from.z * tile);
    g.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
    const length = tile - 1.744;
    box(g, 0.791, 0.27, length, C.ink, 0, 0.311, tile / 2);
    box(g, 0.603, 0.227, length, 0x4d5a70, 0, 0.36, tile / 2);
    for (const x of [-0.349, 0.349]) {
      box(g, 0.094, 0.155, length, C.gold, x, 0.528, tile / 2);
      for (const z of [-0.53, 0.53]) box(g, 0.1, 0.284, 0.099, C.steel, x, 0.184, tile / 2 + z);
    }
    for (let i = 0; i < 8; i++) box(g, 0.629, 0.062, 0.043, C.steel, 0, 0.479, 0.988 + i * 0.203);
    const ore = pivot(g);
    rock(ore, 0.197, 0.184, 0.219, Hop.items[from.source].color, 0, 0, 0);
    return {
      g,
      animate(t, on) {
        ore.visible = on;
        ore.position.set(0, 0.657, 0.915 + ((t * 0.721) % 1) * length);
      },
    };
  }
  function drone(parent) {
    const g = group(parent);
    box(g, 0.536, 0.233, 0.486, C.white, 0, 0, 0);
    box(g, 0.58, 0.133, 0.39, C.orange, 0, 0.047, 0);
    box(g, 0.371, 0.131, 0.082, C.ink, 0, -0.006, 0.238);
    box(g, 0.201, 0.048, 0.071, unlit(C.cyan), 0, 0.001, 0.257);
    for (const x of [-0.378, 0.378]) {
      cyl(g, 0.176, 0.152, 0.224, C.ink, x, 0, 0, 12);
      cyl(g, 0.177, 0.153, 0.067, C.hull, x, -0.015, 0, 12);
      cyl(g, 0.12, 0.091, 0.09, unlit(C.cyan), x, -0.127, 0, 12);
    }
    box(g, 0.382, 0.293, 0.335, C.gold, 0, -0.272, 0);
    box(g, 0.102, 0.295, 0.336, C.steel, 0, -0.272, 0);
    batch(g);
    return g;
  }
  root.Factory = { deposit, machine, conveyor, drone, paint };
})(window);
