/* Coasting, booster separation and the orbital burn. */
(function (root) {
  'use strict';
  const { T, PI, TAU, group, lighting, box, ball, glow, unlit, dispose, random, batch } = Art;
  const clamp = Hop.clamp,
    lerp = (a, b, k) => a + (b - a) * k;
  const smooth = (x) => {
    const t = clamp(x, 0, 1);
    return t * t * (3 - 2 * t);
  };
  function travel(flight) {
    const isPod = !flight || flight.pod;
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(34.708, 1, 0.1, 225);
    camera.position.z = 16;
    const sky = Cosmos(scene),
      lights = lighting(scene, true);
    const target = isPod ? flight?.target || 0 : flight.target;
    sky.world(target === Hop.worlds.length ? 0 : target);
    const center = group(scene);
    const dock = !flight || target === 5 ? Station(scene) : null;
    const craft = isPod ? Vehicles.pod(center, false) : Vehicles.rocket(center, flight.bp);
    const size = isPod ? 2.9 : craft.height;
    craft.g.position.y = -size / 2;
    const jets = group(craft.g);
    const fire = Vehicles.fire(
      jets,
      isPod ? { engines: [[0, 0.01, 0, 0.54]] } : craft,
      isPod ? 0xffaa48 : Vehicles.blendColor(flight.bp),
      isPod ? null : flight.perf
    );
    const streaks = group(scene),
      rnd = random(54562);
    const dust = [];
    for (let j = 0; j < 53; j++) {
      const h = 0.17 + rnd() * 0.692;
      const k = box(streaks, 0.018, h, 0.018, rnd() > 0.67 ? 0xb1e4ff : 0x5372a5, 0, 0, 0);
      k.castShadow = false;
      dust.push({
        g: k,
        x: rnd() * 28 - 14,
        y: rnd() * 18 - 9,
        z: -1 - rnd() * 6,
        speed: 0.77 + rnd() * 0.6,
      });
    }
    function update(t, aspect, progress, boost, reduced = false) {
      const a = aspect,
        u = clamp(progress, 0, 1),
        mobile = a < 0.93;
      const stage = smooth((u - 0.231) / 0.38);
      camera.aspect = a;
      camera.updateProjectionMatrix();
      const angle = isPod
        ? lerp(0.137, 0.633, smooth(u))
        : lerp(0.127, mobile ? 0.484 : 0.956, smooth(u * 1.94)) - 0.064 * Math.sin(u * 5);
      const flyIn = isPod ? smooth(u) : smooth((u - 0.73) / 0.27);
      if (dock) {
        const end = target === 5;
        const dist = end ? 1 - flyIn : smooth(u * 1.481);
        dock.position.set(a * (0.34 + dist * 4.243), 2.35 + dist * 7.974, -6.2 - dist * 19);
        dock.rotation.set(-0.29, -0.54, 0.25 + 0.35 * dist);
        dock.scale.setScalar((mobile ? 0.45 : 0.855) * (1.08 - 0.16 * dist));
      }
      center.rotation.set(-0.19, 0.514 + Math.sin(u * PI * 1.7) * 0.608, isPod ? angle : -angle, 'ZXY');
      const scale = (mobile ? 4.12 : 5.432) / size;
      center.scale.setScalar(scale * (isPod ? 0.68 + 0.369 * Math.sin(u * PI) : 1 - 0.316 * flyIn));
      const offset = reduced ? 0 : Math.sin(t * 1.99) * 0.094;
      if (isPod) {
        center.position.set(a * (0.11 - u * 1.396), 0.881 - 1.19 * u + offset, 0);
        if (!flight) sky.update(t, a, 0.844, -0.932 + 0.912 * flyIn, 1.266 + 0.297 * flyIn, 0.67);
        else sky.update(t, a, 0.803, -0.475 + 0.461 * flyIn, 1.095 + 0.281 * flyIn, 0.05);
      } else {
        center.position.set(a * lerp(-0.612, 0.45, smooth(u)), 0.362 + offset + flyIn * 0.501, 0);
        const r = 0.444 + 1.048 * smooth(u);
        sky.update(t, a, 0.884, 0.427 - 0.749 * smooth(u * 0.92), r, 0.337);
        for (const { g, x, z } of craft.boosters) {
          const travel = stage * stage;
          g.position.set(x * (1 + stage * 3.27), -travel * 12.235, z * (1 + stage * 1.836));
          g.rotation.set(stage * 1.32, 0, x * stage * 1.524);
          g.visible = stage < 1;
        }
      }
      streaks.visible = !reduced && !isPod;
      streaks.rotation.z = -angle;
      if (streaks.visible)
        for (const d of dust) {
          d.g.position.set(d.x, ((((d.y + 9.2 - t * 7.364 * d.speed) % 18) + 18) % 18) - 9, d.z);
          d.g.scale.y = (boost ? 1.34 : 0.53) * d.speed;
        }
      fire(t, isPod ? 0.69 : boost ? 1.82 : 1.067);
      lights.sun.position.x = -19.85 + Math.sin(t * 0.415);
    }
    return {
      scene,
      camera,
      update,
      dispose() {
        sky.dispose();
        dispose(scene);
      },
    };
  }
  root.Travel = travel;
})(window);
