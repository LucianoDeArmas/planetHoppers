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
    else if (k === 'ingot')
      path =
        '<path fill="#b6743d" d="M1 10l15-6 7 3v6L8 20l-7-4z"/><path fill="#ffda85" d="M1 10l15-6 7 3-15 7z"/><path fill="#e89f4a" d="M8 14l15-7v6L8 20z"/>';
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
    if ($('grid-output')) {
      const grid = H.power(s);
      $('grid-output').textContent = grid.demand + ' / ' + grid.supply + ' MW';
      const status = $('grid-status');
      status.textContent = gridMessage(grid);
      status.className = grid.ratio < 1 || grid.isolated.size ? 'warn' : 'good';
      for (const el of document.querySelectorAll('[data-source]'))
        el.textContent = grid.sources[el.dataset.source] + ' MW';
    }
    const process = H.inProcess(H.current(s));
    document.querySelectorAll('[data-process]').forEach((el) => {
      el.textContent = process[el.dataset.process];
    });
    document.querySelectorAll('[data-stock]').forEach((el) => {
      const key = el.dataset.stock;
      const raw = (key === 'ore' || key === H.worlds[s.world].ore) && el.closest('#topbar');
      const v = String(raw ? s.stock[key] + process[key] : amount(key, s));
      if (el.textContent !== v) el.textContent = v;
      if (el.dataset.stock === 'power')
        el.closest('.resource').classList.toggle(
          'warning',
          H.power(s).ratio < 1 || H.power(s).isolated.size > 0
        );
    });
  }
  function gridMessage(p) {
    if (p.isolated.size) return p.isolated.size + ' out of range. Extend power with a pole or generator.';
    if (p.ratio < 1)
      return p.demand - p.supply + ' MW short. Production runs at ' + Math.round(p.ratio * 100) + '% speed.';
    return 'The grid is running at full speed.';
  }
  function powerSummary(s) {
    const p = H.power(s),
      spare = p.supply - p.demand;
    return `<div class="power-budget">
      <strong class="${spare >= 0 ? 'good' : 'warn'}">${I('flash')} ${Math.abs(spare)} MW ${spare >= 0 ? 'spare' : 'short'}</strong>
      <span>Demand ${p.demand} MW · Supply ${p.supply} MW</span>
      <div class="track"><i style="width:${100 * Math.min(1, p.demand / p.supply)}%"></i></div>
    </div>`;
  }
  function catalog(s, powerOnly = false) {
    const belt = { name: 'Conveyor', key: 'B', tip: 'Route cargo from an output to an input.', cost: 0 };
    const options = powerOnly
      ? [...Object.entries(H.machines).filter(([, m]) => m.power < 0), ['relay', H.machines.relay]]
      : Object.entries({ ...H.machines, belt });
    const tiles = options.map(([k, spec]) => {
      const disabled = s.stock.alloy < spec.cost;
      const desc =
        k === 'solar'
          ? -H.machinePower(s, { kind: k, level: 1 }) + ' MW of constant power. Works anywhere.'
          : spec.tip;
      return `<button class="blueprint" data-action="equip" data-kind="${k}" ${disabled ? 'disabled' : ''}>
        <div class="bp-art">${art(k)}<kbd>${spec.key}</kbd></div>
        <span><strong>${spec.name}</strong><small>${desc}</small></span>
        <span class="bp-price">${spec.cost ? spend('alloy', spec.cost) : 'Free'}</span>
      </button>`;
    });
    return `<header>${I('fork')}<h2>${powerOnly ? 'Power grid' : 'Build menu'}</h2><span class="bp-stock">${spend('alloy', s.stock.alloy)} alloy</span>${close('back')}</header>
        <div class="bp-grid">${tiles.join('')}${powerOnly ? powerSummary(s) : ''}</div>
        ${
          powerOnly
            ? '<footer>Active generators supply the grid. Machines need a power source or pole within five squares.</footer>'
            : `<footer><span>Aim at the ground. Click or press E to place. Right-click to put your tool away.</span>
        <button class="secondary" data-action="equip" data-kind="recycle">${I('recycle')} Dismantle <kbd>F</kbd></button></footer>`
        }`;
  }
  function fieldControls() {
    $('field-controls').innerHTML = `
      <div class="field-tips">
        <span class="move-tip"><kbd>WASD</kbd> Move</span>
        <button data-action="look" id="look"><kbd>Tab</kbd> Mouse look</button>
        <button data-action="assist"><kbd>C</kbd> <span>Mission assist</span></button>
        <span class="cancel-tip"><kbd>RMB</kbd> Cancel</span>
      </div>
      <div id="stick" aria-label="Move"><span></span></div>
      <button id="hop" class="square" data-action="jump" aria-label="Jump">${I('upgrade')}</button>`;
  }
  function equipment(type, route, turn) {
    const spec = H.machines[type],
      belt = type === 'belt',
      { source, raised, via } = route;
    const title = spec ? spec.name : belt ? 'Conveyor' : 'Dismantle';
    const glyph = spec || belt ? art(type) : I('recycle');
    let note = spec ? 'Aim at open ground' : belt ? 'Choose a machine output' : 'Hold to recover alloy';
    if (type === 'miner') note = 'Aim at a deposit';
    if (type === 'relay') note = 'Extend grid coverage';
    if (type === 'geo') note = 'Aim at the highlighted outer edge';
    if (type === 'wind') note = 'Leave space on all four sides';
    if (type === 'burner') note = 'Feed fuel by conveyor';
    if (H.junction({ kind: type })) note = 'Aim at the ground or a belt';
    if (source) note = 'From ' + H.title(source) + ' · Choose an input';
    $('placement').innerHTML = `<div class="equipped glass">
       <div class="equip-icon">${glyph}</div>
       <div class="equip-title"><strong>${title} ${spec ? spend('alloy', spec.cost) : ''}</strong><small>${note}</small></div>
       ${spec ? `<button class="adjust" data-action="rotate" title="Rotate with Q or the mouse wheel"><kbd>Q</kbd>${I('reset')} ${turn * 90}°</button>` : ''}
       ${source ? `<button class="adjust" data-action="raise" aria-pressed="${raised}" title="Change belt height and reset bends"><kbd>Q</kbd>${I('upgrade')} ${raised ? 'Raised' : 'Ground'}</button>` : ''}
       ${via?.length ? `<button class="adjust" data-action="undo-bend" title="Undo last bend">${I('reset')} ${via.length}</button>` : ''}
       ${close('cancel', 'Cancel tool (Esc)')}</div>`;
  }
  function aim(s, type, hit, preview) {
    const el = $('aim'),
      b = H.current(s),
      m = hit?.m;
    let result = preview?.error ? 'blocked' : 'ready',
      title = '',
      detail = '';
    const label = m && (m.kind === 'node' ? name(m.item) + ' deposit' : H.title(m));
    if (!type && m) {
      title = label;
      detail =
        m.kind === 'node'
          ? 'Equip drill rig'
          : m.kind === 'belt'
            ? H.capacity(m) + '/min'
            : b.buildings.includes(m)
              ? H.machineState(s, b, m)
              : m === H.pad
                ? 'Open Rocket Lab'
                : 'Inspect';
    } else if (preview?.placed) {
      title = label + ' built';
      detail = type === 'miner' ? 'Aim at another deposit' : 'Aim at another site';
    } else if (preview?.error) {
      title = preview.error;
      if (m && m.kind !== 'node' && type !== 'recycle') detail = label;
    } else if (preview) {
      switch (preview.action) {
        case 'output':
          title = 'Start at ' + label;
          break;
        case 'bend':
          title = 'Add bend';
          detail = 'Aim at an input to finish';
          break;
        case 'connect':
          title = 'Connect to ' + label;
          break;
        case 'recycle':
          title = 'Hold to dismantle ' + label;
          detail =
            (preview.alloy ? '+' + preview.alloy + ' alloy' : 'Recover cargo') +
            (preview.attached
              ? ' · Removes ' + preview.attached + ' connected belt' + (preview.attached === 1 ? '' : 's')
              : '');
          break;
        case 'build':
          title = 'Place ' + H.machines[type].name;
          if (m?.kind === 'node') detail = name(m.item);
          else if (m?.kind === 'belt') detail = 'Insert into conveyor';
          if (preview.produces) detail = '+' + preview.produces + ' MW';
          if (type === 'burner') detail = '+20 MW with fuel';
          if (preview.warning) detail = preview.warning;
          break;
      }
    }
    const status = preview?.placed
      ? 'placed'
      : type === 'recycle' && preview?.action
        ? 'recycle'
        : preview?.warning
          ? 'warning'
          : result;
    const key = [title, detail, type, status].join('|');
    el.hidden = !title;
    if (el.dataset.aim !== key) {
      el.dataset.aim = key;
      el.dataset.result = result;
      el.dataset.tool = type;
      $('reticle').dataset.status = title ? status : '';
      el.setAttribute('aria-disabled', String(result === 'blocked'));
      el.innerHTML = `${result === 'ready' ? '<kbd>E</kbd>' : ''}<span>${title}${detail ? `<small>${detail}</small>` : ''}</span>`;
    }
    return status;
  }
  function toolbar(s) {
    fieldControls();
    const machineButtons = Object.entries(H.machines).map(
      ([kind, m]) =>
        `<button data-action="tool" data-kind="${kind}" class="tool" title="${m.tip} (${m.key})">
        <kbd>${m.key}</kbd>${art(kind)}<b>${m.name}</b>${spend('alloy', m.cost)}
      </button>`
    );
    $('tools').innerHTML = `
      <div class="toolbelt glass extras">${machineButtons.slice(5, 9).join('')}<button class="tool more-tool power-tool" data-action="power" title="Power grid (P)"><kbd>P</kbd>${I('flash')}<b>Power</b></button></div>
      <div class="toolbelt glass primary-tools">
        <button data-action="catalog" class="tool fp-only catalog-tool" title="Build menu (Q when hands are empty)"><kbd>Q</kbd>${I('fork')}<b>Build</b></button>
        ${machineButtons.slice(0, 5).join('')}
        <button data-action="belt" class="tool belt-tool" title="Connect two machines with a conveyor (B)"><kbd>B</kbd>${art('belt')}<b>Belt</b><span class="free-belt">Free</span></button>
        <button data-action="dismantle" class="tool fp-only scrap-tool" title="Dismantle (F)"><kbd>F</kbd>${I('recycle')}<b>Dismantle</b></button>
        <button data-action="logistics" class="tool more-tool" aria-expanded="false" title="Splitters, mergers, depots and power poles">${I('fork')}<b>More</b></button>
        <i class="split"></i>
        <button data-action="rocket" class="tool rocket-tool" title="Open Rocket Lab (R)"><kbd>R</kbd>${art('rocket')}<b>Rocket</b></button>
        <button data-action="atlas" class="tool map-tool" title="Open star map (G)"><kbd>G</kbd><span class="map-icon">${planet(4, 'globe-lg')}</span><b>Star map</b></button>
      </div>`;
    $('camera-tools').innerHTML = `
      <button data-action="camera" class="square camera-switch" title="Switch between helmet and overhead view (V)" aria-label="Toggle first person">${I('helmet')}<kbd>V</kbd></button>
      <button data-action="help" class="square" title="Flight manual (H)" aria-label="Flight manual">${I('book')}</button>
      <button data-action="center" class="square" title="Center view (C)" aria-label="Center view">${I('focus')}</button>
      <div class="pair"><button data-action="zoom-in" aria-label="Zoom in">${I('plus')}</button><button data-action="zoom-out" aria-label="Zoom out">${I('minus')}</button></div>`;
  }
  function updateTools(s, kind, objective) {
    const more = (k) => Object.keys(H.machines).indexOf(k) >= 5;
    document.querySelectorAll('.tool').forEach((el) => {
      const k = el.dataset.kind || (el.dataset.action === 'dismantle' ? 'recycle' : el.dataset.action);
      el.classList.toggle('active', kind === k || (k === 'logistics' && more(kind)));
      el.classList.toggle(
        'suggest',
        !kind && (objective[2] === k || (k === 'logistics' && more(objective[2])))
      );
      el.classList.toggle('poor', H.machines[k]?.cost > s.stock.alloy);
    });
    document
      .querySelector('.camera-switch')
      .setAttribute('aria-pressed', String(document.body.dataset.camera === 'helmet'));
  }
  function task(s, objective) {
    const [title, detail, action] = objective;
    $('objective').innerHTML = `<button class="mission glass" data-action="guide">
      <span class="eyebrow">${I('flag')} ${s.won ? 'Mission complete' : 'Mission ' + pad(s.world + 1)}</span>
      <strong>${title}</strong><span class="mission-hint">${detail}</span>${I('right')}
    </button>`;
  }
  function placement(s, type, route, turn) {
    if (!type) {
      $('placement').innerHTML = '';
      return;
    }
    if (document.body.dataset.camera === 'helmet') return equipment(type, route, turn);
    const spec = H.machines[type];
    const { source, via, target, site } = route;
    const end = close('cancel', 'Cancel placement (Esc)');
    if (type === 'belt') {
      const undo = via.length
        ? `<button data-action="undo-bend" class="action-chip" title="Undo last bend (Backspace)">${I('reset')} ${via.length}</button>`
        : '';
      $('placement').innerHTML = `<div class="place-info glass belt-info">
        <span>${I('conveyor')} ${source ? H.title(source) + ' →' : 'Conveyor'}</span>
        <span>${source ? 'Tap an input or add a bend' : 'Choose an output on a machine'}</span>
        ${source ? `<button class="action-chip raise" aria-pressed="${route.raised}" data-action="raise" title="Switch height and reset bends (Q)">${I('upgrade')} ${route.raised ? 'Raised' : 'Ground'}</button>` : ''}
        ${undo}${target ? `<button class="action-chip quick" data-action="target">To ${H.title(target)}</button>` : ''} ${end}</div>`;
      return;
    }
    const note =
      type === 'miner'
        ? 'Choose an iron or ' + H.worlds[s.world].mineral + ' deposit'
        : type === 'relay'
          ? 'Place on a green square to extend power'
          : H.junction({ kind: type })
            ? 'Place on open ground or an existing belt'
            : 'Choose an open square';
    $('placement').innerHTML = `<div class="place-info glass">
      <span>${spec.name} ${spend('alloy', spec.cost)}</span>
      <span>${note}</span>
      <button class="action-chip" data-action="rotate" title="Turn the machine (Q)" aria-label="Turn the machine">${I('reset')} ${turn * 90}°</button>
      ${site ? '<button class="action-chip quick" data-action="place-hint">Build here</button>' : ''}
      ${end}</div>`;
  }
  function labels(s, type, guide, task, route, helmet) {
    const b = H.current(s),
      anchors = [],
      content = [];
    const label = (m, y, body, cls, action = 'select', status = false) => {
      anchors.push({ m, y, status });
      content.push(
        `<button data-action="${action}" data-x="${m.x}" data-z="${m.z}" class="map-label ${cls}">${body}</button>`
      );
    };
    const top = (m) =>
      m === H.pad
        ? b.frame
          ? 3.128 + 1.322 * b.frame.tanks
          : 1.768
        : (Factory.heights[m.kind] || 2) + 0.147;
    if (type === 'belt') {
      for (const m of [...b.buildings, H.pad, H.pod]) {
        const src = route.source;
        const chosen = m === src;
        const problem = src ? H.linkError(b, src, m) : H.sourceError(b, m);
        if (!chosen && problem) continue;
        const recommended = task[2] === 'belt' && (src ? route.target === m : task[4] === m);
        const cls =
          'port-label ' +
          (chosen ? 'selected-port' : src ? 'in-port' : 'out-port') +
          (recommended ? ' recommend' : '');
        const name = H.title(m);
        const title = chosen ? 'Change output' : (src ? 'Connect to ' : 'Start from ') + name;
        const text = chosen ? I('check') : src ? I('arrow') : '';
        label(m, helmet ? 1.732 : top(m), `${text}<span>${name}</span>${!src ? I('arrow') : ''}`, cls);
        anchors.at(-1).title = title;
      }
    }
    if (!type || type === 'miner') {
      for (const m of b.nodes) {
        if (H.getAt(b, m.x, m.z) !== m) continue;
        const recommended = guide === m.item && (type === 'miner' || task[2] === 'miner');
        label(
          m,
          m.item === 'ore' ? 1.285 : 1.887,
          item(m.item) + `<span>${name(m.item)}</span>`,
          'deposit-label' + (recommended ? ' recommend' : '')
        );
      }
    }
    if (!type) {
      label(
        H.pad,
        helmet ? 1.884 : top(H.pad),
        I('rocket') + `<span>${b.frame ? 'Rocket' : 'Launchpad'}</span>`,
        'pad-label',
        'rocket'
      );
      for (const m of b.buildings) {
        if (!H.cycleTime(m) && m.active && m.kind !== 'relay') continue;
        label(m, top(m), '<i class="progress"></i>', 'activity', 'select', true);
      }
    }
    $('labels').inert = helmet;
    $('labels').innerHTML = content.join('');
    const els = [...$('labels').children];
    for (const [j, a] of anchors.entries()) if (a.title) els[j].title = a.title;
    let measured = '';
    const order = anchors
      .map((a, i) => i)
      .sort(
        (i, j) =>
          Number(els[j].classList.contains('recommend')) - Number(els[i].classList.contains('recommend'))
      );
    let fixed = [];
    const overlaps = (a, b) =>
      a.right + 4 > b.left && b.right + 4 > a.left && a.bottom + 6 > b.top && b.bottom + 6 > a.top;
    return (surface, show) => {
      $('labels').hidden = !show;
      if (!show) return;
      const size = innerWidth + 'x' + innerHeight + ':' + document.fonts.status;
      if (size !== measured) {
        measured = size;
        for (const el of els) el.hidden = false;
        for (const [i, a] of anchors.entries()) {
          a.w = els[i].offsetWidth;
          a.h = els[i].offsetHeight;
        }
        fixed = [document.querySelector('.primary-tools'), $('placement'), $('objective'), $('camera-tools')]
          .map((el) => el.getBoundingClientRect())
          .filter((r) => r.width && r.height);
      }
      const occupied = fixed.slice(),
        power = H.power(s, b);
      if (helmet)
        occupied.push({
          left: innerWidth / 2 - 110,
          right: innerWidth / 2 + 110,
          top: innerHeight / 2 - 26,
          bottom: innerHeight / 2 + 96,
        });
      const portrait = innerWidth < 750 || innerWidth / innerHeight < 0.94,
        compact = innerHeight <= 590 && !portrait;
      for (const j of order) {
        const a = anchors[j],
          el = els[j],
          m = a.m,
          p = surface.project(m.x, a.y, m.z);
        const visible =
          p.v &&
          p.y > (compact ? 63 : portrait ? 120 : 90) &&
          p.y < innerHeight - (compact ? 76 : 87) &&
          p.x > 8 &&
          p.x < innerWidth - 8;
        el.hidden = !visible;
        if (!visible) continue;
        if (a.status) {
          const status = H.machineState(s, b, m, power);
          if (status === 'Connected') {
            el.hidden = true;
            continue;
          }
          const idle = status !== 'Producing';
          el.classList.toggle('idle', idle);
          el.classList.toggle('offline', status === 'No power' || status === 'Paused');
          const title = H.title(m) + ' · ' + status;
          if (el.title !== title) {
            el.title = title;
            el.setAttribute('aria-label', title);
          }
          el.firstElementChild.style.setProperty('--done', (m.progress * 100).toFixed(1) + '%');
        }
        const margin = a.w * 0.5 + 5;
        const x = Math.round(H.clamp(p.x, margin, innerWidth - margin));
        const box = (y) => ({ left: x - a.w / 2, right: x + a.w / 2, top: y - a.h, bottom: y });
        let slot = box(Math.round(p.y));
        const collision = occupied.find((r) => overlaps(slot, r));
        if (collision) {
          const options = [box(collision.top - 7), box(collision.bottom + a.h + 7)];
          const fits = (rect) =>
            rect.top > (compact ? 48 : portrait ? 107 : 75) &&
            rect.bottom < innerHeight - 12 &&
            Math.abs(rect.bottom - p.y) < (a.status ? 21 : 48) &&
            !occupied.some((r) => overlaps(rect, r));
          slot = options.filter(fits).sort((r, q) => Math.abs(r.bottom - p.y) - Math.abs(q.bottom - p.y))[0];
          if (!slot) {
            el.hidden = true;
            continue;
          }
        }
        occupied.push(slot);
        el.style.transform = `translate(${x}px,${Math.round(slot.bottom)}px) translate(-50%,-100%)`;
      }
    };
  }
  function bag(list) {
    return Object.entries(list)
      .map(([k, v]) => `<span class="bag">${spend(k, v)} ${name(k)}</span>`)
      .join('');
  }
  function upgradeButton(m) {
    if (!H.canUpgrade(m)) return m.level === 3 ? '<p class="good">Fully upgraded</p>' : '';
    return `<button class="primary wide" data-action="upgrade">${I('upgrade')} Double ${m.kind === 'belt' ? 'belt speed' : H.generator(m) ? 'power' : 'speed'} ${spend('alloy', H.upgradeCost(m))}</button>`;
  }
  function lanes(b, m) {
    const input = H.incoming(b, m),
      output = H.outgoing(b, m);
    const row = (l, inside) => {
      const name = H.title(inside ? H.startOf(b, l) : H.endOf(b, l));
      return `<button class="lane" data-action="lane" data-value="${b.belts.indexOf(l)}">
        ${I('conveyor')} <span>${inside ? 'From' : 'To'} ${name}</span><small>${H.capacity(l)}/min</small>${I('right')}</button>`;
    };
    if (!input.length && !output.length) return '';
    return `<div class="lanes">${input.map((l) => row(l, true)).join('')}${output.map((l) => row(l, false)).join('')}</div>`;
  }
  function lanePanel(b, l) {
    const end = (m) =>
      `<button class="endpoint" data-action="endpoint" data-x="${m.x}" data-z="${m.z}">${art(m.kind === 'pad' ? 'rocket' : m.kind)}${H.title(m)}</button>`;
    return `<header>${art('belt')}<h2>${l.raised ? 'Raised belt' : 'Conveyor'} <small>Mk ${l.level}</small></h2>${close()}</header>
      <div class="endpoints">${end(H.startOf(b, l))} ${I('arrow')} ${end(H.endOf(b, l))}</div>
      <div class="row details"><span>Capacity</span><b>${H.capacity(l)} items/min</b></div>
      <div class="row"><span>In transit</span><strong id="lane-cargo"></strong></div>
      <div class="row"><span>Delivered</span><strong id="lane-total"></strong></div>
      <p id="lane-state"></p>
      ${upgradeButton(l)}
      <button class="secondary wide" data-action="recycle">${I('recycle')} Dismantle belt ${H.refund(l) ? ' +' + spend('alloy', H.refund(l)) : ''}</button>
      <p>Dismantling returns cargo and upgrade materials to shared storage.</p>`;
  }
  function entity(s, m) {
    const b = H.current(s),
      w = H.worlds[s.world];
    if (m.kind === 'node') {
      const iron = m.item === 'ore';
      return `<header>${item(m.item)}<h2>${name(m.item)} deposit</h2>${close()}</header>
        <p>Place a drill here for an endless supply of ${name(m.item).toLowerCase()}. ${iron ? 'Belt iron into a smelter, then send ingots to a press for alloy.' : 'Send it to a fuel plant by conveyor. ' + w.note}</p>
        <div class="row details"><span>Drill power</span><b>${spend('power', 2)} MW</b></div>
        <button class="primary wide" data-action="mine-here">Build drill rig ${spend('alloy', H.machines.miner.cost)}</button>`;
    }
    if (m.kind === 'belt') return lanePanel(b, m);
    if (m.kind === 'pod')
      return `<header>${art('pod')}<h2>Command pod</h2>${close()}</header>
      <p>${w.name} outpost · ${w.gravity.toFixed(2)} g</p>
      <div class="row details"><span>Base generator</span><strong>${spend('power', b.cell ? 12 : 8)} MW</strong></div>
      <p>Belts ending here, at the launchpad or at a depot deliver directly to shared storage. All your factories run while you explore.</p>
      ${lanes(b, m)}
      <button class="secondary wide" data-action="inventory">Open inventory ${I('right')}</button>`;
    const spec = H.machines[m.kind],
      p = H.power(s),
      watts = H.machinePower(s, m);
    const flow = H.flow(s, b, m),
      rate = H.rate(m, p),
      cycle = H.cycleTime(m);
    const time = rate ? cycle / rate : 0;
    const min = (count) => (time && m.active ? Math.round((60 * count) / time) : 0);
    const recipes = H.recipeOptions(b, m),
      input = H.ingredient(b, m);
    const start = !H.sourceError(b, m);
    const wired = m.kind === 'depot' && (H.incoming(b, m).length || H.outgoing(b, m).length);
    const tip = {
      solar: 'Adds power and extends the grid to machines within five squares.',
      wind: 'Generates 2 MW plus 1 MW per clear side. Nearby buildings and deposits block wind. Belts stay low enough to pass under the blades.',
      geo: 'Draws steady heat from the outer edge of the grid. Provides power without consuming minerals.',
      burner:
        'Supply fuel by conveyor. One canister runs for 10 seconds. Use a splitter to keep fuel flowing to storage too. Pause the generator to save fuel.',
      relay: 'Extends power up to five squares from a live pole, generator, pod or pad.',
      splitter: 'Shares items between open outputs and skips backed-up lanes.',
      merger: 'Combines up to three input belts into one. Upgrade the outgoing belt to handle more cargo.',
      depot: H.exporting(m)
        ? 'Send stored ' + name(m.recipe).toLowerCase() + ' to a processor.'
        : 'Store deliveries from up to four belts, or select a material to send out of storage.',
    }[m.kind];
    return `<header>${art(m.kind)}<h2>${spec.name} ${spec.power ? `<small>Mk ${m.level}</small>` : ''}</h2>${close()}</header>
      <div class="statusline"><i class="online"></i><b id="machine-status"></b><small id="machine-power">${watts ? (watts < 0 ? '+' : '−') + Math.abs(watts) + ' MW' : 'Passive'}</small></div>
      ${m.kind === 'depot' ? '<h3>Storage mode</h3>' : ''}
      ${
        recipes
          ? `<div class="tabs modes">${Object.entries(recipes)
              .map(
                ([key, label]) =>
                  `<button data-action="recipe" ${wired ? 'disabled' : ''} data-value="${key}" aria-pressed="${key === m.recipe}" class="${key === m.recipe ? 'chosen' : ''}">${label}</button>`
              )
              .join('')}</div>`
          : ''
      }
      ${
        cycle
          ? `<div class="track"><i id="machine-progress"></i></div>
      <div class="recipe">${bag(flow.input)} ${m.source ? '' : I('arrow')} ${bag(flow.output)}</div>`
          : `<p>${tip}</p>`
      }
      ${m.kind === 'burner' ? '<div class="row details"><span>Fuel reserve</span><b id="burner-stock"></b></div><div class="track"><i id="machine-progress"></i></div>' : ''}
      ${m.kind === 'refinery' ? `<p class="fuel-recipe">${m.recipe === 'standard' && !b.id ? 'Blend produces 6 Rime and 4 Flare per batch.' : H.items[Object.keys(flow.output)[0]].trait}</p>` : ''}
      ${H.exporting(m) ? `<div class="row details"><span>Shared stock · ${name(m.recipe)}</span><b data-stock="${m.recipe}"></b></div>` : ''}
      ${wired ? '<p>Disconnect the belts to change storage mode.</p>' : ''}
      ${
        cycle || H.junction(m)
          ? `<div class="buffers">
      ${input ? `<div><small>Input · ${name(input)}</small><b id="input-stock"></b><em>${min(H.feedCount(flow))}/min</em></div>` : ''}
      <div><small>${cycle ? 'Output' : 'Queue'}</small><b id="output-stock"></b>${cycle ? `<em>${min(H.outputCount(flow))}/min</em>` : ''}</div>
      ${cycle ? `<div><small>Cycle</small><b>${time ? time.toFixed(1) + ' s' : '—'}</b><em id="cycle-count">${n(m.cycles)} done</em></div>` : ''}
      </div>`
          : ''
      }
      ${p.isolated.has(m) ? '<p class="warn">Extend the grid with a power pole or generator.</p>' : p.ratio < 1 && watts > 0 ? `<p class="warn">Power limited · ${Math.round(p.ratio * 100)}% speed. Open Power to add a generator.</p>` : ''}
      ${lanes(b, m)}
      ${start ? `<button class="secondary wide connect" data-action="belt-from">${I('conveyor')} Connect output belt</button>` : ''}
      ${upgradeButton(m)}
      <div class="row halves"><button class="secondary" data-action="switch">${I(m.active ? 'pause' : 'play')} ${m.active ? 'Pause' : 'Enable'}</button>
      <button class="secondary" data-action="recycle" title="Dismantle this machine and its connected belts">${I('recycle')} Dismantle +${spend('alloy', H.refund(m))}</button></div>`;
  }
  function updateEntity(s, m) {
    if (m.kind === 'belt') {
      const c = m.cargo;
      $('lane-cargo').textContent = c.length + ' items';
      $('lane-total').textContent = n(m.moved);
      const stopped = c[0]?.p >= m.path.length - 1 - 1e-7;
      const status = $('lane-state');
      status.className = stopped ? 'warn' : 'good';
      status.textContent = stopped
        ? 'Backed up · Check the receiving machine.'
        : c.length
          ? 'Moving ' + name(c[0].item).toLowerCase() + ' to ' + H.title(H.endOf(H.current(s), m)) + '.'
          : 'Waiting for cargo.';
      return;
    }
    if (!$('machine-status')) return;
    const state = H.machineState(s, H.current(s), m);
    $('machine-status').textContent = state;
    $('machine-status').parentNode.classList.toggle(
      'needs-service',
      !['Producing', 'Generating', 'Routing', 'Connected', 'Receiving', 'Supplying'].includes(state)
    );
    if (H.generator(m)) $('machine-power').textContent = '+' + (m.active ? -H.machinePower(s, m) : 0) + ' MW';
    if ($('burner-stock'))
      $('burner-stock').textContent =
        m.output.length + ' / ' + H.maxOutput(m) + ' · ' + Math.ceil(m.progress * 10) + ' s left';
    if ($('machine-progress')) $('machine-progress').style.width = m.progress * 100 + '%';
    if ($('input-stock')) $('input-stock').textContent = m.input + ' / ' + H.maxInput(m);
    if ($('output-stock')) $('output-stock').textContent = m.output.length + ' / ' + H.maxOutput(m);
    if ($('cycle-count')) $('cycle-count').textContent = n(m.cycles) + ' done';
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
      .filter((f) => f.world <= s.reached)
      .map(
        ({ index: i, ...f }) => `
      <div class="valve" style="--fluid:${f.color}">
        <div class="row"><button class="fuel-name" data-action="fuel-info" data-value="${i}" title="${f.trait}">${item(f.id)}${f.name} ${I('info')}</button>
        <span class="fuel-have" id="need-${i}"></span><b id="valve-${i}">${bp.mix[i]}%</b>${H.availableFuels(s).length > 2 ? `<button class="valve-lock" data-action="lock" data-value="${i}" title="Hold ${f.name} at its current percentage" aria-label="Hold ${f.name} at its current percentage" aria-pressed="${!!locks[i]}">${I(locks[i] ? 'lock' : 'unlock')}</button>` : ''}</div>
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
      <button data-action="engine" class="engine-entry"><span>${I('gear')} 2D engine lab</span><small>${H.engine.parts.nozzle[H.engine.hardware(bp).nozzle].name} ${I('right')}</small></button>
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
        <div class="row flight-buttons ${built && tab === 'blend' ? 'flight-ready' : ''}">
          <button class="secondary" data-action="test" title="Simulate a burn without consuming fuel">Test burn</button>
          <button class="${built && tab === 'blend' ? 'secondary' : 'primary'}" id="flight-go" data-action="proceed"></button>
          ${built && tab === 'blend' ? `<button class="primary" id="pilot-launch" data-action="pilot-launch">${I('rocket')} Fly rocket</button>` : ''}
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
        hint = 'Need ' + (cost - s.stock.alloy) + ' more alloy. Connect a press to storage.';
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
      label = 'Guided';
      $('pilot-launch').disabled = !ready;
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
    const p = H.power(s),
      b = H.current(s);
    const row = (id, moving = false) =>
      `<div class="stock-line">${item(id)} ${name(id)}<strong ${moving ? 'data-process' : 'data-stock'}="${id}">${s.stock[id]}</strong></div>`;
    const ids = ['ore', 'ingot', 'alloy', H.worlds[s.world].ore, ...H.localFuels(s.world).map((f) => f.id)];
    return `<header>${I('station')}<h2>Shared inventory</h2>${close()}</header>
      <p>Belts deliver to the launchpad, command pod or a depot. Shared storage holds ${H.maxStock} of each item. Surplus is discarded.</p>
      <h3>Stored materials</h3>
      <div class="stock-grid">${row('ore')}${row('ingot')}${row('alloy')}${s.bases.map((base) => row(H.worlds[base.id].ore)).join('')}</div>
      <h3>Stored propellant · liters</h3>
      <div class="stock-grid">${H.fuels
        .filter((f) => f.world <= s.reached)
        .map((f) => row(f.id))
        .join('')}</div>
      <h3>In production · ${H.worlds[s.world].name}</h3>
      <div class="stock-grid">${ids.map((id) => row(id, true)).join('')}</div>
      <p>These items are still in machines or on the ${b.belts.length} local conveyors. Iron and mineral totals at the top include them.</p>
      <div class="row details"><span>Local grid</span><b id="grid-output">${p.demand} / ${p.supply} MW</b></div>
      <div class="stock-grid">${Object.entries(p.sources)
        .map(
          ([k, mw]) =>
            `<div class="stock-line"><span>${k === 'pod' ? 'Pod' : H.machines[k].name}</span><strong data-source="${k}">${mw} MW</strong></div>`
        )
        .join('')}</div>
      <button class="secondary wide" data-action="power">${I('flash')} Build power sources</button>
      <p id="grid-status" class="${p.ratio < 1 || p.isolated.size ? 'warn' : 'good'}">${gridMessage(p)}</p>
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
  function fuelStats(f) {
    return `${n(f.speed)} m/s · ×${f.force} thrust · ${f.heat}% heat`;
  }
  function fuelGuide(s, focus) {
    return `<header>${I('fuel')}<h2>Fuel guide</h2>${close('back')}</header>
      <p>Pick a recipe at a fuel plant. Each entry shows exhaust speed, thrust and heat for pure fuel. Open the 2D engine lab to route any share through the cooling loop. You lose a little thrust in exchange for less heat.</p>
      <div class="fuel-list">${H.fuels
        .map(
          (f, i) => `<div class="fuel-entry ${focus === i ? 'focus' : ''}">
        ${item(f.id)}<div><b>${f.name}</b><small>${H.worlds[f.world].name} · ${fuelStats(f)}</small>
        <p>${f.trait}</p></div>${f.world > s.reached ? I('lock') : ''}</div>`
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
        'Walk with WASD or the touch stick. Drag to look, or press Tab for mouse look. Aim at orange iron and press E to equip the drill. Press E again to build. Use C or Mission assist to face the next site.',
      ],
      [
        'foundry',
        'Build on foot',
        'Open Build or press Q with empty hands. Aim at the ground and click, tap the crosshair prompt or press E. Cyan means ready. Amber warns about power. Red means blocked. Right-click or tap × to put the tool away.',
      ],
      [
        'belt',
        'Connect the line',
        'Press B. Aim and confirm the output, then the input. Confirm open ground to add bends. Switch Ground to Raised to cross another belt. Connect drill → smelter → press → launchpad. The press supplies alloy for machines and rockets.',
      ],
      [
        'refinery',
        'Fill your tanks',
        'On Verdant, connect a second drill on blue ice to a fuel plant. Belt the fuel to the pod, launchpad or a depot. Select the plant to choose a mix or make a single fuel.',
      ],
      [
        'splitter',
        'Branch and combine',
        'Open Build for splitters and mergers. A splitter shares one input between three outputs. A merger combines up to three inputs. Place either on a ground belt to split it in place. Inspect a machine to see its belts, buffers and rates. Upgrade faster lines to clear jams.',
      ],
      [
        'depot',
        'Use stored materials',
        'Send finished products to the launchpad, pod or a depot. A second depot can feed stored iron, ingots or local minerals to machines. Choose its material before connecting a belt.',
      ],
      [
        'solar',
        'Power the line',
        'Open Power with P or through Inventory. Compare demand and supply. Use solar anywhere, wind with clear sides or geothermal on the outer edge. The pod, pad and generators reach five squares. Add poles to extend coverage.',
      ],
      [
        'burner',
        'Burn spare fuel',
        'Belt a fuel plant to a fuel generator for 20 MW per canister for 10 seconds. Use a splitter to send some to storage for rockets. Pause the generator to conserve fuel. Inventory shows each source.',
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
        'Each tank adds mass and range. Booster pairs give more lift. Suggested design restores a working frame, engine and blend for this route.',
      ],
      [
        'rocket',
        'Build the engine in 2D',
        'Press X or tap 2D engine lab in Rocket Lab. Choose an injector, chamber and nozzle. Drag a tank to Main for thrust or Loop for cooling. Tap its route to switch. Apply saves your draft. Assembly uses alloy.',
      ],
      [
        'refinery',
        'Blend inside the tanks',
        'Choose a recipe at a fuel plant. Each world has an extra fuel with a special effect. Tap a fuel name to learn about it. Set the mix with sliders and lock shares to hold them. Test burns are free. You need enough range, thrust / weight of at least 1.10 and heat at or below 100%.',
      ],
      [
        'rocket',
        'Pilot your rocket',
        'Choose Fly rocket. For a first trip to Cinder, hold Space to about 35 m. Tilt forward with W in Chase view. Release both at about 40 m/s closing speed. The dashed line shows where you will coast.',
      ],
      [
        'pod',
        'Brake and land',
        'Tilt back with S and burn to slow down. Release steering to level out. Tap thrust to land below 6 m/s down. Aim for the teal pad for extra alloy. Hold B to brake or F for assist. Press Esc for flight controls.',
      ],
      [
        'rocket',
        'Practice or use guidance',
        'Try Flight school at the title screen or press L at a factory. Choose Guided to fly an automatic route. During a guided rocket burn, hold Boost to heat the chamber and release to cool. Time in the green band earns bonus alloy.',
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
      ['Walk / sprint', 'WASD / Shift'],
      ['Look around', 'Drag or swipe'],
      ['Mouse look on / off', 'Tab'],
      ['Jump on a planet', 'Space'],
      ['Build menu', 'Q with empty hands'],
      ['Equip a blueprint', '1 – 9'],
      ['Power grid', 'P'],
      ['Wind / geothermal / fuel generator', '0 / J / N'],
      ['Build or inspect', 'E or click'],
      ['Aim at next mission site', 'C'],
      ['Rotate', 'Q or scroll'],
      ['Copy equipment', 'Middle-click'],
      ['Belt / switch height', 'B / Q'],
      ['Undo bend / put away', 'Right-click'],
      ['Dismantle', 'F, then hold E'],
      ['First person / overhead', 'V'],
      ['Orbit / pan overhead', 'Drag / Shift-drag'],
      ['Zoom / center overhead', 'Scroll / C'],
      ['Rocket lab / map', 'R / G'],
      ['2D engine lab', 'X'],
      ['Inventory / manual', 'I / H'],
      ['Tech tree', 'K'],
      ['Factory speed', 'T'],
      ['Flight school', 'L'],
      ['Pilot thrust / steering', 'Space / WASD'],
      ['Brake / flight assist', 'Hold B / F'],
      ['Flight map / camera', 'M / V'],
      ['Guided boost', 'Hold Space'],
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
      ${playing ? `<button class="secondary wide" data-action="school">${I('helmet')} Flight school</button>` : ''}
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
    catalog,
    aim,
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
    fuelStats,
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
