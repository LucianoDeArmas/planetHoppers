/* The tech tree reads the same expedition and prices as the factory simulation. */
(function (root) {
  'use strict';
  const H = Hop,
    I = icon,
    $ = (id) => document.getElementById(id);
  const branches = ['Industry', 'Energy', 'Flight'];
  const rows = [
    ['drills', 'solar', 'hulls'],
    ['furnaces', 'catalysts', 'pumps'],
    ['salvage', 'cooling', 'engines'],
    ['shuttle'],
  ];
  const ids = rows.flat();

  // Shared vector drawings for the small nodes and the enlarged blueprint.
  const symbols = {
    drills:
      '<path class="tint" d="M13 5h22v10H13zM18 16h12v5H18z"/><path d="M10 15h28M13 5h22v10H13zm5 10v6h12v-6M11 16 6 39h6l3-16m22-7 5 23h-6l-3-16M3 42h12m18 0h12M20 24v12l4 6 4-6V23m-10 5 12-4m-12 10 12-4m-10 9 8-3"/><path class="lit" d="M18 10h5m5 0h2"/>',
    solar:
      '<path class="tint" d="M9 15h30l6 21H3Z"/><path d="M9 15h30l6 21H3ZM7 22h34M5 29h38M19 15l-2 21m12-21 2 21M21 36v6m6-6v6m-11 0h16"/><path class="lit" d="M20 11a6 6 0 0 1 11 0m-6-8V1M16 6l-2-2m21 2 2-2M9 26h3m22-7h2"/>',
    hulls:
      '<path class="tint" d="M4 31 43 5 32 34l-16 1-4 7Z"/><path d="M4 31 43 5 32 34l-16 1-4 7Zm0 0 12 4L43 5m-22 30 15 7-4-8"/><path class="lit" d="m24 31 11-14M4 41l3-3m14 1-5 6"/>',
    furnaces:
      '<path class="tint" d="M8 16h32v26H8zM12 5h8v11h-8zM29 8h7v8h-7z"/><path d="M8 16h32v26H8zm4 0V5h8v11m9 0V8h7v8M5 42h38M6 20h36M12 24v4m24-4v4"/><path class="lit" d="M25 25c-1 5 4 4 4 9a5 5 0 0 1-10 0l1-4 2 2z"/>',
    catalysts:
      '<path class="tint" d="M13 27q7-5 13 0t10-1l7 12q1 5-5 5H10q-6 0-5-5Z"/><path d="M16 5h16M19 5v12L6 37q-3 6 5 6h26q8 0 5-6L29 17V5M13 27q6-4 11 0t11 0M23 11h5m-5 5h5"/><path class="lit" d="M38 7v8m-4-4h8M7 14v4m-2-2h4"/><circle class="lit" cx="18" cy="34" r="2"/><circle class="lit" cx="28" cy="37" r="1"/>',
    pumps:
      '<circle class="tint" cx="24" cy="24" r="20"/><circle cx="24" cy="24" r="20"/><path d="M24 19q-4-7 4-11m.5 13q5-7 12-1M29 26q9 2 8 10m-12-7q3 8-5 11m-1-13Q13 34 7 27m12-5q-9-2-8-9"/><circle class="lit" cx="24" cy="24" r="5"/>',
    salvage:
      '<path class="tint" d="M4 20a20 17 0 0 1 40 0q-5-5-10 0-10-5-20 0-5-5-10 0ZM16 32h16v11H16z"/><path d="M4 20a20 17 0 0 1 40 0q-5-5-10 0-10-5-20 0-5-5-10 0Zm10 0Q15 7 24 3q9 4 10 17M4 20l13 12m-3-12 7 12m10 0 13-12m-17 12 7-12M16 32h16v11H16z"/><path class="lit" d="M22 32v6h4v-6"/>',
    cooling:
      '<path class="tint" d="m24 12 10 6v12l-10 6-10-6V18Z"/><path d="M24 3v42M6 14l36 20M6 34l36-20M19 7l5 5 5-5M19 41l5-5 5 5M6 20l8-2-2-7M42 28l-8 2 2 7M6 28l8 2-2 7M42 20l-8-2 2-7"/><circle class="lit" cx="24" cy="24" r="4"/>',
    engines:
      '<path class="tint" d="M14 5h20v6H14zm3 11h14l8 14H9Z"/><path d="M14 5h20v6H14zm3 11h14l8 14H9Zm-1-6h22M18 11v5m12-5v5m-9 2-2 5m8-5 2 5"/><path class="lit" d="M14 35v3m5-3v7m5-7v10m5-10v7m5-7v3"/>',
    shuttle:
      '<circle class="tint" cx="24" cy="24" r="16"/><path d="M8 27A16 16 0 0 1 34 11M40 21a16 16 0 0 1-26 16M12 17C-11 30 1 47 34 29M36 18l-6 6 10 1 4-12-12-1Z"/><path class="lit" d="M15 26q9 0 15-7m-7 0h7v7"/>',
  };
  const art = (id) =>
    `<svg viewBox="0 0 48 48" class="tech-art" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${symbols[id]}</svg>`;
  function button(s) {
    return `<button id="tree-button" class="glass" data-action="tree" aria-keyshortcuts="K" aria-haspopup="dialog">
      ${I('atom')}<span><small>Tech tree</small><b><span id="rp">${H.researchPoints(s)}</span> RP</b></span>
      <i id="rp-gain" aria-hidden="true"></i></button>`;
  }
  function updateButton(s) {
    const points = H.researchPoints(s);
    const button = $('tree-button'),
      count = $('rp');
    if (button.dataset.balance === String(points)) return;
    const gain = points - Number(count.textContent);
    button.dataset.balance = points;
    count.textContent = points;
    const available = ids.filter((id) => H.techState(s, id, points) === 'ready').length;
    button.classList.toggle('available', available > 0);
    button.title =
      `Tech tree (K) · ${points} research points` + (available ? ` · ${available} available` : '');
    button.setAttribute('aria-label', button.title);
    if (gain > 0 && s.research.length < ids.length && $('overlay').hidden) {
      const gainLabel = $('rp-gain');
      gainLabel.textContent = '+' + gain + ' RP';
      gainLabel.getAnimations().forEach((anim) => anim.cancel());
      if (!document.body.classList.contains('still'))
        gainLabel.animate(
          [
            { opacity: 0, transform: 'translateY(-7px)' },
            { opacity: 1, offset: 0.14 },
            { opacity: 1, offset: 0.6 },
            { opacity: 0, transform: 'translateY(9px)' },
          ],
          { duration: 1400 }
        );
    }
  }
  function node(id, col) {
    const tech = H.technologies[id];
    return `<button class="tech-node" data-action="technology" data-tech="${id}" data-row="${tech.world}" data-col="${col}" aria-controls="tech-detail">
      <span class="tech-symbol">${art(id)}</span>
      <span class="tech-label"><b>${tech.name}</b><span class="tech-price"></span></span>
      ${id === 'shuttle' ? '' : '<i class="tech-wire" aria-hidden="true"></i>'}
    </button>`;
  }
  function view(s) {
    const points = H.researchPoints(s);
    const first =
      ids.find((id) => H.techState(s, id, points) === 'ready') ||
      ids.find((id) => !H.researched(s, id)) ||
      'shuttle';
    return `<header class="tech-head">
        ${I('atom')}<h2 id="tech-title">Tech tree</h2>
        <span class="tech-completion"><b id="tech-count"></b> <span>researched</span></span>
        <div class="tech-balance"><small>Research points</small><strong id="tech-points"></strong></div>
        ${HUD.close('back', 'Close tech tree (K)')}
      </header>
      <div class="tech-body">
        <div class="tech-board" id="tech-board" data-selected="${first}" role="group" aria-label="Technology branches">
          ${branches.map((name, i) => `<h3 data-col="${i}">${name}</h3>`).join('')}
          ${rows.map((row) => row.map(node).join('')).join('')}
        </div>
        <section id="tech-detail" aria-live="polite" aria-atomic="true">
          <div id="tech-preview" aria-hidden="true"></div>
          <div id="tech-info"></div>
          <button class="primary" data-action="research" id="tech-buy"></button>
        </section>
      </div>
      <footer class="tech-income">
        <div class="income-production">
          <div title="Total alloy and fuel produced across all your outposts"><span>Alloy + fuel</span><b id="tech-progress"></b><strong>+1 RP</strong></div>
          <div class="income-track"><i id="tech-fill"></i></div>
        </div>
        <div class="income-reward">${I('planet')}<span>New planet</span><strong>+${H.rewards.landing} RP</strong></div>
        <div class="income-reward">${I('station')}<span>First return to Haven</span><strong>+${H.rewards.home} RP</strong></div>
      </footer>`;
  }
  function focusNode(id) {
    document.querySelector(`[data-tech="${id}"]`).focus({ preventScroll: true });
  }
  // Toggle only this technology in two read-only projections of the current design.
  function preview(s, id) {
    if (id === 'shuttle') return '';
    const base = H.current(s);
    const without = { ...s, research: s.research.filter((key) => key !== id) };
    const withTech = { ...s, research: [...without.research, id] };
    const stats = {
      drills: [
        'Units per cycle',
        (state) => H.flow(state, base, { kind: 'miner', source: 'ore' }).output.ore,
      ],
      solar: ['Mk 1 power', (state) => -H.machinePower(state, { kind: 'solar', level: 1 }) + ' MW'],
      hulls: ['Loaded mass', (state) => H.performanceOf(state).wet.toFixed(1) + ' t'],
      furnaces: ['Alloy per cycle', (state) => H.flow(state, base, { kind: 'foundry' }).output.alloy],
      catalysts: [
        'Minerals per batch',
        (state) => H.flow(state, base, { kind: 'refinery' }).input[H.worlds[base.id].ore],
      ],
      pumps: ['Thrust / weight', (state) => H.performanceOf(state).twr.toFixed(2)],
      salvage: ['Alloy returned', (state) => H.recovery(state)],
      cooling: ['Heat', (state) => H.performanceOf(state).heat + '%'],
      engines: ['Range', (state) => HUD.n(H.performanceOf(state).dv) + ' m/s'],
    };
    const [name, read] = stats[id];
    return `<div class="tech-change"><span>${name}</span><div><b>${read(without)}</b>${I('arrow')}<b>${read(withTech)}</b></div></div>`;
  }
  function update(s, id) {
    const board = $('tech-board');
    const progress = s.crafted % H.rewards.batch;
    const points = H.researchPoints(s);
    if (board.dataset.progress !== String(progress)) {
      board.dataset.progress = progress;
      $('tech-progress').textContent = `${progress} / ${H.rewards.batch}`;
      $('tech-fill').style.width = (100 * progress) / H.rewards.batch + '%';
    }
    id ||= board.dataset.selected;
    const stateKey = [points, s.research.length, id].join('/');
    if (board.dataset.stateKey === stateKey) return;
    board.dataset.stateKey = stateKey;
    board.dataset.selected = id;
    board.closest('.dialog').setAttribute('aria-labelledby', 'tech-title');
    $('tech-count').textContent = s.research.length + ' / ' + ids.length;
    $('tech-points').textContent = HUD.n(points) + ' RP';
    for (const el of board.querySelectorAll('[data-tech]')) {
      const key = el.dataset.tech;
      const state = H.techState(s, key, points);
      el.setAttribute('aria-pressed', String(key === id));
      if (state === el.dataset.state) continue;
      el.dataset.state = state;
      const tech = H.technologies[key];
      const status = { ready: 'Available', short: 'Needs points', owned: 'Researched', locked: 'Locked' }[
        state
      ];
      el.setAttribute(
        'aria-label',
        tech.name + ', ' + status + (state === 'owned' ? '' : ', ' + tech.cost + ' RP')
      );
      el.querySelector('.tech-price').innerHTML =
        state === 'owned'
          ? I('check') + ' Active'
          : (state === 'locked' ? I('lock') : I('atom')) + tech.cost + ' RP';
    }
    const tech = H.technologies[id];
    const state = H.techState(s, id, points);
    const col = rows[tech.world].indexOf(id);
    const detail = $('tech-detail');
    detail.dataset.col = col;
    detail.dataset.state = state;
    if (detail.dataset.techId !== id) {
      detail.dataset.techId = id;
      $('tech-preview').innerHTML = `<div class="tech-orbit">${art(id)}</div>`;
    }
    const needs = tech.requires
      .filter((parent) => !H.researched(s, parent))
      .map((parent) => H.technologies[parent].name);
    if (s.reached < tech.world) needs.unshift(H.worlds[tech.world].name);
    const constraint = needs.length ? 'Requires ' + needs.join(' · ') : '';
    const branch = id === 'shuttle' ? 'Transport' : branches[col];
    const html = `<span class="tech-tier">${branch} · Tier ${tech.world + 1}</span>
      <h2>${tech.name}</h2><p>${tech.effect}</p>
      ${constraint ? `<div class="tech-condition">${I('lock')}<span>${constraint}</span></div>` : preview(s, id)}`;
    if ($('tech-info')._text !== html) {
      $('tech-info').innerHTML = html;
      $('tech-info')._text = html;
    }
    const buy = $('tech-buy');
    buy.dataset.name = id;
    buy.disabled = state !== 'ready';
    const label =
      state === 'owned'
        ? I('check') + ' Researched'
        : state === 'locked'
          ? I('lock') + ' Locked'
          : state === 'short'
            ? 'Need ' + (tech.cost - points) + ' more RP'
            : 'Research · ' + tech.cost + ' RP';
    if (buy.innerHTML !== label) buy.innerHTML = label;
  }
  function navigate(s, event) {
    const key = event.key;
    if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(key)) return;
    event.preventDefault();
    const from = $('tech-board').dataset.selected;
    let row = H.technologies[from].world;
    let col = row === 3 ? 1 : rows[row].indexOf(from);
    row = H.clamp(row + (key === 'ArrowDown') - (key === 'ArrowUp'), 0, rows.length - 1);
    col = H.clamp(col + (key === 'ArrowRight') - (key === 'ArrowLeft'), 0, rows[row].length - 1);
    const next = rows[row][col];
    update(s, next);
    focusNode(next);
  }
  root.TechTree = { button, updateButton, view, update, focusNode, navigate };
})(window);
