(() => {
  'use strict';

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
