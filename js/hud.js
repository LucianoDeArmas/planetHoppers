/* Presentation helpers. All build and flight rules live in sim.js. */
(function (root) {
  'use strict';
  const H = Hop,
    I = icon;
  const $ = (id) => document.getElementById(id);
  const n = (v) => v.toLocaleString('en-US'),
    pad = (v) => String(v).padStart(2, '0');
  const name = (k) => H.items[k].name;
  const art = (k) => `<img class="thumb" draggable="false" src="assets/${k}.webp" alt="">`;
  function planet(id, size = '') {
    const w = H.worlds[id];
    return w
      ? `<i class="globe globe-${id} ${size}" style="--planet:${w.color}"></i>`
      : `<i class="home-icon">${I('station')}</i>`;
  }
  function item(k) {
    const def = H.items[k],
      color = def ? def.color : '#f8cf5c';
    if (k === 'power') return `<i class="item power">${I('flash')}</i>`;
    if (k === 'fuel') return `<i class="item fuel">${I('fuel')}</i>`;
    let path;
    if (k === 'ore')
      path =
        '<path fill="#a25030" d="m1 16 3-9 9-4 6 3 4 11-8 5-10-2z"/><path fill="#f29f72" d="M1 16 4 7l6 6-5 7z"/><path fill="#ffc6a1" d="m4 7 9-4 6 3-9 7z"/><path fill="#df8150" d="m10 13 9-7-4 16z"/>';
    else if (k === 'alloy')
      path =
        '<path fill="#849ebc" d="m1 13 4-6 13-3 4 3 1 8-14 5-8-3z"/><path fill="#e1f3ff" d="m5 7 13-3 4 3-14 4z"/><path fill="#a5c5e1" d="m8 11 14-4 1 8-14 5z"/><path fill="#68859e" d="m1 13 7-2 1 9-8-3z"/><path fill="#b7d1ee" d="m1 13 4-6 3 4z"/><path stroke="#fff" stroke-width="1.1" d="m8 11 14-4"/>';
    else if (def && def.speed)
      path =
        '<path fill="currentColor" d="M12 1C10 6 4 10 4 15a8 8 0 0 0 16 0c0-5-6-9-8-14Z"/><path fill="#fff" opacity=".45" d="m12 5-5 8v5l2-4z"/><path fill="#092044" opacity=".28" d="M17 11c1 6-3 9-9 9 7 5 15-3 9-9"/>';
    else
      path =
        '<path fill="currentColor" d="M12 1 4 9l3 10 6 4 7-8-2-9z"/><path fill="#fff" opacity=".64" d="M12 1 4 9l7 3z"/><path fill="#fff" opacity=".3" d="m12 1-1 11 7-6z"/><path fill="#123572" opacity=".32" d="m11 12 2 11 7-8-2-9z"/><path fill="#fff" opacity=".33" d="m4 9 7 3 2 11-6-4z"/>';
    return `<svg viewBox="0 0 24 24" class="item" style="color:${color}" aria-hidden="true">${path}</svg>`;
  }
  function spend(k, amount) {
    return `<span class="amount">${item(k)}${n(amount)}</span>`;
  }
  const close = (action = 'close', title = 'Close') =>
    `<button class="btn-close" data-action="${action}" title="${title}" aria-label="${title}">${I('close')}</button>`;
  function amount(key, s) {
    if (key === 'fuel') return H.fuels.reduce((a, f) => a + s.stock[f.id], 0);
    if (key === 'power') {
      const p = H.power(s);
      return p.demand + '/' + p.supply;
    }
    return s.stock[key];
  }
  function bar(s, speed) {
    const w = H.worlds[s.world],
      stats = ['ore', 'alloy', w.ore, 'fuel', 'power'];
    $('topbar').innerHTML = `
      <button class="world-button glass" data-action="atlas" title="Open star map (G)">
        ${planet(s.world, 'globe-md')}<span><strong>${w.name}</strong><small>${w.biome}</small></span>${I('right')}
      </button>
      <button class="supplies glass" data-action="inventory" aria-label="Open shared inventory" title="Shared inventory and power">
        ${stats.map((key) => `<span class="resource res-${key}">${item(key)}<span><small>${key === 'power' ? 'Grid · MW' : key === 'fuel' ? 'Fuel' : name(key)}</small><b data-stock="${key}">${amount(key, s)}</b></span></span>`).join('')}
      </button>
      ${TechTree.button(s)}
      <button class="square speed" data-action="speed" title="Change factory speed (T)"><b id="time-rate">${speed}×</b>${I('fast')}</button>`;
  }
  function updateBar(s) {
    TechTree.updateButton(s);
    document.querySelectorAll('[data-stock]').forEach((el) => {
      const v = String(amount(el.dataset.stock, s));
      if (el.textContent !== v) el.textContent = v;
      if (el.dataset.stock === 'power')
        el.closest('.resource').classList.toggle('warning', H.power(s).ratio < 1);
    });
  }
  function toolbar(s) {
    const tips = {
      foundry: `Smelts 2 iron into ${H.flow(s, H.current(s), { kind: 'foundry' }).output.alloy} alloy for construction.`,
      solar: `Generates ${-H.machinePower(s, { kind: 'solar', level: 1 })} MW for your grid.`,
    };
    $('tools').innerHTML = `<div class="toolbelt glass">${Object.entries(H.machines)
      .map(
        ([kind, m]) => `
      <button data-action="tool" data-kind="${kind}" class="tool" title="${tips[kind] || m.tip} (${m.key})">
        <kbd>${m.key}</kbd>${art(kind)}<b>${m.name}</b>${spend('alloy', m.cost)}
      </button>`
      )
      .join('')}
      <i class="split"></i>
      <button data-action="rocket" class="tool rocket-tool" title="Open Rocket Lab (R)"><kbd>R</kbd>${art('rocket')}<b>Rocket</b></button>
      <button data-action="atlas" class="tool map-tool" title="Open star map (G)"><kbd>G</kbd><span class="map-icon">${planet(4, 'globe-lg')}</span><b>Star map</b></button>
      </div>`;
    $('camera-tools').innerHTML = `
      <button data-action="help" class="square" title="Flight manual (H)" aria-label="Flight manual">${I('book')}</button>
      <button data-action="center" class="square" title="Center view (C)" aria-label="Center view">${I('focus')}</button>
      <div class="pair"><button data-action="zoom-in" aria-label="Zoom in">${I('plus')}</button><button data-action="zoom-out" aria-label="Zoom out">${I('minus')}</button></div>`;
  }
  function updateTools(s, kind, objective) {
    document.querySelectorAll('.tool').forEach((el) => {
      const k = el.dataset.kind || el.dataset.action,
        price = H.machines[k]?.cost;
      el.classList.toggle('active', kind === k);
      el.classList.toggle('suggest', !kind && objective[2] === k);
      el.classList.toggle('poor', price > s.stock.alloy);
    });
  }
  function task(s, objective) {
    const [title, detail, action, source] = objective;
    $('objective').innerHTML = `<button class="mission glass" data-action="objective">
      <span class="eyebrow">${I('flag')} ${s.won ? 'Mission complete' : 'Mission ' + pad(s.world + 1)}</span>
      <strong>${title}</strong><span class="mission-hint">${detail}</span>${I('right')}
    </button>`;
  }
  function placement(s, type) {
    const spec = H.machines[type],
      w = H.worlds[s.world];
    if (!spec) {
      $('placement').innerHTML = '';
      return;
    }
    const text = {
      miner: `Choose an iron or ${w.mineral.toLowerCase()} deposit`,
      foundry: 'Choose a square near an iron miner',
      refinery: `Choose a square near a ${w.mineral} miner`,
      solar: 'Choose any open square',
    }[type];
    $('placement').innerHTML = `<div class="place-info glass">
      <span>${spec.name} ${spend('alloy', spec.cost)}</span>
      <span>${text}</span> ${close('cancel', 'Cancel placement (Esc)')}</div>`;
  }
  function labels(s, type, guide) {
    const b = H.current(s),
      anchors = [];
    const node = (m, y, body, cls, action = 'select') => {
      anchors.push({ x: m.x, z: m.z, y });
      return `<button data-action="${action}" data-x="${m.x}" data-z="${m.z}" class="map-label ${cls}">${body}</button>`;
    };
    const content = [];
    if (!type || type === 'miner')
      for (const m of b.nodes) {
        if (H.getAt(b, m.x, m.z) !== m) continue;
        const recommended =
          (guide === m.item && type === 'miner') ||
          (!type && H.objective(s)[2] === 'miner' && guide === m.item);
        content.push(
          node(
            m,
            m.item === 'ore' ? 1.285 : 1.887,
            item(m.item) + `<span>${name(m.item)}</span>`,
            'deposit-label' + (recommended ? ' recommend' : '')
          )
        );
      }
    if (!type) {
      content.push(
        node(
          H.pad,
          b.frame ? 3.128 + 1.322 * b.frame.tanks : 1.982,
          I('rocket') + `<span>${b.frame ? 'Rocket' : 'Launchpad'}</span>`,
          'pad-label',
          'rocket'
        )
      );
      for (const m of b.buildings) {
        const top = { solar: 2.68, miner: 3.05, foundry: 2.94, refinery: 3.12 }[m.kind];
        content.push(node(m, top, `<i class="progress"></i>`, 'activity'));
        anchors[anchors.length - 1].m = m;
      }
    }
    $('labels').innerHTML = content.join('');
    const els = [...$('labels').children];
    return (surface, show) => {
      $('labels').hidden = !show;
      if (!show) return;
      for (const [j, a] of anchors.entries()) {
        const el = els[j],
          p = surface.project(a.x, a.y, a.z);
        const visible = p.v && p.y > 86 && p.y < innerHeight - 59 && p.x > 12 && p.x < innerWidth - 12;
        el.hidden = !visible;
        if (!visible) continue;
        if (a.m) {
          if (a.m.kind === 'solar' && a.m.active) {
            el.hidden = true;
            continue;
          }
          const status = H.machineState(s, b, a.m);
          el.classList.toggle('idle', status !== 'Producing');
          el.title = H.machines[a.m.kind].name + ' · ' + status;
          el.firstElementChild.style.setProperty('--done', (a.m.progress * 100).toFixed(1) + '%');
        }
        el.style.transform = `translate(${Math.round(p.x)}px,${Math.round(p.y)}px) translate(-50%,-100%)`;
      }
    };
  }
  function bag(list) {
    return Object.entries(list)
      .map(([k, v]) => `<span class="bag">${spend(k, v)} ${name(k)}</span>`)
      .join('');
  }
  function entity(s, m) {
    const b = H.current(s),
      w = H.worlds[s.world];
    if (m.kind === 'node') {
      const isOre = m.item === 'ore',
        outputs = isOre ? 'alloy' : b.id === 0 ? 'Rime and Flare' : H.fuels[b.id + 1].name;
      const plant = isOre ? 'foundry' : 'refinery';
      return `<header>${item(m.item)}<h2>${name(m.item)} deposit</h2>${close()}</header>
        <p>Mine this deposit for a steady supply of ${name(m.item).toLowerCase()}. A nearby ${H.machines[plant].name} turns it into ${outputs}.</p>
        <div class="row details"><span>Miner power</span><b>${spend('power', 2)} MW</b></div>
        <button class="primary wide" data-action="mine-here">Build miner ${spend('alloy', H.machines.miner.cost)}</button>`;
    }
    if (m.kind === 'pod')
      return `<header>${art('pod')}<h2>Command pod</h2>${close()}</header>
      <p>${w.name} outpost · ${w.gravity.toFixed(2)} g</p>
      <div class="row details"><span>Base generator</span><strong>${spend('power', b.cell ? 12 : 8)} MW</strong></div>
      <p>All outposts share your inventory. Factories keep working while you explore other worlds.</p>
      <button class="secondary wide" data-action="inventory">Open inventory ${I('right')}</button>`;
    const spec = H.machines[m.kind],
      cost = H.upgradeCost(m),
      level = m.level;
    const flow = H.flow(s, b, m),
      supply = H.partner(b, m),
      p = H.power(s);
    const watts = H.machinePower(s, m);
    const time = spec.time / H.rate(b, m, p);
    return `<header>${art(m.kind)}<h2>${spec.name} <small>Mk ${level}</small></h2>${close()}</header>
      <div class="statusline"><i class="online"></i><b id="machine-status"></b><small>${watts < 0 ? '+' : '−'}${Math.abs(watts)} MW</small></div>
      ${
        spec.time
          ? `<div class="track"><i id="machine-progress"></i></div>
      <div class="recipe">${bag(flow.input)} ${m.source ? '' : I('arrow')} ${bag(flow.output)}</div>
      <div class="row details"><span>Cycle</span><b>${time.toFixed(1)} s</b></div>`
          : `<p>Supplies the grid on ${w.name}. Upgrade it to power more machines.</p>`
      }
      ${m.kind === 'refinery' || m.kind === 'foundry' ? `<p class="connection ${supply ? 'good' : ''}">${supply ? 'Direct belt linked · 50% faster' : 'Drone delivery · Build beside a matching miner for a 50% speed bonus.'}</p>` : ''}
      ${p.ratio < 1 ? `<p class="warn">Low power · Running at ${Math.round(p.ratio * 100)}%. Add a solar array.</p>` : ''}
      ${level < 3 ? `<button class="primary wide" data-action="upgrade">${I('upgrade')} Upgrade ×2 ${spend('alloy', cost)}</button>` : '<p class="good">Fully upgraded</p>'}
      <div class="row halves"><button class="secondary" data-action="switch">${I(m.active ? 'pause' : 'play')} ${m.active ? 'Pause' : 'Enable'}</button>
      <button class="secondary" data-action="recycle" title="Recycle for a full refund">${I('recycle')} Recycle +${spend('alloy', cost)}</button></div>`;
  }
  function updateEntity(s, m) {
    if (!$('machine-progress') && !$('machine-status')) return;
    $('machine-status').textContent = H.machineState(s, H.current(s), m);
    if ($('machine-progress')) $('machine-progress').style.width = m.progress * 100 + '%';
  }
  function design(s, tab, locks = []) {
    const bp = s.blueprint,
      b = H.current(s),
      perf = H.performanceOf(s),
      built = H.sameFrame(b.frame, bp);
    const r = H.route(s);
    const step = (k, title, extra, min, max, mul) => `<div class="dimension">
      <div><b>${title}</b><small>${extra}</small></div>
      <div class="step"><button aria-label="Fewer ${title}" data-action="dimension" data-name="${k}" data-value="-1" ${bp[k] <= min ? 'disabled' : ''}>${I('minus')}</button><strong>${bp[k] * mul}</strong><button aria-label="More ${title}" data-action="dimension" data-name="${k}" data-value="1" ${bp[k] >= max ? 'disabled' : ''}>${I('plus')}</button></div></div>`;
    const metrics = [
      ['Range', n(perf.dv) + ' <small>m/s</small>', perf.dv >= r.dv, '≥ ' + n(r.dv)],
      ['Thrust / weight', perf.twr.toFixed(2), perf.twr >= 1.1, '≥ 1.10'],
      ['Heat', perf.heat + '%', perf.heat <= 100, '≤ 100%'],
    ];
    const valves = H.fuels
      .slice(0, s.reached + 2)
      .map(
        (f, i) => `
      <div class="valve" style="--fluid:${f.color}">
        <div class="row"><button class="fuel-name" data-action="fuel-info" data-value="${i}" title="${f.trait}">${item(f.id)}${f.name} ${I('info')}</button>
        <span class="fuel-have" id="need-${i}"></span><b id="valve-${i}">${bp.mix[i]}%</b>${s.reached > 0 ? `<button class="valve-lock" data-action="lock" data-value="${i}" title="Hold ${f.name} at its current percentage" aria-label="Hold ${f.name} at its current percentage" aria-pressed="${!!locks[i]}">${I(locks[i] ? 'lock' : 'unlock')}</button>` : ''}</div>
        <input type="range" aria-label="${f.name} percentage" min="0" max="100" step="5" data-valve="${i}" value="${bp.mix[i]}" style="--val:${bp.mix[i]}%" ${locks[i] ? 'disabled' : ''}>
      </div>`
      )
      .join('');
    return `<header>${I('rocket')}<h2>Rocket lab</h2>${close()}</header>
      <button class="destination" data-action="atlas">${planet(s.target, 'globe-sm')}
        <span><small>Destination</small><b>${r.dest.name}</b></span>
        <span>${n(r.dv)} m/s</span>${I('right')}</button>
      <div class="tabs">
        <button data-action="frame" class="${tab === 'frame' ? 'chosen' : ''}">1 · Frame ${built ? I('check') : ''}</button>
        <button data-action="blend" class="${tab === 'blend' ? 'chosen' : ''}">2 · Fuel mix</button>
      </div>
      <div class="design-body">
        ${
          tab === 'frame'
            ? `
          ${step('tanks', 'Tank sections', 'More fuel and range', 1, 5, 1)}
          ${step('pairs', 'Boosters', 'More lift, added in pairs', 0, 3, 2)}
          <div class="spec-line"><span>Loaded mass <b>${perf.wet.toFixed(1)} t</b></span><span>Fuel capacity <b>${perf.volume} L</b></span></div>`
            : `<div class="valves">${valves}</div>`
        }
        <div class="plan-row"><button class="link" data-action="suggest" title="Load a viable frame and fuel mix">${I('reset')} Suggested design</button>
          ${
            tab === 'frame' && b.frame
              ? `<button class="link" data-action="scrap">Recycle +${spend('alloy', H.frameCost(b.frame))}</button>`
              : `<button class="link" data-action="fuel-info" data-value="-1">Fuel guide ${I('book')}</button>`
          }
        </div>
      </div>
      <div class="flight-stats">
        ${metrics.map(([key, v, ok, req], i) => `<div><small>${key}</small><b id="perf-${i}" class="${ok ? 'good' : 'warn'}">${v}</b><em>${req}</em></div>`).join('')}
      </div>
      <footer class="lab-footer">
        <div id="flight-hint"></div>
        <div class="row flight-buttons">
          <button class="secondary" data-action="test" title="Simulate a burn without consuming fuel">Test burn</button>
          <button class="primary" id="flight-go" data-action="proceed"></button>
        </div>
      </footer>`;
  }
  function updateDesign(s, tab, testing = false) {
    const { perf, r, ready, errors } = H.preflight(s);
    const built = H.sameFrame(H.current(s).frame, s.blueprint),
      cost = H.price(s);
    const values = [
      [n(perf.dv) + ' <small>m/s</small>', perf.dv >= r.dv],
      [perf.twr.toFixed(2), perf.twr >= 1.1],
      [perf.heat + '%', perf.heat <= 100],
    ];
    values.forEach(([num, ok], i) => {
      const el = $('perf-' + i);
      if (el.innerHTML !== num) el.innerHTML = num;
      el.className = ok ? 'good' : 'warn';
    });
    const setHTML = (id, html) => {
      const el = $(id);
      if (el._html !== html) {
        el._html = html;
        el.innerHTML = html;
      }
    };
    if (tab === 'blend')
      document.querySelectorAll('[data-valve]').forEach((el) => {
        const i = Number(el.dataset.valve),
          v = s.blueprint.mix[i],
          k = H.fuels[i].id,
          req = perf.load[k] || 0;
        if (Number(el.value) !== v) el.value = v;
        el.style.setProperty('--val', v + '%');
        $('valve-' + i).textContent = v + '%';
        $('need-' + i).textContent = s.stock[k] + ' / ' + req + ' L';
        $('need-' + i).className = 'fuel-have' + (req > s.stock[k] ? ' warn' : '');
      });
    const button = $('flight-go');
    button.disabled = false;
    let hint = '',
      good = false,
      label = '';
    if (!built) {
      if (cost > s.stock.alloy) {
        hint = 'Need ' + (cost - s.stock.alloy) + ' more alloy. Keep your foundry running.';
        button.disabled = true;
      } else if (errors.length > 1) hint = errors[1];
      else {
        hint = 'Frame ready to assemble.';
        good = true;
      }
      label = (H.current(s).frame ? 'Refit' : 'Assemble') + (cost === 0 ? '' : ' ' + spend('alloy', cost));
    } else if (tab === 'frame') {
      label = 'Mix fuel ' + I('right');
      hint = 'Frame assembled. Check the fuel blend.';
      good = true;
    } else {
      label = I('rocket') + ' Launch';
      button.disabled = !ready;
      good = ready;
      hint = ready ? 'All systems go for ' + r.dest.name + '.' : errors[0];
    }
    if (testing) {
      const safe = perf.heat <= 100 && perf.twr >= 1.1 && perf.dv >= r.dv;
      hint =
        'Test firing · ' +
        (safe
          ? 'Stable burn'
          : perf.heat > 100
            ? 'Chamber overheating'
            : perf.twr < 1.1
              ? 'Low thrust'
              : 'Insufficient range');
      good = safe;
    }
    setHTML('flight-go', label);
    $('flight-hint').className = good ? 'good' : 'warn';
    setHTML('flight-hint', I(good ? 'check' : 'info') + hint);
  }
  function inventory(s) {
    const p = H.power(s);
    const row = (id, unit = '') =>
      `<div class="stock-line">${item(id)} ${name(id)}<strong data-stock="${id}">${s.stock[id]}</strong>${unit}</div>`;
    return `<header>${I('station')}<h2>Shared inventory</h2>${close()}</header>
      <p>All ${s.bases.length === 1 ? 'factories' : s.bases.length + ' outposts'} share supplies. Storage holds ${H.maxStock} of each item.</p>
      <h3>Materials</h3>
      <div class="stock-grid">${row('ore')}${row('alloy')}${s.bases.map((b) => row(H.worlds[b.id].ore)).join('')}</div>
      <h3>Propellant · liters</h3>
      <div class="stock-grid">${H.fuels
        .slice(0, s.reached + 2)
        .map((f) => row(f.id))
        .join('')}</div>
      <div class="row details"><span>${H.worlds[s.world].name} power</span><b>${p.demand} / ${p.supply} MW</b></div>
      <p class="${p.ratio < 1 ? 'warn' : 'good'}">${p.ratio < 1 ? 'Add a solar array. Output is at ' + Math.round(p.ratio * 100) + '%.' : 'The grid is running at full speed.'}</p>
      <button class="secondary wide" data-action="atlas">${I('planet')} View outposts</button>`;
  }
  function atlas(s) {
    return `<header>${I('planet')}<h2>Star map</h2>${close()}</header>
      <p>${H.researched(s, 'shuttle') ? 'Shuttles are free between outposts. Use a rocket to explore new worlds or fly to Haven.' : s.won ? 'You reached Haven. Fly any route between your outposts.' : s.world < s.reached ? 'Depart from ' + H.worlds[s.reached].name + ' to explore farther.' : 'Build a rocket to reach the next world.'}</p>
      <div class="routes">${[...H.worlds, H.home]
        .map((w, i) => {
          const r = H.route(s, i),
            here = s.world === i;
          const known = i <= s.reached || (i === 5 && s.won);
          const route = `<button class="route ${here ? 'here' : r && i === s.target ? 'chosen' : ''}" data-action="route" data-value="${i}" ${r ? '' : 'disabled'}>
          ${planet(i, 'globe-md')}<span><b>${w.name}</b><small>${here ? 'Current outpost' : known && i !== 5 ? `${s.bases[i].buildings.length} machines` : i === 5 ? 'Home orbit' : w.mineral + ' · ' + H.fuels[i + 1].name}</small></span>
          ${here ? I('target') : r ? `<strong>${n(r.dv)} m/s</strong>${I('right')}` : I('lock')}
        </button>`;
          if (!r || i > s.reached || !H.researched(s, 'shuttle')) return route;
          return `<div class="shuttle-route">${route}<button data-action="shuttle" data-value="${i}" aria-label="Free shuttle to ${w.name}">${I('fast')} Shuttle</button></div>`;
        })
        .join('')}</div>
      <p>${H.worlds[s.world].note}</p>`;
  }
  function fuelGuide(s, focus) {
    return `<header>${I('fuel')}<h2>Fuel guide</h2>${close('back')}</header>
      <p>Counts show liters in storage / liters required. The sight glass shows the recipe inside each tank. Once you have three fuels, lock a valve to hold its percentage while you tune the others.</p>
      <div class="fuel-list">${H.fuels
        .map(
          (f, i) => `<div class="fuel-entry ${focus === i ? 'focus' : ''}">
        ${item(f.id)}<div><b>${f.name}</b><small>${H.worlds[Math.max(0, i - 1)].name} · Heat ${f.heat}%</small>
        <p>${f.trait}</p></div>${i > s.reached + 1 ? I('lock') : ''}</div>`
        )
        .join('')}</div>
      <p>Pair 60% Rime with 40% Flare for 8% extra range. A 60/40 Polar and Pulse blend gains 5% range and sheds 8 points of heat.</p>
      <button class="primary wide" data-action="back">Got it</button>`;
  }
  const manualPages = [
    [
      [
        'miner',
        'Start with iron',
        'Choose a cargo kit on Haven’s launch deck and launch the pod. Select a Miner and place it on orange iron. Put a Foundry beside it to make alloy for machines and rockets.',
      ],
      [
        'refinery',
        'Refine your fuel',
        'Use a second Miner on blue ice and place a Refinery beside it. Ice yields Rime and Flare. Later worlds have different minerals.',
      ],
      [
        'solar',
        'Keep the factory running',
        'A Solar array starts at 9 MW. A power shortage slows production. Connect matching machines edge to edge for a 50% speed bonus.',
      ],
      [
        'pod',
        'Manage your outpost',
        'Select machines to upgrade, pause or recycle them for a full refund. All worlds share inventory, even while you fly.',
      ],
      [
        'pod',
        'Research new technology',
        `Open the tech tree with K or tap the atom. Each new planet earns ${H.rewards.landing} research points (RP). Produce ${H.rewards.batch} alloy or fuel for 1 RP. Upgrades apply to every outpost.`,
      ],
    ],
    [
      [
        'rocket',
        'Design a rocket',
        'Each tank adds mass and range. Booster pairs give more lift. A suggested design is available for each route, or you can build your own.',
      ],
      [
        'refinery',
        'Blend inside the tanks',
        'Move the valves to set the mix. Lock a share when blending three or more fuels. Test burns are free. You need enough range, thrust / weight of at least 1.10 and heat at or below 100%.',
      ],
      [
        'rocket',
        'Get an arrival bonus',
        'During the orbital burn, hold Boost to raise chamber heat. Release to cool. Keep the needle in the green band to earn bonus alloy. Guidance handles the route.',
      ],
      [
        'pod',
        'Return to Haven',
        'Each new landing adds 16 alloy and a unique fuel source. Reach Solara and fuel a rocket for Haven Station. You can keep playing after you return.',
      ],
    ],
  ];
  function manual(page = 0) {
    const keys = [
      ['Move the astronaut', 'WASD or tap ground'],
      ['Orbit camera', 'Drag'],
      ['Pan camera', 'Shift + drag or two fingers'],
      ['Zoom / recenter', 'Scroll, pinch / C'],
      ['Build machines', '1 – 4'],
      ['Rocket lab / map', 'R / G'],
      ['Inventory / manual', 'I / H'],
      ['Tech tree', 'K'],
      ['Factory speed', 'T'],
      ['Boost in orbit', 'Hold Space'],
      ['Sound / menu', 'M / Esc'],
    ];
    return `<header>${I('book')}<h2>Flight manual</h2>${close('back')}</header>
      <div class="tabs">${['Factory', 'Rockets', 'Controls'].map((v, i) => `<button data-action="manual-page" data-value="${i}" class="${i === page ? 'chosen' : ''}">${v}</button>`).join('')}</div>
      ${
        page === 2
          ? `<div class="controls">${keys.map(([k, v]) => `<div class="row"><span>${k}</span><b>${v}</b></div>`).join('')}</div>`
          : `<div class="chapters">${manualPages[page].map(([img, label, body]) => `<div class="chapter">${art(img)}<div><strong>${label}</strong><p>${body}</p></div></div>`).join('')}</div>`
      }
      <button data-action="back" class="primary wide">Got it</button>`;
  }
  function settings(playing, prefs, save) {
    const toggle = (
      key,
      label,
      yes = 'On',
      no = 'Off'
    ) => `<button class="toggle row" data-action="toggle" data-name="${key}" aria-pressed="${prefs[key]}">
      ${label}<span>${prefs[key] ? yes : no}<i></i></span></button>`;
    return `<header>${I('gear')}<h2>${playing ? 'Paused' : 'Settings'}</h2>${close('back')}</header>
      ${toggle('sound', 'Sound effects')}${toggle('still', 'Reduced motion')}${toggle('quality', 'Graphics', 'High', 'Economy')}
      <button class="secondary wide" data-action="help">${I('book')} Flight manual</button>
      ${playing ? '<button class="secondary wide" data-action="menu">Save & return to station</button>' : ''}
      ${save ? '<button class="link danger" data-action="reset">Start a new expedition</button>' : ''}
      <button class="primary wide" data-action="back">${playing ? 'Resume' : 'Done'}</button>`;
  }
  function finish(s, flight) {
    return `<div class="victory"><span class="mission-star">${I('station')}</span>
      <span class="eyebrow">Expedition complete</span><h2>Welcome home!</h2>
      <p>Your factories on five worlds fueled the journey back to Haven Station.</p>
      ${flight.discovery ? `<p class="good">${I('atom')} +${H.rewards.home} RP for your first return to Haven</p>` : ''}
      ${flight.recovery ? `<p>Recovered ${spend('alloy', flight.recovery)} alloy from your rocket.</p>` : ''}
      <div class="row results"><span>Hops <b>${s.hops}</b></span><span>Top range <b>${n(s.best)} m/s</b></span><span>Machines <b>${s.bases.reduce((a, b) => a + b.buildings.length, 0)}</b></span></div>
      <button class="primary wide" data-action="continue">Keep exploring ${I('right')}</button>
      <button class="secondary wide" data-action="menu">Return to title</button></div>`;
  }
  root.HUD = {
    bar,
    close,
    updateBar,
    toolbar,
    updateTools,
    task,
    placement,
    labels,
    entity,
    updateEntity,
    design,
    updateDesign,
    inventory,
    atlas,
    fuelGuide,
    manual,
    settings,
    finish,
    planet,
    spend,
    item,
    n,
    pad,
  };
})(window);
