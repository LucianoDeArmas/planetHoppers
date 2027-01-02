/* A draft stays local to the 2D lab until Apply. The 3D lab and actual flight use the
   same performance calculation and the same propellant quantities. */
(function (root) {
  'use strict';
  const H = Hop,
    E = H.engine,
    I = icon;
  const slotNames = { injector: 'Injector', chamber: 'Chamber', nozzle: 'Nozzle' };
  const fmt = HUD.n;

  function mount(el, s, locks, apply) {
    const draft = H.copy(s.blueprint),
      initial = H.copy(draft);
    draft.engine = E.config(draft);
    const plan = { ...s, blueprint: draft },
      r = H.route(s),
      available = H.availableFuels(s);
    const fixed = locks.slice();
    let focus = available.find((f) => draft.mix[f.index])?.index || 0;
    let elapsed = 0,
      testing = false,
      status = '',
      drag = null;
    const testDuration = 3.4;
    const $ = (sel) => el.querySelector(sel);
    const each = (sel, fn) => el.querySelectorAll(sel).forEach(fn);
    function tanks() {
      return available
        .map(
          (f) => `<div class="feed-row" data-ingredient="${f.index}" style="--dye:${f.color}">
        <div class="feed-name">
          <button data-explain="${f.index}" title="${f.trait}">${HUD.item(f.id)} ${f.name}</button>
          <b data-pct></b>
          <button data-hold="${f.index}" aria-label="Lock ${f.name} percentage" title="Lock percentage"></button>
        </div>
        <input type="range" aria-label="${f.name} mix" data-mix="${f.index}" min="0" max="100" step="5">
        <div class="feed-path"><span data-supply></span><button data-flow="${f.index}" aria-label="Route ${f.name} through cooling loop"></button></div>
      </div>`
        )
        .join('');
    }
    function fittings() {
      return E.slots
        .map(
          (slot, j) => `<div class="fit-group" data-slot="${slot}">
        <h3><span>0${j + 1}</span> ${slotNames[slot]}</h3>
        ${Object.entries(E.parts[slot])
          .map(
            ([id, p]) => `<button data-part="${id}" draggable="true" title="Fit ${p.name}">
          <i class="part-dot"></i><span><b>${p.name}</b><small>${p.tip}</small></span>
          ${p.cost ? HUD.spend('alloy', p.cost) : '<em>Base</em>'}
        </button>`
          )
          .join('')}
      </div>`
        )
        .join('');
    }
    el.innerHTML = `<header class="bench-head">
      <div class="bench-title">${I('gear')}<div><small>ROCKET LAB</small><h2>2D engine lab</h2></div></div>
      <div class="bench-flight">${HUD.planet(s.target, 'globe-sm')}<div><small>Destination</small><b>${r.dest.name}</b></div></div>
      <div class="bench-size"><span>${draft.tanks} tank${draft.tanks > 1 ? 's' : ''}</span><span>${draft.pairs * 2} boosters</span><span id="engine-mass"></span></div>
      <button id="engine-reset" title="Restore your current design">${I('reset')} Reset</button>
      ${HUD.close('back', 'Discard draft and close')}
    </header>
    <nav class="bench-jump" aria-label="Engine lab sections">
      <button data-jump="engine">Diagram</button>
      <button data-jump="fuels">Fuel lines</button>
      <button data-jump="parts">Parts</button>
    </nav>
    <main class="bench-layout">
      <section class="feed-bank">
        <div class="section-label">${I('fuel')} Fuel lines <span id="engine-volume"></span></div>
        <div class="bench-scroll feed-list">${tanks()}</div>
        <div class="feed-explain"></div>
      </section>
      <section class="engine-drawing">
        <div class="engine-caption"><i></i><span>Drag tanks to inlets · Tap engine parts to swap</span></div>
        <div class="engine-canvas"></div>
        <div class="bench-report" aria-live="polite"></div>
        <div class="burn-track" aria-hidden="true"><i></i></div>
      </section>
      <section class="fit-bank">
        <div class="section-label">${I('fork')} Engine parts <span id="hardware-price"></span></div>
        <div class="bench-scroll fit-list">${fittings()}</div>
      </section>
    </main>
    <div class="bench-metrics">
      ${[
        ['dv', 'Range', '≥ ' + fmt(r.dv) + ' m/s'],
        ['twr', 'Thrust / weight', '≥ 1.10'],
        ['heat', 'Heat', '≤ 100%'],
      ]
        .map(
          ([key, label, hint]) =>
            `<div class="bench-gauge" data-gauge="${key}"><div><span>${label}</span><b id="engine-${key}"></b></div><div class="gauge-track"><i></i><em></em></div><small>${hint}</small></div>`
        )
        .join('')}
    </div>
    <footer class="bench-foot">
      <div><b id="refit-price"></b><small id="engine-note">Test burns use no resources.</small></div>
      <button id="engine-test" class="secondary">${I('play')} Test burn</button>
      <button id="engine-apply" class="primary">${I('check')} Apply design</button>
    </footer>`;

    function section(name) {
      el.dataset.section = name;
      each('[data-jump]', (b) => b.setAttribute('aria-pressed', String(b.dataset.jump === name)));
    }
    section('engine');
    const partGroup = (id) => E.slots.find((slot) => Object.hasOwn(E.parts[slot], id));
    const setText = (selector, text) => {
      const target = $(selector);
      if (target.textContent !== text) target.textContent = text;
    };
    function updateStock() {
      const load = H.performanceOf(plan).load;
      for (const f of available) {
        const need = load[f.id] || 0,
          selector = '[data-ingredient="' + f.index + '"] [data-supply]';
        setText(selector, s.stock[f.id] + ' / ' + need + ' L');
        $(selector).classList.toggle('warn', s.stock[f.id] < need);
      }
      const cost = H.price(plan);
      setText(
        '#refit-price',
        H.sameFrame(H.current(s).frame, draft)
          ? 'No refit required'
          : (H.current(s).frame ? 'Refit' : 'Assembly') +
              ' · ' +
              (cost < 0 ? 'Refund ' + -cost : cost) +
              ' alloy'
      );
    }
    function gauge(name, text, amount, goal, max, ok) {
      const node = $('[data-gauge="' + name + '"]');
      node.style.setProperty('--pct', Math.min(100, (100 * amount) / max) + '%');
      node.style.setProperty('--target', (100 * goal) / max + '%');
      node.classList.toggle('over', !ok);
      setText('#engine-' + name, text);
    }
    function report(perf) {
      const errors = [];
      if (perf.heat > 100) errors.push('Overheating · Use the loop');
      if (perf.twr < 1.1) errors.push('Low thrust · Try a short bell');
      if (perf.dv < r.dv) errors.push('Short on range · Try an expansion bell');
      const color = errors.length ? 'warn' : 'good';
      const lead = testing ? 'Test burn' : status || 'Prediction';
      const text = errors[0] || 'Stable for ' + r.dest.name;
      $('.bench-report').className = 'bench-report ' + color;
      setText('.bench-report', lead + ' · ' + text);
      setText(
        '#engine-note',
        testing ? 'Simulating without spending fuel.' : 'Apply saves the blueprint. Assemble in Rocket Lab.'
      );
    }
    function explain(p) {
      const f = H.fuels[focus],
        bonus = p.bonus;
      const extra = {
        wisp: bonus.mass.toFixed(2) + ' t lighter',
        kick: draft.pairs
          ? '+' + (bonus.kick * 100).toFixed(1) + '% booster thrust'
          : 'Add boosters to activate Kick',
        drift: '+' + Math.round(bonus.stability * 200) + ' points of green boost band',
        arc: '+' + (bonus.arc * 100).toFixed(1) + '% exhaust speed',
        helio:
          draft.tanks > 1
            ? '+' + (bonus.helio * 100).toFixed(1) + '% exhaust speed'
            : 'Add a second tank to activate Helio',
        rime: 'Rime + Flare · +' + (p.match * 8).toFixed(1) + '% speed',
        flare: 'Rime + Flare · +' + (p.match * 8).toFixed(1) + '% speed',
        polar: 'Polar + Pulse · +' + (p.resonance * 5).toFixed(1) + '% speed',
        pulse: 'Polar + Pulse · +' + (p.resonance * 5).toFixed(1) + '% speed',
      }[f.id];
      $('.feed-explain').innerHTML =
        `<strong style="color:${f.color}">${f.name} · ${H.worlds[f.world].name}</strong><span>${f.trait}</span>
       <span class="feed-specs">${HUD.fuelStats(f)}</span>
       ${extra ? '<b>' + extra + '</b>' : ''}<span>Loop at 100% · −${f.cooling} heat, −18% thrust</span>`;
    }
    function render() {
      const p = H.performanceOf(plan);
      setText('#engine-volume', p.volume + ' L · 100%');
      setText('#engine-mass', p.wet.toFixed(2) + ' t');
      setText('#hardware-price', '+' + p.engine.cost + ' alloy');
      for (const f of available) {
        const i = f.index,
          row = $('[data-ingredient="' + i + '"]'),
          v = draft.mix[i],
          slider = row.querySelector('input'),
          lock = row.querySelector('[data-hold]'),
          feed = row.querySelector('[data-flow]');
        row.classList.toggle('highlighted', i === focus);
        row.querySelector('[data-pct]').textContent = v + '%';
        if (Number(slider.value) !== v) slider.value = v;
        slider.style.setProperty('--filled', v + '%');
        slider.disabled = !!fixed[i];
        lock.innerHTML = I(fixed[i] ? 'lock' : 'unlock');
        lock.setAttribute('aria-pressed', String(!!fixed[i]));
        lock.disabled = !fixed[i] && fixed.filter(Boolean).length >= available.length - 2;
        const loop = draft.engine.feeds[i] === 'loop';
        feed.setAttribute('aria-pressed', String(loop));
        feed.innerHTML = I(loop ? 'reset' : 'arrow') + (loop ? 'Loop' : 'Main');
      }
      each('[data-part]', (button) => {
        const id = button.dataset.part;
        button.setAttribute('aria-pressed', String(draft.engine[partGroup(id)] === id));
      });
      updateStock();
      gauge('dv', fmt(p.dv) + ' m/s', p.dv, r.dv, Math.max(r.dv * 1.35, p.dv), p.dv >= r.dv);
      gauge('twr', p.twr.toFixed(2), p.twr, 1.1, Math.max(p.twr, 2), p.twr >= 1.1);
      gauge('heat', p.heat + '%', p.heat, 100, Math.max(155, p.heat), p.heat <= 100);
      report(p);
      explain(p);
      $('.engine-canvas').innerHTML = diagram(available, draft, p);
    }
    function stop() {
      testing = false;
      elapsed = 0;
      el.classList.remove('firing');
      $('#engine-test').innerHTML = I('play') + ' Test burn';
    }
    function change(cue = 'snap') {
      stop();
      status = '';
      Sfx.cue(cue);
      render();
    }
    function route(i, feed) {
      focus = i;
      draft.engine.feeds[i] = feed || (draft.engine.feeds[i] === 'loop' ? 'main' : 'loop');
      change();
    }
    function fit(id) {
      const slot = partGroup(id);
      if (!slot) return;
      draft.engine[slot] = id;
      change('build');
    }
    el.oninput = (e) => {
      if (!e.target.matches('[data-mix]')) return;
      focus = Number(e.target.dataset.mix);
      H.setValve(plan, focus, Number(e.target.value), fixed);
      change();
    };
    el.onclick = (e) => {
      const node = e.target.closest('button,[data-socket]');
      if (!node) return;
      const data = node.dataset;
      if (data.jump) section(data.jump);
      else if (data.part) fit(data.part);
      else if (data.socket) {
        const slot = data.socket,
          ids = Object.keys(E.parts[slot]);
        fit(ids[(ids.indexOf(draft.engine[slot]) + 1) % ids.length]);
      } else if (data.flow !== undefined) route(Number(data.flow));
      else if (data.hold !== undefined) {
        const i = Number(data.hold);
        if (!fixed[i] && fixed.filter(Boolean).length >= available.length - 2) return;
        fixed[i] = !fixed[i];
        focus = i;
        render();
      } else if (data.explain !== undefined) {
        focus = Number(data.explain);
        render();
      } else if (node.id === 'engine-reset') {
        Object.assign(draft, H.copy(initial), { engine: E.config(initial) });
        fixed.splice(0, fixed.length, ...locks);
        change();
      } else if (node.id === 'engine-test') {
        if (testing) {
          stop();
          status = 'Stopped';
        } else {
          testing = true;
          elapsed = 0;
          status = '';
          section('engine');
          el.style.setProperty('--progress', 0);
          el.classList.add('firing');
          node.innerHTML = I('pause') + ' Stop test';
          Sfx.cue('launch');
        }
        report(H.performanceOf(plan));
      } else if (node.id === 'engine-apply') apply(draft, fixed);
    };
    // Controls stay clickable on small screens. Desktop also supports dragging a
    // fitting onto its socket, and dragging a tank into either of the two inlets.
    const drawing = $('.engine-canvas');
    el.ondragstart = (e) => {
      const id = e.target.closest('[data-part]')?.dataset.part;
      if (!id) return;
      e.dataTransfer.setData('text/plain', id);
      e.dataTransfer.effectAllowed = 'copy';
      drawing.dataset.fit = partGroup(id);
    };
    el.ondragend = () => delete drawing.dataset.fit;
    drawing.ondragover = (e) => {
      if (e.target.closest('[data-socket]')?.dataset.socket === drawing.dataset.fit) e.preventDefault();
    };
    drawing.ondrop = (e) => {
      e.preventDefault();
      const id = e.dataTransfer.getData('text/plain');
      if (partGroup(id) && e.target.closest('[data-socket]')?.dataset.socket === partGroup(id)) fit(id);
      delete drawing.dataset.fit;
    };
    function localPoint(e) {
      return new DOMPoint(e.clientX, e.clientY).matrixTransform(
        drawing.querySelector('svg').getScreenCTM().inverse()
      );
    }
    drawing.onpointerdown = (e) => {
      const tank = e.target.closest('[data-tank]');
      if (!tank || e.button !== 0) return;
      drawing.setPointerCapture(e.pointerId);
      const i = Number(tank.dataset.tank);
      drag = { id: e.pointerId, i, x: Number(tank.dataset.x), from: localPoint(e) };
      drawing.classList.add('wiring');
      $('#hose').setAttribute('stroke', H.fuels[i].color);
    };
    drawing.onpointermove = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const pt = localPoint(e);
      $('#hose').setAttribute('d', `M ${drag.x} 82 V 94 Q ${drag.x} ${pt.y} ${pt.x} ${pt.y}`);
    };
    drawing.onlostpointercapture = () => {
      drag = null;
      drawing.classList.remove('wiring');
      $('#hose')?.removeAttribute('d');
    };
    drawing.onpointerup = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const pt = localPoint(e),
        i = drag.i;
      if (Math.hypot(pt.x - drag.from.x, pt.y - drag.from.y) < 8) route(i);
      else if (pt.y > 100 && pt.y < 218) route(i, pt.x < 240 ? 'main' : 'loop');
      drag = null;
      drawing.classList.remove('wiring');
      $('#hose')?.removeAttribute('d');
    };
    render();
    let refresh = 0;
    return {
      firing: () => testing,
      tick(dt) {
        refresh += dt;
        if (refresh > 0.36) {
          refresh = 0;
          updateStock();
        }
        if (!testing) return;
        elapsed += dt;
        el.style.setProperty('--progress', Math.min(1, elapsed / testDuration));
        if (elapsed >= testDuration) {
          stop();
          status = 'Test complete';
          report(H.performanceOf(plan));
        }
      },
      dispose: () => {
        stop();
        drag = null;
      },
    };
  }
  function diagram(available, bp, p) {
    const { injector, chamber, nozzle, feeds } = bp.engine;
    const rgb = [0, 0, 0];
    H.fuels.forEach((f, i) => {
      for (let c = 0; c < 3; c++)
        rgb[c] += (parseInt(f.color.slice(1 + 2 * c, 3 + 2 * c), 16) * bp.mix[i]) / 100;
    });
    const plasma = 'rgb(' + rgb.map(Math.round).join(',') + ')';
    const dye = p.heat > 100 ? '#ff644a' : plasma;
    const mouth = { bell: 79, lift: 62, vacuum: 99 }[nozzle],
      lip = nozzle === 'lift' ? 362 : 391;
    const pitch = Math.min(115, 447 / available.length),
      span = Math.min(74, pitch - 9);
    const pipe = (
      d,
      hue,
      v,
      style = ''
    ) => `<g class="hose ${style}" fill="none" stroke-linejoin="round" stroke-linecap="round">
      <path stroke="#08192d" stroke-width="13" d="${d}"/>
      <path stroke="#456586" stroke-width="9" d="${d}"/>
      <path stroke="#102b45" stroke-width="6" d="${d}"/>
      ${v ? `<path stroke="${hue}" opacity=".7" stroke-width="${3 + v * 0.028}" d="${d}"/><path class="stream" stroke="${hue}" stroke-width="3" stroke-dasharray="6 10" d="${d}"/>` : ''}
    </g>`;
    const pipes = [],
      tanks = [];
    for (const [j, f] of available.entries()) {
      const x = 240 + (j - (available.length - 1) / 2) * pitch;
      const loop = feeds[f.index] === 'loop',
        port = loop ? 386 : 94,
        v = bp.mix[f.index];
      const y = 100 + ((j * 3) % 6) * 3;
      const d = `M${x} 74 V88 C${x} ${y + 12} ${port} ${y - 8} ${port} 135`;
      // Leave active lines visible where several hoses meet the same inlet.
      if (v) pipes.push(pipe(d, f.color, v));
      else pipes.unshift(pipe(d, f.color, v));
      const h = Math.max(0, (48 * v) / 100);
      tanks.push(`<g class="bench-tank" data-tank="${f.index}" data-x="${x}" transform="translate(${x},0)">
        <title>${f.name} · ${v}% · ${loop ? 'Cooling loop' : 'Main injector'}</title>
        <rect x="${-span / 2}" y="11" width="${span}" height="65" rx="11" fill="url(#metal)" stroke="#142337" stroke-width="2"/>
        <rect x="${4 - span / 2}" y="17" width="${span - 8}" height="52" rx="7" fill="#071c31"/>
        <rect x="${6 - span / 2}" y="${67 - h}" width="${span - 12}" height="${h}" rx="${Math.min(5, h / 2)}" fill="${f.color}" opacity=".85"/>
        <rect x="${6 - span / 2}" y="21" width="3.5" height="40" rx="2" fill="#fff" opacity=".17"/>
        <rect x="${-span * 0.29}" y="6" width="${span * 0.58}" height="8" rx="2" fill="${f.color}"/>
        <rect x="-10" y="73" width="20" height="9" rx="2" fill="url(#metal)"/>
        <text y="36" class="tank-title" fill="${f.color}" font-size="${span < 50 ? 10 : 14}">${span < 50 ? f.name.slice(0, 2).toUpperCase() : f.name}</text>
        <text y="55" class="tank-share" font-size="${span < 50 ? 10 : 15}">${v}%</text>
      </g>`);
    }
    const inlet = (id, x, color, label, v) => `<g class="inlet" transform="translate(${x},144)">
      <rect x="-65" y="-13" width="130" height="32" rx="9" fill="#142f49" stroke="${color}" stroke-width="1.6"/>
      <circle r="5" cx="-50" cy="3" fill="${color}"/>
      <text x="6" y="8" fill="${color}" font-size="15">${label} ${v}%</text>
    </g>`;
    const cooling = p.engine.loop,
      flow = 100 - cooling;
    const bolts = (y, step = 25) =>
      [-2, -1, 0, 1, 2]
        .map(
          (i) =>
            `<circle cx="${240 + i * step}" cy="${y}" r="3.1" fill="#233f57" stroke="#d3e6fa" stroke-width="1"/>`
        )
        .join('');
    const reach = (474 - lip) * Math.min(1, 0.66 + p.twr * 0.22);
    const flame = `<g class="engine-flame" transform="translate(240 ${lip + 2}) scale(${mouth / 84} ${reach / 100})">
      <ellipse fill="url(#reaction)" opacity=".46" cy="4" rx="115" ry="89"/>
      <path fill="url(#plasma-fire)" d="M-75 0 Q-49 43 -19 58 L-22 73 L-9 65 L0 100 L9 65 L19 76 L17 59 Q54 38 75 0Z"/>
      <path fill="url(#hot-fire)" d="M-63 0 Q-27 49 -12 42 L0 94 L12 42 Q27 49 63 0Z"/>
      <path fill="#fffbe8" d="M-42 0 Q-17 23 0 61 Q17 23 42 0Z"/>
      <g stroke="#fff" fill="none" opacity=".75" stroke-linecap="round">
       ${[-1, 1].map((d) => `<path d="M${d * 66} 0Q${d * 40} 46 ${d * 7} 74 M${d * 43} 0L${d * 12} 25" stroke-dasharray="13 24" stroke-width="2.5"/>`).join('')}
      </g>
    </g>`;
    const heads = injector === 'twin' ? [-27, 27] : [-36, -18, 0, 18, 36];
    const collar = chamber === 'jacket' ? '#56ddea' : chamber === 'pulse' ? '#c491ff' : '#e59346';
    return `<svg viewBox="0 0 480 480" class="schematic" role="img" aria-label="Tank routing and engine cutaway">
      <defs>
        <linearGradient id="metal">
          <stop stop-color="#607f9c"/><stop offset=".19" stop-color="#e1edf9"/><stop offset=".39" stop-color="#abc9e1"/>
          <stop offset=".65" stop-color="#7494b2"/><stop offset="1" stop-color="#304f6a"/>
        </linearGradient>
        <linearGradient id="nozzle-wall">
          <stop stop-color="#3c5f7c"/><stop offset=".13" stop-color="#9dbdd2"/><stop offset=".34" stop-color="#243e58"/><stop offset=".5" stop-color="#102136"/><stop offset=".74" stop-color="#335571"/><stop offset=".86" stop-color="#89a5bd"/><stop offset="1" stop-color="#213f58"/>
        </linearGradient>
        <linearGradient id="plasma-fire" x1="0" x2="0" y1="0" y2="1">
          <stop stop-color="#fff"/><stop offset=".2" stop-color="${dye}"/><stop offset=".86" stop-color="${dye}" stop-opacity=".43"/><stop offset="1" stop-color="${dye}" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="hot-fire" x1="0" x2="0" y1="0" y2="1">
          <stop stop-color="#ffffff"/><stop offset=".25" stop-color="#fff5a6"/><stop offset=".69" stop-color="#ff963c"/><stop offset="1" stop-color="#ff733d" stop-opacity="0"/>
        </linearGradient>
        <radialGradient id="reaction"><stop stop-color="#fff"/><stop offset=".56" stop-color="${dye}"/><stop offset="1" stop-color="${dye}" stop-opacity=".03"/></radialGradient>
      </defs>
      <g stroke="#9ac7ee" fill="none" opacity=".28">
        <path stroke-dasharray="4 8" d="M240 99V475 M18 275 H458"/>
        <path d="M33 213H22V335H33 M447 213H458V335H447"/>
        <circle cx="240" cy="275" r="150" stroke-dasharray="2 14"/>
      </g>
      ${pipes.join('')}
      ${pipe('M94 154 V175 Q94 195 114 195 H180', '#ffc764', flow)}
      ${pipe('M386 154 V288 Q386 312 360 312 H332 Q312 312 312 292 V205 Q312 195 298 195 H286', '#68e5ff', cooling)}
      ${inlet('main', 94, '#ffbc65', 'MAIN', flow)}
      ${inlet('loop', 386, '#68e5ff', 'LOOP', cooling)}
      <g data-socket="nozzle">
        <title>Click to swap nozzle</title>
        <path class="shell" d="M205 289 Q214 332 ${240 - mouth} ${lip} H${240 + mouth} Q266 332 275 289 Z" fill="url(#nozzle-wall)" stroke="#90b2cc" stroke-width="3"/>
        <path d="M219 293 Q226 334 ${264 - mouth} ${lip - 6} H${216 + mouth} Q254 334 261 293Z" fill="${plasma}" opacity=".34"/>
        ${[0, 1, 2].map((i) => `<rect x="${202 - 5 * i}" y="${318 + 9 * i}" width="${76 + i * 10}" height="4" rx="1" fill="#6892af"/>`).join('')}
        ${flame}
        <rect x="${236 - mouth}" y="${lip - 10}" width="${2 * mouth + 8}" height="12" rx="4" fill="url(#metal)" stroke="#243d56" stroke-width="2"/>
        <path d="M${244 - mouth} ${lip - 3}h${2 * mouth - 8}" stroke="#132c46" stroke-width="3"/>
      </g>
      <g data-socket="chamber">
        <title>Click to swap chamber</title>
        <path class="shell" fill="url(#metal)" stroke="#6c90ae" stroke-width="3" d="M174 201 H306 V264 Q306 291 274 300 L274 312 H206 V300 Q174 291 174 264Z"/>
        <path fill="#102740" stroke="#35506e" stroke-width="4" d="M192 211 H288 V264 Q288 279 259 291 L259 304 H221 V291 Q192 279 192 264Z"/>
        <ellipse cx="240" cy="258" rx="49" ry="42" class="reaction" fill="url(#reaction)"/>
        ${Array.from({ length: 7 }, (_, j) => `<ellipse class="vortex" cx="240" cy="${226 + 8 * j}" rx="${31 + 5 * Math.sin(j * 0.71)}" ry="6" opacity=".8" fill="none" stroke="${H.fuels.filter((f) => bp.mix[f.index])[j % bp.mix.filter(Boolean).length].color}" stroke-width="2.5" transform="rotate(${j % 2 ? -5 : 6} 240 ${226 + 8 * j})"/>`).join('')}
        ${[-1, 1]
          .map(
            (sign) => `<g transform="translate(${240 + sign * 59},0)">
          <rect x="-10" y="209" width="20" height="68" rx="4" fill="#284862"/>
          ${Array.from({ length: chamber === 'jacket' ? 8 : 5 }, (_, j) => `<rect x="-14" y="${213 + j * (chamber === 'jacket' ? 8 : 12)}" width="28" height="6" rx="2" fill="${collar}"/>`).join('')}
          <circle cx="0" cy="284" r="6" fill="#152e48" stroke="#b1cde1"/>
        </g>`
          )
          .join('')}
        <rect x="201" y="300" width="78" height="12" rx="3" fill="url(#metal)"/>
        ${bolts(306, 14)}
      </g>
      <g data-socket="injector">
        <title>Click to swap injector</title>
        <rect class="shell" x="165" y="178" width="150" height="32" rx="7" fill="url(#metal)" stroke="#a6c2d8" stroke-width="2"/>
        <rect x="177" y="166" width="126" height="17" rx="6" fill="#315274"/>
        <rect x="174" y="189" width="132" height="11" rx="3" fill="#0b1c32"/>
        <path d="M177 194 H303" stroke="${plasma}" stroke-width="4" stroke-dasharray="8 3" class="stream"/>
        ${bolts(174)}
        ${heads
          .map(
            (x) => `<g transform="translate(${240 + x} 209) rotate(${injector === 'swirl' ? 28 : 0})">
            <path d="M0 3V21" stroke="${plasma}" stroke-width="4" stroke-dasharray="3 4" class="stream"/>
            <rect x="${injector === 'twin' ? -11 : -5}" y="-3" width="${injector === 'twin' ? 22 : 10}" height="10" rx="2" fill="#ffc05a" stroke="#553622"/>
        </g>`
          )
          .join('')}
      </g>
      <g class="diagram-notes" fill="#c7dfed">
        <path d="M16 236 H116 L151 202 H165 M17 284 H157 M17 352 H145 L185 336" fill="none" stroke="#7aabc9" stroke-width="1.5"/>
        <text x="34" y="229">01 Injector</text>
        <text x="34" y="276">02 Chamber</text>
        <text x="34" y="345">03 Nozzle</text>
        <text x="397" y="356" class="data-heat" fill="${p.heat > 100 ? '#ff9384' : '#91eaff'}">${p.heat}%</text>
        <text x="397" y="374" class="heat-label">HEAT</text>
      </g>
      ${tanks.join('')}
      <path id="hose" fill="none" stroke-width="5" stroke-linecap="round" stroke-dasharray="5 7"/>
    </svg>`;
  }
  root.Workshop = { mount };
})(window);
