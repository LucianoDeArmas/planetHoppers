/* Instruments, flight school, throttle and camera controls for player flights. */
(function (root) {
  'use strict';
  const H = Hop,
    F = H.flight,
    I = icon,
    clamp = H.clamp;
  const modes = { level: 'Level', free: 'Hold', pro: 'Prograde', retro: 'Retrograde' };
  const cameras = ['Chase', 'Orbit', 'Landing'];
  const deg = Math.PI / 180;
  const format = (v) => (Math.abs(v) < 100 ? Number(v).toFixed(1) : HUD.n(Math.round(v)));
  function school(id = 0) {
    const world = H.worlds[id];
    return `<header>${I('helmet')}<h2>Flight school</h2>${HUD.close('back')}</header>
      <p>Pilot a loaner for free. Your factory and expedition stay as you left them.</p>
      <div class="school-worlds">${H.worlds.map((w, j) => `<button data-action="school-world" data-value="${j}" aria-pressed="${id === j}">${HUD.planet(j, 'globe-md')}<b>${w.name}</b><small>${w.gravity.toFixed(2)} g</small></button>`).join('')}</div>
      <div class="school-lessons">
        <button data-action="practice-landing"><span>${I('target')} Landing practice</span><b>Land on ${world.name}</b><small>Start above the pad. Slow your descent with short burns and touch down upright.</small></button>
        <button data-action="practice-flight"><span>${I('rocket')} Full flight</span><b>${world.name} ${I('right')} ${(H.worlds[id + 1] || H.home).name}</b><small>Lift off, turn toward your destination, coast through space and land.</small></button>
      </div>
      <p>Hold Thrust <kbd>Space</kbd> to lift off. Follow the teal arrow with the stick or <kbd>WASD</kbd>. Hold Brake <kbd>B</kbd> to hover or Assist <kbd>F</kbd> to follow the route. Release to take over.</p>`;
  }
  function pause(f, practice, sound) {
    return `<header>${I('pause')}<h2>Flight paused</h2>${HUD.close('back')}</header>
      <p>${f.dest.station ? 'Settle on the docking deck.' : 'Aim at the lit pad for a precise landing. A gentle landing on nearby ground also counts.'} Land below ${f.limits.down} m/s down, ${f.limits.drift.toFixed(1)} m/s sideways and ${Math.round(f.limits.angle)}° tilt. Gear deploys automatically.</p>
      <div class="pilot-help">${[
        ['Tilt • two axes', 'WASD / Arrows'],
        ['Full thrust', 'Hold Space'],
        ['Set throttle', 'Shift / Ctrl'],
        ['Full / cut', 'Z / X'],
        ['Brake to hover', 'Hold B'],
        ['Flight assist', 'Hold F'],
        ['Stability mode', 'C'],
        ['Landing gear', 'G'],
        ['Separate boosters', 'J'],
        ['Trajectory map', 'M'],
        ['Camera', 'V / drag'],
        ['Zoom', 'Pinch / wheel / + −'],
        ['Time speed', 'T'],
        ['Pause / resume', 'Esc'],
      ]
        .map(([what, key]) => `<div><span>${what}</span><b>${key}</b></div>`)
        .join('')}</div>
      <p>Level rights the rocket when you let go. Hold keeps the nose steady. Prograde points along your motion and Retrograde points against it. The dashed line predicts your coast. Follow the teal arrow on the steering stick. Closing speed measures motion toward the pad across its horizontal plane.</p>
      <button class="primary wide" data-action="back">${I('play')} Resume flight</button>
      <div class="pilot-options">
       <button class="secondary" data-action="pilot-retry">${I('reset')} Restart</button>
       <button class="secondary" data-action="pilot-exit">${practice ? 'Exit practice' : f.pod ? 'Return to station' : 'Revert to Rocket Lab'}</button>
       <button class="square" data-action="toggle" data-name="sound" aria-pressed="${sound}" aria-label="Toggle sound">${I(sound ? 'sound' : 'mute')}</button>
      </div>`;
  }
  function result(f, practice, canRetry, award) {
    const c = f.contact,
      success = f.status === 'landed';
    const reason = c?.reason || f.status;
    const advice = {
      speed: 'Too fast on impact. Start braking earlier, then tap thrust to soften your landing.',
      drift: 'Too much sideways speed. Hold Brake to slow down before you touch down.',
      tilt: 'The rocket tipped over. Switch to Level and release the steering stick before contact.',
      gear: 'The landing gear was up. Lower it with G or leave automatic deployment on.',
      miss: 'Missed the docking area. Keep the ship inside the teal landing circle.',
      return: 'You landed back at the launch site. Climb first, then tilt toward the next world.',
      stranded: f.fuel
        ? 'You left the flight area. Use the map and brake before passing your target.'
        : 'The tanks ran dry. Coast between burns to save fuel for your approach.',
    };
    const metric = (key, value, limit, units) =>
      `<div class="${value <= limit ? 'good' : 'warn'}"><small>${key}</small><b>${value.toFixed(1)}${units}</b><em>≤ ${+limit.toFixed(1)}${units}</em></div>`;
    return `<div class="pilot-result" data-result="${f.status}">
      <span class="eyebrow">${practice ? 'Flight school' : 'Flight report'} · ${f.status === 'returned' ? f.origin.name : f.dest.name}</span>
      <h2>${success ? (f.dest.station ? 'Docked at Haven' : c.onPad ? 'On the pad!' : 'Safe touchdown') : f.status === 'returned' ? 'Back at launch' : f.status === 'stranded' ? 'Flight ended' : 'Hard landing'}</h2>
      <p>${success ? (practice ? 'Practice complete. No expedition resources spent.' : f.pod ? 'Your cargo is secure. Start your first factory on Verdant.' : `${f.dest.station ? 'Docked at' : 'Landed on'} ${f.dest.name} with ${Math.round((100 * f.fuel) / f.capacity)}% fuel left. +${award} bonus alloy.`) : advice[reason]}</p>
      ${c ? `<div class="touch-stats">${metric('Descent', c.down, f.limits.down, ' m/s')}${metric('Drift', c.drift, f.limits.drift, ' m/s')}${metric('Tilt', c.angle, f.limits.angle, '°')}</div>` : ''}
      ${!success && !practice ? '<p>Your launch checkpoint is safe. Retrying uses no extra resources.</p>' : ''}
      ${
        success && !practice
          ? `<button class="primary wide" data-action="pilot-continue">${f.dest.station ? 'Complete expedition' : 'Enter ' + f.dest.name} ${I('right')}</button>`
          : `${!success && canRetry ? '<button class="primary wide" data-action="pilot-approach">Retry approach</button>' : ''}
       <button class="${!success && canRetry ? 'secondary' : 'primary'} wide" data-action="pilot-retry">${I('reset')} ${success ? 'Fly again' : f.approach ? 'Retry landing' : 'Restart flight'}</button>
       <button class="secondary wide" data-action="pilot-exit">${practice ? 'Exit practice' : f.pod ? 'Return to station' : 'Revert to Rocket Lab'}</button>`
      }
      </div>`;
  }
  function cockpitMarkup(f, practice) {
    return `<div id="pilot-ui">
    <header class="pilot-route flight-glass">
      ${HUD.planet(f.dest.id, 'globe-md')}
      <div><small>${practice ? 'Flight school' : 'Destination'}</small><strong>${f.dest.name}</strong></div>
      <div class="pilot-to"><b id="pilot-distance"></b><small id="pilot-time"></small></div>
    </header>
    <div class="pilot-director flight-glass"><strong id="pilot-cue"></strong><span id="pilot-tip"></span></div>
    <div class="pilot-actions">
      <button class="flight-glass" data-control="warp" title="Time speed (T)"><b id="pilot-warp">1×</b>${I('fast')}</button>
      <button class="flight-glass" data-control="camera" title="Change camera (V)" aria-label="Change camera">${I('focus')}<span id="pilot-camera">Chase</span></button>
      <button class="flight-glass" data-action="settings" title="Pause and controls (Esc)" aria-label="Pause and controls">${I('pause')}</button>
    </div>
    <button class="flight-glass" id="pilot-map" data-control="map" aria-expanded="false" aria-label="Toggle flight map" title="Toggle map (M)">
      <span><b id="pilot-map-heading">Trajectory</b><b id="pilot-map-flight"></b><small id="pilot-map-scale"></small>${I('focus')}</span>
      <canvas id="route-trace" width="570" height="272"></canvas>
      <span id="pilot-predict"></span>
      <span class="map-legend"><i></i>Ship <i></i>Coast path <i></i>Target <kbd>M</kbd></span>
    </button>
    <div id="pilot-marker"><span>${I('target')}</span><b id="pilot-mark-label"></b></div>
    <aside class="pilot-readouts flight-glass">
     <small>Altitude</small><div class="alt-main"><b id="pilot-altitude"></b> m</div>
     ${[
       ['speed', 'Speed', 'm/s'],
       ['closing', 'Closing', 'm/s'],
       ['vertical', 'Vertical', 'm/s'],
       ['drift', 'Drift', 'm/s'],
       ['tilt', 'Tilt', '°'],
     ]
       .map(
         ([k, label, u]) =>
           `<div class="pilot-stat"><span>${label}</span><strong><b id="pilot-${k}"></b> ${u}</strong></div>`
       )
       .join('')}
     <div class="pilot-orbit"><span id="pilot-where"></span><strong id="pilot-gravity"></strong></div>
    </aside>
    <div class="flight-stick">
      <div id="pilot-stick" aria-label="Steering stick"><span>W</span><span>A</span><span>S</span><span>D</span><i></i><div id="pilot-bearing" hidden></div></div>
      <small>Steer</small>
    </div>
    <div class="flight-console">
      <div class="flight-meters flight-glass">
        <div class="flight-throttle">
          <div>Thrust <b id="pilot-thrust"></b></div>
          <input type="range" id="pilot-trim" aria-label="Set throttle" min="0" max="100" value="0" step="1">
          <button data-control="cut">Cut <kbd>X</kbd></button>
        </div>
        <div class="flight-fuel">
          <div>Fuel <b id="pilot-fuel"></b></div>
          <div class="fuel-bar"><i></i></div>
          <span id="pilot-liters"></span>
        </div>
      </div>
      <div class="nav-sphere"><canvas id="pilot-ball" width="320" height="320" aria-label="Artificial horizon and direction of travel"></canvas></div>
      <div class="flight-switches">
        <button class="flight-glass" data-control="mode" title="Cycle stabilization mode (C)"><kbd>C</kbd><b id="pilot-sas">Level</b></button>
        <button class="flight-glass" data-control="gear" title="Landing gear (G)" ${f.pod ? 'hidden' : ''}><kbd>G</kbd><b id="pilot-gear">Gear</b></button>
        <button class="flight-glass" data-control="stage" title="Release boosters (J)" ${f.booster ? '' : 'hidden'}><kbd>J</kbd> Stage</button>
      </div>
    </div>
    <div class="flight-burn">
      <button data-burn="assist" class="flight-glass" title="Hold to follow guidance"><kbd>F</kbd>Assist</button>
      <button data-burn="brake" class="flight-glass" title="Hold to brake to a hover"><kbd>B</kbd>Brake</button>
      <button data-burn="thrust" class="primary" title="Hold to apply full thrust">${I('rocket')}Thrust <kbd>Space</kbd></button>
    </div>
    <span class="pilot-controls-hint">Hold to fire</span>
    </div>`;
  }
  function context(canvas) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return null;
    const px = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * px) || canvas.height !== Math.round(h * px)) {
      canvas.width = Math.round(w * px);
      canvas.height = Math.round(h * px);
    }
    const c = canvas.getContext('2d');
    c.setTransform(px, 0, 0, px, 0, 0);
    c.clearRect(0, 0, w, h);
    return { w, h, c };
  }
  // Projection of a coasting orbit, or a heading-up approach radar near the pad.
  function drawMap(canvas, f, i, path, yaw, expanded, radar) {
    const view = context(canvas);
    if (!view) return;
    const { w, h, c } = view;
    const scale = radar ? Math.max(23, i.miss * 1.23) : 0;
    c.strokeStyle = 'rgba(115,197,243,.11)';
    c.lineWidth = 1;
    for (let a = 0; a <= w; a += w / 12) {
      c.beginPath();
      c.moveTo(a, 0);
      c.lineTo(a, h);
      c.stroke();
    }
    for (let a = 0; a <= h; a += w / 12) {
      c.beginPath();
      c.moveTo(0, a);
      c.lineTo(w, a);
      c.stroke();
    }
    const circle = (x, y, r, color, fill = false) => {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      if (fill) {
        c.fillStyle = color;
        c.fill();
      } else {
        c.strokeStyle = color;
        c.stroke();
      }
    };
    const text = (msg, x, y, color) => {
      c.font = (expanded ? 'bold 14px' : 'bold 11px') + ' Barlow, sans-serif';
      const margin = c.measureText(msg).width / 2 + 2;
      c.textAlign = 'center';
      c.fillStyle = color;
      c.fillText(msg, clamp(x, margin, w - margin), clamp(y, 12, h - 3));
    };
    let project,
      shipAngle = 0;
    if (radar) {
      const k = (h * 0.46) / scale;
      project = (p) => {
        const x = p[0] - f.dest.pad[0],
          z = p[2] - f.dest.pad[2];
        return [
          w * 0.5 + (Math.cos(yaw) * x - Math.sin(yaw) * z) * k,
          h * 0.5 + (Math.sin(yaw) * x + Math.cos(yaw) * z) * k,
        ];
      };
      for (const r of [1, 2, 3]) circle(w * 0.5, h * 0.5, h * 0.157 * r, '#346181');
      circle(w * 0.5, h * 0.5, k * F.padRadius, 'rgba(84,245,205,.2)', true);
      circle(w * 0.5, h * 0.5, k * F.padRadius, '#5af6cc');
      const [px, py] = project(f.pos),
        [vx, vy] = project(f.velocity.map((v, j) => f.pos[j] + v));
      if (i.drift > 0.1) shipAngle = Math.atan2(vy - py, vx - px) + Math.PI / 2;
    } else {
      const bodies = [f.origin, f.dest];
      const x0 = Math.min(f.pos[0] - 10, -f.origin.radius) - 34;
      const x1 = Math.max(f.pos[0] + 10, f.dest.center[0] + f.dest.radius) + 34;
      const minY = Math.min(-2 * f.origin.radius, -2 * f.dest.radius, f.pos[1] - 12) - 30;
      const maxY = Math.max(222, f.pos[1] + 44);
      const k = Math.min(w / (x1 - x0), (h - 8) / (maxY - minY));
      project = (p) => [w * 0.5 + k * (p[0] - (x1 + x0) * 0.5), h * 0.5 - k * (p[1] - (maxY + minY) * 0.5)];
      for (const body of bodies) {
        const [x, y] = project(body.center);
        const size = body.radius * k;
        const fill = c.createLinearGradient(x, y - size, x, y + size);
        fill.addColorStop(0, body.color.length === 7 ? body.color + 'a5' : body.color);
        fill.addColorStop(1, '#163451');
        if (!body.station) {
          circle(x, y, size, fill, true);
          circle(x, y, size, body.color);
          c.setLineDash([2, 4]);
          circle(x, y, size + k * 58, '#407294');
          c.setLineDash([]);
        } else {
          c.fillStyle = '#aecaf5';
          c.fillRect(x - 16, y, 32, 3);
          c.fillRect(x - 3, y - 4, 6, 12);
        }
        text(body.station && !expanded ? 'Haven' : body.name, x, y + (body.station ? 21 : 4), '#fcfeff');
      }
      shipAngle = Math.atan2(f.nose[0], f.nose[1]);
    }
    const [tx, ty] = project(f.dest.pad);
    circle(tx, ty, 5, '#66f3ce');
    circle(tx, ty, 2.3, '#66f3ce', true);
    if (path.length) {
      c.strokeStyle = '#84eaff';
      c.lineWidth = 1.6;
      c.setLineDash([4, 3]);
      c.beginPath();
      for (const [j, point] of path.entries()) {
        const [x, y] = project(point);
        if (!j) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.stroke();
      c.setLineDash([]);
      const end = path.at(-1);
      if (F.nearest(f, end).altitude <= 0) {
        const [x, y] = project(end);
        c.strokeStyle = '#ff9476';
        c.beginPath();
        c.moveTo(x - 3, y - 3);
        c.lineTo(x + 3, y + 3);
        c.moveTo(x + 3, y - 3);
        c.lineTo(x - 3, y + 3);
        c.stroke();
      }
    }
    const [x, y] = project(f.pos);
    c.save();
    c.translate(x, y);
    c.rotate(shipAngle);
    c.fillStyle = '#ffc463';
    c.strokeStyle = '#081627';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(0, -9);
    c.lineTo(6, 6);
    c.lineTo(0, 3);
    c.lineTo(-6, 6);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
  }
  function drawBall(canvas, f, i, yaw) {
    const c = canvas.getContext('2d'),
      r = 144;
    const { roll, pitch, side, depth, forward } = F.horizon(f, i, yaw);
    c.clearRect(0, 0, 320, 320);
    c.save();
    c.translate(160, 160);
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.clip();
    c.save();
    c.rotate(-roll);
    c.translate(0, Math.sin(pitch) * r);
    const hi = c.createLinearGradient(0, -r, 0, r);
    hi.addColorStop(0, '#16629d');
    hi.addColorStop(0.495, '#388fd4');
    hi.addColorStop(0.5, '#bd692b');
    hi.addColorStop(1, '#733d25');
    c.fillStyle = hi;
    c.fillRect(-r, -r * 2, r * 2, r * 4);
    c.font = 'bold 21px Barlow, sans-serif';
    c.textAlign = 'center';
    for (let j = -7; j <= 7; j++) {
      const d = j * 30,
        span = j === 0 ? r : j % 2 ? 26 : 55;
      c.strokeStyle = j ? '#e1eff5bc' : 'white';
      c.lineWidth = j ? 2.5 : 4;
      c.beginPath();
      c.moveTo(-span, d);
      c.lineTo(span, d);
      c.stroke();
      if (j && !(j % 2)) {
        c.fillStyle = '#eff5ff';
        c.fillText(Math.abs(10 * j), span + 23, d + 7);
        c.fillText(Math.abs(10 * j), -span - 23, d + 7);
      }
    }
    c.restore();
    for (let j = 0; j < 36; j++) {
      c.rotate(10 * deg);
      c.strokeStyle = '#effaffbc';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(0, r);
      c.lineTo(0, r - (j % 3 ? 7 : 13));
      c.stroke();
    }
    if (i.speed > 0.1) {
      const a = side,
        b = depth;
      const sign = forward ? 1 : -1;
      c.save();
      c.translate(a * sign * 120, -b * sign * 120);
      c.strokeStyle = forward ? '#aeff6f' : '#ffbf77';
      c.lineWidth = 6;
      c.beginPath();
      c.arc(0, 0, 16, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      for (let j = 0; j < 3; j++) {
        c.rotate(120 * deg);
        c.moveTo(0, -16);
        c.lineTo(0, -27);
      }
      if (!forward) {
        c.moveTo(-10, -10);
        c.lineTo(10, 10);
        c.moveTo(10, -10);
        c.lineTo(-10, 10);
      }
      c.stroke();
      c.restore();
    }
    const shadow = c.createRadialGradient(-27, -37, 30, 0, 0, r);
    shadow.addColorStop(0, '#ffffff08');
    shadow.addColorStop(0.7, '#11244706');
    shadow.addColorStop(1, '#06163190');
    c.fillStyle = shadow;
    c.fillRect(-r, -r, 2 * r, 2 * r);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    for (let j = 0; j < 2; j++) {
      c.lineWidth = j ? 7 : 12;
      c.strokeStyle = j ? '#ffe590' : '#38281f';
      c.beginPath();
      c.moveTo(-76, 0);
      c.lineTo(-32, 0);
      c.lineTo(-20, 13);
      c.moveTo(76, 0);
      c.lineTo(32, 0);
      c.lineTo(20, 13);
      c.moveTo(-1, 0);
      c.lineTo(1, 0);
      c.stroke();
    }
    c.restore();
  }
  function mount(el, f, space, practice) {
    el.innerHTML = cockpitMarkup(f, practice);
    const root = el.firstElementChild,
      view = space.view;
    const $ = (id) => document.getElementById(id);
    const ctrl = (name) => root.querySelector('[data-control="' + name + '"]');
    const aborter = new AbortController();
    const on = (node, event, fn) => node.addEventListener(event, fn, { signal: aborter.signal });
    const buttons = new Map(),
      stick = $('pilot-stick'),
      handle = stick.querySelector('i');
    const map = $('pilot-map'),
      trim = $('pilot-trim'),
      canvas = $('view');
    const set = (id, text) => {
      const item = $(id);
      if (item.textContent !== String(text)) item.textContent = text;
    };
    const cameraTouches = new Map();
    let pointer = null,
      horizontal = 0,
      forward = 0,
      setting = 0,
      warp = 1;
    let path = [],
      sample = 0,
      draw = 0,
      clock = 0,
      completed = 0,
      finalized = false;
    let lastGuide = '',
      saved = null,
      release = false;
    const isOn = (n) => [...buttons.values()].includes(n);
    function stop() {
      buttons.clear();
      pointer = null;
      cameraTouches.clear();
      forward = horizontal = 0;
      handle.style.transform = '';
      root.querySelectorAll('[data-burn]').forEach((btn) => btn.classList.remove('holding'));
    }
    function resetThrottle(pct) {
      setting = clamp(pct, 0, 1);
      trim.value = Math.round(100 * setting);
    }
    function action(name) {
      if (finalized) return;
      if (name === 'map') {
        map.setAttribute('aria-expanded', String(map.classList.toggle('expanded')));
        sample = draw = 0;
      }
      if (name === 'camera') {
        view.mode = (view.mode + 1) % 3;
        view.yaw = view.pitch = 0;
        view.zoom = 1;
      }
      if (name === 'warp') warp = warp === 1 ? 2 : warp === 2 ? 4 : 1;
      if (name === 'cut') {
        resetThrottle(0);
        release = true;
      }
      if (name === 'full') resetThrottle(1);
      if (name === 'gear' && !f.pod) {
        f.gear = !f.gear;
        f.autoGear = false;
      }
      if (name === 'mode') {
        const options = Object.keys(modes);
        f.mode = options[(options.indexOf(f.mode) + 1) % options.length];
      }
      if (name === 'stage') {
        if (!F.stage(f)) {
          Sfx.cue('reject');
          return;
        }
        Sfx.cue('build');
      } else Sfx.cue('snap');
      draw = 0;
    }
    function key(e, held) {
      const k = e.key.toLowerCase();
      if (e.metaKey || e.altKey || (e.ctrlKey && k !== 'control')) return;
      if (e.target === trim && k.startsWith('arrow')) return;
      const bind = {
        c: 'mode',
        g: 'gear',
        t: 'warp',
        v: 'camera',
        m: 'map',
        x: 'cut',
        z: 'full',
        j: 'stage',
      };
      if (Object.hasOwn(bind, k)) {
        e.preventDefault();
        if (!e.repeat) action(bind[k]);
      } else if (
        [
          'w',
          'a',
          's',
          'd',
          'arrowup',
          'arrowright',
          'arrowdown',
          'arrowleft',
          'q',
          'e',
          ' ',
          'shift',
          'control',
          'b',
          'f',
          '+',
          '=',
          '-',
        ].includes(k)
      ) {
        e.preventDefault();
        held.add(k);
        if (k === 'b' || k === 'f') resetThrottle(0);
      }
    }
    on(root, 'click', (e) => {
      const button = e.target.closest('[data-control]');
      if (button) {
        button.blur();
        action(button.dataset.control);
      }
    });
    on(trim, 'input', () => {
      setting = Number(trim.value) / 100;
    });
    for (const button of root.querySelectorAll('[data-burn]')) {
      on(button, 'pointerdown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        button.setPointerCapture(e.pointerId);
        buttons.set(e.pointerId, button.dataset.burn);
        if (button.dataset.burn !== 'thrust') resetThrottle(0);
      });
      const off = (e) => buttons.delete(e.pointerId);
      for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) on(button, event, off);
    }
    function moveStick(e) {
      if (e.pointerId !== pointer) return;
      const b = stick.getBoundingClientRect(),
        r = b.width * 0.35;
      const x = (e.clientX - b.left - b.width * 0.5) / r,
        z = (e.clientY - b.top - b.height * 0.5) / r;
      const len = Math.max(1, Math.hypot(x, z));
      horizontal = x / len;
      forward = -z / len;
    }
    on(stick, 'pointerdown', (e) => {
      e.preventDefault();
      stick.setPointerCapture(e.pointerId);
      pointer = e.pointerId;
      moveStick(e);
    });
    on(stick, 'pointermove', moveStick);
    on(stick, 'lostpointercapture', (e) => {
      if (e.pointerId === pointer) {
        pointer = null;
        horizontal = forward = 0;
      }
    });
    function pinchSpan() {
      const [a, b] = cameraTouches.values();
      return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
    }
    on(canvas, 'pointerdown', (e) => {
      if (el.inert || e.button !== 0 || cameraTouches.size >= 2) return;
      if (document.activeElement === trim) trim.blur();
      canvas.setPointerCapture(e.pointerId);
      cameraTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    });
    on(canvas, 'pointermove', (e) => {
      const at = cameraTouches.get(e.pointerId);
      if (!at) return;
      const span = cameraTouches.size === 2 ? pinchSpan() : 0;
      if (!span) {
        view.yaw -= (e.clientX - at.x) * 0.006;
        view.pitch = clamp(view.pitch + (e.clientY - at.y) * 0.005, -1.2, 1.3);
      }
      at.x = e.clientX;
      at.y = e.clientY;
      if (span) view.zoom = clamp((view.zoom * span) / pinchSpan(), 0.57, 15);
    });
    on(canvas, 'lostpointercapture', (e) => cameraTouches.delete(e.pointerId));
    on(canvas, 'wheel', (e) => {
      if (el.inert) return;
      e.preventDefault();
      view.zoom = clamp(view.zoom * Math.exp(e.deltaY * 0.001), 0.57, 15);
    });
    // Point at the next burn in stick coordinates. The bearing also works with
    // a manually rotated camera, including the overhead landing view.
    function bearing(x, z) {
      const a = view.heading;
      const right = x * Math.cos(a) - z * Math.sin(a),
        ahead = -x * Math.sin(a) - z * Math.cos(a);
      const angle = Math.atan2(right, ahead);
      const direction = (Math.round(angle / (Math.PI / 4)) + 8) % 8;
      const key = ['W', 'W+D', 'D', 'S+D', 'S', 'S+A', 'A', 'W+A'][direction];
      const arrow = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][direction];
      const indicator = $('pilot-bearing');
      indicator.hidden = false;
      indicator.style.transform = 'rotate(' + angle + 'rad)';
      return arrow + ' ' + key;
    }
    function cue(i) {
      $('pilot-bearing').hidden = true;
      const approach = i.body === f.dest;
      const small = innerWidth < 730 || innerHeight < 580;
      if (f.status === 'landed') return [f.dest.station ? 'Docked' : 'Touchdown', f.dest.name];
      if (f.status === 'returned') return ['Landed at launch', 'Restart to try again'];
      if (f.status === 'crashed') return ['Impact', 'Review your landing'];
      if (f.status === 'stranded') return ['Flight ended', 'Return to the launchpad'];
      if (f.status === 'ready') {
        if (f.lifted)
          return [
            f.approach ? 'Ready to descend' : 'Resume approach',
            small
              ? 'Tap Thrust to start · Hold Brake to slow down'
              : 'Tap Space to start · Hold B to brake or F for assist',
          ];
        return [
          'Ready for liftoff',
          small
            ? 'Hold Thrust to climb or Assist to follow the route'
            : 'Hold Space for thrust · Hold F for flight assist',
        ];
      }
      if (!f.fuel) return ['Out of fuel', 'Coasting · Pause to retry'];
      if (f.assisting)
        return [
          !f.lifted ? 'Ignition' : approach && i.distance < 130 ? 'Assisted landing' : 'Flight assist',
          'Release to take control',
        ];
      if (f.braking) return ['Braking to hover', 'Release to coast under gravity'];
      if (!f.lifted) return ['More thrust needed', 'Hold Thrust or set full throttle with Z'];
      if (i.altitude < 20 && i.vertical < 0 && !f.gear && !f.autoGear)
        return ['Lower gear', 'Use Gear or press G before contact'];
      if (i.vertical < -f.limits.down && i.altitude < i.brake * 1.35 + 8)
        return ['Brake now', small ? 'Hold Brake to slow your descent' : 'Fire upward or hold B to brake'];
      if (!approach && f.pos[1] < 35 && f.pos[0] < 75) return ['Climb clear', 'Stay upright · Burn to 35 m'];
      const toward = () => bearing(i.toPad[0], i.toPad[2]);
      const against = () => bearing(-f.velocity[0], -f.velocity[2]);
      const stopping = i.closing > 0 ? i.closing ** 2 / (2 * i.accel) + i.closing * 1.15 : 0;
      if (i.closing > 5 && i.miss < stopping + 5)
        return ['Slow down  ' + against(), 'Burn against motion or hold Brake'];
      if (approach && i.distance < 145) {
        if (i.drift > f.limits.drift && i.altitude < 23)
          return ['Cancel drift  ' + against(), 'Hold Brake until drift falls'];
        if (i.miss > F.padRadius + 3 && i.altitude > 18 && i.closing < Math.min(13, i.miss * 0.26))
          return ['Align with pad  ' + toward(), 'Tilt toward the teal circle · Tap thrust'];
        if (i.tilt > f.limits.angle) return ['Level out', 'Release steering in Level mode'];
        if (i.altitude < 15) return ['Ease down', 'Tap thrust · Land below ' + f.limits.down + ' m/s'];
        return ['Approach', 'Watch the radar · Brake before touchdown'];
      }
      if (i.miss < 60 && f.pos[1] > 125) return ['Descend toward pad', 'Cut thrust · Watch your speed'];
      if (i.cross > 5 && i.miss > 40) {
        const x = (i.toPad[0] * i.closing) / i.miss - f.velocity[0];
        const z = (i.toPad[2] * i.closing) / i.miss - f.velocity[2];
        return ['Correct course  ' + bearing(x, z), 'Short burns to reduce sideways speed'];
      }
      if (i.closing < Math.min(38, Math.sqrt(4 * i.miss)))
        return ['Tilt toward target  ' + toward(), 'Thrust until closing speed reaches 40 m/s'];
      return ['Coast to ' + f.dest.name, 'Cut thrust · Watch the dashed coast path'];
    }
    function paint(i) {
      root.dataset.state = f.status;
      set('pilot-distance', Math.round(i.distance) + ' m');
      set(
        'pilot-time',
        'T+' + Math.floor(f.elapsed / 60) + ':' + String(Math.floor(f.elapsed % 60)).padStart(2, '0')
      );
      set('pilot-closing', format(i.closing));
      set('pilot-altitude', format(Math.max(0, i.altitude)));
      set('pilot-speed', format(i.speed));
      set('pilot-vertical', (i.vertical > 0 ? '+' : '') + format(i.vertical));
      set('pilot-drift', format(i.drift));
      set('pilot-tilt', Math.round(i.tilt));
      set('pilot-gravity', i.gravity.toFixed(2) + ' g');
      set('pilot-where', i.body.name);
      const final = i.altitude < 70 && f.lifted && (i.body === f.dest || i.vertical < 0);
      for (const [id, ok] of [
        ['vertical', i.vertical >= -f.limits.down],
        ['drift', i.drift <= f.limits.drift],
        ['tilt', i.tilt <= f.limits.angle],
      ]) {
        $('pilot-' + id).parentElement.className = final ? (ok ? 'good' : 'warn') : '';
      }
      set('pilot-thrust', Math.round(f.throttle * 100) + '%');
      set('pilot-fuel', Math.ceil(i.fuel * 100) + '%');
      set('pilot-liters', f.fuel.toFixed(1) + ' / ' + f.capacity + ' L');
      set('pilot-warp', warp + '×');
      set('pilot-camera', cameras[view.mode]);
      set('pilot-sas', modes[f.mode]);
      set('pilot-gear', f.gear ? 'Gear down' : f.autoGear ? 'Auto gear' : 'Gear up');
      ctrl('stage').hidden = !f.booster;
      ctrl('gear').classList.toggle('good', f.gear);
      ctrl('gear').classList.toggle('warn', !f.gear && !f.autoGear);
      root.style.setProperty('--fuel', i.fuel * 100 + '%');
      if (document.activeElement !== trim)
        trim.value = Math.round(100 * (f.throttle > 0 ? f.throttle : setting));
      root.style.setProperty('--engine', f.throttle * 100 + '%');
      root.classList.toggle('fuel-low', i.fuel < 0.18);
      const [title, tip] = cue(i);
      set('pilot-cue', title);
      set('pilot-tip', tip);
      const warning = title === 'Brake now' || title === 'Lower gear';
      if (lastGuide !== title && warning) Sfx.cue('reject');
      lastGuide = title;
      root.classList.toggle('alert', warning);
      const expanded = map.classList.contains('expanded');
      const radar = !f.origin || i.distance < 165;
      set('pilot-map-heading', radar ? 'Landing radar' : 'Trajectory');
      set(
        'pilot-map-scale',
        radar
          ? format(i.miss) + ' m to pad'
          : i.body.station
            ? 'Docking deck'
            : Math.round(i.orbit) + ' m/s circular'
      );
      if (expanded) {
        set(
          'pilot-map-flight',
          format(Math.max(i.altitude, 0)) +
            ' m  ·  ' +
            (i.vertical >= 0 ? '↑ ' : '↓ ') +
            format(Math.abs(i.vertical)) +
            ' m/s'
        );
        $('pilot-map-flight').classList.toggle('warn', final && i.vertical < -f.limits.down);
      }
      drawMap($('route-trace'), f, i, path, view.heading, expanded, radar);
      drawBall($('pilot-ball'), f, i, view.heading);
      const marker = $('pilot-marker');
      const p = space.project(f.dest.pad);
      marker.hidden = expanded || i.distance < 18 || f.contact !== null || (i.distance < 90 && i.miss < 10);
      if (!marker.hidden) {
        const x = clamp(p.behind ? -p.x : p.x, -0.79, 0.79);
        const y = clamp(p.behind ? -p.y : p.y, -0.36, 0.5);
        marker.style.left = 50 + x * 50 + '%';
        marker.style.setProperty('--mark-y', 50 - y * 50 + '%');
        set('pilot-mark-label', Math.round(i.distance) + ' m');
      }
    }
    function tick(dt, held, still) {
      const up = (k) => (held.has(k) ? 1 : 0);
      const power = held.has(' ') || isOn('thrust'),
        brake = held.has('b') || isOn('brake'),
        assist = held.has('f') || isOn('assist');
      const adjustment = up('shift') - up('control');
      if (adjustment) resetThrottle(setting + dt * 0.58 * adjustment);
      const x = clamp(horizontal + up('d') + up('arrowright') - up('a') - up('arrowleft'), -1, 1);
      const z = clamp(forward + up('w') + up('arrowup') - up('s') - up('arrowdown'), -1, 1);
      handle.style.transform = 'translate(' + x * 92 + '%,' + -z * 92 + '%)';
      view.yaw += (up('e') - up('q')) * dt * 1.7;
      view.zoom = clamp(view.zoom * Math.exp((up('-') - up('+') - up('=')) * dt * 1.43), 0.57, 15);
      for (const [name, on] of [
        ['thrust', power],
        ['brake', brake],
        ['assist', assist],
      ])
        root.querySelector('[data-burn="' + name + '"]').classList.toggle('holding', on);
      const controls = {
        right: x,
        forward: z,
        yaw: view.heading,
        throttle: power ? 1 : setting,
        brake,
        assist,
        release,
      };
      const before = f.status,
        boosters = f.booster;
      const step = dt * warp;
      F.step(f, step, controls);
      release = false;
      if (f.status !== before && f.status === 'flying') Sfx.cue('launch');
      if (boosters && !f.booster) Sfx.cue('build');
      const i = F.instruments(f);
      if (
        f.status === 'flying' &&
        !saved &&
        !f.approach &&
        i.distance < 155 &&
        i.altitude > 49 &&
        f.pos[1] > 40 &&
        i.vertical > -28 &&
        i.fuel > 0.12
      )
        saved = H.copy(f);
      if (i.altitude < 30 && i.vertical < 0 && warp > 1 && !assist) warp = 1;
      if (!['ready', 'flying'].includes(f.status)) {
        if (!completed)
          Sfx.cue(f.status === 'crashed' ? 'impact' : f.status === 'stranded' ? 'reject' : 'dock');
        completed += dt;
        warp = 1;
      }
      Sfx.engine(f.throttle * 0.84);
      sample -= step;
      draw -= dt;
      if (sample <= 0) {
        sample = 0.16;
        path = f.lifted ? F.trace(f, map.classList.contains('expanded') ? 72 : 44) : [];
        space.setTrace(path);
        if (map.classList.contains('expanded')) {
          const end = path.at(-1);
          const impact = end && F.nearest(f, end).altitude <= 0;
          const closest = path.reduce(
            (d, p) => Math.min(d, Math.hypot(...p.map((v, j) => v - f.dest.pad[j]))),
            i.distance
          );
          const label = impact ? 'Impact on ' + F.nearest(f, end).body.name : 'Closest pass';
          set(
            'pilot-predict',
            end
              ? label + ' · ' + Math.round(closest) + ' m from pad · Δv ' + Math.round(i.range) + ' m/s'
              : 'Lift off to plot your path'
          );
        }
      }
      clock += dt;
      space.update(clock, dt, i, still, completed);
      if (draw <= 0 || f.status !== before) {
        paint(i);
        draw = 1 / 32;
      }
      if (!finalized && completed > (still ? 0.15 : f.status === 'crashed' ? 1.38 : 1.05)) {
        finalized = true;
        return { checkpoint: saved, finished: true };
      }
      return { checkpoint: saved, finished: false };
    }
    return {
      tick,
      key,
      stop,
      dispose() {
        stop();
        aborter.abort();
        Sfx.engine(0);
      },
    };
  }
  root.Cockpit = { mount, school, pause, result };
})(window);
