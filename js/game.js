(function () {
  'use strict';
  const H = Hop,
    UI = HUD,
    I = icon,
    $ = (id) => document.getElementById(id);
  const storeKey = 'planet-hoppers.expedition.v1',
    prefsKey = 'planet-hoppers.prefs.v1';
  function read(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch (_) {
      return null;
    }
  }
  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (_) {
      return false;
    }
  }
  function message(text) {
    $('error').hidden = false;
    $('error').textContent = text;
  }
  const canvas = $('view'),
    pointer = { x: 0, y: 0 };
  let renderer;
  try {
    renderer = Art.engine(canvas);
  } catch (_) {
    message(
      'Planet Hoppers needs WebGL. Turn on hardware acceleration in your browser, then reload the game.'
    );
    return;
  }
  const prefs = {
    sound: true,
    quality: true,
    firstPerson: true,
    still: matchMedia('(prefers-reduced-motion: reduce)').matches,
    ...read(prefsKey),
  };
  const previousSave = read(storeKey);
  let s = H.loadGame(previousSave);
  let converted = previousSave?.version === 1 && s.world >= 0;
  if (converted && !read(storeKey + '.backup')) write(storeKey + '.backup', previousSave);
  let route = {},
    turn = 0,
    helmet = false;
  let mode = 'menu',
    panel = '',
    modal = '',
    lastModal = '',
    tool = '',
    selected = null,
    tab = 'frame';
  let speed = 1,
    spin = 0,
    clock = 0,
    accumulator = 0,
    saveTimer = 0,
    uiTimer = 0,
    testTimer = 0;
  let phase = 0,
    duration = 0,
    boost = false,
    heat = 0,
    holdTime = 0,
    flight = null,
    payout = 0;
  let field = null,
    space = null,
    orbital = null,
    updateLabels = () => {},
    lastTask = '',
    warned = false;
  let guide = '',
    toastTimer,
    returnFocus = null,
    bay = null,
    boarding = -1;
  const held = new Set(),
    pointers = new Map(),
    locks = [];
  function toast(text, bad = false) {
    clearTimeout(toastTimer);
    $('toast').textContent = text;
    $('toast').className = 'visible' + (bad ? ' bad' : '');
    toastTimer = setTimeout(
      () => {
        $('toast').className = '';
      },
      bad ? 3800 : 2600
    );
    if (bad) Sfx.cue('reject');
  }
  function save() {
    if (s.world < 0 || (!['surface', 'won'].includes(mode) && !mission?.committed)) return;
    if (!write(storeKey, s) && !warned) {
      warned = true;
      toast('Browser storage unavailable. This session cannot be saved.', true);
    }
    saveTimer = 0;
  }
  function resize() {
    const cap = prefs.quality ? Math.min(1.75, Math.sqrt(3200000 / (innerWidth * innerHeight))) : 0.89;
    renderer.setPixelRatio(Math.min(devicePixelRatio, cap));
    renderer.setSize(innerWidth, innerHeight, false);
    renderer.shadowMap.enabled = prefs.quality;
  }
  function preferences() {
    Sfx.set(prefs.sound);
    $('sound').innerHTML = I(prefs.sound ? 'sound' : 'mute');
    $('sound').setAttribute('aria-pressed', String(prefs.sound));
    document.body.classList.toggle('still', prefs.still);
    write(prefsKey, prefs);
  }
  function setMode(next) {
    releaseLook();
    mode = next;
    const menu = mode === 'menu',
      play = mode === 'surface';
    document.body.classList.toggle('play', play);
    if (!play) document.body.classList.remove('show-panel', 'lab-open');
    document.body.dataset.mode = mode;
    $('menu').hidden = !menu;
    $('surface').hidden = !play;
    $('travel').hidden = menu || play || mode === 'won';
    $('shade').hidden = !(menu || play);
    $('utility').hidden = !(menu || play);
    $('settings').innerHTML = I(play ? 'pause' : 'gear');
    $('settings').title = play ? 'Pause (Esc)' : 'Settings';
    $('settings').setAttribute('aria-label', play ? 'Pause' : 'Settings');
    $('toast').className = '';
    $('travel').innerHTML = '';
    held.clear();
    pointers.clear();
    boost = false;
    testTimer = 0;
    canvas.style.cursor = play ? 'grab' : 'default';
  }
  function releaseField() {
    if (field) {
      field.dispose();
      field = null;
    }
  }
  function releaseSpace() {
    if (space) {
      space.dispose();
      space = null;
    }
  }
  function menu() {
    save();
    hideDialog();
    setMode('menu');
    releaseSpace();
    releaseField();
    Sfx.engine(0);
    if (bay) {
      bay.dispose();
      bay = null;
    }
    boarding = -1;
    if (!orbital) orbital = Orbit();
    const resume = s.world >= 0;
    $('start').querySelector('span').textContent = resume ? 'Continue' : 'Start game';
    document.querySelector('.brief').innerHTML = resume
      ? `Return to your factory on ${H.worlds[s.world].name}.<br>${s.hops} flights · ${s.bases.length} outposts`
      : 'Build a factory. Mix your fuel.<br>Launch to new worlds.';
    $('planet-tag').hidden = resume;
    canvas.setAttribute('aria-label', '3D view of Haven Station and Verdant');
  }
  function enterField() {
    releaseSpace();
    if (!field) field = Surface(s);
    setMode('surface');
    route = {};
    turn = 0;
    logistics(false);
    if (converted) {
      toast('Factory updated · Check your new conveyor routes');
      converted = false;
    }
    panel = '';
    tool = '';
    selected = null;
    lastTask = '';
    spin = 0;
    locks.length = 0;
    UI.bar(s, speed);
    UI.toolbar(s);
    setUpStick();
    setCamera(prefs.firstPerson);
    clearPanel();
    refreshUI(true);
    Sfx.engine(0);
    save();
  }
  function refreshUI(force = false) {
    if (mode !== 'surface') return;
    const task = H.objective(s),
      taskKey = task.slice(0, 4).join('|') + [task[4]?.x, task[4]?.z, task[5]?.x, task[5]?.z].join(',');
    if (force || taskKey !== lastTask) {
      lastTask = taskKey;
      guide = task[3] || '';
      UI.task(s, task);
      updateLabels = UI.labels(s, tool, guide, task, route, helmet);
      UI.placement(s, tool, route, turn);
    }
    if (force) lastAim = null;
    if (!helmet || panel) $('aim').hidden = true;
    $('field-controls').hidden = !helmet || !!panel;
    if (document.body.dataset.tool !== tool) document.body.dataset.tool = tool;
    UI.updateBar(s);
    if (modal === 'tree') TechTree.update(s);
    UI.updateTools(s, tool, task);
    if (panel === 'entity') UI.updateEntity(s, selected);
    if (panel === 'rocket') UI.updateDesign(s, tab, testTimer > 0);
    $('objective').hidden = !!panel || !!tool;
    $('tools').hidden = !!panel;
    $('camera-tools').hidden = !!panel;
  }
  function clearPanel() {
    if (!field) return;
    if (panel === 'rocket') field.updateShip(false);
    panel = '';
    selected = null;
    testTimer = 0;
    $('panel').hidden = true;
    $('panel').innerHTML = '';
    field.select(null);
    canvas.style.cursor = 'grab';
    document.body.classList.remove('show-panel', 'lab-open');
  }
  function logistics(show) {
    $('tools').classList.toggle('expanded', show);
    const control = $('tools').querySelector('[data-action=logistics]');
    if (control) control.setAttribute('aria-expanded', String(show));
  }
  const locked = () => document.pointerLockElement === canvas;
  const onFoot = () => mode === 'surface' && helmet && !panel && !modal;
  const stick = { id: null, x: 0, z: 0 };
  const projector = Builder.projector();
  let lastAim = null,
    trigger = null,
    screenTint = 'ready';
  const sight = () =>
    field.point(innerWidth * 0.5, innerHeight * 0.5, helmet || !tool || tool === 'miner' || tool === 'belt');
  function updateAim(force = false) {
    if (!onFoot()) return null;
    const now = performance.now(),
      camera = field.camera;
    // At rest poll moving machinery at 10 Hz. A step, mouse turn or click always
    // uses the current camera and the same ray as the centre of the HUD.
    if (force || !lastAim || now - lastAim.time > 100 || !lastAim.matrix.equals(camera.matrixWorld)) {
      // The build animation grows from the floor. A second click from the same
      // pose must never go through the unfinished model into the next square.
      if (route.placed && !route.placed.pose.equals(camera.matrixWorld)) route.placed = null;
      const hit = route.placed?.hit || sight();
      const preview = tool ? H.buildPreview(s, tool, hit, route) : null;
      if (route.placed && preview) preview.placed = true;
      lastAim = { hit, preview, time: now, matrix: camera.matrixWorld.clone() };
      if (tool) field.showHover(hit, preview);
      screenTint = UI.aim(s, tool, hit, preview);
    }
    return lastAim;
  }
  function cancelHold() {
    if (!trigger) return;
    trigger = null;
    $('reticle').classList.remove('holding');
    $('reticle').style.removeProperty('--held');
  }
  function dismantle(m) {
    const before = s.stock.alloy,
      title = H.title(m);
    if (!H.recycle(s, m)) return;
    if (tool !== 'recycle') place('');
    else projector.pulse();
    rebuild();
    const gain = s.stock.alloy - before;
    toast(title + ' dismantled' + (gain ? ' · +' + gain + ' alloy' : ''));
    Sfx.cue('snap');
  }
  function progressHold(aim, now) {
    if (!trigger) return;
    if (!aim || aim.hit?.m !== trigger.m || aim.preview?.action !== 'recycle') return cancelHold();
    const fraction = H.clamp((now - trigger.start) / 620, 0, 1);
    $('reticle').style.setProperty('--held', fraction * 360 + 'deg');
    if (fraction >= 1) {
      const target = trigger.m;
      cancelHold();
      dismantle(target);
    }
  }
  function useTool(id) {
    const aim = updateAim(true);
    if (!aim) return;
    const { hit, preview } = aim;
    if (preview?.error) {
      Sfx.cue('reject');
      return;
    }
    if (tool === 'recycle') {
      if (trigger) return;
      trigger = { m: hit.m, id, start: performance.now() };
      $('reticle').classList.add('holding');
    } else if (!tool && hit?.m?.kind === 'node') chooseTool('miner');
    else if (tool || hit?.m) choose(hit);
    else if (!locked() && hit) field.walkTo(hit.exact);
  }
  function resetStick() {
    stick.id = null;
    stick.x = stick.z = 0;
    const handle = $('stick')?.firstElementChild;
    if (handle) handle.style.transform = '';
  }
  function releaseLook() {
    if (locked()) document.exitPointerLock();
    cancelHold();
    resetStick();
    held.clear();
    pointers.clear();
    lastAim = null;
  }
  function lockFailed() {
    if (onFoot()) toast('Mouse look unavailable · Drag the view to aim');
  }
  function mouseLook() {
    if (!onFoot()) return;
    if (locked()) return releaseLook();
    if (!canvas.requestPointerLock) return lockFailed();
    field.walkTo(null);
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    try {
      canvas.requestPointerLock()?.catch(lockFailed);
    } catch {
      lockFailed();
    }
  }
  function setCamera(first) {
    releaseLook();
    helmet = first;
    field.helmet(first);
    document.body.dataset.camera = first ? 'helmet' : 'orbit';
    canvas.setAttribute(
      'aria-label',
      H.worlds[s.world].name +
        ' factory. ' +
        (first
          ? 'WASD to walk, drag to look, Q to build, V for overhead.'
          : 'Drag to orbit. Use WASD to move. V for first person.')
    );
    const centerButton = $('camera-tools').querySelector('[data-action=center]');
    centerButton.title = first ? 'Face the launchpad' : 'Center view (C)';
    centerButton.setAttribute('aria-label', centerButton.title);
    canvas.style.cursor = tool && !first ? 'crosshair' : 'grab';
    field.showHover(null);
  }
  function toggleCamera() {
    if (panel) return;
    if (tool === 'recycle') place('');
    prefs.firstPerson = !helmet;
    preferences();
    setCamera(prefs.firstPerson);
    refreshUI(true);
    toast(helmet ? 'First person · Drag to look · Q to build' : 'Overhead view · Drag to orbit');
  }
  let resumeLook = false;
  function buildMenu(powerOnly = false) {
    if (mode !== 'surface' || modal) return;
    if (panel) place('');
    resumeLook = locked();
    modalWindow(
      'catalog',
      UI.catalog(s, powerOnly),
      powerOnly ? 'catalog power-catalog' : 'catalog catalog-all'
    );
  }
  function equip(kind) {
    const resume = modal === 'catalog' && resumeLook;
    if (modal === 'catalog') hideDialog();
    if (mode !== 'surface' || modal || panel || (!helmet && kind === 'recycle')) return;
    if (H.machines[kind] && s.stock.alloy < H.machines[kind].cost) return chooseTool(kind);
    place(kind);
    if (resume && !locked()) mouseLook();
  }
  // One blueprint stays active until its input is picked. Free squares become bends.
  function plot() {
    const b = H.current(s),
      target = route.target;
    const { source, via, raised } = route;
    route.pinned = null;
    if (!helmet && source && target) route.pinned = H.plan(b, source, target, via, raised).path;
    if (!route.pinned && source && via.length)
      route.pinned = H.trace(b, source, via.at(-1), via.slice(0, -1), raised);
    field.placement('belt', route);
    field.showHover(null);
    refreshUI(true);
  }
  function place(type = '', from = null) {
    cancelHold();
    clearPanel();
    logistics(false);
    if (helmet && type) {
      field.walkTo(null);
      if (!tool) projector.equip();
    }
    tool = type;
    turn = 0;
    const task = H.objective(s);
    route = { source: from, via: [], target: null, site: null, raised: false };
    canvas.style.cursor = type && !helmet ? 'crosshair' : 'grab';
    if (type === 'belt') {
      if (task[2] === 'belt' && task[4] === from) {
        route.target = task[5];
        route.raised = !!H.plan(H.current(s), from, route.target).error;
      }
      plot();
      return;
    }
    if (type && task[2] === type) route.site = H.suggestSite(s, task);
    field.placement(type, route);
    field.showHover(null);
    refreshUI(true);
  }
  function undoBend() {
    if (tool !== 'belt' || !route.via.length) return;
    route.via.pop();
    plot();
  }
  function rotateMachine(dir = 1) {
    if (!H.machines[tool]) return;
    turn = (turn + dir + 4) % 4;
    field.orient(turn);
    UI.placement(s, tool, route, turn);
  }
  function routeBelt(hit) {
    const b = H.current(s);
    const { x, z } = hit,
      { source, via, raised } = route;
    const m = hit.m?.kind === 'belt' && hit.m.raised !== raised ? null : hit.m;
    if (!source) {
      const reason = H.sourceError(b, m);
      if (reason) return toast(reason, true);
      place('belt', m);
      Sfx.cue('tap');
      return;
    }
    if (m === source) {
      place('belt');
      return;
    }
    if (!m) {
      if (!H.trace(b, source, { x, z }, via, raised))
        return toast('Choose a free square with a clear route.', true);
      via.push({ x, z });
      plot();
      Sfx.cue('tap');
      return;
    }
    const error = H.connect(s, source, m, via, raised);
    if (error) return toast(error, true);
    Sfx.cue('build');
    if (helmet) projector.pulse();
    place(helmet ? 'belt' : '');
    rebuild();
    toast(H.title(source) + ' → ' + H.title(m) + ' · Belt connected');
  }
  function showPanel(next, m = null, keepScroll = false) {
    if (mode !== 'surface') return;
    releaseLook();
    const old = panel;
    const top = keepScroll ? $('panel').scrollTop : 0;
    if (old === 'rocket' && next !== 'rocket') field.updateShip(false);
    tool = '';
    panel = next;
    logistics(false);
    route = {};
    turn = 0;
    selected = m;
    field.placement('');
    field.showHover(null);
    field.select(m);
    field.walkTo(null);
    testTimer = 0;
    const el = $('panel');
    el.hidden = false;
    el.className = panel === 'rocket' ? 'lab' : '';
    canvas.style.cursor = panel === 'rocket' ? 'ew-resize' : 'grab';
    document.body.classList.add('show-panel');
    document.body.classList.toggle('lab-open', panel === 'rocket');
    if (panel === 'rocket') {
      if (old !== 'rocket') spin = 0;
      field.updateShip(true, tab === 'blend');
      el.innerHTML = UI.design(s, tab, locks);
    } else if (panel === 'entity') {
      el.innerHTML = UI.entity(s, m);
    } else if (panel === 'atlas') el.innerHTML = UI.atlas(s);
    else if (panel === 'inventory') el.innerHTML = UI.inventory(s);
    refreshUI(true);
    el.scrollTop = top;
  }
  function lab(step) {
    tab = step || (H.sameFrame(H.current(s).frame, s.blueprint) ? 'blend' : 'frame');
    showPanel('rocket');
  }
  function inspect(m) {
    if (m.kind === 'pad') lab();
    else showPanel('entity', m);
  }
  function rebuild(m = null) {
    field.refresh(m);
    refreshUI(true);
    save();
  }
  function construct(type, x, z) {
    const b = H.current(s);
    const material = H.getAt(b, x, z)?.item;
    const why = H.build(s, type, x, z, turn);
    if (why) {
      toast(why, true);
      return;
    }
    Sfx.cue('build');
    const m = H.getAt(b, x, z);
    if (Math.abs(b.pilot.x - x) < 0.4 && Math.abs(b.pilot.z - z) < 0.4) {
      b.pilot.x = x + (x >= 0 ? -0.5 : 0.5);
      b.pilot.z = z;
    }
    field.walkTo(null);
    if (helmet && tool === type) {
      route.site = null;
      route.placed = { hit: { x, z, m }, pose: field.camera.matrixWorld.clone() };
      projector.pulse();
    } else place('');
    rebuild(m);
    const extra = material ? ' · ' + H.items[material].name : '';
    toast(H.machines[type].name + ' built' + extra);
  }
  function choose(hit) {
    if (!hit) {
      if (!tool && panel) place('');
      return;
    }
    if (tool === 'belt') routeBelt(hit);
    else if (tool) construct(tool, hit.x, hit.z);
    else if (hit.m) inspect(hit.m);
    else if (panel) place('');
    else field.walkTo(hit.exact);
  }
  function modalWindow(type, html, cls = '') {
    cockpit?.stop();
    releaseLook();
    if (!modal) returnFocus = document.activeElement;
    held.clear();
    pointers.clear();
    boost = false;
    modal = type;
    Sfx.engine(0);
    const el = $('overlay');
    el.hidden = false;
    el.innerHTML = `<div class="dialog ${cls}" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`;
    ['utility', 'menu', 'surface', 'travel'].forEach((k) => ($(k).inert = true));
    el.firstElementChild.focus({ preventScroll: true });
  }
  function hideDialog() {
    if (workshop) {
      workshop.dispose();
      workshop = null;
      Sfx.engine(0);
    }
    modal = '';
    lastModal = '';
    $('overlay').hidden = true;
    $('overlay').innerHTML = '';
    ['utility', 'menu', 'surface', 'travel'].forEach((k) => ($(k).inert = false));
    if (mode === 'burn') $('boost')?.focus({ preventScroll: true });
    else if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
  }
  function back() {
    if (modal === 'won' || modal === 'pilot-result') return;
    if (lastModal === 'settings' && modal !== 'settings') {
      lastModal = '';
      settings();
      return;
    }
    hideDialog();
  }
  function settings() {
    if (mode === 'pilot') {
      modalWindow('settings', Cockpit.pause(mission.state, mission.practice, prefs.sound), 'pilot-pause');
      return;
    }
    if (mode === 'ascent' || mode === 'burn') {
      modalWindow(
        'settings',
        `<header>${I('pause')}<h2>Flight paused</h2>${UI.close('back')}</header>
        <p>Hold Boost to raise chamber heat and release to cool. Stay in the green band for bonus alloy.</p>
        <button class="secondary wide" data-action="toggle" data-name="sound">${I(prefs.sound ? 'sound' : 'mute')} Sound effects ${prefs.sound ? 'on' : 'off'}</button>
        <button class="primary wide" data-action="back">Resume flight</button>`
      );
      return;
    }
    if (mode !== 'surface' && mode !== 'menu') return;
    save();
    modalWindow('settings', UI.settings(mode === 'surface', prefs, s.world >= 0));
  }
  function manual(page = 0) {
    if (modal === 'settings') lastModal = 'settings';
    modalWindow('manual', UI.manual(page), 'manual');
  }
  let workshop = null;
  function openEngine() {
    if (modal || mode !== 'surface') return;
    testTimer = 0;
    modalWindow('engine', '<div id="workshop"></div>', 'engine-room');
    workshop = Workshop.mount($('workshop'), s, locks, (bp, settings) => {
      s.blueprint = bp;
      locks.splice(0, locks.length, ...settings);
      hideDialog();
      lab(H.sameFrame(H.current(s).frame, s.blueprint) ? 'blend' : 'frame');
      save();
      Sfx.cue('build');
      toast('Engine design applied');
    });
  }
  function openTree() {
    modalWindow('tree', TechTree.view(s), 'tech-dialog');
    TechTree.update(s);
  }
  function unlock(id) {
    if (!H.research(s, id)) return;
    save();
    Sfx.cue('accept');
    UI.toolbar(s);
    // A purchase can change an open machine recipe, map route or flight test.
    if (panel) showPanel(panel, selected, true);
    else refreshUI(true);
    TechTree.focusNode(id);
  }
  function escape() {
    if (locked()) return releaseLook();
    if (modal) back();
    else if (mode === 'surface' && $('tools').classList.contains('expanded')) logistics(false);
    else if (mode === 'surface' && (panel || tool)) place('');
    else if (mode === 'hangar') menu();
    else if (['menu', 'surface', 'ascent', 'burn', 'pilot'].includes(mode)) settings();
    else if (mode === 'drop' || mode === 'undock') skipDrop();
  }
  function orbitalBanner(heading, label, iconName = 'rocket', skip = true) {
    $('travel').innerHTML = `<div class="voyage">
      <div class="voyage-name">${I(iconName)}<div><small>${label}</small><h2>${heading}</h2></div></div>
      <div class="voyage-data" id="instruments"></div>
      ${skip ? '<button class="skip secondary" data-action="skip">Skip ' + I('fast') + '</button>' : ''}
      <div class="voyage-line"><i id="voyage-progress"></i></div></div>`;
  }
  function phaseStart(next, length) {
    setMode(next);
    phase = 0;
    duration = length;
  }
  let mission = null,
    cockpit = null,
    manualPod = true,
    lesson = 0;
  function school(id = 0) {
    if (!['menu', 'surface'].includes(mode)) return;
    lesson = id;
    modalWindow('school', Cockpit.school(lesson), 'school');
  }
  // Keep the pre-launch expedition until the landing is committed. Every retry
  // begins from a copy of its checkpoint, including the factory clock and stock.
  function fly(vehicle, { practice = false, approach = false, rollback = null } = {}) {
    const initial = H.flight.create(vehicle, { approach });
    mission = { vehicle, practice, initial, rollback, source: mode, started: H.copy(s), checkpoint: null };
    flight = practice ? null : vehicle;
    payout = 0;
    beginLeg();
  }
  function beginLeg(resume = false) {
    const checkpoint = resume && mission.checkpoint;
    if (modal) hideDialog();
    cockpit?.dispose();
    releaseField();
    releaseSpace();
    s = H.copy(checkpoint ? checkpoint.expedition : mission.started);
    mission.state = H.copy(checkpoint ? checkpoint.state : mission.initial);
    if (checkpoint) {
      mission.state.status = 'ready';
      mission.state.throttle = 0;
      mission.state.assisting = mission.state.braking = false;
    } else mission.checkpoint = null;
    panel = tool = '';
    setMode('pilot');
    canvas.setAttribute(
      'aria-label',
      'Rocket flight. Hold Space for thrust, WASD to tilt, B for brakes, F for assist.'
    );
    space = Airspace(mission.state, mission.vehicle, mission.practice ? null : s.bases);
    cockpit = Cockpit.mount($('travel'), mission.state, space, mission.practice);
    accumulator = 0;
  }
  function endPilot() {
    hideDialog();
    cockpit.dispose();
    cockpit = null;
    releaseSpace();
    mission = null;
    accumulator = 0;
  }
  function revert() {
    const { practice, rollback, source } = mission;
    endPilot();
    flight = null;
    if (rollback) s = rollback;
    if (practice) {
      if (source === 'surface') enterField();
      else menu();
    } else if (s.world < 0) enterBay();
    else {
      enterField();
      lab('blend');
    }
  }
  function finishPilot() {
    const { state, practice, checkpoint } = mission;
    const landed = state.status === 'landed';
    if (landed && !practice) {
      if (flight) {
        payout = state.contact.bonus;
        H.finish(s, flight, payout);
      } else H.land(s, 0);
      mission.committed = true;
      save();
    }
    modalWindow('pilot-result', Cockpit.result(state, practice, !!checkpoint, payout), 'pilot-report');
  }
  function resumeExpedition() {
    if (mission.practice || mission.state.status !== 'landed') return;
    const station = mission.state.dest.station;
    endPilot();
    if (station) {
      setMode('won');
      save();
      Sfx.cue('accept');
      modalWindow('won', UI.finish(s, flight));
    } else arrived();
  }
  function pilotLaunch() {
    if (panel !== 'rocket' || mode !== 'surface') return;
    save();
    const rollback = H.copy(s),
      vehicle = H.launch(s);
    if (vehicle) fly(vehicle, { rollback });
    else toast(H.preflight(s).errors[0], true);
  }
  function pilotTick(dt) {
    const result = cockpit.tick(dt, held, prefs.still);
    if (!mission.checkpoint && result.checkpoint) {
      mission.checkpoint = { state: result.checkpoint, expedition: H.copy(s) };
    }
    if (result.finished) finishPilot();
  }

  function enterBay() {
    phaseStart('hangar', 0);
    bay = Hangar();
    boarding = -1;
    canvas.setAttribute(
      'aria-label',
      'Haven Station launch deck. Walk with WASD or tap to move. Select a kit and launch the pod.'
    );
    $('travel').innerHTML = `<div class="deck-ui">
      <div class="deck-top">
        <button class="square" data-action="menu" title="Return to title" aria-label="Return to title">${I('left')}</button>
        <div><span class="eyebrow">Haven Station</span><h2>Launch deck</h2></div>
      </div>
      <button class="square deck-book" data-action="help" aria-label="Flight manual">${I('book')}</button>
      <div class="briefing glass">
        <span class="eyebrow">${I('flag')} Your mission</span>
        <p>Land on Verdant and build a rocket factory. Hop between worlds to bring Sol fuel back to Haven.</p>
      </div>
      <div class="manifest glass">
        <div class="kit-title"><strong>Pod cargo</strong><small>Choose one kit</small></div>
        <div class="kits">
          <button data-action="cargo" data-name="alloy"><span>${UI.item('alloy')} Builder</span><small>24 alloy · 8 MW</small></button>
          <button data-action="cargo" data-name="cell"><span>${UI.item('power')} Power</span><small>20 alloy · 12 MW</small></button>
        </div>
        <div class="pod-choice"><button class="primary" data-action="pilot-pod">${I('rocket')} Pilot pod</button><button class="secondary" data-action="depart">Guided</button></div>
      </div>
      <span class="walk-tip">WASD to walk · Space to pilot</span>
    </div>`;
    cargo(s.cargo || 'alloy');
  }
  function cargo(key) {
    s.cargo = key;
    document
      .querySelectorAll('[data-action=cargo]')
      .forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.name === key)));
  }
  function board(pilot = true) {
    if (boarding >= 0) return;
    manualPod = pilot;
    boarding = 0;
    $('travel').firstElementChild.classList.add('departing');
    Sfx.cue('accept');
  }
  function undock() {
    if (bay) {
      bay.dispose();
      bay = null;
    }
    boarding = -1;
    flight = null;
    payout = 0;
    phaseStart('undock', prefs.still ? 0.63 : 2.48);
    releaseField();
    releaseSpace();
    space = Travel(null);
    orbitalBanner('Leaving Haven', 'Pod released', 'station');
    Sfx.cue('launch');
  }
  function drop() {
    if (mode === 'undock' && manualPod) {
      fly(null);
      return;
    }
    releaseSpace();
    releaseField();
    if (flight) H.finish(s, flight, payout);
    else H.land(s, 0);
    field = Surface(s);
    phaseStart('drop', prefs.still ? 0.9 : 4.53);
    orbitalBanner(H.worlds[s.world].name, 'Landing sequence', 'planet');
  }
  function arrived() {
    const first = !flight;
    enterField();
    Sfx.cue('dock');
    const report = ['Touchdown on ' + H.worlds[s.world].name];
    if (first || flight.discovery) report.push('+' + H.rewards.landing + ' RP for the tech tree');
    if (payout) report.push('+' + payout + ' bonus alloy');
    if (flight?.recovery) report.push('+' + flight.recovery + ' alloy recovered');
    toast(report.join(' · '));
    flight = null;
  }
  function skipDrop() {
    if (mode === 'undock') drop();
    if (mode === 'drop') arrived();
  }
  function launch() {
    save();
    flight = H.launch(s);
    if (!flight) {
      toast(H.preflight(s).errors[0], true);
      return;
    }
    field.select(null);
    field.updateShip(true);
    $('panel').hidden = true;
    panel = '';
    tool = '';
    document.body.classList.remove('lab-open', 'show-panel');
    payout = 0;
    phaseStart('ascent', prefs.still ? 1.29 : H.clamp(4.28 / Math.sqrt(flight.perf.twr), 2.63, 4.19));
    orbitalBanner('Liftoff', 'Departing ' + H.worlds[s.world].name, 'rocket', false);
    Sfx.cue('launch');
  }
  function startBurn() {
    releaseField();
    releaseSpace();
    space = Travel(flight);
    phaseStart('burn', 10);
    heat = 0.23;
    holdTime = 0;
    const dest = (H.worlds[flight.target] || H.home).name;
    $('travel').innerHTML = `<div class="voyage burn">
      <div class="voyage-name">${I('rocket')}<div><small>Orbital burn</small><h2>To ${dest}</h2></div></div>
      <div class="burn-controls"><button class="square" data-action="settings" aria-label="Pause flight">${I('pause')}</button>
        <button class="secondary" data-action="autopilot">Skip burn ${I('fast')}</button></div>
      <div class="burn-panel glass">
        <div class="row"><b>Chamber heat</b><strong id="heat-output"></strong></div>
        <div class="range" style="--band-low:${flight.perf.band[0] * 100}%;--band-high:${flight.perf.band[1] * 100}%"><i id="heat-pin"></i></div>
        <p>Hold to heat, release to cool. Stay in green for bonus alloy.</p>
        <div class="row"><button class="primary" data-action="boost" id="boost">${I('fast')} Boost <kbd>Space</kbd></button>
        <span id="bonus"></span></div>
      </div>
      <div id="instruments" class="voyage-data"></div>
      <div class="voyage-line"><i id="voyage-progress"></i></div>
    </div>`;
  }
  function finishBurn() {
    releaseSpace();
    Sfx.engine(0);
    if (flight.target === H.worlds.length) {
      H.finish(s, flight, payout);
      setMode('won');
      save();
      Sfx.cue('accept');
      modalWindow('won', UI.finish(s, flight));
      return;
    }
    drop();
  }
  function travelTick(dt) {
    phase += dt;
    const pct = H.clamp(phase / duration, 0, 1);
    $('voyage-progress').style.width = (pct * 100).toFixed(2) + '%';
    const dial = $('instruments');
    if (mode === 'undock') {
      Sfx.engine(0.563);
      dial.textContent = 'Target · Verdant';
      if (pct >= 1) drop();
    } else if (mode === 'drop') {
      Sfx.engine(0.147 + 0.604 * Math.sin(pct * 3.13));
      dial.textContent = `${Math.round(1240 * (1 - pct) ** 2.42)} m · ${H.worlds[s.world].gravity.toFixed(2)} g`;
      if (pct >= 1) arrived();
    } else if (mode === 'ascent') {
      Sfx.engine(1);
      dial.textContent = UI.n(Math.round(96000 * pct ** 2.39)) + ' m';
      if (pct >= 1) startBurn();
    } else if (mode === 'burn') {
      const input = boost || held.has(' '),
        perf = flight.perf;
      const heating = 0.18 + perf.heat * 0.0031,
        cooling = 0.306 - perf.heat * 0.0011;
      heat = H.clamp(heat + (input ? heating : -cooling) * dt, 0.04, 1);
      const stable = heat >= perf.band[0] && heat <= perf.band[1];
      if (stable) holdTime += dt;
      payout = Math.min(20, Math.floor(holdTime * 2.47));
      $('heat-pin').style.left = heat * 100 + '%';
      $('heat-output').textContent = Math.round(heat * 100) + '%';
      $('heat-output').className = stable ? 'good' : heat > perf.band[1] ? 'warn' : '';
      $('boost').classList.toggle('pressing', input);
      $('bonus').innerHTML = '+' + UI.spend('alloy', payout);
      dial.textContent =
        Math.ceil(duration - phase) + ' s · ' + UI.n(Math.round(perf.dv * (1 - pct))) + ' m/s';
      Sfx.engine(input ? 0.95 : 0.42);
      if (pct >= 1) finishBurn();
    }
  }
  function runAction(action, el) {
    const val = Number(el.dataset.value || 0),
      key = el.dataset.name;
    if (action !== 'boost') Sfx.cue('tap');
    switch (action) {
      case 'equip':
        if (modal === 'catalog') equip(el.dataset.kind);
        return;
      case 'sound':
        prefs.sound = !prefs.sound;
        preferences();
        Sfx.open();
        Sfx.cue('tap');
        return;
      case 'settings':
        settings();
        return;
      case 'start':
        if (s.world >= 0) enterField();
        else enterBay();
        return;
      case 'cargo':
        cargo(key);
        return;
      case 'school':
        school(Math.max(0, s.world));
        return;
      case 'school-world':
        school(val);
        return;
      case 'practice-landing':
      case 'practice-flight': {
        const approach = action === 'practice-landing';
        const vehicle = approach
          ? lesson === 0
            ? null
            : H.flight.loaner(lesson - 1)
          : H.flight.loaner(lesson);
        fly(vehicle, { practice: true, approach });
        return;
      }
      case 'pilot-launch':
        pilotLaunch();
        return;
      case 'pilot-retry':
        beginLeg();
        return;
      case 'pilot-approach':
        beginLeg(true);
        return;
      case 'pilot-exit':
        revert();
        return;
      case 'pilot-continue':
        resumeExpedition();
        return;
      case 'pilot-pod':
        board();
        return;
      case 'depart':
        board(false);
        return;
      case 'skip':
        skipDrop();
        return;
      case 'boost':
        return;
      case 'autopilot':
        if (mode === 'burn') finishBurn();
        return;
      case 'toggle':
        prefs[key] = !prefs[key];
        preferences();
        resize();
        settings();
        return;
      case 'back':
        back();
        return;
      case 'menu':
        menu();
        return;
      case 'continue':
        hideDialog();
        enterField();
        return;
      case 'help':
        manual();
        return;
      case 'manual-page':
        manual(val);
        return;
      case 'technology':
        if (modal === 'tree') TechTree.update(s, el.dataset.tech);
        return;
      case 'research':
        if (modal === 'tree') unlock(key);
        return;
      case 'reset':
        lastModal = 'settings';
        modalWindow(
          'reset',
          `<header><h2>Start over?</h2>${UI.close('back')}</header><p>This erases your factories, rockets, research and flight progress on this device.</p>
          <button class="secondary wide" data-action="back">Keep my expedition</button><button class="link danger" data-action="confirm-reset">Erase save and start over</button>`
        );
        return;
      case 'confirm-reset':
        try {
          localStorage.removeItem(storeKey);
          localStorage.removeItem(storeKey + '.backup');
        } catch (_) {}
        s = H.newGame();
        speed = 1;
        menu();
        return;
      case 'fuel-info':
        modalWindow('fuel', UI.fuelGuide(s, val), 'guide');
        return;
    }
    if (mode !== 'surface' || modal) return;
    const b = H.current(s),
      bp = s.blueprint;
    switch (action) {
      case 'engine':
        openEngine();
        break;
      case 'power':
        buildMenu(true);
        break;
      case 'catalog':
        buildMenu();
        break;
      case 'dismantle':
        if (onFoot()) place(tool === 'recycle' ? '' : 'recycle');
        break;
      case 'look':
        mouseLook();
        break;
      case 'jump':
        if (onFoot()) field.jump();
        break;
      case 'speed':
        speed = speed === 1 ? 3 : speed === 3 ? 6 : 1;
        $('time-rate').textContent = speed + '×';
        break;
      case 'tool':
        chooseTool(el.dataset.kind);
        break;
      case 'center':
        field.center();
        break;
      case 'zoom-in':
        field.zoom(1.246);
        break;
      case 'zoom-out':
        field.zoom(0.802);
        break;
      case 'cancel':
      case 'close':
        place('');
        break;
      case 'logistics': {
        const show = !$('tools').classList.contains('expanded');
        place('');
        logistics(show);
        break;
      }
      case 'aim':
        if (tool !== 'recycle') useTool();
        break;
      case 'camera':
        toggleCamera();
        break;
      case 'belt':
        place(tool === 'belt' ? '' : 'belt');
        break;
      case 'belt-from':
        if (selected && !H.sourceError(b, selected)) place('belt', selected);
        break;
      case 'lane':
        if (b.belts[val]) inspect(b.belts[val]);
        break;
      case 'endpoint': {
        const m = H.getAt(b, Number(el.dataset.x), Number(el.dataset.z));
        if (m) inspect(m);
        break;
      }
      case 'recipe':
        if (H.setRecipe(s, selected, el.dataset.value)) {
          showPanel('entity', selected, true);
          save();
        }
        break;
      case 'raise':
        if (route.source) {
          if (route.via.length) route.via = [];
          route.raised = !route.raised;
          plot();
        }
        break;
      case 'undo-bend':
        undoBend();
        break;
      case 'rotate':
        rotateMachine();
        break;
      case 'place-hint':
        if (route.site) construct(tool, route.site.x, route.site.z);
        break;
      case 'target':
        if (route.target) routeBelt({ ...route.target, m: route.target });
        break;
      case 'assist':
      case 'guide': {
        const goal = H.objective(s);
        if (goal[2] === 'rocket') lab();
        else if (goal[2] === 'atlas') showPanel('atlas');
        else if (goal[2] === 'inspect') inspect(goal[4]);
        else {
          if (!helmet) field.center();
          place(goal[2], goal[2] === 'belt' ? goal[4] : null);
          if (helmet) field.face(route.site || route.target);
        }
        break;
      }
      case 'select': {
        const x = Number(el.dataset.x),
          z = Number(el.dataset.z),
          m = H.getAt(b, x, z);
        if (m) choose({ x, z, m, exact: { x, z } });
        break;
      }
      case 'mine-here':
        if (selected) construct('miner', selected.x, selected.z);
        break;
      case 'upgrade':
        if (H.upgrade(s, selected)) {
          Sfx.cue('build');
          rebuild(selected);
          showPanel('entity', selected, true);
        } else toast('Need ' + (H.upgradeCost(selected) - s.stock.alloy) + ' more alloy.', true);
        break;
      case 'switch':
        selected.active = !selected.active;
        rebuild();
        showPanel('entity', selected, true);
        break;
      case 'recycle':
        dismantle(selected);
        break;
      case 'inventory':
        showPanel('inventory');
        break;
      case 'atlas':
        showPanel('atlas');
        break;
      case 'tree':
        openTree();
        break;
      case 'shuttle':
        if (H.shuttle(s, val)) {
          releaseField();
          enterField();
          Sfx.cue('dock');
          toast('Shuttle arrived on ' + H.worlds[val].name);
        }
        break;
      case 'route':
        if (H.route(s, val)) {
          s.target = val;
          lab();
          save();
        }
        break;
      case 'rocket':
        lab();
        break;
      case 'frame':
      case 'blend':
        lab(action);
        break;
      case 'dimension': {
        bp[key] = H.clamp(bp[key] + val, key === 'tanks' ? 1 : 0, key === 'tanks' ? 5 : 3);
        showPanel('rocket', null, true);
        save();
        break;
      }
      case 'test':
        testTimer = 2.28;
        Sfx.cue('launch');
        refreshUI();
        break;
      case 'lock': {
        const locked = locks.filter(Boolean).length;
        if (!locks[val] && locked >= H.availableFuels(s).length - 2) {
          toast('Leave two valves unlocked to adjust the mix.', true);
          break;
        }
        locks[val] = !locks[val];
        showPanel('rocket', null, true);
        break;
      }
      case 'suggest':
        locks.length = 0;
        s.blueprint = H.suggested(s);
        lab();
        save();
        toast('Suggested frame and fuel mix loaded');
        break;
      case 'scrap':
        H.scrapFrame(s);
        lab('frame');
        save();
        toast('Frame recycled · Alloy returned');
        break;
      case 'proceed':
        if (!H.sameFrame(b.frame, bp)) {
          if (H.assemble(s)) {
            Sfx.cue('build');
            lab('blend');
            save();
          }
        } else if (tab === 'frame') lab('blend');
        else launch();
        break;
    }
  }
  function chooseTool(kind) {
    if (tool === kind) {
      place('');
      return;
    }
    if (s.stock.alloy < H.machines[kind].cost) {
      toast(
        'Need ' + (H.machines[kind].cost - s.stock.alloy) + ' more alloy. Dismantle a machine for a refund.',
        true
      );
      return;
    }
    place(kind);
  }
  document.addEventListener('click', (e) => {
    if (e.target === $('overlay')) {
      back();
      return;
    }
    const el = e.target.closest('[data-action]');
    if (!el || el.disabled) return;
    // A mouse or touch activation must leave Tab available for mouse look.
    // Keep keyboard focus when navigating UI controls with the keyboard.
    if (e.detail && mode === 'surface' && !modal && el instanceof HTMLElement) el.blur();
    runAction(el.dataset.action, el);
  });
  document.addEventListener('input', (e) => {
    if (e.target.matches('input[data-valve]') && panel === 'rocket') {
      H.setValve(s, Number(e.target.dataset.valve), Number(e.target.value), locks);
      Sfx.cue('snap');
      field.updateShip(true, true);
      UI.updateDesign(s, tab, testTimer > 0);
    }
  });
  document.addEventListener('change', (e) => {
    if (e.target.matches('input[data-valve]')) save();
  });
  document.addEventListener(
    'pointerdown',
    (e) => {
      Sfx.open();
      if (e.target.closest('#boost')) {
        boost = true;
        e.target.closest('#boost').setPointerCapture(e.pointerId);
        e.preventDefault();
      }
    },
    true
  );
  function endPress(e) {
    if (trigger?.id === e.pointerId) cancelHold();
    boost = false;
  }
  window.addEventListener('pointerup', endPress);
  window.addEventListener('pointercancel', endPress);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('pointerlockchange', () => {
    if (locked() && !onFoot()) return releaseLook();
    document.body.classList.toggle('mouse-look', locked());
    cancelHold();
    pointers.clear();
    if (!locked()) held.clear();
    if ($('look')) $('look').innerHTML = `<kbd>Tab</kbd> ${locked() ? 'Free cursor' : 'Mouse look'}`;
  });
  document.addEventListener('pointerlockerror', lockFailed);
  document.addEventListener('mousemove', (e) => {
    if (locked() && onFoot()) field.rotate(e.movementX, e.movementY, true);
  });
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType === 'touch') document.body.classList.add('touching');
      else if (e.pointerType === 'mouse') document.body.classList.remove('touching');
    },
    true
  );
  function setUpStick() {
    const el = $('stick'),
      handle = el.firstElementChild;
    function steer(e) {
      if (e.pointerId !== stick.id) return;
      const box = el.getBoundingClientRect(),
        r = box.width * 0.33;
      const dx = e.clientX - box.left - box.width / 2,
        dz = e.clientY - box.top - box.height / 2;
      const scale = Math.max(Math.hypot(dx, dz), r);
      stick.x = dx / scale;
      stick.z = dz / scale;
      handle.style.transform = `translate(${stick.x * r}px,${stick.z * r}px)`;
    }
    el.addEventListener('pointerdown', (e) => {
      if (!onFoot() || stick.id !== null) return;
      stick.id = e.pointerId;
      el.setPointerCapture(e.pointerId);
      steer(e);
    });
    el.addEventListener('pointermove', steer);
    el.addEventListener('lostpointercapture', (e) => {
      if (stick.id === e.pointerId) resetStick();
    });
  }
  $('aim').addEventListener('pointerdown', (e) => {
    if (!onFoot() || tool !== 'recycle' || e.button !== 0) return;
    $('aim').setPointerCapture(e.pointerId);
    useTool(e.pointerId);
  });
  function putAway() {
    if (tool === 'belt' && route.via.length) undoBend();
    else if (tool === 'belt' && route.source && helmet) place('belt');
    else place('');
  }
  function duplicate() {
    const m = sight()?.m;
    if (!m) return;
    if (m.kind === 'belt') place('belt');
    else if (m.kind === 'node') equip('miner');
    else if (H.machines[m.kind]) {
      equip(m.kind);
      if (tool === m.kind) {
        turn = m.turn || 0;
        field.orient(turn);
        UI.placement(s, tool, route, turn);
      }
    }
  }
  function hover(e) {
    if (mode !== 'surface' || helmet || modal || panel || e.pointerType === 'touch') return;
    const hit = field.point(e.clientX, e.clientY, !tool || tool === 'miner' || tool === 'belt');
    field.showHover(hit);
    canvas.style.cursor = tool ? 'crosshair' : hit?.m ? 'pointer' : 'grab';
  }
  function pinch() {
    const [a, b] = pointers.values();
    return { size: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }
  $('labels').addEventListener('pointerover', (e) => {
    const label = e.target.closest('.port-label');
    if (!label || tool !== 'belt') return;
    const x = Number(label.dataset.x),
      z = Number(label.dataset.z);
    field.showHover({ x, z, m: H.getAt(H.current(s), x, z) });
  });
  $('labels').addEventListener('pointerout', () => {
    if (field && !helmet) field.showHover(null);
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (mode !== 'surface' || modal) return;
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    if (onFoot()) {
      if (e.button === 1) {
        e.preventDefault();
        duplicate();
        return;
      }
      if (locked()) {
        if (e.button === 0) useTool(e.pointerId);
        if (e.button === 2) putAway();
        return;
      }
      if (e.button === 0 && tool === 'recycle') useTool(e.pointerId);
    }
    if (locked()) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      ox: e.clientX,
      oy: e.clientY,
      button: e.button,
      tool,
      drag: false,
    });
    if (pointers.size > 1) for (const p of pointers.values()) p.drag = true;
  });
  canvas.addEventListener('pointermove', (e) => {
    pointer.x = e.clientX / innerWidth - 0.5;
    pointer.y = 0.5 - e.clientY / innerHeight;
    if (mode !== 'surface' || modal) return;
    if (locked()) return;
    const p = pointers.get(e.pointerId);
    if (!p) {
      hover(e);
      return;
    }
    const multi = pointers.size >= 2;
    const before = multi ? pinch() : null;
    const dx = e.clientX - (p.drag ? p.x : p.ox),
      dy = e.clientY - (p.drag ? p.y : p.oy);
    p.x = e.clientX;
    p.y = e.clientY;
    if (!p.drag && Math.hypot(p.ox - p.x, p.oy - p.y) < 5) return;
    p.drag = true;
    if (!helmet) field.showHover(null);
    canvas.style.cursor = 'grabbing';
    if (panel === 'rocket') {
      spin += dx * 0.011;
      return;
    }
    if (helmet && !panel) {
      if (!multi) field.rotate(dx, dy);
      return;
    }
    if (multi) {
      const after = pinch();
      field.zoom(after.size / before.size);
      field.pan(after.x - before.x, after.y - before.y);
    } else if (e.shiftKey || p.button === 1) field.pan(dx, dy);
    else field.rotate(dx, dy);
  });
  function pointerUp(e) {
    const p = pointers.get(e.pointerId);
    pointers.delete(e.pointerId);
    if (mode === 'hangar' && !modal && boarding < 0 && e.type === 'pointerup') {
      if (bay.tap(e.clientX, e.clientY) === 'pod') board();
      return;
    }
    if (!p || mode !== 'surface' || modal) return;
    canvas.style.cursor = panel === 'rocket' ? 'ew-resize' : tool && !helmet ? 'crosshair' : 'grab';
    if (p.drag || e.type === 'pointercancel' || p.tool !== tool) return;
    if (p.button === 2) {
      putAway();
      return;
    }
    if (onFoot()) {
      if (p.button !== 0 || tool === 'recycle') return;
      if (!tool && e.pointerType === 'mouse' && !sight()?.m) mouseLook();
      else useTool(e.pointerId);
      return;
    }
    if (panel === 'rocket' || (helmet && panel)) {
      place('');
      return;
    }
    if (panel && panel !== 'entity') {
      place('');
      return;
    }
    const hit = field.point(e.clientX, e.clientY, !tool || tool === 'miner' || tool === 'belt');
    choose(hit);
  }
  canvas.addEventListener('pointerup', pointerUp);
  canvas.addEventListener('pointercancel', pointerUp);
  canvas.addEventListener('pointerleave', () => {
    if (field && !helmet) field.showHover(null);
  });
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (mode !== 'surface' || modal || panel === 'rocket') return;
      e.preventDefault();
      if (onFoot() && H.machines[tool]) {
        if (e.deltaY) rotateMachine(Math.sign(e.deltaY));
        return;
      }
      field.zoom(Math.exp(-H.clamp(e.deltaY, -200, 200) * 0.00136));
    },
    { passive: false }
  );
  function keyboard(e) {
    if (mode === 'pilot' && !modal && e.key !== 'Escape') {
      cockpit.key(e, held);
      return;
    }
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const key = e.key.toLowerCase();
    if (key === 'escape') {
      if (!e.repeat) escape();
      e.preventDefault();
      return;
    }
    if (modal === 'engine') {
      if (key === 'x' && !e.repeat) back();
      if (key === ' ' && !e.target.matches('button,input') && !e.repeat) {
        e.preventDefault();
        $('engine-test').click();
      }
      return;
    }
    if (modal === 'catalog') {
      if (!e.repeat) {
        if (key === 'q' || key === 'p') back();
        else if (['0', 'j', 'n'].includes(key)) equip({ 0: 'wind', j: 'geo', n: 'burner' }[key]);
        else if (/^[1-9]$/.test(key)) equip(Object.keys(H.machines)[Number(key) - 1]);
        else if (key === 'b' || key === 'f') equip(key === 'b' ? 'belt' : 'recycle');
      }
      return;
    }
    if (modal === 'tree') {
      if (key === 'k' && !e.repeat) back();
      else TechTree.navigate(s, e);
      return;
    }
    if (modal) return;
    if (
      e.target.matches('input') &&
      ['arrowright', 'arrowleft', 'arrowup', 'arrowdown', 'pageup', 'pagedown', 'home', 'end'].includes(key)
    )
      return;
    if (key === ' ' && mode === 'burn' && !e.target.matches('button:not(#boost)')) {
      e.preventDefault();
      held.add(key);
      return;
    }
    if (key === ' ' && mode === 'surface' && !panel && (!e.target.matches('button') || helmet)) {
      e.preventDefault();
      if (!e.repeat) field.jump();
      return;
    }
    if (e.target.matches('button') && [' ', 'enter'].includes(key)) return;
    if (key === 'tab') {
      if (onFoot() && !e.shiftKey && (locked() || !e.target.matches('button:focus-visible'))) {
        e.preventDefault();
        if (!e.repeat) mouseLook();
      }
      return;
    }
    if (e.repeat) return;
    Sfx.open();
    held.add(key);
    if (key === 'l' && (mode === 'menu' || mode === 'surface')) school(Math.max(0, s.world));
    else if (key === 'm') runAction('sound', $('sound'));
    else if (mode === 'menu' && (key === 'enter' || key === ' ')) {
      e.preventDefault();
      runAction('start', $('start'));
    } else if (mode === 'hangar' && (key === 'enter' || key === ' ')) {
      e.preventDefault();
      board();
    } else if ((mode === 'undock' || mode === 'drop') && (key === 'enter' || key === ' ')) {
      skipDrop();
    } else if ((mode === 'menu' || mode === 'hangar') && key === 'h') manual();
    else if (mode === 'surface') {
      if (/^[1-9]$/.test(key)) chooseTool(Object.keys(H.machines)[Number(key) - 1]);
      if (key === 'p') buildMenu(true);
      if (key === 'x') openEngine();
      if (['0', 'j', 'n'].includes(key)) chooseTool({ 0: 'wind', j: 'geo', n: 'burner' }[key]);
      if (key === 'b') place(tool === 'belt' ? '' : 'belt');
      if (key === 'f' && onFoot()) place(tool === 'recycle' ? '' : 'recycle');
      if (key === 'q') {
        if (tool === 'belt' && route.source) runAction('raise', $('placement'));
        else if (helmet && !H.machines[tool]) buildMenu();
        else rotateMachine();
      }
      if (key === 'backspace' && tool === 'belt') {
        e.preventDefault();
        undoBend();
      }
      if (key === 'v') toggleCamera();
      if (key === 'e' && !panel) {
        if (helmet) useTool('e');
        else choose(sight());
      }
      if (key === 'r') {
        if (panel === 'rocket') place('');
        else lab();
      }
      if (key === 'g') {
        if (panel === 'atlas') place('');
        else showPanel('atlas');
      }
      if (key === 'i') {
        if (panel === 'inventory') place('');
        else showPanel('inventory');
      }
      if (key === 'c') {
        if (onFoot()) runAction('guide', $('objective'));
        else field.center();
      }
      if (key === 'h') manual();
      if (key === 'k') openTree();
      if (key === 't') runAction('speed', $('time-rate'));
      if (key === '+' || key === '=') field.zoom(1.22);
      if (key === '-') field.zoom(0.82);
    }
  }
  window.addEventListener('keydown', keyboard);
  window.addEventListener('keyup', (e) => {
    const key = e.key.toLowerCase();
    held.delete(key);
    if (trigger?.id === key) cancelHold();
  });
  function interruptPilot() {
    held.clear();
    if (mode === 'pilot' && !modal) {
      cockpit.stop();
      if (mission.state.status === 'flying') settings();
    }
  }
  window.addEventListener('blur', () => {
    interruptPilot();
    releaseLook();
    boost = false;
    pointers.clear();
  });
  window.addEventListener('resize', resize);
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      interruptPilot();
      releaseLook();
      save();
      Sfx.engine(0);
      held.clear();
      boost = false;
    }
    last = performance.now();
  });
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    save();
    message('Graphics paused. Waiting for the browser to restore WebGL.');
  });
  canvas.addEventListener('webglcontextrestored', () => location.reload());
  function tick(dt) {
    if (
      mode === 'menu' ||
      mode === 'won' ||
      (modal && modal !== 'tree' && modal !== 'engine') ||
      document.hidden
    )
      return;
    if (mode === 'hangar') {
      if (boarding >= 0) {
        boarding += dt / (prefs.still ? 0.135 : 1.075);
        if (boarding >= 1) undock();
      }
      return;
    }
    if (s.world >= 0 && !mission?.practice) {
      accumulator += dt * speed;
      while (accumulator >= 0.1) {
        H.tick(s, 0.1);
        accumulator -= 0.1;
      }
    }
    if (mode === 'pilot') {
      pilotTick(dt);
      return;
    }
    if (mode === 'surface') {
      saveTimer += dt;
      uiTimer += dt;
      if (saveTimer >= 4) save();
      if (uiTimer > 0.134) {
        uiTimer = 0;
        refreshUI();
      }
      if (testTimer > 0) testTimer = Math.max(0, testTimer - dt);
      if (workshop) {
        workshop.tick(dt);
        Sfx.engine(workshop.firing() ? 0.52 : 0);
        return;
      }
      let engine = 0;
      if (!modal && testTimer > 0) engine = 0.5;
      else if (!modal && helmet && !panel) {
        const b = H.current(s),
          p = H.power(s, b);
        for (const m of b.buildings) {
          if (!H.cycleTime(m) || H.machineState(s, b, m, p) !== 'Producing') continue;
          const distance = Math.hypot(m.x - b.pilot.x, m.z - b.pilot.z);
          engine = Math.max(engine, 0.066 * Math.max(0, 1 - distance / 3.6));
        }
      }
      Sfx.engine(engine);
    } else travelTick(dt);
  }
  let last = performance.now();
  function frame(now) {
    const dt = H.clamp((now - last) / 1000, 0, 0.18);
    last = now;
    if (!modal && !document.hidden) clock += dt;
    tick(dt);
    if (workshop) {
      requestAnimationFrame(frame);
      return;
    }
    const aspect = innerWidth / innerHeight,
      t = clock,
      progress = duration > 0 ? phase / duration : 0;
    let shot;
    if (mode === 'menu' || mode === 'won') {
      orbital.update(t, aspect, pointer, prefs.still || mode === 'won');
      shot = orbital;
    } else if (mode === 'pilot') {
      shot = space;
    } else if (mode === 'hangar') {
      const keys = [
        Number(held.has('d') || held.has('arrowright')) - Number(held.has('a') || held.has('arrowleft')),
        Number(held.has('s') || held.has('arrowdown')) - Number(held.has('w') || held.has('arrowup')),
      ];
      bay.update(t, modal ? 0 : dt, aspect, keys, prefs.still, boarding);
      shot = bay;
    } else if (mode === 'undock' || mode === 'burn') {
      space.update(t, aspect, progress, boost || held.has(' '), prefs.still);
      shot = space;
    } else {
      const keys =
        modal || panel
          ? [0, 0]
          : [
              stick.x +
                Number(held.has('d') || held.has('arrowright')) -
                Number(held.has('a') || held.has('arrowleft')),
              stick.z +
                Number(held.has('s') || held.has('arrowdown')) -
                Number(held.has('w') || held.has('arrowup')),
              held.has('shift'),
            ];
      const preview = panel === 'rocket';
      field.update(t, dt, {
        keys,
        preview,
        spin,
        burn: testTimer > 0 ? 0.72 : 0,
        paused: !!modal,
        still: prefs.still,
        drop: mode === 'drop' ? progress : -1,
        launch: mode === 'ascent' ? progress : -1,
        panel: panel ? $('panel').offsetWidth + 18 : 0,
      });
      if (mode === 'surface') {
        updateLabels(field, !panel);
        if (helmet) progressHold(updateAim(), now);
      }
      shot = field;
    }
    renderer.render(shot.scene, shot.camera);
    if (onFoot() && tool) {
      const moving = !!(
        stick.x ||
        stick.z ||
        ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].some((k) => held.has(k))
      );
      projector.render(renderer, dt, t, aspect, screenTint, moving, prefs.still);
    }
    requestAnimationFrame(frame);
  }
  resize();
  preferences();
  menu();
  requestAnimationFrame(frame);
})();
