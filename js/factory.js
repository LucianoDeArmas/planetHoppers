/* Powered machines, mineral clusters, animated freight and conveyor routes. */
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
    rod,
    tube,
    glow,
    unlit,
    batch,
    shadow,
  } = Art;
  const paint = {
    miner: 0xffac20,
    foundry: 0xf65732,
    press: 0xff7751,
    refinery: 0x15bfbd,
    solar: 0x579cff,
    wind: 0x29d1a5,
    geo: 0xe65136,
    burner: 0xf5a627,
    splitter: 0xfab534,
    merger: 0x9d7cf8,
    depot: 0x79df96,
    relay: 0xffbd40,
  };
  const signs = [-1, 1];
  const heights = {
    miner: 3.4,
    foundry: 3.5,
    press: 3.2,
    refinery: 3.2,
    solar: 2.65,
    wind: 2.4,
    geo: 2.8,
    burner: 3.25,
    splitter: 1.58,
    merger: 1.58,
    depot: 2.3,
    relay: 4.3,
    pod: 3.2,
    pad: 1.47,
  };
  const socket = (m) => {
    if (m.kind === 'pad') return [-1.19, 3.55, -1.021];
    const a = ((m.turn || 0) * PI) / 2;
    const r = m.kind === 'relay' ? 0 : m.kind === 'pod' ? 0.57 : 0.89;
    return [r * (Math.cos(a) - Math.sin(a)), heights[m.kind], -r * (Math.sin(a) + Math.cos(a))];
  };
  function vent(g, x, y, z, w, n = 5) {
    box(g, w + 0.1, 0.088 * n + 0.07, 0.071, C.dark, x, y, z);
    for (let i = 0; i < n; i++) box(g, w, 0.038, 0.067, C.steel, x, y + (i - (n - 1) / 2) * 0.088, z + 0.044);
  }
  function stripes(g, w, x, y, z) {
    box(g, w, 0.2, 0.056, C.gold, x, y, z);
    for (let i = 0.13; i < w - 0.04; i += 0.24)
      box(g, 0.107, 0.207, 0.04, C.black, x - w / 2 + i, y, z + 0.022).rotation.z = -0.42;
  }
  function base(g, k) {
    const c = paint[k],
      small = k === 'merger' || k === 'splitter';
    const r = small ? 0.79 : 1;
    shadow(g, 4.45 * r, 4.45 * r);
    cyl(g, 1.32 * r, 1.36 * r, 0.26, C.dark, 0, 0.183, 0, 8).rotation.y = PI / 8;
    cyl(g, 1.32 * r, 1.32 * r, 0.085, C.hull, 0, 0.34, 0, 8).rotation.y = PI / 8;
    box(g, 1.76 * r, 0.62, 1.76 * r, C.ink, 0, 0.656, 0);
    for (const i of signs)
      for (const j of signs) {
        const x = i * 0.88 * r,
          z = j * 0.88 * r;
        box(g, 0.416, 0.28, 0.406, C.dark, x, 0.14, z);
        box(g, 0.34, 0.716, 0.34, c, x, 0.58, z);
        box(g, 0.382, 0.126, 0.382, C.white, x, 0.923, z);
        box(g, 0.189, 0.116, 0.071, C.ink, x, 0.516, z + j * 0.158);
      }
  }
  // All powered modules use a matching ceramic insulator with a luminescent cap.
  function mast(g, h, x, z) {
    cyl(g, 0.073, 0.102, h - 0.8, C.ink, x, (h + 0.8) / 2, z, 8);
    for (let i = 0; i < 3; i++)
      cyl(g, 0.138, 0.138, 0.074, i === 2 ? C.orange : C.steel, x, h - 0.32 + i * 0.121, z, 8);
    cyl(g, 0.094, 0.094, 0.116, unlit(0xffec9e), x, h + 0.021, z, 8);
  }
  function miner(g, c) {
    for (const s of signs) {
      box(g, 0.376, 1.79, 0.58, C.ink, s * 0.796, 1.76, -0.13);
      box(g, 0.286, 1.344, 0.546, c, s * 0.858, 1.835, 0.065);
      box(g, 0.131, 1.35, 0.062, C.hull, s * 0.798, 1.795, 0.344);
      rod(g, [s * 0.882, 0.958, 0.91], [s * 0.86, 2.204, -0.088], 0.095, C.white);
      rod(g, [s * 0.882, 0.958, 0.91], [s * 0.872, 1.421, 0.538], 0.125, c);
      box(g, 0.232, 0.21, 0.28, C.steel, s * 0.882, 1.012, 0.887);
    }
    cyl(g, 0.59, 0.693, 0.22, C.ink, 0, 1.041, 0.094, 12);
    const drill = pivot(g, 0, 1.212, 0.094);
    cyl(drill, 0.293, 0.2, 1.238, C.steel, 0, 0.517, 0, 10);
    for (let j = 0; j < 4; j++) {
      const blade = cyl(drill, 0.39, 0.493, 0.121, j % 2 ? C.white : c, 0, j * 0.238, 0, 8);
      blade.rotation.z = 0.204;
    }
    batch(drill);
    const roof = pivot(g, 0, 2.661, 0.038);
    Art.round(roof, 2.279, 0.547, 1.169, 0.091, c, 0, 0, 0);
    box(roof, 1.991, 0.161, 1.027, C.ink, 0, 0.33, 0);
    box(roof, 1.24, 0.139, 0.662, C.white, 0, 0.466, 0);
    vent(roof, 0, 0.024, 0.588, 0.76, 3);
    cyl(roof, 0.443, 0.488, 0.427, C.ink, 0, -0.375, 0.064, 10);
    for (const s of signs) box(roof, 0.298, 0.122, 0.09, 0xa6ffff, s * 0.782, 0.034, 0.591);
    batch(roof);
    box(g, 0.238, 0.79, 1.17, C.steel, 0, 1.42, -0.436);
    return (t, on, m) => {
      const travel = on ? 0.17 * Math.sin(TAU * m.progress) : 0;
      roof.position.y = 2.66 + travel;
      drill.position.y = 1.24 + travel;
      if (on) drill.rotation.y = m.progress * 4 * TAU;
    };
  }
  function foundry(g, c) {
    const hot = unlit(0xff9c38);
    box(g, 1.92, 0.21, 1.89, C.ink, 0, 1.052, 0);
    cyl(g, 0.845, 0.944, 1.175, c, -0.16, 1.794, 0.018, 10);
    for (const y of [1.237, 2.323]) cyl(g, 0.974, 0.974, 0.174, C.dark, -0.16, y, 0.018, 10);
    cyl(g, 0.465, 0.888, 0.432, C.hull, -0.16, 2.582, 0.018, 10);
    cyl(g, 0.411, 0.411, 0.296, C.ink, -0.16, 2.91, 0.018, 10);
    cyl(g, 0.343, 0.343, 0.034, hot, -0.16, 3.06, 0.018, 10);
    const light = glow(g, 0xff6831, 2.867, -0.16, 3.166, 0.014, 0.82);
    box(g, 1.067, 0.79, 0.474, C.ink, -0.16, 1.807, 0.775);
    box(g, 0.848, 0.461, 0.044, hot, -0.16, 1.811, 1.02);
    for (let j = 0; j < 3; j++) box(g, 0.075, 0.512, 0.071, C.black, -0.457 + j * 0.298, 1.806, 1.069);
    const spark = glow(g, 0xff6c22, 1.85, -0.16, 1.822, 1.169, 0.78);
    for (const [x, z, h] of [
      [0.918, 0.474, 2.64],
      [0.78, -0.221, 3.31],
    ]) {
      cyl(g, 0.161, 0.256, h - 1, C.steel, x, (1 + h) / 2, z, 10);
      for (const [dy, color] of [
        [0.084, C.ink],
        [0.29, c],
        [0.47, C.white],
      ])
        cyl(g, 0.209, 0.209, 0.174, color, x, h - dy, z, 10);
    }
    tube(
      g,
      [
        [-0.97, 1.001, 0.717],
        [-1.139, 1.87, 0.456],
        [-0.976, 2.139, 0.255],
        [-0.51, 2.188, 0.205],
      ],
      0.095,
      C.gold,
      10
    );
    return (t, on) => {
      spark.visible = light.visible = on;
      light.scale.setScalar(2.417 + Math.sin(17 * t) * 0.31);
    };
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
  function press(g, c) {
    for (const s of signs) {
      box(g, 0.391, 1.69, 1.11, C.ink, s * 0.851, 1.782, -0.147);
      box(g, 0.245, 1.341, 0.394, C.steel, s * 0.85, 1.779, 0.488);
      box(g, 0.226, 1.45, 0.111, C.hull, s * 0.85, 1.744, 0.707);
      box(g, 0.224, 0.149, 1.43, c, s * 1.019, 1.582, -0.063);
    }
    box(g, 1.628, 0.176, 1.791, C.hull, 0, 1.093, 0);
    Art.round(g, 2.31, 0.512, 1.623, 0.087, c, 0, 2.578, -0.018);
    stripes(g, 1.313, 0, 2.608, 0.809);
    box(g, 1.593, 0.195, 1.201, C.dark, 0, 2.866, 0.032);
    for (let j = 0; j < 6; j++) box(g, 0.125, 0.113, 0.882, C.steel, -0.619 + j * 0.248, 2.97, 0.032);
    const head = pivot(g);
    cyl(head, 0.349, 0.387, 0.924, C.steel, 0, 0.478, 0.081, 12);
    box(head, 1.29, 0.394, 1.512, 0xffb338, 0, 0.111, 0.037);
    box(head, 1.232, 0.112, 1.359, C.dark, 0, -0.118, 0.037);
    batch(head);
    const light = glow(g, 0xffcc65, 1.47, 0, 1.205, 0.58);
    return (t, on, m) => {
      const force = on ? Math.pow(Math.sin(PI * m.progress), 6) : 0;
      head.position.y = 1.984 - force * 0.627;
      light.visible = force > 0.927;
    };
  }
  function refinery(g, c, m, id) {
    const secondary = id ? new T.Color(Hop.fuels[id + 1].color).getHex() : C.orange;
    box(g, 2.156, 0.272, 1.99, c, 0, 1.036, 0);
    for (const s of signs) {
      const x = s * 0.542,
        y = 1.826,
        z = s * 0.204;
      const color = s > 0 ? c : secondary;
      cyl(g, 0.473, 0.473, 1.369, C.white, x, y, z, 16);
      ball(g, 0.473, 0.364, 0.473, color, x, y + 0.677, z, 14);
      cyl(g, 0.502, 0.502, 0.385, color, x, y - 0.029, z, 16);
      for (const dy of [-0.558, 0.589]) cyl(g, 0.492, 0.492, 0.106, C.ink, x, y + dy, z, 16);
      cyl(g, 0.175, 0.175, 0.188, C.blue, x, y + 1.069, z, 10);
      tube(
        g,
        [
          [x, 2.811, z],
          [x, 3.071, z],
          [0, 3.085, 0],
          [0, 2.827, -0.066],
        ],
        0.078,
        C.steel,
        12
      );
      tube(
        g,
        [
          [x, 1.385, z + 0.303],
          [x, 1.379, 0.894],
          [s * 0.302, 1.282, 0.989],
          [s * 0.235, 1.107, 0.993],
        ],
        0.081,
        C.ink,
        10
      );
    }
    const gauge = group(g, -0.51, 1.805, 0.67);
    box(gauge, 0.554, 1.009, 0.375, C.ink);
    for (let i = 0; i < 3; i++) box(gauge, 0.327, 0.105, 0.042, C.cyan, 0, i * 0.231 - 0.24, 0.206);
    const fan = pivot(g, -0.518, 2.475, 0.458);
    cyl(fan, 0.283, 0.283, 0.187, C.dark, 0, 0, 0, 12).rotation.x = PI / 2;
    for (let i = 0; i < 3; i++) box(fan, 0.472, 0.067, 0.067, C.hull, 0, 0, 0.101).rotation.z = (i * PI) / 3;
    batch(fan);
    return (t, on) => {
      if (on) fan.rotation.z = t * 3;
    };
  }
  function solar(g, c) {
    cyl(g, 0.29, 0.467, 0.93, C.ink, 0, 1.157, 0, 10);
    const array = pivot(g, 0, 1.88, 0);
    for (const s of signs) {
      box(array, 1.493, 0.171, 1.951, C.hull, s * 0.807, 0, 0);
      box(array, 1.436, 0.089, 1.851, C.dark, s * 0.808, 0.098, 0);
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 4; j++)
          box(
            array,
            0.424,
            0.043,
            0.403,
            (i + j) % 3 ? 0x245cc4 : 0x2178e5,
            s * (0.345 + i * 0.463),
            0.16,
            (j - 1.5) * 0.453
          );
      box(array, 0.172, 0.224, 0.37, c, s * 1.477, -0.053, 0);
    }
    cyl(array, 0.182, 0.182, 2.93, C.steel, 0, -0.147, 0, 10).rotation.z = PI / 2;
    batch(array);
    return (t, on) => {
      array.rotation.x = on ? 0.52 + Math.sin(t * 0.176) * 0.149 : 0.12;
    };
  }
  function hub(g, c, m) {
    const split = m.kind === 'splitter';
    cyl(g, 1.184, 1.062, 0.296, c, 0, 1.084, 0, 8).rotation.y = PI / 8;
    cyl(g, 0.962, 1.073, 0.187, C.ink, 0, 1.308, 0, 8).rotation.y = PI / 8;
    const line = group(g, 0, 1.423, 0);
    line.rotation.y = split ? 0 : PI;
    const arrow = (x, z, angle) => {
      const a = group(line, x, 0, z);
      a.rotation.y = angle;
      for (const s of signs)
        box(a, 0.313, 0.046, 0.116, C.white, s * 0.099, 0, 0.081).rotation.y = -s * 0.706;
    };
    box(line, 0.119, 0.045, 1.1, c, 0, 0, 0.048);
    for (const s of signs) {
      const branch = group(line, s * 0.228, 0, -0.162);
      box(branch, 0.594, 0.045, 0.12, c, 0, 0, 0).rotation.y = s * 0.651;
      if (split) arrow(s * 0.488, -0.368, -s * 0.951);
    }
    arrow(0, -0.676, 0);
    if (!split) for (const s of signs) box(line, 0.124, 0.045, 0.149, C.white, s * 0.528, 0, -0.413);
  }
  function depot(g, c) {
    box(g, 2.25, 1.149, 1.897, 0x308781, 0, 1.514, 0);
    box(g, 2.303, 0.193, 2.091, C.white, 0, 2.137, 0);
    for (const s of signs) {
      box(g, 0.21, 1.111, 0.187, c, s * 0.941, 1.556, 0.974);
      for (let j = 0; j < 5; j++) box(g, 0.087, 0.913, 0.149, c, s * 1.142, 1.495, (j - 2) * 0.322);
    }
    vent(g, 0, 1.55, 0.943, 1.455, 8);
    stripes(g, 1.214, 0, 2.114, 1.051);
    for (let i = 0; i < 5; i++) box(g, 1.736, 0.051, 0.125, C.steel, 0, 2.249, (i - 2) * 0.316);
  }
  function relay(g, c) {
    shadow(g, 2.673, 2.673);
    for (const [h, y, r, t] of [
      [0.26, 0.13, 0.784, C.ink],
      [0.592, 0.526, 0.417, c],
      [2.741, 2.012, 0.134, C.steel],
      [1.31, 1.211, 0.188, C.white],
    ]) {
      cyl(g, r * 0.837, r, h, t, 0, y, 0, 8);
    }
    box(g, 1.679, 0.192, 0.216, c, 0, 3.48, 0);
    for (const s of signs) {
      rod(g, [0, 2.812, 0], [s * 0.695, 3.471, 0], 0.074, C.ink);
      cyl(g, 0.161, 0.164, 0.24, C.dark, s * 0.709, 3.676, 0, 8);
      cyl(g, 0.114, 0.114, 0.111, C.gold, s * 0.709, 3.865, 0, 8);
    }
  }
  function wind(g, c) {
    cyl(g, 0.32, 0.58, 0.73, C.steel, 0, 1.27, 0);
    cyl(g, 0.13, 0.255, 2.32, C.white, 0, 2.64, 0);
    cyl(g, 0.19, 0.2, 0.26, c, 0, 3.41, 0);
    Art.round(g, 0.57, 0.49, 1.015, 0.12, C.hull, 0, 3.86, -0.055);
    Art.round(g, 0.584, 0.49, 0.25, 0.09, c, 0, 3.85, -0.39);
    vent(g, 0, 1.229, 0.496, 0.53, 3);
    const fan = pivot(g, 0, 3.86, 0.538);
    for (let i = 0; i < 3; i++) {
      const arm = group(fan);
      arm.rotation.z = (TAU * i) / 3 - 0.374;
      cyl(arm, 0.072, 0.144, 1.191, C.white, 0, 0.801, 0, 6);
      box(arm, 0.182, 0.218, 0.091, c, 0, 1.189, 0);
      box(arm, 0.134, 0.147, 0.079, C.dark, 0, 1.369, 0);
    }
    ball(fan, 0.229, 0.229, 0.293, c, 0, 0, 0.025);
    batch(fan);
    return (t, on) => {
      if (on) fan.rotation.z = t * 1.92;
    };
  }
  function geo(g, c) {
    for (const x of signs) {
      cyl(g, 0.29, 0.46, 1.32, c, x * 0.685, 1.512, -0.135, 12);
      cyl(g, 0.352, 0.31, 0.38, C.steel, x * 0.685, 2.271, -0.135, 12);
      for (let i = 0; i < 4; i++)
        cyl(g, 0.395, 0.395, 0.071, i === 3 ? C.gold : C.ink, x * 0.685, 1.374 + i * 0.249, -0.135, 12);
      cyl(g, 0.363, 0.363, 0.171, C.ink, x * 0.685, 2.467, -0.135, 12);
      cyl(g, 0.265, 0.265, 0.047, unlit(0xff8c4a), x * 0.685, 2.543, -0.135, 12);
      tube(
        g,
        [
          [x * 0.76, 1.98, 0.06],
          [x * 0.76, 1.946, 0.63],
          [x * 0.49, 1.326, 0.745],
          [x * 0.45, 0.87, 0.75],
        ],
        0.093,
        C.gold
      );
    }
    cyl(g, 0.462, 0.462, 1.449, C.dark, 0, 1.602, 0.072, 12);
    for (let i = 0; i < 6; i++) cyl(g, 0.488, 0.488, 0.105, c, 0, 1.13 + i * 0.195, 0.072, 12);
    box(g, 0.97, 0.733, 0.38, C.hull, 0, 1.29, 0.731);
    vent(g, 0, 1.308, 0.932, 0.659, 4);
    const wheel = pivot(g, 0, 2.32, 0.072);
    cyl(wheel, 0.382, 0.382, 0.09, C.steel, 0, 0, 0);
    for (let i = 0; i < 5; i++) {
      const arm = group(wheel);
      arm.rotation.y = (i * TAU) / 5;
      box(arm, 0.122, 0.08, 0.29, C.ink, 0, 0.051, 0.183);
    }
    batch(wheel);
    return (t, on) => {
      if (on) wheel.rotation.y = t * 2.2;
    };
  }
  function burner(g, c) {
    Art.round(g, 1.66, 1.54, 1.382, 0.119, c, 0, 1.631, 0.031);
    for (const side of signs) {
      cyl(g, 0.22, 0.226, 1.94, C.steel, side * 0.564, 1.908, -0.462, 10);
      cyl(g, 0.248, 0.248, 0.261, C.dark, side * 0.564, 2.89, -0.462, 10);
      cyl(g, 0.189, 0.189, 0.102, C.black, side * 0.564, 2.999, -0.462, 10);
      for (let i = 0; i < 3; i++) box(g, 0.171, 0.12, 0.937, C.ink, side * 0.83, 1.419 + i * 0.256, 0.045);
    }
    stripes(g, 1.28, 0, 1.073, 0.74);
    const axle = pivot(g, 0, 1.774, 0.864);
    cyl(g, 0.601, 0.612, 0.28, C.dark, 0, 1.774, 0.748).rotation.x = PI / 2;
    cyl(g, 0.479, 0.479, 0.041, C.black, 0, 1.774, 0.893).rotation.x = PI / 2;
    for (let i = 0; i < 8; i++) {
      const blade = group(axle);
      blade.rotation.z = (TAU * i) / 8;
      box(blade, 0.124, 0.331, 0.078, C.hull, 0, 0.267, 0.08).rotation.y = 0.57;
    }
    ball(axle, 0.151, 0.151, 0.097, c, 0, 0, 0.105);
    batch(axle);
    const lamp = glow(g, 0xffb14c, 1.125, 0, 1.77, 1.025, 0.68);
    return (t, on) => {
      if (on) axle.rotation.z = -5 * t;
      lamp.visible = on;
    };
  }
  const models = {
    wind,
    geo,
    burner,
    miner,
    foundry,
    press,
    refinery,
    solar,
    merger: hub,
    splitter: hub,
    depot,
    relay,
  };
  function machine(parent, m, id = 0) {
    const g = group(parent),
      k = m.kind,
      c = paint[k];
    g.rotation.y = (PI / 2) * (m.turn || 0);
    if (k !== 'relay') base(g, k);
    const animate = models[k](g, c, m, id);
    if (Hop.machines[k].power || k === 'relay')
      mast(g, heights[k], k === 'relay' ? 0 : 0.89, k === 'relay' ? 0 : -0.89);
    if (m.level > 1)
      for (let j = 0; j < m.level; j++) box(g, 0.142, 0.138, 0.115, C.gold, (j - 1) * 0.215, 0.868, 1.029);
    batch(g);
    return { g, animate: animate || (() => {}) };
  }
  // Cargo models are shared across lanes. Each slot is reused when the next item arrives.
  const cargoModels = new Map();
  function cargoModel(item) {
    if (cargoModels.has(item)) return cargoModels.get(item);
    const g = group(),
      col = new T.Color(Hop.items[item].color).getHex();
    if (Hop.items[item].speed) {
      cyl(g, 0.321, 0.321, 0.564, col, 0, 0.296, 0, 10);
      for (const y of [0.082, 0.566]) cyl(g, 0.336, 0.336, 0.096, C.ink, 0, y, 0, 10);
      cyl(g, 0.197, 0.197, 0.099, C.hull, 0, 0.646, 0, 10);
      cyl(g, 0.141, 0.141, 0.051, col, 0, 0.715, 0, 10);
      box(g, 0.214, 0.233, 0.649, C.white, 0, 0.312, 0);
    } else if (item === 'ingot' || item === 'alloy') {
      const layers = item === 'ingot' ? 1 : 2;
      for (let j = 0; j < layers; j++)
        for (const s of signs) {
          const y = j * 0.186 + 0.093;
          box(g, 0.304, 0.167, 0.706, col, s * 0.165, y, 0);
          box(g, 0.213, 0.028, 0.613, C.white, s * 0.165, y + 0.084, 0);
        }
      if (layers === 2) box(g, 0.686, 0.384, 0.142, C.blue, 0, 0.191, 0);
    } else if (item === 'ore') {
      rock(g, 0.394, 0.32, 0.357, col, 0, 0.253, 0);
      rock(g, 0.191, 0.196, 0.237, 0xcf7351, 0.207, 0.214, 0.153);
      rock(g, 0.25, 0.198, 0.255, 0xffca91, -0.07, 0.439, -0.071);
    } else {
      for (const s of signs) {
        const c = group(g, s * 0.123, 0.22, 0.022);
        c.rotation.z = -s * 0.35;
        cyl(c, 0.176, 0.241, 0.385, col, 0, 0, 0, 5);
        cyl(c, 0.008, 0.178, s === 1 ? 0.276 : 0.46, col, 0, s === 1 ? 0.325 : 0.419, 0, 5);
      }
      rock(g, 0.162, 0.17, 0.177, C.white, -0.129, 0.166, 0.201);
    }
    const model = batch(g);
    model.geometry.userData.local = false;
    cargoModels.set(item, model);
    return model;
  }
  function docking(g, z, side, trim) {
    const dock = group(g, 0, 0, z);
    dock.rotation.y = side < 0 ? PI : 0;
    box(dock, 1.327, 0.851, 0.231, C.ink, 0, 0.906, 0);
    box(dock, 1.022, 0.676, 0.078, C.black, 0, 0.928, 0.144);
    for (const s of signs) box(dock, 0.161, 0.709, 0.265, trim, s * 0.61, 0.879, 0.096);
    box(dock, 1.34, 0.137, 0.318, C.white, 0, 1.309, 0.069);
    box(dock, 0.79, 0.078, 0.044, trim, 0, 1.303, 0.238);
  }
  // The preview, track mesh and individual cargo share one distance-to-pose function.
  function trackPose(path, tile, raised, p) {
    const end = path.length - 1,
      i = Math.min(end - 1, Math.floor(p));
    const a = path[i],
      b = path[i + 1],
      corner = Math.round(p),
      radius = 0.275;
    let dx = b.x - a.x,
      dz = b.z - a.z;
    let x = a.x + dx * (p - i),
      z = a.z + dz * (p - i);
    if (corner > 0 && corner < end && Math.abs(corner - p) < radius) {
      const v = path[corner],
        before = path[corner - 1],
        next = path[corner + 1];
      const ax = v.x - before.x,
        az = v.z - before.z,
        bx = next.x - v.x,
        bz = next.z - v.z;
      if (ax !== bx || az !== bz) {
        const angle = ((p - corner + radius) * PI) / (4 * radius),
          s = Math.sin(angle),
          c = Math.cos(angle);
        x = v.x + radius * (ax * (s - 1) + bx * (1 - c));
        z = v.z + radius * (az * (s - 1) + bz * (1 - c));
        dx = ax * c + bx * s;
        dz = az * c + bz * s;
      }
    }
    const distance = Math.min(p, end - p),
      incline = raised && end > 1;
    const u = incline ? Hop.clamp((distance - 0.3) / 0.416, 0, 1) : 0;
    const slope = u > 0 && u < 1 ? ((p < end * 0.5 ? 1 : -1) * 1.728) / (0.416 * tile) : 0;
    return {
      x: x * tile,
      y: 0.6 + u * 1.728,
      z: z * tile,
      yaw: Math.atan2(dx, dz),
      pitch: -Math.atan(slope),
    };
  }
  // Extrude a single stepped cross section along the rail. Sharing edge positions keeps bends watertight.
  function trackBody(g, path, tile, raised, trim, ghost, icon) {
    const end = path.length - 1,
      border = icon ? 0 : 0.26;
    const sections = [
      [-0.637, -0.24, C.ink],
      [-0.637, -0.162, C.hull],
      [-0.637, 0.035, trim],
      [-0.637, 0.104, trim],
      [-0.489, 0.104, C.steel],
      [-0.489, 0, 0x44576e],
      [0.489, 0, C.steel],
      [0.489, 0.104, trim],
      [0.637, 0.104, trim],
      [0.637, 0.035, C.hull],
      [0.637, -0.162, C.ink],
      [0.637, -0.24, C.dark],
    ];
    const points = [],
      colors = [],
      shades = sections.map((row) => new T.Color(row[2]));
    const ring = (p) => {
      const { x, y, z, yaw } = trackPose(path, tile, raised, p);
      return sections.map(([w, h]) => [x + w * Math.cos(yaw), y + h, z - w * Math.sin(yaw)]);
    };
    const samples = [border, end - border];
    for (let i = 1; i < end; i++) {
      for (let j = -4; j <= 4; j++) samples.push(i + (j * 0.275) / 4);
    }
    if (raised && end > 1) samples.push(0.3, 0.716, end - 0.3, end - 0.716);
    samples.sort((a, b) => a - b);
    let prev = ring(samples[0]);
    for (const p of samples.slice(1)) {
      const next = ring(p);
      for (let j = 0; j < sections.length; j++) {
        const k = (j + 1) % sections.length;
        points.push(...prev[j], ...next[j], ...next[k], ...prev[j], ...next[k], ...prev[k]);
        const { r, g, b } = shades[j];
        for (let n = 0; n < 6; n++) colors.push(r, g, b);
      }
      prev = next;
    }
    const geom = new T.BufferGeometry();
    geom.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geom.computeVertexNormals();
    geom.userData.local = true;
    const deck = Art.mesh(g, geom, ghost || C.snow);
    if (ghost) deck.castShadow = false;
    for (let i = 0; i < end; i++) {
      const { x, y, z, yaw, pitch } = trackPose(path, tile, raised, i + 0.5);
      const mark = group(g, x, y + 0.011, z);
      mark.rotation.set(pitch, yaw, 0, 'YXZ');
      for (const s of signs)
        box(mark, 0.374, 0.028, 0.091, ghost ? unlit(0xeaffff) : trim, s * 0.131, 0.01, 0).rotation.y =
          s * 0.59;
    }
    if (ghost) return;
    for (let i = border + 0.09; i < end - border; i += 0.1) {
      const { x, y, z, yaw, pitch } = trackPose(path, tile, raised, i);
      box(g, 0.967, 0.014, 0.052, C.ink, x, y + 0.002, z).rotation.set(pitch, yaw, 0, 'YXZ');
    }
  }
  function conveyor(parent, l, tile, icon = false) {
    const g = group(parent),
      trim = [C.gold, 0x59edee, 0xc9a8ff][l.level - 1],
      path = l.path;
    const end = path.length - 1;
    trackBody(g, path, tile, l.raised, trim, null, icon);
    if (!icon) {
      for (const p of [0, end]) {
        const { x, z, yaw } = trackPose(path, tile, l.raised, p);
        const side = p === 0 ? 1 : -1;
        const frame = group(g, x, 0, z);
        frame.rotation.y = yaw;
        docking(frame, 0.889 * side, side, side > 0 ? 0x67f7cc : 0x74caff);
      }
    }
    for (let i = icon ? 0.5 : 1; i < end; i++) {
      const { x, z, yaw } = trackPose(path, tile, l.raised, i);
      const stand = group(g, x, 0, z);
      stand.rotation.y = yaw;
      if (l.raised) {
        // Offset both feet to leave a full ground-level crossing below the trestle.
        box(stand, 2.08, 0.182, 1.006, C.ink, 0, 2.013, -0.338);
        for (const side of signs) {
          const w = 0.966 * side;
          box(stand, 0.206, 1.963, 0.23, C.hull, w, 1.022, -0.869);
          box(stand, 0.27, 0.328, 0.342, trim, w, 0.335, -0.869);
          box(stand, 0.449, 0.191, 0.429, C.ink, w, 0.095, -0.869);
          rod(stand, [w, 1.118, -0.868], [w, 2.033, 0.037], 0.083, C.steel);
        }
      } else {
        box(stand, 0.401, 0.379, 0.471, C.steel, 0, 0.211, 0);
        box(stand, 0.799, 0.151, 0.663, C.ink, 0, 0.097, 0);
      }
    }
    batch(g);
    const slots = [];
    function animate() {
      let count = 0;
      for (const c of l.cargo) {
        if (!icon && (c.p < 0.212 || end - c.p < 0.212)) continue;
        let slot = slots[count++];
        if (!slot) {
          slot = cargoModel(c.item).clone();
          slots.push(slot);
          g.add(slot);
        }
        slot.geometry = cargoModel(c.item).geometry;
        slot.visible = true;
        const pos = trackPose(path, tile, l.raised, c.p);
        slot.position.set(pos.x, pos.y + 0.024, pos.z);
        slot.rotation.set(pos.pitch, pos.yaw, 0, 'YXZ');
      }
      for (let i = count; i < slots.length; i++) slots[i].visible = false;
    }
    animate();
    return { g, animate };
  }
  function cables(parent, wires, tile) {
    const g = group(parent);
    const tip = (m) => {
      const [x, y, z] = socket(m);
      return [m.x * tile + x, y, m.z * tile + z];
    };
    const anchors = new Set();
    for (const [a, b] of wires) {
      const p = tip(a),
        q = tip(b);
      if (a === Hop.pod && !anchors.has(a)) {
        anchors.add(a);
        const stand = group(g, p[0], 0, p[2]);
        cyl(stand, 0.071, 0.124, 0.96, C.ink, 0, 0.5, 0, 8);
        mast(stand, p[1], 0, 0);
      }
      const sag = Math.min(0.822, Math.hypot(q[0] - p[0], q[2] - p[2]) * 0.061);
      const mid = p.map((x, i) => (x + q[i]) * 0.5);
      mid[1] -= sag;
      tube(g, [p, mid, q], 0.026, 0x27394f, 12);
    }
    batch(g, false, true);
    return g;
  }
  function guide(parent, path, tile, mat, raised) {
    const g = group(parent);
    trackBody(g, path, tile, raised, C.cyan, mat, false);
    return g;
  }
  root.Factory = { deposit, machine, conveyor, trackPose, cables, guide, paint, heights };
})(window);
