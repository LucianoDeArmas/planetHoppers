(function (root) {
  'use strict';
  const H = Hop,
    {
      T,
      PI,
      TAU,
      colors: C,
      group,
      mesh,
      box,
      cyl,
      ball,
      rock,
      torus,
      plane,
      glow,
      unlit,
      batch,
      shadow,
      dispose,
      lighting,
    } = Art;
  const TILE = 3.4,
    lerp = (a, b, t) => a + (b - a) * t,
    clamp = H.clamp;
  const smooth = (t) => {
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  };
  const terrainPlane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const vec = new T.Vector3();
  const faint = new T.MeshBasicMaterial({
    color: 0x6fffc4,
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
  });
  const invalid = new T.MeshBasicMaterial({
    color: 0xff6a5d,
    transparent: true,
    opacity: 0.57,
    depthWrite: false,
  });
  const square = new T.MeshBasicMaterial({
    color: 0x9fe4ff,
    transparent: true,
    opacity: 0.21,
    depthWrite: false,
  });
  const highlight = new T.MeshBasicMaterial({
    color: 0xb4ffda,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const ghostMat = new T.MeshBasicMaterial({
    color: 0x8ffff2,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  function gridTexture() {
    const tex = Art.canvasMap('grid', 128, 128, (ctx, w, h) => {
      ctx.fillStyle = 'rgba(0,48,64,.14)';
      ctx.fillRect(0, 0, w, h);
      ctx.lineWidth = 1.7;
      ctx.strokeStyle = '#c5f8ffa6';
      ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#ecfeff';
      for (const x of [0, w])
        for (const y of [0, h]) {
          ctx.beginPath();
          ctx.moveTo(x ? x - 11 : x, y);
          ctx.lineTo(x ? x : x + 11, y);
          ctx.lineTo(x, y);
          ctx.lineTo(x, y ? y - 11 : y + 11);
          ctx.stroke();
        }
    });
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(9, 7);
    return tex;
  }
  function surface(state) {
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(43, 1, 0.09, 377);
    const b = H.current(state),
      id = b.id;
    const lights = lighting(scene);
    lights.sun.color.setHex([0xffefd8, 0xffd5bc, 0xfff5e8, 0xffd0ef, 0xffe5aa][id]);
    lights.sky.color.setHex([0xe9faff, 0xffe6db, 0xd6efff, 0xc4c9ff, 0xfff5db][id]);
    lights.sun.intensity = [2.64, 2.56, 2.35, 2.22, 2.66][id];
    const land = Landscape(scene, id);
    const structures = group(scene);
    const pad = Vehicles.pad(structures),
      pod = Vehicles.pod(structures, true);
    pad.g.position.set(H.pad.x * TILE, 0, H.pad.z * TILE);
    pod.g.position.set(H.pod.x * TILE, 0, H.pod.z * TILE);
    const podShadow = shadow(structures, 4.59, 4.41, H.pod.x * TILE, 0);
    const pilot = Pilot(scene);
    const pilotScale = 0.341;
    pilot.g.scale.setScalar(pilotScale);
    const pilotShadow = shadow(scene, 2.133, 1.791);
    const courier = Factory.drone(scene);
    const pick = new T.Raycaster(),
      v = new T.Vector2(),
      p = new T.Vector3();
    const arrow = group(scene);
    torus(arrow, 0.309, 0.044, unlit(0xe8ffff), 0, 0.048, 0, 28).rotation.x = PI / 2;
    const padLight = glow(arrow, 0x8ffdff, 1.177, 0, 0.234, 0, 0.48);
    arrow.visible = false;
    const gridMat = new T.MeshBasicMaterial({ map: gridTexture(), transparent: true, depthWrite: false });
    gridMat.userData.local = true;
    const grid = plane(scene, TILE * 9, TILE * 7, gridMat, 0, 0.06, 0);
    grid.rotation.x = -PI / 2;
    grid.visible = false;
    const cursor = plane(scene, TILE * 0.96, TILE * 0.96, square, 0, 0.092, 0);
    cursor.rotation.x = -PI / 2;
    cursor.visible = false;
    const selection = group(scene);
    torus(selection, 1.61, 0.067, unlit(0xffda70), 0, 0.09, 0, 48).rotation.x = PI / 2;
    selection.visible = false;
    const ghostRoot = group(scene),
      footprint = group(scene),
      shipRoot = group(scene);
    shipRoot.position.set(H.pad.x * TILE, 0.498, H.pad.z * TILE);
    let content = null,
      instances = [],
      pickable = [],
      rocket = null,
      fire = null,
      shipKey = '',
      vents = [];
    let ghost = null,
      kind = '',
      hover = null,
      selected = null;
    let dest = null,
      path = [],
      direction = -0.231,
      step = 0,
      walking = false;
    const view = { yaw: 0.216, pitch: 0.576, zoom: 1, x: 0, z: 0 };
    const cam = { yaw: view.yaw, pitch: view.pitch, dist: 32, x: 0, y: 1.1, z: 0, offsetX: 0, offsetY: 0 };
    const effects = group(scene),
      rnd = Art.random(1394);
    const specks = [];
    const smokeTex = Art.canvasMap('vapor', 96, 96, (ctx, w, h) => {
      const grad = ctx.createRadialGradient(48, 48, 2, 48, 48, 47);
      grad.addColorStop(0, '#fffffff2');
      grad.addColorStop(0.4, '#ffffffa6');
      grad.addColorStop(1, '#ffffff00');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    });
    for (let i = 0; i < 36; i++) {
      const mat = new T.SpriteMaterial({
        map: smokeTex,
        color: i % 2 ? 0xf7fafc : 0xb8ccd8,
        transparent: true,
        depthWrite: false,
      });
      mat.userData.local = true;
      const puff = new T.Sprite(mat);
      effects.add(puff);
      specks.push({ puff, a: rnd() * TAU, r: 0.4 + rnd() * 0.76, y: rnd() * 1.2, delay: rnd() * 0.347 });
    }
    const podJets = group(pod.g);
    for (const sign of [-1, 1]) Vehicles.plume(podJets, 0.621 * sign, 0.371, 0, 0.242, 0xffac46);
    function updateShip(preview, cutaway = false) {
      const bp = preview ? state.blueprint : b.frame;
      const key = bp ? [bp.tanks, bp.pairs, cutaway, preview && bp.mix.join(',')].join('/') : 'empty';
      if (key === shipKey) return;
      shipKey = key;
      for (const obj of [...shipRoot.children]) dispose(obj);
      shipRoot.position.y = 0.498;
      shipRoot.rotation.y = 0;
      rocket = null;
      fire = null;
      vents = [];
      if (bp) {
        rocket = Vehicles.rocket(shipRoot, bp, cutaway);
        // Keep the dry firing animation independent from the flight vehicle.
        const jets = group(shipRoot);
        const color = Vehicles.blendColor(state.blueprint);
        fire = Vehicles.fire(jets, rocket, color);
        fire(0, 0);
        if (preview)
          for (const side of [-1, 1]) {
            const part = Vehicles.plume(jets, side * 0.417, 0.019, 0.24, 0.407, color);
            part.rotation.z = side * 1.45;
            part.visible = false;
            vents.push(part);
          }
      }
    }
    function refresh(placed = null) {
      dispose(content);
      content = group(structures);
      instances = [];
      pickable = [
        { g: pad.g, m: H.pad },
        { g: pod.g, m: H.pod },
      ];
      for (const [i, n] of b.nodes.entries()) {
        if (H.getAt(b, n.x, n.z) !== n) continue;
        const g = Factory.deposit(content, n.item, i * 2 + id + 1);
        g.position.set(n.x * TILE, 0, n.z * TILE);
        pickable.push({ g, m: n });
      }
      for (const m of b.buildings) {
        const a = Factory.machine(content, m, id);
        a.g.position.set(m.x * TILE, 0, m.z * TILE);
        instances.push({ ...a, m, grow: m === placed ? 0 : 1 });
        pickable.push({ g: a.g, m });
        const supply = H.partner(b, m);
        if (supply) instances.push({ ...Factory.conveyor(content, supply, m, TILE), m, grow: 1 });
      }
      pickable.forEach(({ g, m }) => (g.userData.entity = m));
      updateShip(false);
      if (kind) placement(kind, true);
    }
    function placement(type, force = false) {
      if (type === kind && !force) return;
      kind = type;
      grid.visible = !!type;
      cursor.visible = false;
      dispose(ghost);
      ghost = null;
      for (const child of [...footprint.children]) dispose(child);
      if (!type) return;
      ghost = Factory.machine(ghostRoot, { kind: type, level: 1, active: true }, id).g;
      ghost.traverse((o) => {
        if (o.isMesh) {
          o.material = ghostMat;
          o.castShadow = false;
        }
        if (o.isSprite) o.visible = false;
      });
      ghost.visible = false;
      for (let x = -4; x <= 4; x++)
        for (let z = -3; z <= 3; z++) {
          if (H.checkSite(b, type, x, z)) continue;
          const connect = type === 'miner' || H.partner(b, { kind: type, x, z });
          if (connect) {
            const m = plane(footprint, TILE * 0.94, TILE * 0.94, highlight, x * TILE, 0.079, z * TILE);
            m.rotation.x = -PI / 2;
          }
        }
    }
    function point(clientX, clientY, objects = true) {
      v.set((clientX / innerWidth) * 2 - 1, 1 - (clientY / innerHeight) * 2);
      pick.setFromCamera(v, camera);
      if (objects) {
        const hits = pick.intersectObjects([...pickable.map((a) => a.g), shipRoot], true);
        for (const hit of hits) {
          if (hit.object.isSprite || !hit.object.visible || hit.object.material.transparent) continue;
          let g = hit.object;
          while (g && !g.userData.entity && g !== shipRoot) g = g.parent;
          const m = g === shipRoot ? H.pad : g && g.userData.entity;
          if (m) return { x: m.x, z: m.z, m, exact: { x: m.x, z: m.z } };
        }
      }
      if (!pick.ray.intersectPlane(terrainPlane, p)) return null;
      const x = Math.round(p.x / TILE),
        z = Math.round(p.z / TILE);
      return H.inside(x, z) ? { x, z, m: H.getAt(b, x, z), exact: { x: p.x / TILE, z: p.z / TILE } } : null;
    }
    function showHover(hit) {
      hover = hit;
      const visible = !!hit && !!kind;
      cursor.visible = visible;
      if (ghost) ghost.visible = false;
      if (!visible) return;
      const { x, z } = hit;
      cursor.position.set(x * TILE, 0.101, z * TILE);
      const bad = H.checkSite(b, kind, x, z);
      cursor.material = bad ? invalid : faint;
      if (ghost && !bad) {
        ghost.position.set(x * TILE, 0, z * TILE);
        ghost.visible = true;
      }
    }
    function select(m) {
      selected = m;
      selection.visible = !!m;
      if (m) selection.position.set(m.x * TILE, 0, m.z * TILE);
    }
    function walkTo(pos) {
      const end = pos ? { x: clamp(pos.x, -4.386, 4.386), z: clamp(pos.z, -3.386, 3.386) } : null;
      path = end ? H.pathTo(b, b.pilot, end) : [];
      dest = path.shift() || null;
      if (dest) arrow.position.set(end.x * TILE, 0.052, end.z * TILE);
      arrow.visible = !!dest;
    }
    function movement(dt, x, z) {
      const player = b.pilot;
      walking = false;
      if (x || z) {
        dest = null;
        path = [];
        arrow.visible = false;
        const c = Math.cos(view.yaw),
          s = Math.sin(view.yaw);
        [x, z] = [x * c + z * s, z * c - x * s];
      } else if (dest) {
        x = dest.x - player.x;
        z = dest.z - player.z;
        if (Math.hypot(x, z) < 0.009) {
          player.x = dest.x;
          player.z = dest.z;
          dest = path.shift() || null;
          arrow.visible = !!dest;
          return;
        }
      }
      const len = Math.hypot(x, z);
      if (len > 0.001) {
        const rate = Math.min(dt * 1.568, dest ? len : 1) / len;
        const free = (a, bz) => H.free(b, a, bz);
        const ox = player.x,
          oz = player.z;
        const nx = clamp(ox + x * rate, -4.386, 4.386),
          nz = clamp(oz + z * rate, -3.386, 3.386);
        if (free(nx, nz)) {
          player.x = nx;
          player.z = nz;
        } else if (free(nx, oz)) player.x = nx;
        else if (free(ox, nz)) player.z = nz;
        walking = Math.abs(player.x - ox) + Math.abs(player.z - oz) > 0.0001;
        if (!walking) walkTo(null);
        const target = Math.atan2(x, z);
        direction +=
          Math.atan2(Math.sin(target - direction), Math.cos(target - direction)) * Math.min(1, dt * 16);
        step += dt;
        const range = clamp((view.zoom - 0.72) * 1.44, 0.22, 1);
        view.x = lerp(view.x, player.x * TILE * range, Math.min(1, dt * 3.6));
        view.z = lerp(view.z, player.z * TILE * range, Math.min(1, dt * 3.6));
      }
    }
    function center() {
      Object.assign(view, { yaw: 0.216, pitch: 0.576, zoom: 1, x: 0, z: 0 });
      walkTo(null);
    }
    function focus(item) {
      view.x = item.x * TILE;
      view.z = item.z * TILE;
      view.zoom = 1.28;
    }
    function rotate(dx, dy) {
      view.yaw -= dx * 0.0063;
      view.pitch = clamp(view.pitch + dy * 0.005, 0.21, 1.337);
    }
    function zoom(amount) {
      view.zoom = clamp(view.zoom * amount, 0.696, 2.363);
    }
    function pan(dx, dy) {
      const c = Math.cos(view.yaw),
        s = Math.sin(view.yaw),
        k = 0.026 / view.zoom;
      view.x = clamp(view.x - (dx * c + dy * s) * k, -14, 14);
      view.z = clamp(view.z + (dx * s - dy * c) * k, -10, 10);
    }
    function project(x, y, z) {
      vec.set(x * TILE, y, z * TILE).project(camera);
      return {
        x: (vec.x + 1) * innerWidth * 0.5,
        y: (1 - vec.y) * innerHeight * 0.5,
        v: vec.z < 1 && vec.z > 0,
      };
    }
    function dust(t, at, intensity) {
      effects.position.copy(at);
      effects.position.y = 0;
      effects.visible = intensity > 0;
      if (!effects.visible) return;
      for (const { puff, a, r, y, delay } of specks) {
        const age = (t * 0.856 + delay * 3) % 1,
          dist = 0.82 + age * r * 4.918;
        puff.position.set(Math.cos(a) * dist, 0.61 + y * age * 1.293, Math.sin(a) * dist);
        puff.material.opacity = 0.76 * Math.sin(age * PI);
        puff.scale.setScalar(Math.max(0.001, (1.04 + age * 1.961) * Math.min(0.76, intensity)));
      }
    }
    let hasCamera = false;
    function update(t, dt, mode = {}) {
      const {
        preview = false,
        burn = 0,
        drop = -1,
        launch = -1,
        keys = [0, 0],
        panel = 0,
        paused = false,
      } = mode;
      const aspect = innerWidth / innerHeight,
        mobile = innerWidth < 750 || aspect < 0.94;
      const approach = mode.still ? 1 : 1 - Math.exp(-dt * 6.886);
      const k = hasCamera ? approach : 1;
      hasCamera = true;
      if (!paused) {
        if (!preview && drop < 0 && launch < 0) movement(dt, ...keys);
        else walking = false;
      }
      pilot.move(walking ? step : t, walking);
      pilot.g.position.set(
        b.pilot.x * TILE,
        0.847 + (walking ? 0.055 * Math.abs(Math.sin(step * 10.5)) : 0.011 * Math.sin(t * 2.4)),
        b.pilot.z * TILE
      );
      pilot.g.rotation.y = direction;
      pilotShadow.position.set(b.pilot.x * TILE, 0.019, b.pilot.z * TILE);
      pilot.g.visible = pilotShadow.visible = drop < 0;
      if (dest) arrow.scale.setScalar(1 + Math.sin(t * 4) * 0.115);
      const hasLoad = b.buildings.length > 0;
      courier.visible = hasLoad && drop < 0;
      if (hasLoad) {
        const n = b.buildings.length;
        const leg = Math.floor(t / 3.5) % (n + 1);
        const a = leg === 0 ? H.pod : b.buildings[leg - 1],
          x = leg === n ? H.pod : b.buildings[leg];
        const f = smooth((t / 3.5) % 1);
        courier.position.set(
          lerp(a.x, x.x, f) * TILE,
          3.448 + Math.sin(t * 2.39) * 0.173 + Math.sin(f * PI) * 0.976,
          lerp(a.z, x.z, f) * TILE
        );
        courier.rotation.y = Math.atan2(x.x - a.x, x.z - a.z);
        courier.rotation.x = Math.sin(f * PI) * 0.14;
      }
      pad.animate(t);
      pod.animate(t, drop < 0 ? 1 : smooth((drop - 0.82) / 0.18));
      const speed = H.power(state, b).ratio;
      for (const inst of instances) {
        const { m, g } = inst;
        if (inst.grow < 1) {
          inst.grow = Math.min(1, inst.grow + dt * 2.769);
          g.scale.setScalar(0.1 + 0.9 * (1 - (1 - inst.grow) ** 3) + 0.077 * Math.sin(inst.grow * PI));
        }
        const on = m.kind === 'solar' ? m.active : H.machineState(state, b, m) === 'Producing';
        inst.animate(b.age * speed * H.grade(m), on);
      }
      const labView = preview || launch >= 0;
      // Keep machinery between the inspection camera and the ship from cutting across the pad.
      for (const obj of content.children) {
        const x = obj.position.x - H.pad.x * TILE,
          z = obj.position.z - H.pad.z * TILE;
        obj.visible = !labView || z + Math.sin(0.322) * x < 0.7;
      }
      if (labView) courier.visible = pilot.g.visible = pilotShadow.visible = false;
      let target = {
        yaw: view.yaw,
        pitch: view.pitch,
        dist: Math.max(31.5, 35.8 / aspect) / view.zoom,
        x: view.x,
        y: 1.19,
        z: view.z,
        offsetX: 0,
        offsetY: 0,
      };
      pod.g.position.y = 0;
      podJets.visible = false;
      shipRoot.position.y = 0.498;
      if (drop >= 0) {
        const u = clamp(drop, 0, 1),
          height = 32 * (1 - smooth(u / 0.866)) + 0.487 * Math.sin(clamp((u - 0.86) * 7, 0, 1) * PI);
        pod.g.position.y = height;
        podJets.visible = u < 0.931;
        podJets.scale.y = 0.8 + 0.116 * Math.sin(t * 63) + 0.8 * smooth(u / 0.64);
        pod.g.rotation.z = 0.065 * Math.sin(u * 11) * (1 - u);
        const f = smooth((u - 0.623) / 0.377);
        target = {
          ...target,
          yaw: lerp(-0.5 + u * 0.637, target.yaw, f),
          pitch: lerp(0.095 + u * 0.229, target.pitch, f),
          dist: lerp((10.68 + u * 4.3) * Math.max(1, 0.74 / aspect), target.dist, f),
          x: lerp(H.pod.x * TILE, 0, f),
          y: lerp(height + 1.08, target.y, f),
        };
        dust(t, pod.g.position, smooth((u - 0.584) * 4) * (1 - f) * 2.7);
      } else if ((preview || launch >= 0) && rocket) {
        const panelBottom = mobile && (aspect < 0.94 || innerHeight > 590) && preview && launch < 0;
        const stage = launch >= 0 ? Math.min(1, launch) : 0;
        const height = stage ** 2.39 * 71;
        const n = rocket.height;
        shipRoot.position.y = 0.498 + height;
        shipRoot.rotation.y = mode.spin || 0;
        target = {
          yaw: 0.322 + stage * 0.663,
          pitch: lerp(0.033, -0.274, smooth(stage * 2)),
          dist:
            Math.max(10.318, n * 2.087) *
            (panelBottom ? 1.817 : 1) *
            Math.max(1, (mobile ? 0.482 : 1.06) / aspect),
          x: H.pad.x * TILE,
          y: height + n * 0.494 + 0.348,
          z: 0,
          offsetX: panelBottom ? 0 : panel * 0.49,
          offsetY: panelBottom ? innerHeight * 0.284 : 0,
        };
        if (launch >= 0) {
          target.dist *= 1.089 + stage * 0.352;
          target.offsetX = 0;
        }
        dust(t, shipRoot.position, launch >= 0 ? 2 * (1 - smooth(stage * 2.25)) : burn * 0.88);
      } else {
        effects.visible = false;
        if (panel && !mobile) target.offsetX = panel * 0.421;
      }
      if (rocket) {
        for (const u of rocket.windows) {
          u.time.value = t;
          u.firing.value = burn;
        }
        for (const v of vents) {
          v.visible = burn > 0 || (launch >= 0 && launch < 0.135);
          v.userData.jet.value = t;
          v.scale.y = 0.851 + 0.072 * Math.sin(t * 33);
        }
      }
      if (fire) fire(t, launch >= 0 ? 1 : burn);
      const chase = launch >= 0 || drop >= 0;
      target.yaw = cam.yaw + Math.atan2(Math.sin(target.yaw - cam.yaw), Math.cos(target.yaw - cam.yaw));
      for (const key in cam) cam[key] = lerp(cam[key], target[key], chase ? 1 : k);
      const { yaw, pitch, dist, x, y, z, offsetX, offsetY } = cam;
      camera.aspect = aspect;
      camera.fov = 43;
      camera.setViewOffset(innerWidth, innerHeight, offsetX, offsetY, innerWidth, innerHeight);
      camera.position.set(
        x + Math.sin(yaw) * Math.cos(pitch) * dist,
        y + Math.sin(pitch) * dist,
        z + Math.cos(yaw) * Math.cos(pitch) * dist
      );
      camera.lookAt(x, y, z);
      camera.updateMatrixWorld();
      land.animate(t, camera, yaw);
      scene.fog.near = Math.max(32, dist + 3);
      scene.fog.far = Math.max(94, dist + 65);
      lights.sun.shadow.autoUpdate = !paused;
    }
    refresh();
    return {
      scene,
      camera,
      view,
      update,
      point,
      project,
      center,
      focus,
      rotate,
      zoom,
      pan,
      placement,
      showHover,
      select,
      walkTo,
      refresh,
      updateShip,
      dispose: () => dispose(scene),
    };
  }
  root.Surface = surface;
})(window);
