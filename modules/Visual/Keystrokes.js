(() => {
  'use strict';

  const GAME_ORIGIN = 'https://www.bilibilitoy.com';
  const keys = {
    w: false,
    a: false,
    s: false,
    d: false,
    space: false,
    playing: false
  };

  function isGameSource(source) {
    for (const frame of document.querySelectorAll('iframe')) {
      if (
        frame.src.startsWith(`${GAME_ORIGIN}/toy/potatoepic/`) &&
        frame.contentWindow === source
      ) {
        return true;
      }
    }

    return false;
  }

  window.addEventListener('message', (event) => {
    if (event.origin !== GAME_ORIGIN || !isGameSource(event.source)) {
      return;
    }

    const data = event.data;

    if (!data || data.channel !== 'rise-input' || data.type !== 'state') {
      return;
    }

    keys.w = Boolean(data.w);
    keys.a = Boolean(data.a);
    keys.s = Boolean(data.s);
    keys.d = Boolean(data.d);
    keys.space = Boolean(data.space);
    keys.playing = Boolean(data.playing);

    if (!window.__RISE_HUD__) {
      window.__RISE_HUD__ = { fps: 0, bps: 0, nametags: [] };
    }

    window.__RISE_HUD__.keys = keys;
  });

  register({
    name: 'Key Strokes',
    desc: 'Displays key strokes',
    cat: 'Visual',
    nm: { l: 'keystrokes', ls: 'key strokes', n: 'Key Strokes', ns: 'Keystrokes' },
    disp: '',
    settings: [
      { t: 'b', n: 'Space', d: 'Whether or not to show the Space key', v: 1 }
    ],
    renderOrder: 0,
    onEnable() {}
  });
})();
