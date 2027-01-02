/* A sky dome in screen coordinates. The curved limb, weather and oceans move separately. */
(function (root) {
  'use strict';
  const { T, TAU, random, canvasMap } = Art;
  function skyMap() {
    return canvasMap('starfield', 2048, 1280, (ctx, w, h) => {
      const rand = random(54368);
      ctx.fillStyle = '#030a1c';
      ctx.fillRect(0, 0, w, h);
      function mist(x, y, r, c) {
        const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
        grad.addColorStop(0, c);
        grad.addColorStop(1, '#00000000');
        ctx.fillStyle = grad;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      ctx.globalCompositeOperation = 'lighter';
      mist(0.76 * w, 0.02 * h, w * 0.49, '#10274c');
      mist(0.58 * w, 0.74 * h, w * 0.52, '#032750');
      mist(0.06 * w, 0.3 * h, w * 0.28, '#081429');
      mist(0.03 * w, 1.01 * h, w * 0.4, '#0a1634');
      for (let i = 0; i < 600; i++) {
        const x = rand(),
          y = 0.75 - x * 0.77 + Math.sin(x * 5.5) * 0.065 + (rand() + rand() + rand() - 1.5) * 0.23;
        mist(x * w, y * h, w * (rand() * 0.085 + 0.021), i % 3 ? '#07377e09' : '#81397408');
      }
      for (let i = 0; i < 4250; i++) {
        const x = rand() * w,
          y = rand() * h,
          k = rand() ** 6;
        const r = rand() * 0.66 + k * 1.21;
        ctx.fillStyle = i % 6 === 0 ? '#ffeac6' : i % 4 === 0 ? '#94caff' : '#d3edff';
        ctx.globalAlpha = (0.24 + rand() * 0.72) * (i % 3 ? 0.85 : 1);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fill();
        if (k > 0.71) mist(x, y, r * 5, '#70b5ff4d');
        if (k > 0.96 && i % 3 === 0) {
          ctx.fillStyle = '#cfecff';
          const q = 2 + rand() * 6;
          ctx.beginPath();
          ctx.moveTo(x - q * 0.82, y);
          ctx.lineTo(x - 0.85, y - 1);
          ctx.lineTo(x, y - q);
          ctx.lineTo(x + 0.85, y - 1);
          ctx.lineTo(x + q * 0.82, y);
          ctx.lineTo(x + 1, y + 0.6);
          ctx.lineTo(x, y + q);
          ctx.lineTo(x - 1, y + 0.6);
          ctx.closePath();
          ctx.fill();
          mist(x, y, 18, '#70b5ff80');
        }
      }
      ctx.globalAlpha = 1;
    });
  }
  function noiseTexture() {
    const data = new Uint8Array(256 * 256),
      rnd = random(382);
    for (let i = 0; i < data.length; i++) data[i] = rnd() * 256;
    const t = new T.DataTexture(data, 256, 256, T.RedFormat);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.minFilter = t.magFilter = T.LinearFilter;
    t.needsUpdate = true;
    return t;
  }
  const fragment = `
    varying vec2 vUv;
    uniform sampler2D stars;
    uniform sampler2D noiseTex;
    uniform float time;
    uniform float aspect;
    uniform vec3 place;
    uniform float spin;
    uniform vec3 ocean;
    uniform vec3 land;
    uniform vec3 air;
    uniform vec3 beach;
    uniform float haze;
    uniform float sunShow;
    float noise(vec2 p) {
      vec2 i=floor(p), f=fract(p);
      f=f*f*(3.-2.*f);
      vec2 q=(i+0.5)/256.;
      vec2 d=vec2(1./256.,0.);
      return mix(mix(texture2D(noiseTex,q).r,texture2D(noiseTex,q+d.xy).r,f.x),
        mix(texture2D(noiseTex,q+d.yx).r,texture2D(noiseTex,q+d.xx).r,f.x),f.y);
    }
    mat2 rot=mat2(.8,.6,-.6,.8);
    float fbm(vec2 p) {
      float n=noise(p)*.46;
      p=rot*p*2.16+54.3; n+=noise(p)*.255;
      p=rot*p*2.12+14.8; n+=noise(p)*.144;
      p=rot*p*2.04+2.4; n+=noise(p)*.077;
      p=rot*p*2.09+8.3; n+=noise(p)*.042;
      p=rot*p*2.13+2.1; n+=noise(p)*.022;
      return n;
    }
    void main(){
      vec2 uv=(vUv-vec2(.5,0.))*vec2(aspect,1.);
      vec2 skyUV=(vUv-.5)*min(vec2(1.),vec2(aspect/1.6,1.6/aspect))+.5;
      vec3 color=texture2D(stars,skyUV).rgb;
      vec2 coord=(uv-place.xy)/place.z;
      float r=length(coord);
      float edge=(r-1.)*place.z;
      float angle=-.50;
      vec2 sunDir=vec2(sin(angle),cos(angle));
      float sun=length((coord-sunDir)*place.z);
      vec3 atm=air*(.25+.65*exp(-sun*1.8));
      if (edge<0.) {
        float z=sqrt(max(0.,1.-r*r));
        vec3 normal=vec3(coord,z);
        vec2 point=vec2(atan(normal.x,normal.z),asin(normal.y))*vec2(4.6,5.6);
        point+=vec2(spin+time*.0023,7.13);
        vec2 warp=vec2(fbm(point*1.8),fbm(point*2.3+2.5));
        float h=fbm(point*2.7+warp*2.1);
        float detail=noise(point*70.)*.6+noise(point*144.)*.4;
        float coast=smoothstep(.47,.538,h);
        vec3 water=ocean*(.51+h*.76);
        water=mix(water,air*.52,smoothstep(.385,.518,h)*.58);
        water+=vec3(.02,.07,.09)*detail*.35;
        vec3 grass=land*(.44+warp.y*.87+detail*.32);
        grass=mix(beach,grass,smoothstep(.523,.57,h));
        grass=mix(grass,land*.52,smoothstep(.62,.78,h)*.7);
        vec3 ground=mix(water,grass,smoothstep(.52,.53,h));
        ground+=air*.13*exp(-abs(.505-h)*70.);
        vec2 cloudUV=point*vec2(2.8,5.9)+warp*3.+time*.003;
        float cover=fbm(point*1.62+time*.001);
        float cloud=fbm(cloudUV+cover*3.55)*.82+.38*cover+detail*.07;
        float density=smoothstep(.624,.817,cloud)*haze;
        float shade=smoothstep(.5,.69,cloud);
        ground*=1.-.2*shade;
        ground=mix(ground,vec3(.87,.958,1.)*(.77+.29*detail),density);
        float light=clamp(dot(normal,normalize(vec3(-.63,.76,.19)))*.86+.18,.02,1.);
        color=ground*(.13+light*light*1.27);
        float limb=pow(1.-z,3.3);
        color=mix(color,air*(light*.78+.21),limb*.8);
        color+=vec3(.34,.58,1.)*pow(1.-z,9.)*.69;
        color+=.15*air*exp(-sun*6.);
        color+=vec3(.19,.28,.35)*pow(max(0.,dot(normal,normalize(vec3(-.53,.78,.38)))),95.)*(1.-density)*(.33+detail)*sunShow;
      } else {
        color+=atm*(.47*exp(-edge*58.)+.074*exp(-edge*8.)+.77*exp(-edge*280.));
      }
      color+=vec3(.46,.79,1.)*exp(-abs(edge)*365.)*.6;
      vec2 pos=(coord-sunDir)*place.z;
      color+=sunShow*((vec3(1.,.67,.2)*exp(-sun*22.)+vec3(.41,.68,1.)*exp(-sun*8.))*.95+vec3(1.,.92,.81)*exp(-sun*94.)*8.);
      color+=sunShow*vec3(.88,.75,.54)*exp(-abs(pos.y)*550.)*exp(-abs(pos.x)*8.)*.53;
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`;
  const palettes = [
    [0x0679c5, 0x68ae62, 0x49bafc, 0xc5c37c],
    [0x692a28, 0xed6331, 0xff7641, 0xffb65c],
    [0x216598, 0xa4e5eb, 0x75e7ff, 0xd1ffff],
    [0x34215e, 0x8b51ac, 0xc887ff, 0xfb79bf],
    [0x875433, 0xffc235, 0xffc554, 0xffed92],
  ];
  function cosmos(scene) {
    const noise = noiseTexture(),
      uniforms = {
        stars: { value: skyMap() },
        noiseTex: { value: noise },
        time: { value: 0 },
        aspect: { value: 1 },
        place: { value: new T.Vector3(1, -0.86, 1.51) },
        spin: { value: 0 },
        ocean: { value: new T.Color() },
        land: { value: new T.Color() },
        air: { value: new T.Color() },
        beach: { value: new T.Color() },
        haze: { value: 1 },
        sunShow: { value: 1 },
      };
    const mat = new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy*2.,1.,1.);}',
      fragmentShader: fragment,
    });
    const back = new T.Mesh(new T.PlaneGeometry(), mat);
    back.frustumCulled = false;
    back.renderOrder = -1000;
    scene.add(back);
    function world(i) {
      const p = palettes[i];
      ['ocean', 'land', 'air', 'beach'].forEach((k, j) => uniforms[k].value.setHex(p[j]));
      uniforms.spin.value = i * 19.8;
      uniforms.haze.value = [0.94, 0.41, 0.78, 0.51, 0.42][i];
    }
    world(0);
    return {
      world,
      uniforms,
      dispose() {
        noise.dispose();
        mat.dispose();
        back.geometry.dispose();
      },
      update(t, aspect, x, y, r, sun = 1) {
        uniforms.time.value = t;
        uniforms.aspect.value = aspect;
        uniforms.place.value.set((x - 0.5) * aspect, y, r);
        uniforms.sunShow.value = sun;
      },
    };
  }
  cosmos.skyMap = skyMap;
  root.Cosmos = cosmos;
})(window);
