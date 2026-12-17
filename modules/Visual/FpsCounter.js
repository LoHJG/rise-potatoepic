(() => {
  'use strict';

  if (location.hostname === 'www.bilibilitoy.com' && location.pathname.startsWith('/toy/potatoepic/')) {
    return;
  }

  if (!window.__RISE_HUD__) {
    window.__RISE_HUD__ = { fps: 0, bps: 0, nametags: [] };
  }

  if (typeof hudElement === 'function' && !HUD_LAYOUT.FPSCounter) {
    const seed = hudElement('FPSCounter', 200, 200, 60, 21);
    HUD_LAYOUT['FPSCounter'] = { x: seed.x, y: seed.y };
    hudSave();
  }

  register({
    name: 'FPS Counter',
    desc: 'Displays your frames per second',
    cat: 'Visual',
    nm: { l: 'fpscounter', ls: 'fps counter', n: 'FPS Counter', ns: 'FPS Counter' },
    disp: '',
    settings: [
      { t: 'b', n: 'Title', d: 'Whether or not to show the title.', v: 0 }
    ],
    renderOrder: 30,
    onRender() {},
    onEnable() {}
  });
})();
