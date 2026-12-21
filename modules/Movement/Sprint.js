(() => {
  'use strict';

  const CHANNEL = 'rise-movement';
  const GAME_ORIGIN = 'https://www.bilibilitoy.com';
  const HEARTBEAT_MS = 500;

  if (location.hostname === 'www.bilibilitoy.com' && location.pathname.startsWith('/toy/potatoepic/')) {
    bootGame();
    return;
  }

  let lastSentAt = 0;
  let lastSentKey = '';

  function findGameFrame() {
    for (const frame of document.querySelectorAll('iframe')) {
      if (frame.src.startsWith(`${GAME_ORIGIN}/toy/potatoepic/`)) {
        return frame;
      }
    }

    return null;
  }

  function setting(module, name, fallback) {
    const entry = module.settings.find((value) => value.n === name);
    return entry ? entry.v : fallback;
  }

  function syncConfig() {
    const module = getMod('Sprint');

    if (!module) {
      return;
    }

    const now = performance.now();
    const config = {
      channel: CHANNEL,
      type: 'config',
      module: 'sprint',
      enabled: Boolean(module.on),
      legit: Boolean(setting(module, 'Legit', 1))
    };
    const key = JSON.stringify(config);

    if (key === lastSentKey && now - lastSentAt < HEARTBEAT_MS) {
      return;
    }

    const frame = findGameFrame();

    if (!frame?.contentWindow) {
      return;
    }

    frame.contentWindow.postMessage(config, GAME_ORIGIN);
    lastSentKey = key;
    lastSentAt = now;
  }

  register({
    game: 'potatoepic',
    name: 'Sprint',
    desc: 'Makes you sprint',
    cat: 'Movement',
    nm: { l: 'sprint', ls: 'sprint', n: 'Sprint', ns: 'Sprint' },
    disp: '',
    settings: [
      { t: 'b', n: 'Legit', d: 'Whether or not to only hold the sprint key.', v: 1 }
    ],
    onRender: syncConfig,
    onEnable() {
      lastSentAt = 0;
      lastSentKey = '';
      syncConfig();
    }
  });

  setInterval(syncConfig, 250);

  document.addEventListener('rise:module-toggle', (event) => {
    if (event.detail?.name !== 'Sprint') {
      return;
    }

    lastSentAt = 0;
    lastSentKey = '';
    syncConfig();
  });

  function bootGame() {
    let attempts = 0;

    function start() {
      const bridge = window.RiseGame;

      if (!bridge) {
        if (attempts++ < 100) {
          setTimeout(start, 25);
        }

        return;
      }

      installGame(bridge);
    }

    start();
  }

  function installGame(bridge) {
    let enabled = false;
    let legit = true;
    let lastSprintInput = false;
    let lastPlayer = null;

    function restoreSprint(game) {
      const player = lastPlayer || game?.player;

      if (!player) {
        return;
      }

      try {
        player.sprinting = Boolean(lastSprintInput);
      } catch {

      }
    }

    function canOmniSprint(player, fwd, strafe) {
      return Boolean(
        enabled &&
        !legit &&
        (Math.abs(fwd) > 0.001 || Math.abs(strafe) > 0.001) &&
        !player.sneaking &&
        !player.collidedH &&
        !(player.useT > 0 && player.usingItem)
      );
    }

    function installHooks(game) {
      const player = game?.player;

      if (!player) {
        return;
      }

      if (!player.__riseSprintTickHooked && typeof player.tick === 'function') {
        player.__riseSprintTickHooked = true;
        const originalTick = player.tick;

        const wrappedTick = function riseSprintTick(input) {
          if (!enabled || this !== game.player || game.state !== 'play') {
            return originalTick.apply(this, arguments);
          }

          if (input && typeof input === 'object') {
            lastSprintInput = Boolean(input.sprint);
            input.sprint = true;
            lastPlayer = this;
          }

          return originalTick.apply(this, arguments);
        };

        Object.defineProperty(wrappedTick, '__riseSprintTick', { value: true });
        player.tick = wrappedTick;
      }

      if (!player.__riseSprintTravelHooked && typeof player.travel === 'function') {
        player.__riseSprintTravelHooked = true;
        const originalTravel = player.travel;

        const wrappedTravel = function riseSprintTravel(fwd, strafe, speed, jump) {
          if (
            !enabled ||
            legit ||
            this !== game.player ||
            game.state !== 'play' ||
            !canOmniSprint(this, Number(fwd) || 0, Number(strafe) || 0)
          ) {
            return originalTravel.apply(this, arguments);
          }

          const already = Boolean(this.sprinting);
          this.sprinting = true;
          this.airSpeed = 0.026;
          const scaled = already ? speed : (Number(speed) || 0) * 1.3;
          const result = originalTravel.call(this, fwd, strafe, scaled, jump);
          this.sprinting = true;
          return result;
        };

        Object.defineProperty(wrappedTravel, '__riseSprintTravel', { value: true });
        player.travel = wrappedTravel;
      }
    }

    bridge.onConfig(CHANNEL, (data) => {
      if (data.type !== 'config' || data.module !== 'sprint') {
        return;
      }

      const next = Boolean(data.enabled);

      if (enabled && !next) {
        restoreSprint(window.game);
      }

      enabled = next;
      legit = data.legit !== false;
      installHooks(window.game);
    });

    installHooks(window.game);
    setInterval(() => installHooks(window.game), 500);
  }
})();
