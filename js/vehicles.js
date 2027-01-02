/* Drop pod, launch complex and modular flight hardware. */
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
    plane,
    glow,
    decal,
    unlit,
    batch,
    shadow,
  } = Art;
  const glass = 0x1e588a,
    trim = 0xffb536;
  function pad(parent) {
    const g = group(parent);
    shadow(g, 5.1, 5.1);
    cyl(g, 1.69, 1.81, 0.25, C.ink, 0, 0.145, 0, 12);
    cyl(g, 1.63, 1.71, 0.17, C.hull, 0, 0.335, 0, 12);
    cyl(g, 1.54, 1.55, 0.025, 0x45556d, 0, 0.43, 0, 32);
    for (const distance of [1.38, 0.85])
      torus(g, distance, 0.033, C.white, 0, 0.451, 0, 48).rotation.x = PI / 2;
    cyl(g, 0.68, 0.65, 0.015, C.ink, 0, 0.454, 0);
    for (let i = 0; i < 12; i++) {
      const p = group(g);
      p.rotation.y = (i / 12) * TAU;
      box(p, 0.34, 0.03, 0.175, C.gold, 0, 0.455, 1.346);
      box(p, 0.27, 0.101, 0.065, C.ink, 0, 0.283, 1.669);
      if (i % 2) box(p, 0.15, 0.052, 0.096, unlit(0xc5fbff), 0, 0.296, 1.677);
    }
    for (const sign of [-1, 1]) {
      const mast = group(g, sign * 1.31, 0.137, -0.993);
      box(mast, 0.42, 0.376, 0.525, C.steel, 0, 0.189, 0);
      box(mast, 0.25, 0.99, 0.274, C.ink, 0, 0.842, 0);
      box(mast, 0.287, 0.52, 0.295, C.orange, 0, 1.1, 0);
      box(mast, 0.27, 0.099, 0.255, unlit(0xffeb87), 0, 1.399, 0);
      glow(mast, 0xffbf57, 1, 0, 1.447, 0);
    }
    const mast = group(g, -1.19, 0.0, -1.021);
    for (const x of [-0.19, 0.19])
      for (const z of [-0.18, 0.18]) rod(mast, [x, 0.04, z], [x, 3.4, z], 0.049, C.hull);
    for (let j = 0; j < 7; j++) {
      const y = 0.163 + j * 0.45,
        d = j % 2 ? 1 : -1;
      for (const k of [-0.18, 0.18]) {
        rod(mast, [d * 0.19, y, k], [-d * 0.19, y + 0.45, k], 0.036, C.orange);
        rod(mast, [k, y, d * 0.18], [k, y + 0.45, -d * 0.18], 0.036, C.orange);
      }
    }
    box(mast, 0.53, 0.23, 0.54, C.ink, 0, 3.4, 0);
    box(mast, 0.54, 0.11, 0.56, C.gold, 0, 3.52, 0);
    cyl(mast, 0.054, 0.073, 0.54, C.steel, 0, 3.762, 0, 8);
    ball(mast, 0.102, 0.104, 0.103, unlit(0xff4c25), 0, 4.08, 0, 8);
    const light = glow(mast, 0xff613a, 1.48, 0, 4.084, 0);
    batch(g);
    return {
      g,
      animate(t) {
        light.visible = t % 2 < 0.28;
      },
    };
  }
  function pod(parent, extended = true) {
    const g = group(parent);
    cyl(g, 0.44, 0.573, 0.253, C.ink, 0, 0.183, 0);
    cyl(g, 1.017, 0.76, 0.398, C.steel, 0, 0.5, 0);
    cyl(g, 1.021, 1.061, 0.195, C.ink, 0, 0.752, 0);
    cyl(g, 0.904, 1.016, 0.905, C.white, 0, 1.293, 0);
    cyl(g, 0.881, 0.926, 0.269, C.orange, 0, 1.752, 0);
    cyl(g, 0.711, 0.91, 0.518, C.dark, 0, 2.113, 0);
    for (let i = 0; i < 10; i++) {
      const p = group(g);
      p.rotation.y = (TAU * i) / 10;
      const win = box(p, 0.402, 0.379, 0.07, i % 2 ? 0x1c5078 : glass, 0, 2.106, 0.805);
      win.rotation.x = -0.351;
      box(p, 0.339, 0.045, 0.079, unlit(0x7de6ff), 0, 2.247, 0.757);
    }
    cyl(g, 0.468, 0.759, 0.444, C.white, 0, 2.523, 0);
    cyl(g, 0.481, 0.52, 0.149, C.orange, 0, 2.746, 0);
    cyl(g, 0.35, 0.35, 0.203, C.ink, 0, 2.831, 0);
    cyl(g, 0.231, 0.286, 0.09, C.hull, 0, 2.963, 0);
    for (let i = 0; i < 4; i++) {
      const p = group(g);
      p.rotation.y = PI / 4 + (i * PI) / 2;
      rod(p, [0, 1.36, 0.9], [0, 0.13, 1.422], 0.109, C.ink);
      rod(p, [0, 1.27, 0.924], [0, 0.658, 1.183], 0.146, C.hull);
      rod(p, [0, 0.247, 1.367], [0, 0.49, 0.676], 0.066, C.orange);
      cyl(p, 0.249, 0.337, 0.155, C.ink, 0, 0.111, 1.409, 12);
      cyl(p, 0.204, 0.234, 0.104, C.gold, 0, 0.215, 1.409, 12);
    }
    round(g, 0.857, 1.232, 0.176, 0.08, C.ink, 0, 1.136, 0.937);
    round(g, 0.693, 1.073, 0.19, 0.079, C.hull, 0, 1.14, 0.965);
    round(g, 0.506, 0.358, 0.186, 0.074, C.dark, 0, 1.321, 1);
    round(g, 0.403, 0.241, 0.122, 0.055, glass, 0, 1.337, 1.054);
    box(g, 0.175, 0.053, 0.057, C.orange, 0.147, 0.966, 1.074);
    const antenna = group(g, 0, 2.98, 0);
    const landingGear = pivot(g);
    antenna.userData.moving = true;
    if (extended) {
      const ramp = group(landingGear, 0, 0.373, 1.415);
      ramp.rotation.x = 0.538;
      box(ramp, 0.889, 0.074, 1.267, C.steel, 0, 0, 0);
      for (let i = 0; i < 5; i++) box(ramp, 0.836, 0.058, 0.082, C.hull, 0, 0.061, i * 0.222 - 0.43);
      for (const side of [-1, 1]) {
        rod(landingGear, [side * 0.72, 1.51, 0], [side * 1.92, 1.51, 0], 0.093, C.ink);
        const p = Photovoltaic(landingGear, side * 1.688, 1.547, 0, 1.154, 1.033);
        p.rotation.set(-1.208, 0, side * 0.028);
      }
      cyl(antenna, 0.05, 0.064, 0.61, C.steel, 0, 0.243, 0, 8);
      const dish = group(antenna, 0, 0.617, 0);
      dish.rotation.z = 0.77;
      cyl(dish, 0.485, 0.064, 0.252, C.hull, 0, 0, 0, 16);
      cyl(dish, 0.479, 0.479, 0.031, C.white, 0, 0.126, 0, 16);
      cyl(dish, 0.026, 0.032, 0.304, C.ink, 0, 0.244, 0, 8);
      ball(dish, 0.069, 0.068, 0.066, C.orange, 0, 0.425, 0, 8);
      batch(antenna);
      batch(landingGear);
    }
    batch(g);
    return {
      g,
      animate(t, deploy = 1) {
        antenna.rotation.y = t * 0.94;
        antenna.visible = landingGear.visible = deploy > 0.01;
        antenna.scale.setScalar(Math.max(0.01, deploy));
        landingGear.scale.set(Math.max(0.01, deploy), 1, Math.max(0.01, deploy));
      },
    };
  }
  function nozzle(g, x, y, z, r) {
    cyl(g, r * 0.61, r, 0.79 * r, C.ink, x, y + 0.395 * r, z, 16);
    cyl(g, r * 1.02, r * 1.03, 0.132 * r, C.steel, x, y + 0.062 * r, z, 16);
    cyl(g, r * 0.74, r * 0.868, r * 0.096, C.black, x, y + 0.018 * r, z, 16);
    for (let i = 0; i < 3; i++)
      cyl(
        g,
        r * (0.81 - 0.08 * i),
        r * (0.84 - 0.08 * i),
        0.052 * r,
        C.steel,
        x,
        y + r * (0.377 + i * 0.134),
        z,
        16
      );
  }
  function tankGlass(parent, radius, bp) {
    // The sight glass shows each valve's share. The wave boundary moves during a static firing.
    const mat = new T.ShaderMaterial({
      uniforms: {
        fill: { value: bp.mix.map((v) => v / 100) },
        dye: { value: Hop.fuels.map((f) => new T.Color(f.color)) },
        time: { value: 0 },
        firing: { value: 0 },
      },
      vertexShader: `varying vec2 coord;
        void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
        varying vec2 coord;
        uniform float fill[${Hop.fuels.length}];
        uniform vec3 dye[${Hop.fuels.length}];
        uniform float time;
        uniform float firing;
        void main() {
          float x=coord.x,y=coord.y;
          float wave=sin(x*9.+time*2.4)*.011+cos(x*8.-time*2.8)*.009;
          float sampleY=clamp((y-.058)/.888+wave*(.42+firing*2.5),0.,.9999);
          vec3 liquid=vec3(0.);
          float level=0.;
          for(int i=0;i<${Hop.fuels.length};i++) {
            float top=level+fill[i];
            if (sampleY>=level && sampleY<top) {
              liquid=dye[i]*(.8+.2*y);
              liquid+=vec3(.38)*exp(-120.*abs(top-sampleY));
            }
            level=top;
          }
          float sheen=.56+.44*sin(x*3.14159);
          float lines=step(.94,fract(y*10.))*smoothstep(.76,.79,x);
          vec3 color=liquid*sheen+.21*vec3(.85,.95,1.)*smoothstep(.12,.13,x)*(1.-smoothstep(.183,.205,x));
          color=mix(color,vec3(.87,.95,1.),lines);
          if (y<.058||y>.946||x<.047||x>.952)color=vec3(.012,.032,.067);
          gl_FragColor=vec4(color,1.);
          #include <colorspace_fragment>
        }`,
    });
    mat.userData.local = true;
    const shape = Art.geom(
      'window' + radius,
      () => new T.CylinderGeometry(radius + 0.039, radius + 0.039, 0.957, 28, 1, true, -0.992, 1.984)
    );
    const m = mesh(parent, shape, mat, 0, 0.547, 0);
    m.castShadow = false;
    return mat.uniforms;
  }
  function rocket(parent, bp, cutaway = false) {
    const g = group(parent),
      { tanks, pairs } = bp;
    const radius = 0.58 + 0.036 * (tanks - 1);
    const height = 1.322 * tanks,
      top = height + 0.993;
    const boosterPods = [],
      engines = [],
      windows = [];
    const engine = Hop.engine.hardware(bp);
    const bell = group(g);
    const wide = engine.nozzle === 'vacuum' ? 1.15 : engine.nozzle === 'lift' ? 0.8 : 1;
    const tint = engine.injector === 'twin' ? 0xff872c : engine.injector === 'swirl' ? 0x3acdcf : C.ink;
    nozzle(bell, 0, 0, 0, 0.559);
    bell.scale.set(wide, engine.nozzle === 'lift' ? 0.78 : 1, wide);
    if (engine.nozzle === 'lift') bell.position.y = 0.093;
    engines.push([0, bell.position.y + 0.02, 0, 0.6 * wide]);
    cyl(g, radius * 0.923, 0.388, 0.398, C.steel, 0, 0.602, 0);
    if (engine.chamber !== 'single') {
      for (let j = 0; j < 3; j++)
        cyl(
          g,
          0.461 + j * 0.04,
          0.448 + j * 0.04,
          0.048,
          engine.chamber === 'jacket' ? 0x4bddec : 0xc478f1,
          0,
          0.489 + j * 0.094,
          0,
          16
        );
    }
    cyl(g, radius * 1.047, radius, 0.198, tint, 0, 0.826, 0);
    cyl(g, radius * 1.018, radius * 1.045, 0.108, C.gold, 0, 0.956, 0);
    for (let i = 0; i < tanks; i++) {
      const p = group(g, 0, 0.999 + i * 1.322, 0);
      cyl(p, radius, radius, 1.299, i % 2 ? 0xdee4ea : 0xf8f7ec, 0, 0.651, 0);
      cyl(p, radius * 1.012, radius * 1.012, 0.17, C.orange, 0, 1.139, 0);
      cyl(p, radius * 1.023, radius * 1.023, 0.104, C.ink, 0, 1.267, 0);
      for (let j = 0; j < 8; j++) {
        const brace = group(p);
        brace.rotation.y = (TAU * j) / 8;
        if (j % 2 === 1) box(brace, 0.038, 1.17, 0.06, C.hull, 0, 0.59, radius);
        if (i === 0 && j % 2 === 0) box(brace, 0.148, 0.382, 0.062, C.ink, 0, 0.202, radius - 0.015);
      }
      if (cutaway) windows.push(tankGlass(p, radius, bp));
      else if (i === tanks - 1) {
        const badge = group(p, 0, 0.61, radius + 0.013);
        ball(badge, 0.254, 0.254, 0.033, C.ink, 0, 0, 0);
        ball(badge, 0.147, 0.148, 0.033, C.orange, 0, 0, 0.022);
        const ring = torus(badge, 0.173, 0.018, C.white, 0, 0, 0.061);
        ring.scale.set(1.286, 0.373, 1);
        ring.rotation.z = 0.422;
      }
    }
    // Re-entry capsule with a wrap-around observation deck.
    cyl(g, radius * 0.917, radius, 0.414, C.white, 0, top + 0.196, 0);
    cyl(g, radius * 0.68, radius * 0.93, 0.457, C.ink, 0, top + 0.603, 0);
    for (let i = 0; i < 8; i++) {
      const p = group(g);
      p.rotation.y = (TAU * i) / 8;
      const w = box(p, radius * 0.454, 0.273, 0.053, glass, 0, top + 0.605, radius * 0.803);
      w.rotation.x = -0.309;
      box(p, radius * 0.377, 0.066, 0.079, unlit(0xb4f5ff), 0, top + 0.694, radius * 0.764);
    }
    cyl(g, 0.202, radius * 0.728, 0.529, C.white, 0, top + 1.08, 0);
    cyl(g, 0.079, 0.22, 0.285, C.orange, 0, top + 1.439, 0);
    ball(g, 0.083, 0.092, 0.081, C.orange, 0, top + 1.58, 0);
    for (let i = 0; i < 4; i++) {
      const p = group(g);
      p.rotation.y = ((i + 0.5) * PI) / 2;
      const fin = new T.Shape();
      fin.moveTo(0, 0);
      fin.lineTo(0.43, -0.116);
      fin.lineTo(0.385, 0.414);
      fin.lineTo(0, 1.12);
      fin.closePath();
      const geo = new T.ExtrudeGeometry(fin, { depth: 0.09, bevelEnabled: false });
      geo.userData.local = true;
      mesh(p, geo, C.orange, radius - 0.044, 0.466, -0.043);
    }
    batch(g);
    for (let j = 0; j < pairs; j++)
      for (const s of [-1, 1]) {
        // The fuel view spreads the two booster banks to expose the sight glass.
        const step = cutaway ? 0.604 : pairs === 2 ? 1.342 : 1.025;
        const theta = step * (j - (pairs - 1) / 2) + (s < 0 ? PI : 0) - (cutaway ? 0.322 : 0);
        const spread = radius + (cutaway ? 0.513 : 0.327);
        const x = Math.cos(theta) * spread,
          z = Math.sin(theta) * spread;
        const booster = group(g, x, 0, z);
        const h = Math.max(1.287, Math.min(3.25, height * 0.693));
        nozzle(booster, 0, 0.03, 0, 0.297);
        cyl(booster, 0.279, 0.242, 0.298, C.steel, 0, 0.391, 0, 16);
        cyl(booster, 0.288, 0.272, h, C.white, 0, h * 0.5 + 0.538, 0, 16);
        cyl(booster, 0.296, 0.296, h * 0.458, C.orange, 0, h * 0.5 + 0.538, 0, 16);
        for (const y of [0.574, h + 0.438]) cyl(booster, 0.303, 0.303, 0.128, C.ink, 0, y, 0, 16);
        cyl(booster, 0.037, 0.295, 0.733, C.orange, 0, h + 0.861, 0, 16);
        batch(booster);
        engines.push([x, 0.043, z, 0.302, booster]);
        boosterPods.push({ g: booster, x, z });
      }
    return { g, boosters: boosterPods, engines, height: top + 1.67, windows };
  }
  function plume(parent, x, y, z, w, colour) {
    const g = group(parent, x, y, z);
    const tint = new T.Color(colour);
    const m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { hue: { value: tint }, time: { value: 0 } },
      vertexShader: `
        varying float y;
        varying float edge;
        uniform float time;
        void main(){
          y=1.-uv.y;
          vec3 p=position;
          float wave=sin(y*21.-time*31.);
          p.xz*=.94+.083*wave+.049*sin(y*37.+time*16.);
          p.x+=.055*y*sin(y*17.-time*35.);
          vec4 v=modelViewMatrix*vec4(p,1.);
          edge=dot(normalize(normalMatrix*normal),normalize(-v.xyz));
          gl_Position=projectionMatrix*v;
        }`,
      fragmentShader: `
        varying float y;
        varying float edge;
        uniform vec3 hue;
        uniform float time;
        void main(){
          float fall=pow(1.-y,.73);
          float bands=.15*pow(.5+.5*cos(31.*y-4.*sin(y*5.)-time*4.),3.);
          float center=smoothstep(0.,.9,edge);
          float hot=(center*.76+.14+bands)*fall;
          vec3 color=mix(hue*.49,hue*1.43,fall);
          color=mix(color,vec3(1.7,1.55,1.53),smoothstep(.42,.93,hot));
          gl_FragColor=vec4(color,smoothstep(0.,.34,edge)*smoothstep(.0,.69,fall)*.97);
          #include <colorspace_fragment>
        }`,
    });
    m.userData.local = true;
    const shape = Art.geom('jet', () => new T.CylinderGeometry(0.84, 0.031, 6.14, 24, 29, true));
    const jet = mesh(g, shape, m, 0, -w * 3.07, 0);
    jet.scale.setScalar(w);
    jet.castShadow = jet.receiveShadow = false;
    g.userData.jet = m.uniforms.time;
    glow(g, tint.getHex(), w * 6.71, 0, -w * 1.247, 0, 0.62);
    glow(g, 0xfff6e9, w * 2.97, 0, -w * 0.313, 0, 0.63);
    return g;
  }
  function blendColor(bp) {
    const c = new T.Color(0);
    let weight = 0;
    bp.mix.forEach((n, i) => {
      const f = (n / 100) ** 2.65;
      weight += f;
      c.add(new T.Color(Hop.fuels[i].color).multiplyScalar(f));
    });
    c.multiplyScalar(1 / weight);
    const hsl = {};
    c.getHSL(hsl);
    c.setHSL(hsl.h, Math.max(hsl.s, 0.84), 0.466);
    return c;
  }
  function fire(parent, vehicle, colour, perf) {
    const jet = Hop.engine.exhaust(perf);
    const list = vehicle.engines.map(([x, y, z, w, booster]) => ({
      beam: plume(parent, x, y, z, w, colour),
      booster,
    }));
    return (t, amount = 1) => {
      for (const [i, { beam, booster }] of list.entries()) {
        beam.visible = amount > 0;
        beam.userData.jet.value = t + i;
        const ripple = jet.flicker * (0.094 * Math.sin(t * 49 + i) + 0.04 * Math.sin(t * 157));
        const length = jet.length * (booster ? jet.boost : 1);
        beam.scale.y = (1 + ripple + jet.pulse * Math.sin(t * 17)) * amount * length;
        if (booster) {
          beam.position.x = booster.position.x;
          beam.position.z = booster.position.z;
          beam.position.y = booster.position.y;
          beam.visible =
            booster.parent === vehicle.g &&
            booster.visible &&
            amount > 0 &&
            Math.abs(booster.position.x) < 1.58 &&
            Math.abs(booster.position.z) < 1.58;
        }
      }
    };
  }
  root.Vehicles = { pad, pod, rocket, blendColor, fire, plume };
})(window);
