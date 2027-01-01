/* Pip, the station's expedition engineer. */
(function (root) {
  'use strict';
  const {
    T,
    PI,
    colors: C,
    group,
    pivot,
    mesh,
    box,
    round,
    cyl,
    ball,
    torus,
    tube,
    plane,
    glow,
    unlit,
    batch,
    canvasMap,
    rod,
  } = Art;
  const glass = new T.ShaderMaterial({
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec4 mv=modelViewMatrix*vec4(position,1.);
        vNormal=normalize(normalMatrix*normal);
        vView=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying vec3 vNormal;
      varying vec3 vView;
      float spot(vec3 r, vec3 target, float k) { return pow(max(0.,dot(r,normalize(target))),k); }
      void main() {
        vec3 n=normalize(vNormal);
        vec3 r=reflect(-normalize(vView),n);
        float facing=max(0.,dot(n,normalize(vView)));
        float fresnel=pow(1.-facing,2.8);
        float edge=r.y+.13*r.x+.24+.2*r.x*r.x;
        vec3 space=mix(vec3(.008,.019,.065),vec3(.025,.108,.235),smoothstep(-.15,1.,r.y));
        vec3 ground=mix(vec3(.03,.20,.34),vec3(.006,.023,.09),smoothstep(0.,.72,-edge));
        ground+=.08*vec3(.5,.7,1.)*smoothstep(.25,.65,sin(r.x*13.+sin(r.y*27.))*sin(r.y*50.))*(1.-smoothstep(.0,.65,abs(edge)));
        vec3 color=mix(ground,space,smoothstep(-.01,.015,edge));
        color+=vec3(.08,.28,.44)*exp(-abs(edge)*13.);
        color+=vec3(.09,.23,.36)*exp(-abs(edge-.015)*48.);
        color+=vec3(.35,.62,.98)*fresnel;
        color+=vec3(1.0,.73,.4)*spot(r,vec3(-.78,.47,.36),18.)*.48;
        color+=vec3(1.0,.98,.87)*spot(r,vec3(-.78,.47,.36),160.)*2.;
        color+=vec3(.33,.67,1.)*spot(r,vec3(.86,.4,-.38),30.)*.86;
        vec2 l=vec2(r.x+.41*r.y,r.y-.24*r.x);
        color+=vec3(.51,.73,1.)*(1.-smoothstep(.0,.024,abs(l.y-.85)-.07))*(1.-smoothstep(.2,.225,abs(l.x+.16)));
        color+=vec3(.48,.7,.9)*(1.-smoothstep(.0,.02,abs(l.y-.85)-.07))*(1.-smoothstep(.06,.075,abs(l.x-.19)));
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  });
  function patch(g, x, y, z, scale) {
    const tex = canvasMap('missionPatch', 256, 256, (c, w, h) => {
      c.translate(w / 2, h / 2);
      c.rotate(-0.38);
      c.fillStyle = '#162f4f';
      c.beginPath();
      c.arc(0, 0, 124, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ff7b23';
      c.beginPath();
      c.arc(0, 0, 65, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = 'white';
      c.lineWidth = 12;
      c.beginPath();
      c.ellipse(0, 0, 103, 23, 0, -0.5, Math.PI + 0.3);
      c.stroke();
      c.fillStyle = 'white';
      c.beginPath();
      c.moveTo(76, -95);
      c.lineTo(83, -75);
      c.lineTo(103, -69);
      c.lineTo(83, -63);
      c.lineTo(76, -43);
      c.lineTo(70, -63);
      c.lineTo(50, -69);
      c.lineTo(70, -75);
      c.fill();
    });
    const material = new T.MeshPhongMaterial({ map: tex, transparent: true, depthWrite: false });
    material.userData.local = true;
    return plane(g, scale, scale, material, x, y, z);
  }
  function pilot(parent, eva = false) {
    const g = group(parent);
    // Hard-shell life-support pack, air bottles, radio and latches.
    round(g, 1.81, 2.17, 0.76, 0.22, C.ink, 0, 0.02, -0.66);
    round(g, 1.87, 1.96, 0.78, 0.19, C.orange, 0, 0.08, -0.68);
    round(g, 1.71, 1.72, 0.48, 0.16, C.hull, 0, 0.1, -0.93);
    round(g, 1.22, 1.16, 0.24, 0.12, C.white, 0, 0.12, -1.15);
    for (let i = 0; i < 4; i++) box(g, 0.64, 0.07, 0.035, C.ink, 0, 0.14 - i * 0.14, -1.277);
    patch(g, 0, 0.43, -1.28, 0.4).rotation.y = PI;
    for (const side of [-1, 1]) {
      cyl(g, 0.22, 0.22, 1.43, C.white, side * 0.85, 0.06, -0.69, 16);
      ball(g, 0.22, 0.22, 0.22, C.steel, side * 0.85, 0.74, -0.69, 16);
      for (const h of [-0.62, -0.32, 0.46]) cyl(g, 0.232, 0.232, 0.1, C.ink, side * 0.85, h, -0.69, 16);
    }
    cyl(g, 0.028, 0.044, 1.4, C.steel, 0.83, 1.2, -0.77, 8);
    ball(g, 0.08, 0.085, 0.08, unlit(0xff4f2a), 0.83, 1.91, -0.77, 12);
    glow(g, 0xff5529, 0.42, 0.83, 1.91, -0.77);
    // Pressure suit waist and control unit.
    round(g, 1.53, 1.55, 1.14, 0.37, C.white, 0, -0.02, 0);
    round(g, 1.42, 0.58, 1.04, 0.22, C.steel, 0, -0.77, 0.0);
    round(g, 1.59, 0.25, 1.2, 0.115, C.ink, 0, -0.58, 0);
    for (const side of [-1, 1]) {
      round(g, 0.18, 0.98, 0.21, 0.065, C.orange, side * 0.54, 0.06, 0.46).rotation.z = -side * 0.12;
      round(g, 0.32, 0.36, 0.28, 0.07, C.hull, side * 0.58, -0.57, 0.43);
      round(g, 0.19, 0.095, 0.13, 0.03, C.steel, side * 0.58, -0.5, 0.56);
    }
    round(g, 0.48, 0.26, 0.12, 0.025, C.steel, 0, -0.57, 0.62);
    round(g, 0.32, 0.14, 0.14, 0.025, C.gold, 0, -0.57, 0.63);
    round(g, 0.94, 0.67, 0.23, 0.095, C.hull, 0, -0.015, 0.585);
    round(g, 0.8, 0.55, 0.19, 0.07, C.ink, 0, -0.015, 0.65);
    round(g, 0.62, 0.17, 0.05, 0.02, 0x125276, 0, 0.087, 0.743);
    for (let i = 0; i < 5; i++) box(g, 0.058, 0.068, 0.016, unlit(C.cyan), -0.235 + i * 0.098, 0.09, 0.776);
    for (let i = 0; i < 3; i++)
      round(
        g,
        0.145,
        0.115,
        0.07,
        0.025,
        [C.orange, C.white, 0x55d1ba][i],
        -0.202 + i * 0.202,
        -0.115,
        0.738
      );
    for (const side of [-1, 1])
      tube(
        g,
        [
          [side * 0.74, -0.3, 0.11],
          [side * 0.91, -0.43, 0.16],
          [side * 0.88, -0.68, -0.14],
          [side * 0.89, -0.43, -0.58],
        ],
        0.073,
        C.ink,
        15
      );
    cyl(g, 0.76, 0.69, 0.22, C.ink, 0, 0.62, 0);
    cyl(g, 0.76, 0.8, 0.12, C.orange, 0, 0.675, 0);
    const head = pivot(g, 0, 0.72, 0.05);
    ball(head, 1.225, 1.106, 1.103, C.snow, 0, 0.805, 0, 48);
    ball(head, 1.23, 1.08, 1.09, C.hull, 0, 0.78, -0.04, 40);
    ball(head, 1.161, 0.943, 0.897, C.orange, 0, 0.773, 0.33, 48);
    ball(head, 1.115, 0.895, 0.884, C.ink, 0, 0.772, 0.397, 48);
    ball(head, 1.049, 0.833, 0.827, 0xffba43, 0, 0.783, 0.491, 48);
    ball(head, 1.022, 0.8, 0.812, glass, 0, 0.782, 0.543, 64);
    for (const side of [-1, 1]) {
      const ear = group(head, side * 1.127, 0.804, -0.025);
      ear.rotation.z = (-side * PI) / 2;
      for (const [r, h, y, c] of [
        [0.451, 0.19, 0.0, C.ink],
        [0.384, 0.19, 0.111, C.orange],
        [0.308, 0.19, 0.175, C.white],
        [0.206, 0.06, 0.29, C.steel],
        [0.144, 0.07, 0.314, C.ink],
      ])
        cyl(ear, r, r, h, c, 0, y, 0);
      for (let i = 0; i < 3; i++) box(ear, 0.115, 0.023, 0.032, unlit(C.cyan), 0, 0.355, (i - 1) * 0.066);
      round(head, 0.14, 0.302, 0.21, 0.058, C.hull, side * 0.939, 0.82, 0.842).rotation.y = side * 0.49;
      round(head, 0.07, 0.183, 0.239, 0.03, unlit(0xbcfaff), side * 0.962, 0.821, 0.842).rotation.y =
        side * 0.49;
    }
    // Flexible joint assemblies and independently posed gloves.
    const arms = [],
      legs = [];
    for (const side of [-1, 1]) {
      const arm = pivot(g, side * 0.819, 0.325, 0);
      arms.push(arm);
      ball(arm, 0.392, 0.367, 0.416, C.ink, 0, 0, 0);
      cyl(arm, 0.35, 0.318, 0.615, C.white, 0, -0.281, 0);
      ball(arm, 0.359, 0.305, 0.349, C.snow, 0, -0.013, 0);
      cyl(arm, 0.356, 0.353, 0.152, C.orange, 0, -0.119, 0);
      if (eva) patch(arm, 0, -0.302, 0.344, 0.321);
      const elbow = group(arm, 0, -0.61, 0);
      ball(elbow, 0.282, 0.269, 0.295, C.ink, 0, 0, 0);
      for (let i = 0; i < 3; i++) cyl(elbow, 0.288, 0.288, 0.042, C.steel, 0, -0.116 * i + 0.08, 0, 16);
      cyl(elbow, 0.322, 0.29, 0.487, C.white, 0, -0.392, 0);
      cyl(elbow, 0.316, 0.312, 0.137, C.orange, 0, -0.555, 0);
      cyl(elbow, 0.299, 0.271, 0.131, C.ink, 0, -0.686, 0);
      const hand = group(elbow, 0, -0.761, 0);
      round(hand, 0.51, 0.37, 0.411, 0.15, C.hull, 0, -0.12, 0);
      round(hand, 0.465, 0.33, 0.213, 0.089, C.white, 0, -0.101, 0.12);
      const waving = eva && side === -1;
      for (let j = 0; j < 4; j++) {
        const f = group(hand, (j - 1.5) * 0.116, -0.23, 0);
        f.rotation.z = waving ? (j - 1.5) * 0.146 : 0;
        f.rotation.x = waving ? 0.1 : -0.46;
        const h = (waving ? 0.355 : 0.212) - Math.abs(j - 1.2) * 0.032;
        round(f, 0.137, h, 0.205, 0.064, C.white, 0, -h * 0.42, 0);
        round(f, 0.134, 0.131, 0.196, 0.057, C.ink, 0, -h * 0.9, 0);
      }
      round(hand, 0.191, 0.338, 0.23, 0.086, C.white, side * 0.238, -0.116, 0.19).rotation.z = side * 0.65;
      elbow.rotation.x = eva ? (side === 1 ? -0.66 : -0.42) : -0.32;
      elbow.rotation.z = eva ? (side === 1 ? 0.05 : -1.025) : 0;
      hand.rotation.y = side === 1 ? 0.32 : -0.18;
      arm.rotation.z = side * (eva ? (side === 1 ? 0.57 : 1.39) : 0.18);
      arm.rotation.x = eva ? (side === 1 ? 0.27 : -0.44) : 0;
      const leg = pivot(g, side * 0.391, -0.864, 0.005);
      legs.push(leg);
      cyl(leg, 0.341, 0.308, 0.615, C.white, 0, -0.25, 0);
      ball(leg, 0.337, 0.274, 0.332, C.hull, 0, 0, 0);
      cyl(leg, 0.35, 0.345, 0.14, C.orange, 0, -0.213, 0);
      round(leg, 0.402, 0.252, 0.09, 0.041, C.hull, 0, -0.356, 0.281);
      const knee = group(leg, 0, -0.62, 0);
      ball(knee, 0.293, 0.283, 0.3, C.ink, 0, 0, 0);
      round(knee, 0.471, 0.351, 0.23, 0.091, C.steel, 0, 0, 0.25);
      cyl(knee, 0.317, 0.341, 0.512, C.white, 0, -0.337, 0);
      cyl(knee, 0.349, 0.344, 0.147, C.orange, 0, -0.457, 0);
      round(knee, 0.69, 0.433, 0.914, 0.153, C.white, 0, -0.707, 0.099);
      round(knee, 0.71, 0.23, 0.978, 0.084, C.ink, 0, -0.86, 0.105);
      for (let j = 0; j < 5; j++) box(knee, 0.602, 0.071, 0.091, C.steel, 0, -0.99, -0.225 + j * 0.16);
      knee.rotation.x = eva ? (side === 1 ? 0.98 : 0.72) : 0;
      leg.rotation.z = side * (eva ? (side === 1 ? 0.38 : 0.21) : 0.085);
      leg.rotation.x = eva ? (side === 1 ? -0.36 : -1.11) : 0;
      leg.rotation.y = side * 0.18;
      batch(leg);
      batch(arm);
    }
    batch(head);
    batch(g);
    const controls = {
      g,
      head,
      arms,
      legs,
      move(t, walking) {
        const swing = walking ? Math.sin(t * 10.5) * 0.53 : 0;
        if (!eva) {
          head.rotation.set(0.05 + 0.037 * Math.sin(t * 1.8), 0.13 * Math.sin(t * 0.97), 0);
          for (let i = 0; i < 2; i++) {
            legs[i].rotation.x = swing * (i ? 1 : -1);
            arms[i].rotation.x = swing * (i ? -1 : 1);
          }
        } else {
          arms[0].rotation.z = -1.36 + Math.sin(t * 1.39) * 0.11;
          arms[1].rotation.z = 0.6 + Math.sin(t * 1.21) * 0.1;
          legs[0].rotation.x = -1.12 + 0.06 * Math.cos(t * 1.23);
          legs[1].rotation.x = -0.38 + 0.1 * Math.cos(t * 1.16);
          head.rotation.set(0.052 + Math.sin(t * 0.92) * 0.04, -0.082 + 0.1 * Math.sin(t * 0.79), 0.084);
        }
      },
    };
    return controls;
  }
  root.Pilot = pilot;
})(window);
