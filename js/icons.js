(function (root) {
  'use strict';
  const glyphs = {
    helmet:
      '<path d="M3 15v-4a9 9 0 0 1 18 0v4l-3 4H6zM7 20v2h10v-2"/><rect x="6" y="7" width="12" height="8" rx="3"/><path d="M9 10h2"/>',
    fork: '<path d="M12 21v-9m0 1 8-6m-8 6L4 7m11 0h5v5M4 12V7h5M12 9V2"/>',
    conveyor:
      '<rect x="2" y="13" width="20" height="7" rx="3.5"/><path d="M7 13V5h10v8m-5-8v3M6 16.5h.1m5.9 0h.1m5.9 0h.1"/>',
    atom: '<g stroke-width="1.55"><ellipse cx="12" cy="12" rx="11" ry="4.2"/><ellipse cx="12" cy="12" rx="11" ry="4.2" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="11" ry="4.2" transform="rotate(-60 12 12)"/></g><circle cx="12" cy="12" r="1.85" fill="currentColor" stroke="none"/>',
    rocket:
      '<path d="M9 15 6 12c2-5 8-10 15-10 0 7-5 13-10 15zM6 12l-4-1 4-4 5-1m0 11 1 5 4-4 1-6M7 17l-4 4m0-4-1 1m5 3-1 1"/><circle cx="15" cy="8" r="2"/>',
    fast: '<path d="m5 6 6 6-6 6m8-12 6 6-6 6" stroke-width="3"/>',
    sound: '<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
    mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
    book: '<path d="M3 5q4-2 9 1 5-3 9-1v14q-4-2-9 1-5-3-9-1zM12 6v14M6 9l3 .4m-3 3 3 .4M15 9.4l3-.4m-3 3.8 3-.4"/>',
    gear: '<path d="m10 2-.5 2.2-2.1 1.2-2.2-.7-2.4 4.2 1.7 1.5v3.1L2.8 15l2.4 4.2 2.2-.7 2.1 1.3L10 22h4l.5-2.2 2.1-1.3 2.2.7 2.4-4.2-1.7-1.5v-3.1l1.7-1.5-2.4-4.2-2.2.7-2.1-1.2L14 2z"/><circle cx="12" cy="12" r="3.25"/>',
    station:
      '<path d="M9.5 9.5 11 6h2l1.5 3.5v5L13 18h-2l-1.5-3.5zM1 6h5v12H1zm17 0h5v12h-5zM1 10h5m-5 4h5m12-4h5m-5 4h5M6 12h3m6 0h3M12 3v3m0 12v3" stroke-width="1.65" transform="rotate(-25 12 12)"/>',
    play: '<path fill="currentColor" d="M6 4v16l14-8z"/>',
    pause: '<path fill="currentColor" d="M6 4h3v16H6zm9 0h3v16h-3z"/>',
    close: '<path d="M5 5l14 14M19 5 5 19"/>',
    check: '<path d="m4 12 5 5L20 6" stroke-width="3"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    minus: '<path d="M5 12h14"/>',
    right: '<path d="m9 5 7 7-7 7"/>',
    left: '<path d="m15 5-7 7 7 7"/>',
    arrow: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
    focus: '<path d="M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4"/><circle cx="12" cy="12" r="4"/>',
    flash: '<path fill="currentColor" d="M14 2 4 14h7l-1 8L20 9h-7z"/>',
    flag: '<path d="M5 21V3m0 1c4-4 10 4 15 0v10c-5 4-11-4-15 0"/>',
    planet: '<circle cx="12" cy="12" r="7"/><path d="M5.5 12c-6 5-6.5 9.5 8.5 2S21 5 18 7"/>',
    target:
      '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 3-3 2.5-3 5m0 3h.1"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
    unlock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0m-4 8v2"/>',
    fuel: '<path d="M12 2c-2 5-7.5 9-7.5 13A7.5 7.5 0 0 0 19.5 15c0-4-5.5-8-7.5-13Z"/><path d="M8 15q0 3 3 3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.5"/>',
    recycle: '<path d="m6 8 5-6 3 5m4 2 4 8h-7M10 17H2l3-6m3-2-3 2-2-3m12-4-1 3-3-1m6 8-3 3 3 3"/>',
    upgrade: '<path d="m4 13 8-8 8 8M4 20l8-8 8 8"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l5 2"/>',
    reset: '<path d="M4 9a8.5 8.5 0 1 1 0 7m0-13v6h6"/>',
  };
  function icon(name) {
    return `<svg class="icon i-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[name] || ''}</svg>`;
  }
  document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
  root.icon = icon;
})(window);
