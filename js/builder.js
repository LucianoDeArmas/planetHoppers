/* The construction projector is a separate 3D view so walls never cut through the glove. */
(function (root) {
  'use strict';
  const { T, PI, group, box, round, cyl, torus, rod, ball, batch, unlit, decal } = Art;
  const colors = { ready: 0x53fff3, warning: 0xffc952, blocked: 0xff6559, recycle: 0xff9854 };

  function hologram() {
    return new T.ShaderMaterial({
      transparent: true,
      uniforms: { tint: { value: new T.Color(colors.ready) }, clock: { value: 0 } },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vView;
        varying float vHeight;
        void main() {
          vec4 world = modelMatrix * vec4(position, 1.);
          vec4 view = viewMatrix * world;
          vHeight = world.y;
          vNormal = normalMatrix * normal;
          vView = -view.xyz;
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vView;
        varying float vHeight;
        uniform vec3 tint;
        uniform float clock;
        void main() {
          vec3 n = normalize(vNormal);
          float rim = pow(1. - clamp(abs(dot(n,normalize(vView))),0.,1.),2.);
          float lambert = .53 + .23*dot(n,normalize(vec3(-.5,.86,.31)));
          float waves = .5 + .5*sin(85.*vHeight - 5.*clock);
          float scan = pow(.5 + .5*cos(2.5*vHeight-2.9*clock),28.);
          vec3 lit = tint * (lambert + .1*waves + .32*scan) + (.48*rim + .13*scan);
          gl_FragColor = vec4(lit,.49 + .24*rim + .14*waves + .1*scan);
          #include <colorspace_fragment>
        }`,
    });
  }
  function brackets(parent) {
    const g = group(parent),
      ink = new T.MeshBasicMaterial({ color: colors.ready });
    g.visible = false;
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        box(g, 0.52, 0.036, 0.066, ink, x * 1.295, 0, z * 1.52);
        box(g, 0.066, 0.036, 0.52, ink, x * 1.52, 0, z * 1.295);
        box(g, 0.066, 0.32, 0.066, ink, x * 1.52, 0.15, z * 1.52);
      }
    const arrow = group(g);
    for (const x of [-1, 1]) rod(arrow, [x * 0.39, 0.03, 1.18], [0, 0.03, 1.48], 0.06, ink);
    return { g, arrow, ink };
  }

  function projector() {
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(48, 1, 0.01, 10);
    const rig = group(scene),
      shell = group(rig);
    const key = new T.DirectionalLight(0xffedd2, 2.04);
    key.position.set(-3, 5, 2);
    scene.add(key, new T.HemisphereLight(0xe6f7ff, 0x99b7db, 1.92));
    const orange = 0xf77a1e,
      ivory = 0xe8eff1,
      navy = 0x23384d,
      rubber = 0x101f33,
      metal = 0x748ba0;
    const light = new T.MeshBasicMaterial({ color: colors.ready });
    const ring = (r, w, z, c, segments = 32) => torus(shell, r, w, c, 0, 0, z, segments);
    const axial = (parent, r1, r2, length, c, x, y, z, n = 24) => {
      const m = cyl(parent, r1, r2, length, c, x, y, z, n);
      m.rotation.x = PI / 2;
      return m;
    };
    // Pressurised cuff and articulated glove folded over a pistol grip.
    const glove = group(shell, 0.01, -0.221, 0.032);
    glove.rotation.x = 0.42;
    round(glove, 0.186, 0.295, 0.165, 0.032, rubber, 0, 0.065, 0);
    round(glove, 0.206, 0.134, 0.182, 0.046, navy, 0.01, -0.035, 0.03);
    for (let j = 0; j < 3; j++) {
      round(glove, 0.132, 0.046, 0.119, 0.02, j === 0 ? metal : navy, -0.065, 0.099 - j * 0.05, -0.054);
      round(glove, 0.087, 0.036, 0.122, 0.015, rubber, -0.079, 0.099 - j * 0.05, -0.056);
    }
    ball(glove, 0.054, 0.1, 0.06, ivory, -0.085, 0.041, 0.065).rotation.x = -0.49;
    cyl(glove, 0.124, 0.137, 0.092, navy, 0, -0.119, 0.038);
    cyl(glove, 0.136, 0.136, 0.039, orange, 0, -0.146, 0.038);
    cyl(glove, 0.134, 0.149, 0.26, ivory, 0, -0.293, 0.038);
    // An orange bumper, insulated spine and extendable scanning prongs.
    round(shell, 0.232, 0.197, 0.34, 0.045, rubber, 0, 0, -0.068);
    round(shell, 0.247, 0.183, 0.225, 0.038, ivory, 0, 0.009, -0.033);
    round(shell, 0.252, 0.193, 0.056, 0.029, orange, 0, 0.011, 0.059);
    round(shell, 0.218, 0.174, 0.096, 0.028, navy, 0, 0.002, 0.096);
    round(shell, 0.18, 0.134, 0.062, 0.02, metal, 0, 0.01, 0.13);
    round(shell, 0.17, 0.126, 0.058, 0.018, rubber, 0, 0.012, 0.14);
    axial(shell, 0.108, 0.089, 0.171, navy, 0, 0, -0.26);
    ring(0.1, 0.018, -0.201, orange);
    ring(0.098, 0.009, -0.232, light);
    ring(0.094, 0.013, -0.267, metal);
    ring(0.09, 0.009, -0.293, light);
    axial(shell, 0.082, 0.061, 0.058, orange, 0, 0, -0.352);
    for (const side of [-1, 1]) {
      const x = side * 0.089;
      round(shell, 0.072, 0.088, 0.267, 0.02, orange, x, 0.056, -0.291);
      round(shell, 0.058, 0.064, 0.215, 0.014, navy, x, 0.062, -0.356);
      round(shell, 0.061, 0.042, 0.062, 0.011, ivory, x, 0.075, -0.45);
      box(shell, 0.035, 0.011, 0.125, light, x, 0.094, -0.351);
      round(shell, 0.042, 0.046, 0.17, 0.012, metal, x, 0.103, -0.116);
      round(shell, 0.041, 0.014, 0.136, 0.005, rubber, x, 0.123, -0.116);
      for (let j = 0; j < 5; j++) box(shell, 0.02, 0.011, 0.037, navy, side * 0.122, 0.05 - j * 0.02, -0.017);
    }
    // The rear display mirrors the reticle colour and the selected tool.
    round(shell, 0.154, 0.102, 0.021, 0.008, 0x07172b, 0, 0.012, 0.167);
    for (const x of [-1, 1])
      for (const y of [-1, 1])
        axial(shell, 0.005, 0.005, 0.005, metal, x * 0.071, 0.011 + y * 0.048, 0.179, 8);
    const scanner = group(shell, 0, 0.052, -0.053);
    scanner.rotation.x = -0.18;
    round(scanner, 0.16, 0.112, 0.066, 0.012, navy, 0, 0.05, 0);
    round(scanner, 0.126, 0.077, 0.011, 0.005, rubber, 0, 0.055, 0.034);
    decal(scanner, 'PH  /  01', 0.114, 0.036, 0, 0.057, 0.041, '#d8f6ff');
    for (let j = -2; j <= 2; j++) box(shell, 0.016, 0.01, 0.006, light, j * 0.022, -0.017, 0.181);
    const glyph = group(shell, 0, 0.025, 0.18);
    for (const side of [-1, 1]) {
      box(glyph, 0.011, 0.036, 0.003, light, 0.05 * side, 0, 0);
      for (const top of [-1, 1]) box(glyph, 0.014, 0.006, 0.003, light, 0.04 * side, top * 0.016, 0);
    }
    box(glyph, 0.024, 0.024, 0.004, light, 0, 0, 0).rotation.z = PI / 4;
    batch(shell, false, false);
    let recoil = 0,
      open = 0;
    function render(renderer, dt, clock, aspect, result, moving, still) {
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      const narrow = aspect < 1.1;
      const k = Math.min(0.9, aspect * 0.7);
      const bob = still ? 0 : moving ? 0.014 * Math.sin(clock * 10) : 0.003 * Math.sin(clock * 2.3);
      open = still ? 1 : Math.min(1, open + dt * 5.8);
      recoil = Math.max(0, recoil - dt * 4.2);
      const flash = still ? 0 : Math.sin(PI * recoil);
      const offset = 0.274 + 0.021 * Math.min(1, Math.max(0, aspect - 1.9));
      rig.position.set(
        aspect * offset,
        -(narrow ? 0.265 : 0.274) + bob - 0.29 * (1 - open) ** 2,
        -1.004 + 0.039 * flash
      );
      rig.rotation.set(0.17 + 0.076 * flash + bob, 0.48, -0.135 + bob * 0.7);
      rig.scale.setScalar(k);
      light.color.setHex(colors[result] || colors.ready);
      light.color.lerp(unlit(0xffffff).color, flash * 0.8);
      const clear = renderer.autoClear;
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(scene, camera);
      renderer.autoClear = clear;
    }
    return {
      render,
      equip: () => {
        open = 0;
      },
      pulse: () => {
        recoil = 1;
      },
    };
  }
  root.Builder = { colors, hologram, brackets, projector };
})(window);
