(() => {
  'use strict';

  if (location.hostname === 'www.bilibilitoy.com' && location.pathname.startsWith('/toy/potatoepic/')) {
    return;
  }

  const stale = HUD_LAYOUT.BPSCounter;

  if (typeof hudElement === 'function' && stale && stale.x === 200 && stale.y === 226) {
    stale.y = 246;
    hudSave();
  }

  if (typeof hudElement === 'function' && !HUD_LAYOUT.BPSCounter) {
    const seed = hudElement('BPSCounter', 200, 246, 70, 21);
    HUD_LAYOUT['BPSCounter'] = { x: seed.x, y: seed.y };
    hudSave();
  }

  register({
    name: 'BPS Counter',
    desc: 'Displays your blocks per second',
    cat: 'Visual',
    nm: { l: 'bpscounter', ls: 'bps counter', n: 'BPS Counter', ns: 'BPS Counter' },
    disp: '',
    settings: [
      { t: 'b', n: 'Title', d: 'Whether or not to show the title.', v: 0 }
    ],
    renderOrder: 31,
    onEnable() {}
  });
})();
