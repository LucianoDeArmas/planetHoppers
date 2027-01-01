(function (root) {
  'use strict';
  const {
    T,
    PI,
    TAU,
    colors: C,
    group,
    pivot,
    mesh,
    box,
    round,
    cyl,
    ball,
    torus,
    rod,
    tube,
    plane,
    glow,
    decal,
    unlit,
    batch,
    lighting,
    canvasMap,
  } = Art;
  function photovoltaic(parent, x, y, z, w, h) {
    const map = canvasMap('pv', 768, 384, (c, W, H) => {
      const tint = c.createLinearGradient(0, 0, W, H);
      tint.addColorStop(0, '#183a8b');
      tint.addColorStop(0.46, '#235398');
      tint.addColorStop(0.65, '#4473c6');
      tint.addColorStop(1, '#1f3b82');
      c.fillStyle = tint;
      c.fillRect(0, 0, W, H);
      for (let i = 0; i < 24; i++)
        for (let j = 0; j < 12; j++) {
          c.fillStyle = (i + 2 * j) % 5 === 0 ? '#14265965' : '#1c3a7a22';
          c.fillRect(32 * i, 32 * j, 31, 31);
        }
      for (let i = 0; i <= 24; i++) {
        c.fillStyle = i % 6 ? '#adc9ff9d' : '#9dbef1';
        c.fillRect(i * 32, 0, i % 6 ? 1 : 5, H);
        if (i <= 12) c.fillRect(0, i * 32, W, i % 6 ? 1 : 5);
      }
      c.strokeStyle = '#fdb643';
      c.lineWidth = 9;
      c.strokeRect(0, 0, W, H);
    });
    const mat = new T.MeshPhongMaterial({ map, shininess: 33, specular: 0x5396dc, side: T.DoubleSide });
    mat.userData.local = true;
    const frame = group(parent, x, y, z);
    box(frame, w + 0.1, h + 0.09, 0.11, C.ink, 0, 0, -0.06);
    plane(frame, w, h, mat, 0, 0, 0.002);
    for (const s of [-1, 1]) box(frame, w + 0.06, 0.045, 0.065, C.hull, 0, (s * h) / 2, 0.008);
    return frame;
  }
  function station(parent) {
    const s = group(parent);
    // Two solar wings on an open, cross-braced truss.
    for (const side of [-1, 1]) {
      const truss = group(s);
      truss.rotation.y = side === 1 ? 0 : PI;
      for (const y of [-0.22, 0.22])
        for (const z of [-0.22, 0.22]) rod(truss, [0, y, z], [8.1, y, z], 0.054, C.hull);
      for (let i = 0; i < 15; i++) {
        const x = 0.5 + i * 0.5;
        for (const dz of [-1, 1])
          rod(truss, [x, 0.22, 0.22 * dz], [x + 0.5, -0.22, 0.22 * dz], 0.032, C.steel);
        rod(truss, [x, -0.22, 0.22], [x + 0.5, 0.22, 0.22], 0.035, C.hull);
        if (i % 3 === 0) box(truss, 0.13, 0.6, 0.59, C.orange, x, 0, 0);
      }
      for (const x of [2.35, 4.82, 7.31]) {
        const hub = group(s, x * side, 0, 0);
        hub.rotation.z = PI / 2;
        cyl(hub, 0.4, 0.4, 0.54, C.white, 0, 0, 0, 12);
        cyl(hub, 0.419, 0.419, 0.13, C.ink, 0, 0.08, 0, 12);
      }
      const arms = group(s, side * 5.65, 0, 0);
      arms.rotation.x = 0.2;
      arms.rotation.y = -0.22;
      for (const sign of [-1, 1]) {
        rod(arms, [0, 0, 0], [0, sign * 3.87, 0], 0.077, C.gold);
        for (const y of [1.33, 3.32]) {
          photovoltaic(arms, 0, sign * y, 0, 5.52, 1.81);
          box(arms, 0.066, 1.85, 0.08, C.hull, 0, sign * y, 0.08);
        }
      }
      const module = group(s, side * 1.79, 0, 0);
      module.rotation.z = PI / 2;
      cyl(module, 0.62, 0.62, 1.31, C.white, 0, 0, 0);
      for (const k of [-1, 1]) {
        cyl(module, 0.644, 0.644, 0.102, C.ink, 0, k * 0.5, 0);
        cyl(module, 0.653, 0.653, 0.14, C.orange, 0, k * 0.36, 0);
      }
      const beacon = ball(s, 0.109, 0.11, 0.109, unlit(0xff693e), side * 8.5, 0.19, 0.05);
      glow(s, 0xff4824, 1.26, ...beacon.position.toArray());
    }
    const lab = group(s);
    lab.rotation.x = 0.89;
    cyl(lab, 1.28, 1.28, 3.65, C.snow, 0, 0, 0, 32);
    for (let i = 0; i < 16; i++) {
      const p = group(lab);
      p.rotation.y = (i * TAU) / 16;
      box(p, 0.39, 1.5, 0.19, i % 3 ? C.hull : C.white, 0, -0.2, 1.239);
      box(p, 0.401, 0.38, 0.205, C.dark, 0, 0.846, 1.199);
      box(p, 0.28, 0.186, 0.23, unlit(0x9deaff), 0, 0.848, 1.206);
    }
    for (const k of [-1, 1]) {
      cyl(lab, 1.354, 1.354, 0.23, C.ink, 0, k * 1.57, 0, 32);
      cyl(lab, 1.365, 1.365, 0.33, C.orange, 0, k * 1.304, 0, 32);
      cyl(lab, 1.401, 1.401, 0.11, C.hull, 0, k * 1.778, 0, 32);
      cyl(lab, k > 0 ? 0.91 : 1.29, k > 0 ? 1.29 : 0.91, 0.62, C.white, 0, k * 2.113, 0);
      cyl(lab, 0.863, 0.863, 0.26, C.ink, 0, k * 2.5, 0);
      cyl(lab, 0.732, 0.732, 0.33, C.steel, 0, k * 2.69, 0);
      cyl(lab, 0.821, 0.821, 0.236, C.hull, 0, k * 2.832, 0);
      cyl(lab, 0.604, 0.604, 0.245, C.dark, 0, k * 2.857, 0);
      torus(lab, 0.499, 0.038, unlit(0x68edff), 0, k * 2.984, 0).rotation.x = PI / 2;
      for (let i = 0; i < 8; i++) {
        const p = group(lab);
        p.rotation.y = (i * PI) / 4;
        box(p, 0.15, 0.267, 0.154, C.ink, 0, k * 2.841, 0.759);
      }
    }
    const mast = group(s, 0.75, 0.74, -0.36);
    rod(mast, [0, 0, 0], [0, 2.143, 0], 0.088, C.hull);
    const dish = group(mast, 0, 1.875, 0);
    dish.rotation.z = -0.73;
    dish.rotation.x = 0.3;
    cyl(dish, 0.964, 0.17, 0.46, C.hull, 0, 0, 0);
    cyl(dish, 0.93, 0.93, 0.035, C.white, 0, 0.23, 0);
    rod(dish, [0, 0, 0], [0, 0.9, 0], 0.041, C.ink);
    ball(dish, 0.108, 0.12, 0.108, C.orange, 0, 0.86, 0);
    for (const k of [-1, 1]) rod(dish, [k * 0.7, 0.24, 0], [0, 0.84, 0], 0.021, C.steel);
    batch(s);
    return s;
  }
  function orbit() {
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(34.708, 1, 0.1, 120);
    camera.position.set(0, 0, 16);
    const sky = Cosmos(scene),
      lights = lighting(scene, true);
    const dock = station(scene),
      hero = Pilot(scene, true);
    const tether = group(scene);
    let cord = null,
      px = 0,
      py = 0;
    const nodes = Array.from({ length: 7 }, () => new T.Vector3());
    const path = new T.CatmullRomCurve3(nodes);
    function update(t, a, pointer, still) {
      const portrait = a < 0.94;
      camera.aspect = a;
      camera.updateProjectionMatrix();
      px += (pointer.x - px) * 0.04;
      py += (pointer.y - py) * 0.04;
      if (still) {
        t = 0.48;
        px = 0;
        py = 0;
      }
      const k = Math.min(1, a / 1.37);
      const hx = portrait ? 0.56 : 0.697,
        hy = portrait ? (a > 0.527 ? 0.377 : 0.405) : 0.542;
      const ht = portrait ? Math.min(0.812, a * 1.194) : 1.255 * k;
      hero.g.position.set(
        (hx - 0.5) * a * 10 + Math.sin(t * 0.54) * 0.078 + px * 0.12,
        (0.5 - hy) * 10 + 0.1 * Math.sin(t * 0.837) + py * 0.06,
        0
      );
      hero.g.scale.setScalar(ht);
      hero.g.rotation.set(
        0.015 + Math.sin(t * 0.45) * 0.054,
        -0.407 + 0.08 * Math.cos(t * 0.61) + 0.036 * px,
        -0.278 + 0.041 * Math.sin(t * 0.59)
      );
      hero.move(t);
      const sx = portrait ? 0.734 : 0.849,
        sy = portrait ? 0.18 : 0.168;
      dock.position.set(
        (sx - 0.5) * a * 16.875 - px * 0.22,
        (0.5 - sy) * 16.875 + 0.084 * Math.sin(t * 0.254) - py * 0.23,
        -11
      );
      dock.rotation.set(-0.126 + 0.042 * Math.sin(t * 0.224), -0.443, 0.346 + 0.022 * Math.sin(t * 0.28));
      dock.scale.setScalar(portrait ? a * 0.77 : 0.773 * k);
      hero.g.updateMatrixWorld();
      dock.updateMatrixWorld();
      nodes[0].set(0.866, -0.32, -0.686).applyMatrix4(hero.g.matrixWorld);
      nodes[1].copy(nodes[0]).add(new T.Vector3(ht * 0.75, -ht * 0.57, -0.7));
      nodes[2].copy(nodes[0]).add(new T.Vector3(ht * 2.83, -ht * 0.92, -1.58));
      nodes[3].copy(nodes[0]).add(new T.Vector3(ht * 4.42, ht * (0.39 + Math.sin(t * 0.49) * 0.21), -3.8));
      nodes[6].set(0.37, -0.16, 1.05).applyMatrix4(dock.matrixWorld);
      nodes[5].copy(nodes[6]).add(new T.Vector3(1.88 * ht, -ht * 1.55, 1.82));
      nodes[4]
        .copy(nodes[3])
        .lerp(nodes[5], 0.49)
        .add(new T.Vector3(-0.71 * ht, ht * 0.81, -0.8));
      const geo = new T.TubeGeometry(path, 72, 0.045 * ht, 8, false);
      if (!cord) cord = mesh(tether, geo, 0xe0e4e5);
      else {
        cord.geometry.dispose();
        cord.geometry = geo;
      }
      sky.update(t, a, portrait ? 1.27 : 0.989, portrait ? -0.33 : -0.902, portrait ? 1.04 : 1.526);
      lights.sun.target.position.copy(hero.g.position);
      lights.sun.target.updateMatrixWorld();
    }
    return { scene, camera, update, sky, dock, hero };
  }
  root.Orbit = orbit;
  root.Station = station;
  root.Photovoltaic = photovoltaic;
})(window);
