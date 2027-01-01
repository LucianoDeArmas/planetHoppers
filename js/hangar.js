/* The interior of Haven, with a walkable deck and an orbital view. */
(function (root) {
  'use strict';
  const {
    T,
    PI,
    TAU,
    colors: C,
    group,
    mesh,
    box,
    round,
    cyl,
    ball,
    torus,
    rod,
    plane,
    glow,
    decal,
    unlit,
    batch,
    shadow,
    dispose,
    lighting,
  } = Art;
  const { clamp } = Hop;
  const smooth = (t) => {
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  };
  const floor = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const blue = unlit(0x80eaff),
    bar = unlit(0xe8faff),
    orange = unlit(0xff991d);
  function hangar() {
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(43, 1, 0.08, 110),
      cosmos = Cosmos(scene);
    const lights = lighting(scene, true);
    lights.sun.position.set(-8, 9, 5);
    lights.sun.intensity = 2.174;
    lights.rim.position.set(4, 5, -7);
    lights.rim.intensity = 2.32;
    lights.sky.intensity = 1.315;
    const deck = group(scene),
      hull = group(scene);
    const wall = 0x344862,
      plate = 0x667f9d,
      bright = 0xc3d5e8;
    const stripes = (g, x, y, z, count, w) => {
      for (let i = 0; i < count; i++)
        box(g, 0.12, 0.16, 0.071, C.ink, x + ((i - count / 2 + 0.5) * w) / count, y, z).rotation.z = -0.424;
    };
    // Inset deck plates, tie-down strips and perimeter lights.
    box(deck, 29, 0.22, 19, C.ink, 0, -0.248, 2.561);
    for (let x = -5; x <= 5; x++)
      for (let j = -2; j <= 4; j++) {
        const tx = x * 2.125,
          tz = j * 2.125;
        const tint = (x + j) % 2 ? 0x647d98 : 0x597490;
        box(deck, 2.077, 0.142, 2.077, tint, tx, -0.075, tz);
        for (const k of [-1, 1]) {
          box(deck, 0.406, 0.015, 0.063, 0x384d69, tx + 0.651 * k, 0, tz + 0.882 * k);
          box(deck, 0.081, 0.015, 0.081, plate, tx + 0.86 * k, 0, tz - 0.886 * k);
        }
      }
    for (const x of [-7.19, -2.877, 5.242, 7.01]) {
      box(deck, 0.251, 0.018, 14.08, C.ink, x, 0.01, 2.25);
      for (let j = 0; j < 22; j++)
        box(deck, 0.117, 0.024, 0.299, j % 5 === 2 ? blue : plate, x, 0.027, j * 0.634 - 4.245);
    }
    for (const x of [-2.471, -2.273, 5.541]) box(deck, 0.059, 0.012, 13.971, 0xffc340, x, 0.012, 2.172);
    for (let j = 0; j < 6; j++)
      for (const side of [-1, 1]) {
        const arrow = box(
          deck,
          0.382,
          0.024,
          0.086,
          0xffb231,
          1.977 + side * 0.144,
          0.028,
          2.163 + j * 0.633
        );
        arrow.rotation.y = -side * 0.531;
      }
    box(hull, 28, 1.25, 0.513, C.ink, 0, 0.491, -5.472);
    box(hull, 28, 0.13, 0.651, bright, 0, 1.188, -5.472);
    box(hull, 28, 0.11, 0.551, blue, 0, 1.043, -5.437);
    for (let j = -8; j <= 8; j++) {
      box(hull, 1.174, 0.689, 0.291, wall, j * 1.34, 0.608, -5.129);
      box(hull, 0.79, 0.134, 0.298, C.ink, j * 1.34, 0.756, -5.098);
      if (j % 2 === 0) box(hull, 0.611, 0.053, 0.315, bar, j * 1.34, 0.755, -5.09);
    }
    for (const i of [-2, -1, 0, 1, 2]) {
      const x = i * 6.749;
      const beam = group(hull, x - 1.589, 0, -5.476);
      box(beam, 0.544, 8.04, 0.562, wall, 0, 4, 0);
      box(beam, 0.329, 8.021, 0.294, bright, 0, 4, 0.193);
      for (const side of [-1, 1]) {
        rod(beam, [0, 2.373, 0.034], [side * 1.39, 1.159, 0], 0.21, wall);
        rod(beam, [0, 6.01, 0.017], [side * 1.96, 7.812, 0], 0.24, wall);
      }
      box(beam, 0.441, 1.99, 0.3, C.ink, 0, 1.753, 0.288);
      box(beam, 0.43, 0.503, 0.324, C.orange, 0, 2.229, 0.334);
      box(beam, 0.087, 0.531, 0.334, blue, 0, 1.584, 0.334);
    }
    box(hull, 30, 1.29, 1.55, C.ink, 0, 8.394, -5.721);
    for (const z of [-4.473, -0.631, 3.21]) {
      const roof = group(hull, 0, 0, z);
      box(roof, 26, 1.112, 1.171, C.ink, 0, 7.972, 0);
      box(roof, 25.81, 0.68, 0.21, plate, 0, 7.919, 0.597);
      for (let j = -3; j <= 3; j++) {
        box(roof, 2.563, 0.269, 0.369, wall, j * 3.269, 7.562, 0.415);
        box(roof, 2.154, 0.142, 0.268, bar, j * 3.269, 7.44, 0.521);
      }
      for (const side of [-1, 1]) {
        const frame = group(roof, side * 8.25, 0, 0);
        box(frame, 1.078, 7.973, 1.166, C.ink, 0, 3.825, 0);
        box(frame, 0.88, 7.181, 1.198, plate, 0, 3.612, 0);
        box(frame, 1.179, 1.495, 1.333, wall, 0, 0.724, 0);
        box(frame, 0.939, 0.55, 1.21, C.orange, 0, 2.355, 0);
        box(frame, 0.117, 2.219, 1.272, bar, 0, 4.578, 0);
        box(frame, 3.317, 0.782, 1.122, wall, -side * 0.988, 6.678, 0).rotation.z = -side * 0.785;
      }
    }
    for (const side of [-1, 1]) {
      box(hull, 1, 9, 15, C.ink, side * 9.275, 4, 1.2);
      for (let j = 0; j < 5; j++) {
        box(hull, 0.551, 2.523, 2.212, plate, 8.661 * side, 2.612, j * 2.369 - 4.072);
        box(hull, 0.64, 0.161, 1.963, blue, 8.654 * side, 2.431, j * 2.369 - 4.072);
      }
    }
    // Hatch with station markings.
    const bay = group(hull, -6.765, 0, -3.106);
    box(bay, 4.006, 6.717, 1.051, C.ink, 0, 3.331, 0);
    box(bay, 3.718, 6.266, 0.343, wall, 0, 3.288, 0.511);
    box(bay, 3.588, 1.621, 0.237, 0x213651, 0, 4.866, 0.642);
    decal(bay, 'BAY  01', 3.052, 0.831, 0, 4.931, 0.784, '#ecf6ff');
    box(bay, 3.707, 0.098, 0.253, orange, 0, 4.044, 0.631);
    for (const k of [-1, 1]) {
      box(bay, 1.442, 3.731, 0.356, plate, k * 0.761, 1.822, 0.577);
      box(bay, 1.42, 0.413, 0.406, C.orange, k * 0.761, 1.628, 0.58);
      box(bay, 0.953, 0.446, 0.478, C.ink, k * 0.761, 2.716, 0.61);
      box(bay, 0.787, 0.23, 0.487, 0x1d5a8c, k * 0.761, 2.718, 0.632);
    }
    // Cargo crates, consoles and the departure lift.
    for (const [x, z, y] of [
      [5.843, -2, 0],
      [7.527, -2, 0],
      [7.527, -2, 1.19],
      [6.517, -0.44, 0],
      [-6.135, 1.613, 0],
      [-7.359, 0.231, 0],
    ]) {
      const crate = group(hull, x, y, z);
      box(crate, 1.376, 1.098, 1.332, C.ink, 0, 0.57, 0);
      box(crate, 1.44, 0.881, 1.358, y ? C.orange : 0xc6d6ea, 0, 0.557, 0);
      box(crate, 0.766, 0.347, 1.397, C.ink, 0, 0.566, 0);
      for (const side of [-1, 1]) box(crate, 0.147, 1.225, 1.407, wall, 0.491 * side, 0.613, 0);
      box(crate, 0.366, 0.087, 1.425, blue, 0, 0.615, 0);
    }
    const console = group(hull, -3.975, 0, -0.463);
    console.rotation.y = 0.376;
    box(console, 2.21, 0.241, 1.545, C.dark, 0, 0.133, 0);
    box(console, 1.864, 1.186, 1.225, wall, 0, 0.743, 0);
    box(console, 2.264, 0.28, 1.618, bright, 0, 1.237, 0);
    const controls = group(console, 0, 1.627, -0.137);
    controls.rotation.x = -0.466;
    box(controls, 2.19, 1.199, 0.482, C.ink, 0, 0, 0);
    box(controls, 1.847, 0.931, 0.101, 0x053b63, 0, 0, 0.23);
    for (let j = 0; j < 5; j++)
      box(
        controls,
        0.391 + j * 0.121,
        0.054,
        0.101,
        j === 4 ? orange : blue,
        -0.548 + j * 0.061,
        0.29 - 0.143 * j,
        0.26
      );
    torus(controls, 0.27, 0.023, blue, 0.528, 0.012, 0.322);
    torus(controls, 0.179, 0.016, blue, 0.528, 0.012, 0.327);
    for (let j = 0; j < 8; j++)
      box(console, 0.166, 0.072, 0.156, j % 2 ? blue : orange, (-3.5 + j) * 0.228, 1.423, 0.643);
    box(console, 1.519, 0.186, 1.369, C.gold, 0, 0.877, 0);
    stripes(console, 0, 0.88, 0.712, 8, 1.425);
    const pad = group(hull, 2.251, 0, -1.194);
    cyl(pad, 2.412, 2.567, 0.349, C.dark, 0, 0.178, 0, 24);
    cyl(pad, 2.328, 2.411, 0.118, plate, 0, 0.389, 0, 24);
    cyl(pad, 2.139, 2.201, 0.116, wall, 0, 0.492, 0, 32);
    torus(pad, 2.187, 0.047, blue, 0, 0.538, 0, 64).rotation.x = PI / 2;
    torus(pad, 1.893, 0.054, C.gold, 0, 0.554, 0, 48).rotation.x = PI / 2;
    for (let j = 0; j < 24; j++) {
      const lamp = group(pad);
      lamp.rotation.y = (TAU * j) / 24;
      box(lamp, 0.262, 0.113, 0.112, j % 2 ? C.ink : orange, 0, 0.239, 2.446);
      box(lamp, 0.173, 0.051, 0.332, C.gold, 0, 0.536, 1.867);
    }
    for (let j = 0; j < 3; j++) box(pad, 1.372, 0.197, 0.306, plate, 0, 0.119 + j * 0.173, 2.867 - j * 0.269);
    for (const side of [-1, 1]) {
      const mast = group(pad, side * 2.071, 0, -1.347);
      box(mast, 0.529, 3.138, 0.728, C.ink, 0, 1.573, 0);
      box(mast, 0.61, 1.246, 0.756, C.orange, 0, 2.435, 0);
      box(mast, 0.648, 0.369, 0.781, bright, 0, 3.244, 0);
      box(mast, 0.406, 0.118, 0.786, orange, 0, 3.256, 0.015);
      glow(mast, 0xff8722, 1.32, 0, 3.256, 0.493);
      rod(mast, [0, 2.126, 0], [-side * 1.235, 2.126, 0.663], 0.117, plate);
    }
    batch(hull);
    batch(deck, false, true);
    const pod = Vehicles.pod(scene, false);
    pod.g.position.set(2.251, 0.567, -1.194);
    pod.g.scale.setScalar(1.482);
    const dockLight = glow(scene, 0x43cfff, 2.32, 2.244, 0.74, 0.788, 0.23);
    const astronaut = Pilot(scene, false);
    astronaut.g.scale.setScalar(0.504);
    const shade = shadow(scene, 2.61, 2.332);
    const player = { x: -0.798, z: 2.011, angle: 0.747 };
    const ray = new T.Raycaster(),
      point = new T.Vector3();
    let target = null;
    function tap(x, y) {
      ray.setFromCamera(new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera);
      if (ray.intersectObject(pod.g, true).length) return 'pod';
      if (ray.ray.intersectPlane(floor, point)) target = { x: point.x, z: point.z };
      return '';
    }
    function update(t, dt, aspect, keys, still, boarding = -1) {
      const narrow = aspect < 0.95;
      let [dx, dz] = keys;
      if (dx || dz) target = null;
      if (boarding >= 0) target = { x: 2.248, z: 1.078 };
      if (target) {
        dx = target.x - player.x;
        dz = target.z - player.z;
        if (Math.hypot(dx, dz) < 0.074) target = null;
      }
      const amount = Math.hypot(dx, dz),
        walk = amount > 0.074 && dt > 0;
      if (walk) {
        const speed = boarding >= 0 ? Math.max(3.6, amount * 5) : 3;
        const k = Math.min(amount, speed * dt) / amount;
        player.x = clamp(player.x + dx * k, narrow ? -0.958 : -5.06, narrow ? 2.4 : 4.961);
        player.z = clamp(player.z + dz * k, player.x > 0.008 && player.x < 4.67 ? 1.253 : 0.294, 3.122);
        player.angle = Math.atan2(dx, dz);
      }
      const jump = boarding < 0 ? 0 : smooth((boarding - 0.48) * 2.02);
      astronaut.g.position.set(
        player.x,
        1.236 + (walk ? 0.097 * Math.abs(Math.sin(t * 11)) : 0.012 * Math.sin(t * 2)) + jump * 1.55,
        player.z - jump * 1.09
      );
      astronaut.g.rotation.y = player.angle;
      astronaut.g.visible = shade.visible = jump < 0.808;
      astronaut.move(t, walk);
      shade.position.set(player.x, 0.04, player.z);
      dockLight.scale.setScalar(2.337 + 0.3 * Math.sin(t * 2));
      const aim = narrow ? 0.795 : 0,
        dist = narrow ? Math.max(11.34, 7.6 / aspect) : 11.317;
      camera.aspect = aspect;
      camera.position.set(
        aim + (still ? 0 : Math.sin(t * 0.258) * 0.276) + jump * 1.245,
        3.027 + jump * 0.329,
        dist - jump * 0.88
      );
      camera.lookAt(aim, 2.071, -0.452);
      camera.setViewOffset(
        innerWidth,
        innerHeight,
        0,
        innerHeight * (narrow ? 0.032 : 0.048),
        innerWidth,
        innerHeight
      );
      camera.updateMatrixWorld();
      cosmos.update(t, aspect, 0.8, -0.764, 1.446, 0.555);
    }
    return {
      scene,
      camera,
      tap,
      update,
      dispose() {
        cosmos.dispose();
        dispose(scene);
      },
    };
  }
  root.Hangar = hangar;
})(window);
