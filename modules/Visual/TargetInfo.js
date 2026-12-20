(() => {
  'use strict';

  const MODES = ['BMS', 'Compact', 'Modern', 'Novoline', 'Godly', 'Creida Modern', 'Exhibition', 'Wurst'];
  const HIDE = '!EQ(G("Mode"),"Modern") && !EQ(G("Mode"),"Creida Modern")';

  register({
    name: 'Target Info',
    desc: 'Displays information about the entity you are fighting',
    cat: 'Visual',
    nm: { l: 'targetinfo', ls: 'target info', n: 'TargetInfo', ns: 'Target Info' },
    disp: 'Mode',
    settings: [
      { t: 'e', n: 'Mode', d: 'The style of the target info', v: MODES.indexOf('Modern'), vals: MODES },
      { t: 'b', n: 'Follow Player', d: 'Follows the target on screen', v: 0 },
      { t: 'b', n: 'Particles', d: 'Particles when the target is hit', v: 1, e: HIDE },
      { t: 'e', n: 'Background Mode', d: 'The background style', v: 0, vals: ['Glass', 'Tint', 'Solid'], e: HIDE }
    ],
    renderOrder: 2,
    onEnable() {}
  });
})();
