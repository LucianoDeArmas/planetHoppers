/* Each landing site has a flat work area, a rim of landmarks and a distant range. */
(function (root) {
  'use strict';
  const { T, PI, TAU, random, group, mesh, box, cyl, ball, torus, rock, rod, shadow, unlit, glow, batch } =
    Art;
  const palettes = [
    {
      turf: 0x85bf62,
      edge: 0x54a46b,
      soil: 0xb18c6d,
      stone: 0x768995,
      peak: 0x608994,
      tip: 0xeaf4ee,
      water: 0x229eb6,
      sky: 0x397ddd,
      haze: 0xc2ebff,
      leaf: 0x177c64,
      fruit: 0xb5db45,
      moon: 0xff9b69,
      sun: 0xffeccc,
    },
    {
      turf: 0xd17b51,
      edge: 0x993f32,
      soil: 0x713f46,
      stone: 0x865056,
      peak: 0x944d42,
      tip: 0xe08553,
      water: 0xf94a19,
      sky: 0x492e52,
      haze: 0xffb581,
      leaf: 0x622d3b,
      fruit: 0xffb536,
      moon: 0xffcab3,
      sun: 0xffc183,
    },
    {
      turf: 0xcbebed,
      edge: 0x90c6de,
      soil: 0x79aec2,
      stone: 0x637799,
      peak: 0x6d94b7,
      tip: 0xf2ffff,
      water: 0x4c96be,
      sky: 0x244892,
      haze: 0xc9f3ff,
      leaf: 0x387891,
      fruit: 0x90fefa,
      moon: 0xffda95,
      sun: 0xfff4e6,
    },
    {
      turf: 0x8271ae,
      edge: 0x52508d,
      soil: 0x443165,
      stone: 0x574f81,
      peak: 0x654987,
      tip: 0xca7ca3,
      water: 0x775dda,
      sky: 0x1a1249,
      haze: 0xf7a4cf,
      leaf: 0x41246c,
      fruit: 0xf888e1,
      moon: 0x5ef3d4,
      sun: 0xffd6ec,
    },
    {
      turf: 0xe5b44f,
      edge: 0xc28231,
      soil: 0xb5773e,
      stone: 0xbd8251,
      peak: 0xb67566,
      tip: 0xffde92,
      water: 0x27afa6,
      sky: 0x2089c3,
      haze: 0xffefbe,
      leaf: 0x648e37,
      fruit: 0xffe98e,
      moon: 0xb3b3ff,
      sun: 0xffebaa,
    },
  ];
  function skyDome(scene, p, id) {
    const mat = new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: new T.Color(p.sky) },
        horizon: { value: new T.Color(p.haze) },
        glare: { value: new T.Color(p.sun) },
      },
      vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
        varying vec3 d;
        uniform vec3 top;
        uniform vec3 horizon;
        uniform vec3 glare;
        void main(){
          vec3 n=normalize(d);
          float u=smoothstep(-.1,.71,n.y);
          vec3 color=mix(horizon,top,pow(u,.46));
          color=mix(color,top*.34,smoothstep(.62,1.,n.y));
          float sun=max(0.,dot(n,normalize(vec3(-.62,.44,-.82))));
          color=mix(color,glare,pow(sun,9.)*.48);
          color+=glare*(pow(sun,160.)*.94+smoothstep(.998,.9984,sun)*3.);
          gl_FragColor=vec4(color,1.);
          #include <colorspace_fragment>
        }`,
    });
    mat.userData.local = true;
    const sky = mesh(
      scene,
      Art.geom('dome', () => new T.SphereGeometry(266, 48, 24)),
      mat
    );
    sky.castShadow = sky.receiveShadow = false;
    sky.renderOrder = -80;
    const moon = group(scene);
    const planetMat = new T.ShaderMaterial({
      uniforms: {
        base: { value: new T.Color(p.moon) },
        air: { value: new T.Color(p.haze) },
        striped: { value: id % 2 ? 0 : 1 },
      },
      vertexShader: `varying vec3 n;varying vec3 pt;void main(){pt=position;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
        varying vec3 n;
        varying vec3 pt;
        uniform vec3 base;
        uniform vec3 air;
        uniform float striped;
        void main() {
          vec3 nn=normalize(n);float k=pt.y+.027*sin(pt.z*12.+pt.y*8.);
          float pattern=sin(k*18.+.6*sin(k*43.))*.06+sin(k*32.)*.036+smoothstep(.71,.8,sin(k*24.))*.11;
          vec3 col=base*(1.+pattern*striped);
          float sun=smoothstep(-.3,1.,dot(nn,vec3(-.63,.66,.27)));
          col=mix(base*.23,col,sun);
          col=mix(col,air,.27+.32*pow(1.-max(.0,nn.z),3.));
          gl_FragColor=vec4(col,1.);
          #include <colorspace_fragment>
        }`,
    });
    planetMat.userData.local = true;
    const globe = ball(moon, 12.6, 12.6, 12.6, planetMat, 0, 0, 0, 48);
    globe.castShadow = globe.receiveShadow = false;
    if (id !== 1)
      for (const [r, R, op] of [
        [15, 15.7, 0.34],
        [16.3, 18.7, 0.6],
        [18.83, 19.81, 0.5],
        [20.1, 20.6, 0.74],
      ]) {
        const mat = new T.MeshBasicMaterial({
          color: 0xffecd2,
          transparent: true,
          opacity: op,
          side: T.DoubleSide,
          fog: false,
          depthWrite: false,
        });
        mat.userData.local = true;
        const ring = mesh(
          moon,
          Art.geom('ring' + r, () => new T.RingGeometry(r, R, 100)),
          mat
        );
        ring.rotation.x = 1.317;
        ring.castShadow = ring.receiveShadow = false;
      }
    return (camera, yaw) => {
      sky.position.copy(camera.position);
      moon.position
        .copy(camera.position)
        .add(new T.Vector3(-Math.sin(yaw - 0.28) * 98, 18.3, -Math.cos(yaw - 0.28) * 98));
      moon.rotation.set(-0.05, yaw - 0.28, 0.275, 'YXZ');
    };
  }
  function height(x, z) {
    const d = Math.max(Math.abs(x) / 23.64, Math.abs(z) / 16.93);
    const f = Math.min(1, Math.max(0, (d - 1) * 1.31));
    const v =
      0.68 * Math.sin(x * 0.26 + z * 0.08) +
      0.48 * Math.cos(z * 0.42 - x * 0.08) +
      0.31 * Math.sin((x + z) * 0.343);
    return (1.33 + v) * f * 0.56 - Math.max(0, d - 1.44) * 3.4;
  }
  function surface(g, p, rnd, id) {
    const positions = [],
      colors = [],
      grass = new T.Color(p.turf),
      rim = new T.Color(p.edge);
    function vert(i, j) {
      const x = (i + (rnd() - 0.5) * 0.81) * 1.93,
        z = (j + (rnd() - 0.5) * 0.81) * 1.93;
      return [x, height(x, z), z];
    }
    function tri(a, b, c) {
      const x = (a[0] + b[0] + c[0]) / 3,
        z = (a[2] + b[2] + c[2]) / 3;
      const d = Math.max(Math.abs(x) / 23.64, Math.abs(z) / 16.93);
      const pat =
        0.078 * Math.sin(x * 0.583 + z * 0.288) +
        0.074 * Math.cos(z * 0.83 - x * 0.231) +
        0.079 * Math.sin(x * 0.94 + z * 0.439);
      const mix = Math.min(1, Math.max(0, pat + 0.19 + (d - 0.8) * 0.98 + rnd() * 0.178));
      const color = grass
        .clone()
        .lerp(rim, mix)
        .multiplyScalar(0.935 + rnd() * 0.097 + pat * 0.088);
      positions.push(...a, ...b, ...c);
      for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
    }
    const grid = [];
    for (let i = 0; i <= 42; i++) {
      const row = [];
      grid.push(row);
      for (let j = 0; j <= 38; j++) {
        row.push(vert(i - 21, j - 19));
        if (i && j) {
          const a = grid[i - 1][j - 1],
            b = grid[i - 1][j],
            c = row[j],
            d = row[j - 1];
          if (rnd() > 0.5) {
            tri(a, b, c);
            tri(c, d, a);
          } else {
            tri(a, b, d);
            tri(b, c, d);
          }
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.userData.local = true;
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mat = new T.MeshLambertMaterial({ vertexColors: true });
    mat.userData.local = true;
    const ground = mesh(g, geo, mat);
    ground.castShadow = false;
    const lake = cyl(g, 149, 149, 0.15, p.water, 0, -1.202, 0, 80);
    lake.castShadow = false;
    return ground;
  }
  const ridgeMat = new T.MeshPhongMaterial({ vertexColors: true });
  function mountain(parent, p, id, w, h, rnd) {
    const bands = [],
      positions = [],
      colors = [],
      sides = 9;
    const rock = new T.Color(p.peak),
      snow = new T.Color(p.tip);
    const dx = (rnd() - 0.5) * w * 0.83,
      dz = (rnd() - 0.5) * w * 0.44,
      top = id === 1 ? 0.29 : id === 3 ? 0.11 : 0.024;
    const facets = Array.from({ length: sides }, (_, j) => ({
      angle: ((j + (rnd() - 0.5) * 0.46) / sides) * TAU,
      length: 0.56 + rnd() * 0.69,
      cap: (id === 2 ? 0.51 : 0.72) + rnd() * 0.19,
    }));
    for (let row = 0; row < 5; row++) {
      const ring = [];
      for (let j = 0; j < sides; j++) {
        const f = facets[j],
          k = [0, 0.19 + rnd() * 0.22, 0.46 + rnd() * 0.134, f.cap, 1][row];
        const r = w * (1 - (1 - top) * k) * f.length * (0.864 + rnd() * 0.287);
        ring.push([dx * k + r * Math.cos(f.angle), k * h, dz * k + r * Math.sin(f.angle) * 0.821]);
      }
      bands.push(ring);
    }
    function tri(a, b, c, color) {
      positions.push(...a, ...b, ...c);
      color = color.clone().multiplyScalar(0.87 + rnd() * 0.257);
      for (let i = 0; i < 3; i++) color.toArray(colors, colors.length);
    }
    for (let j = 0; j < sides; j++) {
      const n = (j + 1) % sides;
      for (let k = 0; k < 4; k++) {
        const lo = bands[k],
          hi = bands[k + 1],
          color = k === 3 ? snow : rock;
        tri(lo[j], hi[j], hi[n], color);
        tri(lo[j], hi[n], lo[n], color);
      }
      tri(bands[4][j], [dx, h * 1.02, dz], bands[4][n], snow);
    }
    const geo = new T.BufferGeometry();
    geo.userData.local = true;
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    mesh(parent, geo, ridgeMat);
  }
  function landscape(scene, id) {
    const p = palettes[id],
      rnd = random(284 + id * 37612);
    const sky = skyDome(scene, p, id);
    const terrain = group(scene),
      decor = group(terrain),
      distance = group(terrain),
      clouds = group(scene);
    surface(terrain, p, rnd, id);
    scene.fog = new T.Fog(p.haze, 36, 112);
    const stone = new T.Color(p.stone),
      leaf = new T.Color(p.leaf),
      grass = new T.Color(p.turf);
    function hue(base, amount = 0.25) {
      return base
        .clone()
        .multiplyScalar(1 - amount / 2 + rnd() * amount)
        .getHex();
    }
    // Two irregular ridgelines leave open channels between the foothills.
    const peaks = random(2981 + id);
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 35; i++) {
        const a = (TAU * (i + rnd() * 0.48)) / 35,
          r = 49 + j * 23 + rnd() * 13;
        const large = j === 1 || i % 7 === 0;
        const x = Math.cos(a) * r,
          z = Math.sin(a) * r;
        const block = group(distance, x, -3.15, z);
        block.rotation.y = rnd() * TAU;
        const h = large ? 6 + rnd() ** 1.37 * 15 : 3 + rnd() * 4,
          w = 9 + rnd() * 13;
        mountain(block, p, id, w, h, peaks);
        if (large) rock(block, 6 + rnd() * 5, h * 0.27, 6, p.peak, -w * 0.54, 1, w * 0.223);
      }
    for (let i = 0; i < 142; i++) {
      const a = rnd() * TAU,
        r = 26 + rnd() * 23;
      const x = Math.cos(a) * r,
        z = Math.sin(a) * r;
      const s = rnd() ** 2 * 2.5 + 0.486;
      const b = rock(distance, s * 1.51, s * (0.45 + rnd() * 0.418), s, hue(stone), x, -0.981, z);
      b.rotation.y = rnd() * PI;
    }
    function tree(x, y, z, k) {
      const t = group(decor, x, y, z);
      t.scale.setScalar(k);
      t.rotation.y = rnd() * PI;
      if (id === 1 || id === 3) {
        for (let j = 0; j < 3; j++) {
          const pipe = group(t, j * 0.356 - 0.341, 0, 0);
          pipe.rotation.z = (1 - j) * 0.217;
          const h = (j === 1 ? 2.34 : 1.22) + rnd();
          cyl(pipe, 0.27, 0.491, h, hue(leaf), 0, h * 0.45, 0, 5);
          cyl(pipe, 0.05, 0.275, h * 0.267, p.fruit, 0, h * 1.08, 0, 5);
        }
      } else if (id === 4) {
        cyl(t, 0.113, 0.304, 2.54, p.soil, 0, 1.184, 0, 6);
        for (let i = 0; i < 6; i++) {
          const b = group(t, 0, 2.13, 0);
          b.rotation.y = (i * PI) / 3;
          rock(b, 0.844, 0.302, 0.369, hue(leaf), 0.436, 0.12, 0).rotation.z = 0.324;
        }
      } else {
        cyl(t, 0.143, 0.279, 1.313, p.soil, 0, 0.48, 0, 7);
        for (let j = 0; j < 3; j++) {
          const r = 1.016 - j * 0.179,
            h = j * 0.65 + 1.42;
          cyl(t, 0.035, r, 1.742, hue(leaf, 0.44), 0, h, 0, 7);
          if (id === 2) cyl(t, 0.04, r * 0.77, 1.387, p.tip, 0, h + 0.241, 0, 7);
        }
      }
    }
    for (let i = 0; i < 110; i++) {
      const a = rnd() * TAU,
        r = 23 + rnd() * 31;
      const shimmer = box(
        distance,
        1 + rnd() * 3.56,
        0.024,
        0.092,
        p.haze,
        Math.cos(a) * r,
        -1.116,
        Math.sin(a) * r
      );
      shimmer.rotation.y = rnd() * 0.2;
    }
    for (let i = 0; i < 486; i++) {
      const a = rnd() * TAU,
        r = 17.44 + rnd() * 21.46;
      const x = Math.cos(a) * r,
        z = Math.sin(a) * r;
      const d = Math.max(Math.abs(x) / 23.64, Math.abs(z) / 16.93);
      if (d < 1.025 || height(x, z) < -0.869) continue;
      const y = height(x, z) - 0.05;
      if (i % 3 === 0) tree(x, y, z, 0.34 + rnd() * 0.887);
      else {
        const size = 0.19 + rnd() ** 2 * 1.254;
        rock(decor, size * 1.4, size * (0.55 + rnd() * 0.58), size, hue(stone, 0.483), x, y, z).rotation.y =
          rnd() * TAU;
        rock(decor, size * 0.48, size * 0.38, size * 0.41, hue(stone, 0.59), x + size, y, z + 0.63 * size);
      }
    }
    // Low vegetation and pebble flecks are deliberately sparse on the build grid.
    for (let i = 0; i < 1099; i++) {
      const x = (rnd() - 0.5) * 59,
        z = (rnd() - 0.5) * 45;
      const d = Math.max(Math.abs(x) / 23.64, Math.abs(z) / 16.93);
      const y = height(x, z);
      if (d < 0.98 && rnd() > 0.372) continue;
      if (id === 0 || id === 3 || id === 4) {
        const s = (0.094 + rnd() * 0.276) * (d < 1 ? 0.525 : 1);
        const c = i % 9 === 0 ? p.fruit : hue(leaf, 0.46);
        for (let j = 0; j < 3; j++) {
          const blade = cyl(decor, 0, s * 0.29, s * 1.127, c, x + (j - 1) * 0.071, y + s * 0.404, z, 3);
          blade.rotation.z = (1 - j) * 0.523;
        }
        if (i % 8 === 0) rock(decor, 0.086, 0.087, 0.087, i % 16 ? p.fruit : 0xfff7c5, x, y + s * 1.228, z);
      } else {
        const s = 0.058 + rnd() * 0.217;
        rock(decor, s * 1.429, s * 0.651, s * 0.81, i % 5 ? hue(stone, 0.518) : hue(grass), x, y, z);
      }
    }
    batch(decor, true, true);
    batch(distance, false, false);
    for (let i = 0; i < 19; i++) {
      const a = (TAU * i) / 19,
        r = 46 + rnd() * 57;
      for (let n = 0; n < 4; n++) {
        const k = 1 + rnd() * 2.18;
        const m = rock(
          clouds,
          k * 2.426,
          k * 0.41,
          k * 1.34,
          id === 3 ? 0xc197e6 : 0xf7f8f3,
          Math.cos(a) * r + n * 3,
          11 + (i % 7) * 3 + rnd() * 1.014,
          Math.sin(a) * r
        );
        m.rotation.y = a;
      }
    }
    batch(clouds, false, false);
    return {
      terrain,
      animate(t, camera, yaw) {
        clouds.rotation.y = t * 0.0014;
        sky(camera, yaw);
      },
    };
  }
  landscape.palette = (id) => palettes[id];
  root.Landscape = landscape;
})(window);
