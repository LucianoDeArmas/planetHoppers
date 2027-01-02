/* Three-dimensional worlds, landing beacons and chase camera for manual flights. */
(function (root) {
  'use strict';
  const {
    T,
    PI,
    TAU,
    colors: C,
    box,
    cyl,
    rock,
    rod,
    torus,
    group,
    batch,
    glow,
    unlit,
    mesh,
    shadow,
    random,
    lighting,
    dispose,
  } = Art;
  const F = Hop.flight;
  const Y = new T.Vector3(0, 1, 0);
  const vec = (a) => new T.Vector3(...a);
  const clamp = Hop.clamp;
  const smooth = (x) => {
    const u = clamp(x, 0, 1);
    return u * u * (3 - 2 * u);
  };
  const local = (o) => {
    o.userData.local = true;
    return o;
  };

  function firmament(scene) {
    const uniforms = {
      stars: { value: Cosmos.skyMap() },
      up: { value: Y.clone() },
      air: { value: 0 },
      sky: { value: new T.Color() },
      haze: { value: new T.Color() },
    };
    const mat = local(
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        fog: false,
        uniforms,
        vertexShader: `varying vec3 ray;
        void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec3 ray;
        uniform vec3 up,sky,haze;
        uniform sampler2D stars;
        uniform float air;
        void main(){
          vec3 n=normalize(ray);
          vec2 uv=vec2(atan(n.x,-n.z)*.15915494+.5,asin(clamp(n.y,-1.,1.))*.31830989+.5);
          vec3 c=texture2D(stars,uv).rgb;
          float elev=dot(n,up);
          vec3 day=mix(haze,sky,pow(smoothstep(-.13,.56,elev),.53));
          c=mix(c,day,air);
          // A distant gas giant with a thin ring, fixed in the star field.
          vec3 moon=normalize(vec3(.37,.20,-1.));
          vec3 axis=normalize(cross(moon,vec3(.26,1.,0.)));
          vec2 pt=vec2(dot(n,axis),dot(n,cross(axis,moon)))*6.5;
          float disk=dot(pt,pt);
          float belt=length(vec2(pt.x,pt.y*4.75));
          if(dot(n,moon)>.88){
            vec3 band=mix(vec3(.28,.22,.52),vec3(.98,.47,.25),.67+.24*sin(15.*pt.y+pt.x*.55)+.09*cos(pt.y*63.));
            float light=clamp(.48-.49*pt.x+.46*pt.y+.3*sqrt(max(0.,1.-disk)),.07,1.);
            vec3 dust=mix(vec3(.57,.45,.77),vec3(1.,.8,.51),.5+.5*cos(belt*73.));
            float ring=smoothstep(1.15,1.18,belt)*(1.-smoothstep(1.99,2.02,belt))*(.32+.48*smoothstep(1.49,1.56,belt));
            vec3 m=mix(c,band*light,1.-smoothstep(.992,1.01,disk));
            if(pt.y<0.||disk>1.)m=mix(m,dust,ring);
            c=mix(c,m,1.-air*.49);
          }
          float sun=max(0.,dot(n,normalize(vec3(-.6,.4,-.83))));
          c+=vec3(1.,.8,.47)*(.44*pow(sun,47.)+.89*pow(sun,490.)+2.*smoothstep(.999,.9992,sun));
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
      })
    );
    const dome = new T.Mesh(local(new T.SphereGeometry(2900, 36, 22)), mat);
    dome.renderOrder = -10;
    scene.add(dome);
    scene.fog = new T.FogExp2(0xb9e6ff, 0);
    return (camera, site) => {
      const p = Landscape.palette(site.body.id) || Landscape.palette(0);
      const air = site.body.station ? 0 : 1 - smooth((site.altitude + 2) / 90);
      uniforms.sky.value.setHex(p.sky);
      uniforms.haze.value.setHex(p.haze);
      uniforms.up.value.fromArray(site.normal);
      uniforms.air.value = air;
      dome.position.copy(camera.position);
      scene.fog.color.setHex(p.haze);
      scene.fog.density = 0.0067 * air;
    };
  }
  function globe(scene, body) {
    const p = Landscape.palette(body.id),
      r = body.radius;
    const land = group(scene, ...body.center);
    const rng = random(4421 + body.id * 1781);
    const geo = local(new T.IcosahedronGeometry(1, 34));
    const pos = geo.attributes.position,
      colors = new Float32Array(pos.count * 3);
    const turf = new T.Color(p.turf),
      edge = new T.Color(p.edge),
      stone = new T.Color(p.peak),
      water = new T.Color(p.water),
      tip = new T.Color(p.tip);
    const n = new T.Vector3(),
      color = new T.Color();
    for (let j = 0; j < pos.count; j += 3) {
      const h = [];
      for (let k = j; k < j + 3; k++) {
        n.fromBufferAttribute(pos, k).normalize();
        const v = F.relief(body, n.toArray());
        h.push(v);
        pos.setXYZ(k, n.x * (r + v), n.y * (r + v), n.z * (r + v));
      }
      const elevation = (h[0] + h[1] + h[2]) / 3;
      const belt = Math.sin(n.y * 24 + Math.sin(n.x * 13) * 2) + Math.cos(n.z * 14 + n.x * 8);
      const near = n.y > 0.965;
      color.copy(turf).lerp(edge, clamp(0.38 + belt * 0.19 + rng() * 0.19, 0, 1));
      if (!near && elevation < 0.94) color.lerp(water, clamp((1.1 - elevation) * 2, 0, 1));
      if (!near && elevation > 2.1) color.lerp(stone, clamp((elevation - 2.1) * 0.54, 0, 1));
      if (elevation > 4.5) color.lerp(tip, clamp((elevation - 4.5) * 0.51, 0, 1));
      color.multiplyScalar(0.86 + rng() * 0.22);
      for (let k = j; k < j + 3; k++) color.toArray(colors, k * 3);
    }
    geo.setAttribute('color', new T.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const soil = mesh(
      land,
      geo,
      local(
        new T.MeshPhongMaterial({ vertexColors: true, flatShading: true, specular: 0x0a1121, shininess: 4 })
      )
    );
    soil.castShadow = false;
    const halo = new T.Mesh(
      local(new T.SphereGeometry(r * 1.067, 64, 48)),
      local(
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: T.BackSide,
          blending: T.AdditiveBlending,
          uniforms: { hue: { value: new T.Color(p.haze) } },
          vertexShader: `varying float rim;void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        rim=dot(normalize(v.xyz),normalMatrix*normal);
        gl_Position=projectionMatrix*v;}`,
          fragmentShader: `uniform vec3 hue;varying float rim;
        void main(){gl_FragColor=vec4(hue,.58*smoothstep(.01,.38,rim));
        #include <colorspace_fragment>
        }`,
        })
      )
    );
    land.add(halo);
    const flora = group(land),
      clouds = group(land);
    const put = (parent, normal, offset) => {
      const pivot = group(parent);
      pivot.quaternion.setFromUnitVectors(Y, normal);
      pivot.position.copy(normal).multiplyScalar(r + offset);
      return pivot;
    };
    for (let i = 0; i < 460; i++) {
      const a = rng() * TAU,
        dist = 25 + Math.pow(rng(), 1.5) * 152;
      const side = Math.sin(dist / r);
      const axis = new T.Vector3(Math.cos(a) * side, Math.cos(dist / r), Math.sin(a) * side);
      const h = F.relief(body, axis.toArray());
      const pivot = put(flora, axis, h - 0.52);
      const size = 0.53 + rng() ** 2 * 2.75;
      if (i < 55 && dist > 47) {
        const tall = size * 3.5;
        const width = 4 + size * 1.25;
        cyl(pivot, 0.1, width, tall, p.peak, 0, tall * 0.39, 0, 6);
        cyl(pivot, 0, 0.37 * width, tall * 0.37, p.tip, 0, tall * 0.72, 0, 6);
      } else if ((body.id === 0 || body.id === 4) && rng() < 0.53) {
        cyl(pivot, 0.12, 0.21, size * 1.45, p.soil, 0, size * 0.6, 0, 6);
        cyl(pivot, 0.09, size * 0.69, size * 1.65, p.leaf, 0, size * 1.75, 0, 7);
        cyl(pivot, 0.01, size * 0.5, size * 1.25, body.id === 0 ? 0x34966a : p.fruit, 0, size * 2.38, 0, 7);
      } else if ((body.id === 2 || body.id === 3) && rng() < 0.5) {
        for (let j = -1; j <= 1; j++) {
          const crystal = rock(
            pivot,
            size * 0.32,
            size * (1.31 - 0.56 * Math.abs(j)),
            size * 0.31,
            j === 0 ? p.tip : p.fruit,
            j * size * 0.31,
            size * 0.61,
            0
          );
          crystal.rotation.z = -j * 0.31;
        }
      } else {
        const k = rock(
          pivot,
          size * 1.35,
          size * 0.74,
          size * 0.97,
          rng() > 0.5 ? p.stone : p.peak,
          0,
          0.17,
          0
        );
        k.rotation.y = a;
      }
    }
    for (let j = 0; j < 63; j++) {
      const a = rng() * TAU,
        polar = 0.28 + rng() * 2.62;
      const axis = new T.Vector3(
        Math.sin(polar) * Math.cos(a),
        Math.cos(polar),
        Math.sin(polar) * Math.sin(a)
      );
      const group = put(clouds, axis, 12 + rng() * 17);
      for (let i = -2; i < 3; i++) {
        const k = rng() * 2.1 + 1.1;
        rock(
          group,
          k * 3.4,
          k * 0.77,
          k * 1.9,
          body.id === 3 ? 0xd09fea : body.id === 1 ? 0xfac5a1 : 0xf1faff,
          i * 5,
          k * 0.3,
          0
        );
      }
    }
    batch(flora, true, true);
    batch(clouds, false, false);
    return (t, camera) => {
      clouds.rotation.y = 0.003 * t;
      halo.visible = camera.position.distanceTo(land.position) > r * 1.16;
    };
  }
  // The extra room around the deck keeps the gantry clear. Preserve each
  // building's direction from the launchpad and the route of every conveyor.
  function outpost(deck, body, base) {
    const yard = group(deck);
    if (base === null) {
      for (const [i, kind] of ['wind', 'solar', 'depot', 'relay', 'solar'].entries()) {
        const a = ((i + 0.5) * PI) / 5 - PI / 2;
        const r = 16.6 + (i % 2) * 4;
        const model = Factory.machine(yard, { kind, turn: 0, level: 1, active: true }, body.id);
        model.g.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r);
        model.g.scale.setScalar(1.27);
        model.g.rotation.y = -a;
      }
    } else if (base) {
      const place = (p) => {
        const x = p.x - Hop.pad.x,
          z = p.z - Hop.pad.z;
        const radius = Math.hypot(x, z);
        const size = radius ? 1.52 + 10.43 / radius : 0;
        return new T.Vector3(x * size, 0, z * size);
      };
      const hab = Vehicles.pod(yard);
      hab.g.position.copy(place(Hop.pod));
      hab.g.scale.setScalar(0.65);
      for (const m of base.buildings) {
        const building = Factory.machine(yard, m, body.id);
        building.g.position.copy(place(m));
        building.g.scale.setScalar(0.57);
        building.animate(base.age, false, m);
      }
      for (const [j, node] of base.nodes.entries()) {
        if (Hop.getAt(base, node.x, node.z) !== node) continue;
        const ore = Factory.deposit(yard, node.item, body.id + 2 * j + 1);
        ore.position.copy(place(node));
        ore.scale.setScalar(0.57);
      }
      for (const lane of base.belts) {
        const route = lane.path.map(place),
          h = lane.raised ? 1.38 : 0.42;
        for (let j = 1; j < route.length; j++) {
          const a = route[j - 1].clone(),
            b = route[j].clone();
          if (!b.lengthSq()) b.copy(a).setLength(9.42);
          const middle = a.clone().lerp(b, 0.5),
            len = a.distanceTo(b);
          const span = group(yard, middle.x, h, middle.z);
          span.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
          box(span, 0.52, 0.22, len + 0.08, C.ink, 0, 0, 0);
          for (const side of [-1, 1]) box(span, 0.064, 0.084, len + 0.03, C.gold, side * 0.22, 0.115, 0);
          box(yard, 0.23, h, 0.23, C.steel, a.x, h * 0.5, a.z);
          if (len > 4) box(span, 0.23, h, 0.23, C.steel, 0, -h * 0.5, 0);
        }
      }
    } else {
      // The navigation lights mark an undiscovered site. Its factory is empty.
      for (let j = 0; j < 6; j++) {
        const a = (TAU * (j + 0.5)) / 6,
          x = 15.5 * Math.sin(a),
          z = 15.5 * Math.cos(a);
        cyl(yard, 0.2, 0.48, 1.51, C.hull, x, 0.76, z, 8);
        cyl(yard, 0.26, 0.27, 0.26, C.ink, x, 1.52, z, 8);
        cyl(yard, 0.18, 0.21, 0.28, unlit(0x64f9df), x, 1.77, z, 8);
        glow(yard, 0x55ffd7, 1.31, x, 1.85, z, 0.78);
      }
    }
    batch(yard);
    return (camera) => {
      yard.visible = camera.position.distanceTo(deck.position) < 420;
    };
  }
  function pad(scene, body, origin, base) {
    const deck = group(scene, ...body.pad);
    if (body.station) {
      const station = Station(deck);
      station.scale.setScalar(4.1);
      station.position.set(0, -14, -8);
      cyl(deck, 4, 3, 13, C.steel, 0, -7.5, 0);
    }
    const trim = origin ? 0xffb249 : 0x56f6df;
    const plates = group(deck),
      beacons = group(deck);
    const rim = (r, w, c, y) => (torus(plates, r, w, c, 0, y, 0, 72).rotation.x = PI * 0.5);
    cyl(plates, 9.6, 10.1, 1.23, C.ink, 0, -0.58, 0, 24);
    cyl(plates, 9.14, 9.51, 0.22, C.steel, 0, 0.06, 0, 24);
    cyl(plates, 8.92, 9.13, 0.18, 0x33445a, 0, 0.17, 0, 48);
    cyl(plates, 4.93, 5, 0.084, 0x172941, 0, 0.274, 0, 36);
    rim(8.75, 0.111, trim, 0.27);
    rim(5.01, 0.095, C.snow, 0.35);
    rim(3.98, 0.047, trim, 0.345);
    for (const s of [-1, 1]) box(plates, 0.6, 0.04, 4.9, C.snow, s * 1.28, 0.33, 0);
    box(plates, 2.14, 0.04, 0.65, C.snow, 0, 0.33, 0);
    for (let i = 0; i < 48; i++) {
      const g = group(plates);
      g.rotation.y = (i / 48) * TAU;
      box(g, 0.65, 0.06, 0.35, i % 6 === 0 ? C.orange : 0x96aabb, 0, 0.291, 8.04);
      if (i % 6 === 0) {
        box(g, 0.21, 0.05, 1.65, C.white, 0, 0.292, 6.32);
        box(g, 1.09, 0.35, 0.66, C.ink, 0, 0.32, 9.19);
        const glowBar = box(beacons, 1, 0.125, 0.29, unlit(trim), 0, 0.53, 0);
        glowBar.position.x = Math.sin(g.rotation.y) * 9.19;
        glowBar.position.z = Math.cos(g.rotation.y) * 9.19;
        glowBar.rotation.y = g.rotation.y;
        glow(beacons, trim, 2.35, glowBar.position.x, 0.6, glowBar.position.z, 0.83);
      }
    }
    if (origin) {
      const mast = group(plates, -4.5, 0, -2);
      for (const s of [-1, 1])
        for (const d of [-1, 1])
          rod(mast, [s * 0.42, 0, d * 0.42], [s * 0.42, 8.91, d * 0.42], 0.076, C.steel);
      for (let k = 0; k < 9; k++) {
        const s = k % 2 === 0 ? 1 : -1;
        for (const d of [-1, 1]) {
          rod(mast, [-s * 0.42, k, d * 0.42], [s * 0.42, k + 1, d * 0.42], 0.068, C.orange);
          rod(mast, [d * 0.42, k, -s * 0.42], [d * 0.42, k + 1, s * 0.42], 0.068, C.orange);
        }
        if (k % 3 === 0) box(mast, 1.42, 0.18, 1.42, C.ink, 0, k + 0.44, 0);
      }
      box(mast, 1.57, 0.52, 1.57, C.steel, 0, 9, 0);
      box(mast, 3.12, 0.33, 0.46, C.orange, 1.47, 8.83, 0.05);
      cyl(mast, 0.052, 0.072, 1.43, C.hull, 0, 9.7, 0);
      rock(mast, 0.19, 0.19, 0.19, 0xff3728, 0, 10.42, 0);
      glow(beacons, 0xff6518, 1.9, -4.5, 10.43, -2, 1);
    }
    batch(plates);
    const yard = body.station ? null : outpost(deck, body, base);
    return (t, camera) => {
      beacons.visible = Math.sin(t * 4.65) > -0.9;
      yard?.(camera);
    };
  }
  function legs(parent) {
    const pivots = [];
    for (let i = 0; i < 4; i++) {
      const out = group(parent);
      out.rotation.y = PI * (0.25 + i * 0.5);
      const arm = group(out, 0, 1.23, 0.53);
      rod(arm, [0, 0, 0], [0, -1.66, 1.28], 0.072, C.ink);
      rod(arm, [0, -0.62, 0.11], [0, -1.55, 1.21], 0.1, C.white);
      rod(arm, [0, -0.62, 0.11], [0, -1.12, 0.68], 0.13, C.orange);
      cyl(arm, 0.24, 0.34, 0.16, C.ink, 0, -1.67, 1.27, 10);
      cyl(arm, 0.19, 0.24, 0.06, C.gold, 0, -1.56, 1.27, 10);
      batch(arm);
      pivots.push(arm);
    }
    let amount = 0;
    return (deploy, dt) => {
      amount += clamp((deploy ? 1 : 0) - amount, -dt * 2.9, dt * 2.9);
      for (const g of pivots) {
        g.visible = amount > 0.01;
        g.scale.set(1, 0.12 + amount * 0.88, 0.16 + amount * 0.84);
      }
      return amount;
    };
  }
  function effects(scene) {
    const pieces = group(scene),
      rnd = random(331),
      pulse = glow(scene, 0xff9d46, 11, 0, 0, 0, 0.93);
    const bursts = [];
    for (let j = 0; j < 30; j++) {
      const a = (j * TAU) / 30,
        r = 0.11 + rnd() * 0.27;
      const m = rock(
        pieces,
        r,
        r * 0.76,
        r * 1.21,
        [C.gold, C.ink, C.orange, C.hull, 0xff450e][j % 5],
        0,
        0,
        0
      );
      const speed = 1.1 + rnd() * 8;
      bursts.push({ m, dx: Math.sin(a) * speed, dy: 2 + rnd() * 10, dz: Math.cos(a) * speed });
    }
    const dust = group(scene);
    for (let j = 0; j < 21; j++) {
      const a = (TAU * j) / 21;
      const m = rock(dust, 0.59, 0.34, 0.33, 0xeac899, 0, 0, 0);
      m.userData.a = a;
    }
    return (f, i, t, still, sec) => {
      pieces.visible = pulse.visible = f.status === 'crashed' && !still;
      if (pieces.visible) {
        pieces.position.fromArray(f.pos);
        pulse.position.copy(pieces.position);
        pulse.position.y += 1;
        pulse.scale.setScalar(Math.max(0, 1 - sec * 1.25) * 17);
        for (const { m, dx, dy, dz } of bursts) {
          m.position.set(dx * sec, Math.max(0, dy * sec - 7 * sec * sec), dz * sec);
          m.rotation.set(dz * sec, dx * sec, 0);
          m.scale.setScalar(1.3 - Math.min(1.3, sec * 0.86));
        }
      }
      dust.visible = !still && i.altitude < 6 && f.throttle > 0.07 && !i.body.station;
      if (!dust.visible) return;
      dust.position.fromArray(f.pos).addScaledVector(vec(i.normal), -i.altitude + 0.39);
      dust.quaternion.setFromUnitVectors(Y, vec(i.normal));
      for (const [j, m] of dust.children.entries()) {
        const phase = (t * 1.47 + j * 0.3343) % 1,
          a = m.userData.a;
        const d = 1.37 + phase * 4.42;
        m.position.set(d * Math.sin(a), phase * (0.73 + 0.4 * Math.sin(a * 6)), d * Math.cos(a));
        m.scale.setScalar((1 - phase) * (1 - i.altitude / 6) * f.throttle);
        m.rotation.y = t + j;
      }
    };
  }
  function boosterMotion(scene, vessel, craft, f) {
    const debris = [];
    let separated = !f.booster,
      last = f.elapsed;
    for (const { g } of craft.boosters || []) g.visible = f.booster;
    return (still) => {
      if (!separated && f.staged) {
        separated = true;
        last = f.elapsed;
        vessel.updateMatrixWorld(true);
        for (const { g, x, z } of craft.boosters) {
          // Preserve the world pose at release. The upper stage can then point
          // anywhere without steering its spent boosters or lighting them again.
          scene.attach(g);
          const velocity = vec(f.velocity)
            .addScaledVector(new T.Vector3(x, 0, z).normalize().applyQuaternion(vessel.quaternion), 3.35)
            .addScaledVector(vec(f.nose), -1.7);
          debris.push({ g, velocity: velocity.toArray(), released: f.elapsed, spin: Math.sign(x) });
        }
      }
      const delta = f.elapsed - last;
      last = f.elapsed;
      for (const part of debris) {
        const { g, released, spin } = part;
        if (still || f.elapsed - released > 4.5) g.visible = false;
        if (!g.visible) continue;
        const steps = Math.ceil(delta * 30);
        let pos = g.position.toArray();
        for (let n = 0; n < steps; n++) {
          const next = F.coast(f, pos, part.velocity, delta / steps);
          pos = next.pos;
          part.velocity = next.velocity;
          if (F.nearest(f, pos).altitude < 0.25) {
            g.visible = false;
            break;
          }
        }
        g.position.fromArray(pos);
        g.rotateZ(-0.72 * spin * delta);
        g.rotateX(0.25 * delta);
      }
    };
  }
  function airspace(f, flight, bases) {
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(45, 1, 0.1, 4000);
    const sky = firmament(scene);
    const lights = lighting(scene);
    const target = new T.Object3D();
    scene.add(target);
    lights.sun.target = target;
    const objects = [];
    for (const body of [f.origin, f.dest].filter(Boolean)) {
      if (!body.station) objects.push(globe(scene, body));
      objects.push(pad(scene, body, body === f.origin, bases ? bases[body.id] : null));
    }
    const vessel = group(scene);
    const craft = f.pod ? Vehicles.pod(vessel, false) : Vehicles.rocket(vessel, flight.bp);
    const height = craft.height || 3.07;
    const scale = f.pod ? 1.28 : 1.13;
    const length = height * scale;
    craft.g.position.y = -height * 0.5;
    vessel.scale.setScalar(scale);
    const deploy = f.pod ? null : legs(craft.g);
    const fire = Vehicles.fire(
      group(craft.g),
      f.pod ? { engines: [[0, 0.03, 0, 0.59]] } : craft,
      f.pod ? 0xffae53 : Vehicles.blendColor(flight.bp),
      flight?.perf
    );
    const marks = effects(scene);
    const boosters = boosterMotion(scene, vessel, craft, f);
    const contact = shadow(scene, 5.1, 5.1, 0, 0, 0.68);
    const engineLight = new T.PointLight(0xffbd71, 0, 11);
    scene.add(engineLight);
    // Camera controls are offsets from the current flight direction. They never
    // change physical velocity. A straight-down view is available for final approach.
    const view = { mode: 0, yaw: 0, pitch: 0, zoom: 1, heading: 0 };
    const course = f.origin ? -Math.atan2(f.dest.pad[0], -f.dest.pad[2]) : 0;
    let turnToCourse = f.origin && f.lifted ? 1 : 0;
    let smoothYaw = 0,
      smoothPitch = 0,
      smoothRadius = 0;
    let initialized = false;
    const trailMaterial = local(
      new T.LineDashedMaterial({
        color: 0xa2efff,
        dashSize: 1.7,
        gapSize: 1.55,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
      })
    );
    const trail = new T.Line(local(new T.BufferGeometry()), trailMaterial);
    scene.add(trail);
    function setTrace(path) {
      if (path.length < 2) return;
      const next = local(new T.BufferGeometry().setFromPoints(path.map(vec)));
      trail.geometry.dispose();
      trail.geometry = next;
      trail.computeLineDistances();
    }
    function update(t, dt, i, still, sec) {
      const site = vec(i.body.center),
        pos = vec(f.pos),
        n = vec(i.normal);
      const onDeck = pos.y > -2 && Math.hypot(pos.x - i.body.pad[0], pos.z - i.body.pad[2]) < 9.55;
      const clearance = onDeck ? 0.37 : 0;
      const extra = deploy ? deploy(f.gear, initialized ? dt : 1) * 0.52 * scale : 0;
      // At altitude the path passes through the centre of mass. Near the
      // ground the altimeter tracks the clearance under the landing gear.
      const foot = (clearance + length * 0.5 + extra) * (1 - smooth(i.altitude / 30));
      vessel.position.copy(pos).addScaledVector(n, foot);
      vessel.quaternion.setFromUnitVectors(Y, vec(f.nose));
      vessel.visible = f.status !== 'crashed' || still;
      boosters(still);
      fire(t, f.status === 'flying' ? Math.sqrt(f.throttle) * (1 + Math.min(0.52, i.speed / 104)) : 0);
      engineLight.position.copy(vessel.position).addScaledVector(vec(f.nose), -length * 0.5 - 0.34);
      engineLight.intensity = f.throttle * 9;
      contact.visible = (i.altitude < 55 && !i.body.station) || (onDeck && i.altitude < 55);
      contact.position.copy(pos).addScaledVector(n, clearance - i.altitude + 0.024);
      contact.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n);
      contact.scale.setScalar(1 + Math.min(5, i.altitude * 0.062));
      marks(f, i, t, still, sec);
      const landing = i.body === f.dest;
      const high = smooth(i.altitude / 82);
      const cruising = !f.approach ? smooth(i.distance / 190) * high : 0;
      const portrait = innerWidth < innerHeight;
      const aspect = innerWidth / innerHeight;
      const steady = still || view.mode === 1;
      const radius =
        (10.5 + length * 1.82) * (1 + (landing ? 0.87 : 0.56) * high) * (portrait ? 1.25 : 1) * view.zoom;
      // Line up behind the launch bearing once. Holding W then points along
      // the route even as the gravity reference changes between worlds.
      if (f.origin) turnToCourse = Math.max(turnToCourse, smooth((i.altitude - 2) / 23));
      const yaw = view.yaw + (steady || view.mode === 2 ? 0 : turnToCourse * course);
      const approach = landing ? 1 - cruising : 0;
      const groundAngle = Math.acos(
        clamp(0.198 * (1 + radius / Math.max(0.1, i.altitude + length * 0.38)), 0.19, 0.98)
      );
      const climb = 0.17 + high * 0.17;
      const pitch =
        view.mode === 2
          ? 1.525
          : clamp(view.pitch + (steady ? 0.28 : climb + (groundAngle - climb) * approach), -0.7, 1.49);
      const factor = initialized ? 1 - Math.exp(-dt * 5) : 1;
      smoothYaw += (yaw - smoothYaw) * factor;
      smoothPitch += (pitch - smoothPitch) * factor;
      smoothRadius += (radius - smoothRadius) * factor;
      view.heading = smoothYaw;
      const cp = Math.cos(smoothPitch);
      const eye = new T.Vector3(Math.sin(smoothYaw) * cp, Math.sin(smoothPitch), Math.cos(smoothYaw) * cp);
      const center = vessel.position.clone();
      const lookDown =
        !steady && view.mode !== 2 ? approach * clamp((i.altitude + length * 0.3) / 6, 0, 1) : 0;
      const side = new T.Vector3(Math.cos(smoothYaw), 0, -Math.sin(smoothYaw));
      if (steady) center.x += cruising * smoothRadius * 0.076;
      else if (view.mode === 0)
        center.addScaledVector(side, cruising * smoothRadius * (portrait ? 0.042 : 0.085));
      camera.position.copy(center).addScaledVector(eye, smoothRadius);
      center.addScaledVector(side.cross(eye), smoothRadius * lookDown * 0.102);
      if (!i.body.station) {
        const eyeNormal = camera.position.clone().sub(site);
        const min = i.body.radius + F.relief(i.body, eyeNormal.clone().normalize().toArray()) + 0.84;
        if (eyeNormal.length() < min) camera.position.copy(site).add(eyeNormal.setLength(min));
      }
      camera.aspect = aspect;
      camera.fov = portrait ? 53 : 44;
      camera.lookAt(center);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      target.position.copy(pos);
      lights.sun.position.copy(pos).add(new T.Vector3(-21, 33, 16));
      lights.sun.intensity = 2.74 + 0.72 * high;
      lights.sky.intensity = 1.68 - 0.51 * high;
      lights.rim.intensity = 1.05 + high * 0.96;
      sky(camera, i);
      for (const fn of objects) fn(still ? 0 : t, camera);
      trail.visible = f.lifted && f.status === 'flying' && i.speed > 1;
      initialized = true;
    }
    function project(point) {
      const pos = vec(point).project(camera);
      return { x: pos.x, y: pos.y, behind: pos.z > 1 };
    }
    return { scene, camera, view, update, setTrace, project, dispose: () => dispose(scene) };
  }
  root.Airspace = airspace;
})(window);
