/* Shared geometry, materials and lighting for the orbital and surface scenes. */
(function (root) {
  'use strict';
  const T = THREE,
    PI = Math.PI,
    TAU = PI * 2;
  const colors = {
    white: 0xeeeede,
    snow: 0xffffff,
    hull: 0xc5d3df,
    steel: 0x7288a3,
    ink: 0x192b42,
    dark: 0x0f1c31,
    black: 0x0a1629,
    orange: 0xff6824,
    gold: 0xffb42b,
    blue: 0x1f5c9b,
    cyan: 0x5aeaff,
  };
  const materials = new Map(),
    geometries = new Map(),
    textures = new Map();
  function random(seed = 1) {
    let n = seed >>> 0;
    return () => {
      n = (Math.imul(1664525, n) + 1013904223) >>> 0;
      return n / 4294967296;
    };
  }
  function canvasMap(key, w, h, draw) {
    if (!textures.has(key)) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      draw(c.getContext('2d'), w, h);
      const tex = new T.CanvasTexture(c);
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 4;
      textures.set(key, tex);
    }
    return textures.get(key);
  }
  function material(color) {
    if (color && color.isMaterial) return color;
    if (!materials.has(color))
      materials.set(color, new T.MeshPhongMaterial({ color, specular: 0x111720, shininess: 19 }));
    return materials.get(color);
  }
  function unlit(color) {
    const key = 'light' + color;
    if (!materials.has(key)) materials.set(key, new T.MeshBasicMaterial({ color }));
    return materials.get(key);
  }
  function geom(key, make) {
    if (!geometries.has(key)) geometries.set(key, make());
    return geometries.get(key);
  }
  function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    if (parent) parent.add(g);
    return g;
  }
  function mesh(parent, geometry, color, x = 0, y = 0, z = 0) {
    const m = new T.Mesh(geometry, material(color));
    m.position.set(x, y, z);
    m.receiveShadow = m.castShadow = true;
    if (parent) parent.add(m);
    return m;
  }
  function box(g, w, h, d, c, x, y, z) {
    const m = mesh(
      g,
      geom('box', () => new T.BoxGeometry()),
      c,
      x,
      y,
      z
    );
    m.scale.set(w, h, d);
    return m;
  }
  function round(g, w, h, d, r, c, x, y, z) {
    r = Math.min(r, w * 0.495, h * 0.495, d * 0.495);
    const shape = geom('b' + [w, h, d, r].join(','), () => {
      const geo = new T.BoxGeometry(w, h, d, 6, 6, 6),
        p = geo.attributes.position,
        n = geo.attributes.normal;
      const half = new T.Vector3(w * 0.5 - r, h * 0.5 - r, d * 0.5 - r),
        lo = half.clone().negate();
      const point = new T.Vector3(),
        core = new T.Vector3();
      for (let i = 0; i < p.count; i++) {
        point.fromBufferAttribute(p, i);
        // Move the first two rows on either side into the radius of the corner.
        for (const k of ['x', 'y', 'z']) {
          const axis = point[k] / (half[k] + r);
          point[k] = Math.sign(axis) * (half[k] + r * Math.max(0, (Math.abs(axis) * 3 - 1) / 2));
        }
        core.copy(point).clamp(lo, half);
        point.sub(core).normalize();
        n.setXYZ(i, point.x, point.y, point.z);
        point.multiplyScalar(r).add(core);
        p.setXYZ(i, point.x, point.y, point.z);
      }
      return geo;
    });
    return mesh(g, shape, c, x, y, z);
  }
  function cyl(g, top, bot, h, c, x, y, z, n = 24) {
    return mesh(
      g,
      geom('c' + [top, bot, h, n], () => new T.CylinderGeometry(top, bot, h, n)),
      c,
      x,
      y,
      z
    );
  }
  function ball(g, rx, ry, rz, c, x, y, z, n = 24) {
    const m = mesh(
      g,
      geom('s' + n, () => new T.SphereGeometry(1, n, Math.max(6, Math.floor(n * 0.7)))),
      c,
      x,
      y,
      z
    );
    m.scale.set(rx, ry, rz);
    return m;
  }
  function rock(g, rx, ry, rz, c, x, y, z, n = 0) {
    const m = mesh(
      g,
      geom('r' + n, () => new T.DodecahedronGeometry(1, n)),
      c,
      x,
      y,
      z
    );
    m.scale.set(rx, ry, rz);
    return m;
  }
  function torus(g, r, d, c, x, y, z, n = 40) {
    return mesh(
      g,
      geom('t' + [r, d, n], () => new T.TorusGeometry(r, d, 8, n)),
      c,
      x,
      y,
      z
    );
  }
  function rod(g, a, b, r, c, n = 8) {
    const p1 = new T.Vector3(...a),
      p2 = new T.Vector3(...b);
    const m = cyl(g, r, r, p1.distanceTo(p2), c, ...p1.clone().lerp(p2, 0.5).toArray(), n);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), p2.sub(p1).normalize());
    return m;
  }
  function tube(g, points, r, c, n = 32) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    const m = mesh(g, new T.TubeGeometry(path, n, r, 8, false), c);
    m.geometry.userData.local = true;
    return m;
  }
  function plane(g, w, h, c, x, y, z) {
    const m = mesh(
      g,
      geom('quad', () => new T.PlaneGeometry()),
      c,
      x,
      y,
      z
    );
    m.scale.set(w, h, 1);
    m.castShadow = false;
    return m;
  }
  function radial(ctx, w, h, stops) {
    const a = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    stops.forEach(([pos, color]) => a.addColorStop(pos, color));
    ctx.fillStyle = a;
    ctx.fillRect(0, 0, w, h);
  }
  function shadow(g, w, d, x = 0, z = 0, opacity = 0.55) {
    const tex = canvasMap('ao', 128, 128, (...args) =>
      radial(...args, [
        [0, '#fff'],
        [0.38, '#ffffffb0'],
        [0.67, '#ffffff44'],
        [1, '#ffffff00'],
      ])
    );
    const key = 'ao' + opacity;
    if (!materials.has(key))
      materials.set(
        key,
        new T.MeshBasicMaterial({ map: tex, color: 0x142136, transparent: true, opacity, depthWrite: false })
      );
    const m = plane(g, w, d, materials.get(key), x, 0.023, z);
    m.rotation.x = -PI / 2;
    m.receiveShadow = false;
    return m;
  }
  function glow(g, c, size, x, y, z, alpha = 0.85) {
    const tex = canvasMap('glow', 128, 128, (...args) =>
      radial(...args, [
        [0, 'white'],
        [0.12, '#ffffffab'],
        [0.35, '#ffffff42'],
        [0.7, '#ffffff0a'],
        [1, '#ffffff00'],
      ])
    );
    const key = 'glow' + c + ',' + alpha;
    if (!materials.has(key))
      materials.set(
        key,
        new T.SpriteMaterial({
          color: c,
          map: tex,
          blending: T.AdditiveBlending,
          opacity: alpha,
          depthWrite: false,
        })
      );
    const m = new T.Sprite(materials.get(key));
    m.position.set(x, y, z);
    m.scale.set(size, size, 1);
    g.add(m);
    return m;
  }
  function decal(g, label, w, h, x, y, z, ink = '#142a43', bg = null) {
    const key = 'label' + [label, w, h, ink, bg];
    const tex = canvasMap(key, 512, Math.round((512 * h) / w), (ctx, W, H) => {
      if (bg) {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.fillStyle = ink;
      ctx.font = 'italic 900 ' + Math.round(H * 0.88) + 'px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, W / 2, H * 0.54, W * 0.95);
    });
    if (!materials.has(key))
      materials.set(
        key,
        new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: T.DoubleSide })
      );
    return plane(g, w, h, materials.get(key), x, y, z);
  }
  // Merge static, solid parts into a single draw call. Pivots, glass and lights stay independent.
  const solid = new T.MeshPhongMaterial({
    color: 0xffffff,
    vertexColors: true,
    specular: 0x111720,
    shininess: 19,
  });
  function batch(parent, cast = true, receive = true) {
    const list = [];
    parent.updateWorldMatrix(true, true);
    const inv = parent.matrixWorld.clone().invert();
    function collect(obj) {
      if (obj.userData.moving || !obj.visible) return;
      if (
        obj.isMesh &&
        obj.material.isMeshPhongMaterial &&
        !obj.material.map &&
        !obj.material.transparent &&
        !obj.material.userData.special
      )
        list.push(obj);
      else obj.children.forEach(collect);
    }
    parent.children.forEach(collect);
    if (!list.length) return null;
    let count = 0,
      indexCount = 0;
    for (const m of list) {
      const a = m.geometry;
      count += a.attributes.position.count;
      indexCount += a.index ? a.index.count : a.attributes.position.count;
    }
    const p = new Float32Array(count * 3),
      n = new Float32Array(count * 3),
      c = new Float32Array(count * 3);
    const indices = count > 65535 ? new Uint32Array(indexCount) : new Uint16Array(indexCount);
    const v = new T.Vector3(),
      mat = new T.Matrix4(),
      normal = new T.Matrix3();
    let offset = 0,
      idx = 0;
    for (const m of list) {
      const geo = m.geometry,
        a = geo.attributes,
        color = m.material.color;
      mat.multiplyMatrices(inv, m.matrixWorld);
      normal.getNormalMatrix(mat);
      for (let i = 0; i < a.position.count; i++) {
        const k = (offset + i) * 3;
        v.fromBufferAttribute(a.position, i).applyMatrix4(mat).toArray(p, k);
        v.fromBufferAttribute(a.normal, i).applyNormalMatrix(normal).toArray(n, k);
        if (a.color) {
          c[k] = a.color.getX(i) * color.r;
          c[k + 1] = a.color.getY(i) * color.g;
          c[k + 2] = a.color.getZ(i) * color.b;
        } else color.toArray(c, k);
      }
      if (geo.index) for (const i of geo.index.array) indices[idx++] = offset + i;
      else for (let i = 0; i < a.position.count; i++) indices[idx++] = offset + i;
      offset += a.position.count;
      m.removeFromParent();
      if (geo.userData.local) geo.dispose();
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(p, 3));
    geo.setAttribute('normal', new T.BufferAttribute(n, 3));
    geo.setAttribute('color', new T.BufferAttribute(c, 3));
    geo.setIndex(new T.BufferAttribute(indices, 1));
    geo.userData.local = true;
    const result = mesh(parent, geo, solid);
    result.castShadow = cast;
    result.receiveShadow = receive;
    return result;
  }
  function pivot(parent, x = 0, y = 0, z = 0) {
    const p = group(parent, x, y, z);
    p.userData.moving = true;
    return p;
  }
  function dispose(g) {
    if (!g) return;
    g.removeFromParent();
    g.traverse((m) => {
      if (m.geometry && m.geometry.userData.local) m.geometry.dispose();
      if (m.material && m.material.userData.local) m.material.dispose();
      if (m.shadow && m.shadow.dispose) m.shadow.dispose();
    });
  }
  function lighting(scene, space = false) {
    const sky = new T.HemisphereLight(
      space ? 0xd7e6ff : 0xfffaff,
      space ? 0x728cbb : 0xccbdba,
      space ? 1.28 : 1.7
    );
    const sun = new T.DirectionalLight(space ? 0xffecd5 : 0xffeed6, space ? 3.5 : 2.75);
    sun.position.set(-22, space ? 20 : 32, space ? 15 : 13);
    sun.castShadow = true;
    const extent = space ? 11 : 27;
    Object.assign(sun.shadow.camera, {
      left: -extent,
      right: extent,
      bottom: -extent,
      top: extent,
      near: 1,
      far: 85,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias = -0.00022;
    sun.shadow.normalBias = space ? 0.018 : 0.038;
    sun.shadow.mapSize.set(1536, 1536);
    const rim = new T.DirectionalLight(space ? 0x7adeff : 0xc2e4ff, space ? 3.1 : 1);
    rim.position.set(5, space ? -1 : 3, -8);
    scene.add(sky, sun, rim);
    return { sun, sky, rim };
  }
  function engine(canvas) {
    const renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.setClearColor(0x081527);
    return renderer;
  }
  root.Art = {
    T,
    PI,
    TAU,
    colors,
    random,
    canvasMap,
    material,
    unlit,
    geom,
    group,
    pivot,
    mesh,
    box,
    round,
    cyl,
    ball,
    rock,
    torus,
    rod,
    tube,
    plane,
    shadow,
    glow,
    decal,
    batch,
    dispose,
    lighting,
    engine,
  };
})(window);
