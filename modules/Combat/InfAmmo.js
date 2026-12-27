(() => {
  'use strict';

  const CHANNEL = 'rise-combat';
  const GAME_ORIGIN = 'https://www.bilibilitoy.com';
  const HEARTBEAT_MS = 500;

  if (location.hostname === 'www.bilibilitoy.com' && location.pathname.startsWith('/toy/potatoepic/')) {
    bootGame();
    return;
  }

  let lastSentKey = '';
  let lastSentAt = 0;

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

  function modeName(module) {
    const entry = module.settings.find((value) => value.n === 'Mode');
    const index = Number(setting(module, 'Mode', 0)) || 0;
    return entry && Array.isArray(entry.vals) && entry.vals[index] ? String(entry.vals[index]) : 'Vanilla';
  }

  function syncConfig() {
    const module = getMod('Inf Ammo');

    if (!module) {
      return;
    }

    const now = performance.now();
    const config = {
      channel: CHANNEL,
      type: 'config',
      module: 'infammo',
      enabled: Boolean(module.on),
      mode: modeName(module)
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
    name: 'Inf Ammo',
    desc: 'Infinite magazine and reserve ammunition.',
    cat: 'Combat',
    nm: { l: 'infammo', ls: 'inf ammo', n: 'InfAmmo', ns: 'Inf Ammo' },
    disp: 'Mode',
    settings: [
      { t: 'e', n: 'Mode', d: 'Select the infinite ammo mode.', v: 0, vals: ['Vanilla', 'NoPacket'] }
    ],
    onRender: syncConfig,
    onEnable() {
      lastSentAt = 0;
      lastSentKey = '';
      syncConfig();
    }
  });

  setInterval(syncConfig, 250);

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
    let mode = 'Vanilla';
    let setRoundsWrapped = false;
    let ammoCountWrapped = false;
    let takeAmmoWrapped = false;

    function isWireType(value) {
      return typeof value === 'string' && value.length === 3;
    }

    function isFirePacket(object) {
      if (!object || typeof object !== 'object' || Array.isArray(object)) {
        return false;
      }

      if (Object.prototype.hasOwnProperty.call(object, 't') && typeof object.t === 'string') {
        return object.t === 'f';
      }

      const keys = Object.keys(object);

      if (!keys.length) {
        return false;
      }

      const values = keys.map((key) => object[key]);
      const stringValue = values.some((value) => isWireType(value));
      const numberValue = values.some((value) => typeof value === 'number' && Number.isFinite(value));

      if (keys.length === 2) {
        return stringValue && numberValue;
      }

      if (keys.length !== 3 || !stringValue || !numberValue) {
        return false;
      }

      const shot = values.find((value) => value && typeof value === 'object' && !Array.isArray(value));

      if (!shot) {
        return false;
      }

      const shotValues = Object.values(shot);
      const numeric = (value) => typeof value === 'number' && Number.isFinite(value);
      const vector = (value) => Array.isArray(value) && value.length === 3 && value.every(numeric);
      const hasOrigin = shotValues.some(vector);
      const hasDirs = shotValues.some((value) => Array.isArray(value) && value.length > 0 && value.length <= 16 && value.every(vector));
      const numericCount = shotValues.filter(numeric).length;

      return hasOrigin && hasDirs && numericCount >= 3;
    }

    function containsFirePacket(value, depth) {
      if (!value || depth > 4) {
        return false;
      }

      if (typeof value === 'string') {
        let parsed;

        try {
          parsed = JSON.parse(value);
        } catch {
          return false;
        }

        return containsFirePacket(parsed, depth + 1);
      }

      if (Array.isArray(value)) {
        for (const entry of value) {
          if (containsFirePacket(entry, depth + 1)) {
            return true;
          }
        }

        return false;
      }

      if (typeof value !== 'object') {
        return false;
      }

      if (isFirePacket(value)) {
        return true;
      }

      for (const entry of Object.values(value)) {
        if (entry && typeof entry === 'object' && containsFirePacket(entry, depth + 1)) {
          return true;
        }
      }

      return false;
    }

    function isFireSend(data) {
      if (typeof data !== 'string') {
        return false;
      }

      let parsed;

      try {
        parsed = JSON.parse(data);
      } catch {
        return false;
      }

      return containsFirePacket(parsed, 0);
    }

    function wrapSendTarget(proto, marker, label) {
      if (!proto || typeof proto.send !== 'function' || proto.send[marker]) {
        return;
      }

      const nativeSend = proto.send;
      const wrapped = function riseInfAmmoNoPacketSend(data) {
        if (enabled && mode === 'NoPacket' && isFireSend(data)) {
          return undefined;
        }

        return nativeSend.apply(this, arguments);
      };

      Object.defineProperty(wrapped, marker, { value: true });
      Object.defineProperty(wrapped, '__riseInfAmmoLabel', { value: label });
      proto.send = wrapped;
    }

    function installPacketFilter() {
      wrapSendTarget(window.WebSocket && window.WebSocket.prototype, '__riseInfAmmoWsFilter', 'WebSocket');
      wrapSendTarget(window.RTCDataChannel && window.RTCDataChannel.prototype, '__riseInfAmmoRtcFilter', 'RTCDataChannel');
    }

    function installWrappers() {
      const xz = window.XZ;

      if (!xz) {
        return;
      }

      if (!setRoundsWrapped && typeof xz.setRounds === 'function') {
        const originalSetRounds = xz.setRounds;
        const wrappedSetRounds = function infAmmoSetRounds(item, rounds) {
          if (enabled && xz.isGun(item)) {
            return originalSetRounds.call(this, item, xz.cap(item));
          }

          return originalSetRounds.call(this, item, rounds);
        };

        Object.defineProperty(wrappedSetRounds, '__riseInfAmmoRounds', { value: true });
        xz.setRounds = wrappedSetRounds;
        setRoundsWrapped = true;
      }

      if (!ammoCountWrapped && typeof xz.ammoCount === 'function') {
        const originalAmmoCount = xz.ammoCount;
        const wrappedAmmoCount = function infAmmoCount(...args) {
          if (enabled) {
            return 9999;
          }

          return originalAmmoCount.apply(this, args);
        };

        Object.defineProperty(wrappedAmmoCount, '__riseInfAmmoCount', { value: true });
        xz.ammoCount = wrappedAmmoCount;
        ammoCountWrapped = true;
      }

      if (!takeAmmoWrapped && typeof xz.takeAmmo === 'function') {
        const originalTakeAmmo = xz.takeAmmo;
        const wrappedTakeAmmo = function infAmmoTakeAmmo(player, ammo, count) {
          if (enabled) {
            return Math.max(0, Number(count) || 0);
          }

          return originalTakeAmmo.apply(this, arguments);
        };

        Object.defineProperty(wrappedTakeAmmo, '__riseInfAmmoTake', { value: true });
        xz.takeAmmo = wrappedTakeAmmo;
        takeAmmoWrapped = true;
      }
    }

    installWrappers();
    installPacketFilter();

    bridge.onConfig(CHANNEL, (data) => {
      if (data.type !== 'config' || data.module !== 'infammo') {
        return;
      }

      enabled = Boolean(data.enabled);
      mode = data.mode === 'NoPacket' ? 'NoPacket' : 'Vanilla';
      installWrappers();
      installPacketFilter();
    });

    bridge.onBeforePlayerUpdate(() => {
      if (!enabled) {
        return;
      }

      const xz = window.XZ;
      const player = window.game?.player;
      const held = player?.inv?.held;

      if (xz && held && xz.isGun(held)) {
        xz.setRounds(held, xz.cap(held));
      }
    }, 15);

    setInterval(() => {
      installWrappers();
      installPacketFilter();
    }, 500);
  }
})();
