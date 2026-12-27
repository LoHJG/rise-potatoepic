(() => {
  'use strict';

  const CHANNEL = 'rise-player';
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
    const module = getMod('God Mode');

    if (!module) {
      return;
    }

    const now = performance.now();
    const config = {
      channel: CHANNEL,
      type: 'config',
      module: 'godmode',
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
    name: 'God Mode',
    desc: 'Prevents people from damaging you on some servers',
    cat: 'Player',
    nm: { l: 'godmode', ls: 'god mode', n: 'GodMode', ns: 'God Mode' },
    disp: 'Mode',
    settings: [
      { t: 'e', n: 'Mode', d: 'Select the god mode mode.', v: 0, vals: ['Vanilla', 'NoPacket'] }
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
    let hook = null;

    function isStatePacket(object) {
      if (!object || typeof object !== 'object' || Array.isArray(object)) {
        return false;
      }

      if (object.t === 's') {
        return true;
      }

      const keys = Object.keys(object);

      if (!keys.length) {
        return false;
      }

      const first = object[keys[0]];

      if (first === 's') {
        return true;
      }

      if (typeof first !== 'string' || keys.length < 8) {
        return false;
      }

      const numeric = (value) => typeof value === 'number' && Number.isFinite(value);
      const position = object[keys[3]];

      if (
        !numeric(object[keys[1]]) ||
        !numeric(object[keys[2]]) ||
        !Array.isArray(position) ||
        position.length !== 3 ||
        !position.every(numeric) ||
        !numeric(object[keys[4]]) ||
        !numeric(object[keys[5]]) ||
        typeof object[keys[6]] !== 'boolean'
      ) {
        return false;
      }

      for (let index = 7; index < keys.length - 1; index += 1) {
        const next = object[keys[index + 1]];

        if (numeric(object[keys[index]]) && (typeof next === 'string' || next === null)) {
          return true;
        }
      }

      return false;
    }

    function decodePayload(value) {
      if (typeof value !== 'string') {
        return value;
      }

      try {
        return JSON.parse(value);
      } catch {
        return null;
      }
    }

    function isStateSend(data) {
      if (typeof data !== 'string') {
        return false;
      }

      let parsed;

      try {
        parsed = JSON.parse(data);
      } catch {
        return false;
      }

      if (!parsed || typeof parsed !== 'object') {
        return false;
      }

      if (Array.isArray(parsed)) {
        for (const entry of parsed.slice(0, 2)) {
          if (isStatePacket(decodePayload(entry))) {
            return true;
          }
        }

        return false;
      }

      return isStatePacket(parsed);
    }

    function installPacketFilter() {
      const proto = window.WebSocket && window.WebSocket.prototype;

      if (!proto || typeof proto.send !== 'function' || proto.send.__riseNoPacket) {
        return;
      }

      const nativeSend = proto.send;
      const wrapped = function riseNoPacketSend(data) {
        if (enabled && mode === 'NoPacket' && isStateSend(data)) {
          return undefined;
        }

        return nativeSend.apply(this, arguments);
      };

      Object.defineProperty(wrapped, '__riseNoPacket', { value: true });
      proto.send = wrapped;
    }

    installPacketFilter();

    function maxHealth(player) {
      const value = Number(player?.maxHealth ?? player?.maxHp ?? player?.maxHealthValue ?? 20);
      return Math.max(1, Number.isFinite(value) ? value : 20);
    }

    function active(game, player) {
      return Boolean(
        enabled &&
        game &&
        game.player === player &&
        game.state === 'play' &&
        player &&
        !player.dead &&
        !(Number(player.deathTime) > 0)
      );
    }

    function protectHealth(game, player) {
      const own = Object.getOwnPropertyDescriptor(player, 'health');

      if ((own && !own.configurable) || (!own && !Object.isExtensible(player))) {
        return null;
      }

      let source = own;
      let proto = player;

      while (!source && (proto = Object.getPrototypeOf(proto))) {
        source = Object.getOwnPropertyDescriptor(proto, 'health');
      }

      if (!source) {
        return null;
      }

      const data = Object.hasOwn(source, 'value');

      if (
        (data && (!own || !source.writable || !Number.isFinite(source.value))) ||
        (!data && (typeof source.get !== 'function' || typeof source.set !== 'function'))
      ) {
        return null;
      }

      let value = source.value;
      const get = function godModeHealthGet() {
        return data ? value : Reflect.apply(source.get, this, []);
      };
      const set = function godModeHealthSet(next) {
        if (this !== player) {
          if (!data) {
            return Reflect.apply(source.set, this, [next]);
          }

          Object.defineProperty(this, 'health', {
            value: next,
            writable: true,
            configurable: true,
            enumerable: true
          });
          return;
        }

        const current = get.call(player);

        if (
          typeof next === 'number' &&
          Number.isFinite(current) &&
          next < current &&
          active(game, player)
        ) {
          return;
        }

        if (data) {
          value = next;
        } else {
          Reflect.apply(source.set, player, [next]);
        }
      };

      Object.defineProperty(player, 'health', {
        get,
        set,
        configurable: true,
        enumerable: source.enumerable
      });

      return () => {
        const descriptor = Object.getOwnPropertyDescriptor(player, 'health');

        if (descriptor?.get !== get || descriptor?.set !== set) {
          return;
        }

        if (!own) {
          delete player.health;
        } else {
          Object.defineProperty(player, 'health', data ? { ...own, value } : own);
        }
      };
    }

    function protectDamage(game, player, key) {
      const original = player[key];
      const before = Object.getOwnPropertyDescriptor(player, key);

      if (
        typeof original !== 'function' ||
        (before && (!Object.hasOwn(before, 'value') || !before.writable)) ||
        (!before && !Object.isExtensible(player))
      ) {
        return null;
      }

      const wrapper = function godModeDamage(...args) {
        const first = args[0];
        const amount = typeof first === 'number' ? first : first?.amount ?? first?.damage ?? args[1];

        if (this === player && typeof amount === 'number' && amount > 0 && active(game, player)) {
          return false;
        }

        return Reflect.apply(original, this, args);
      };

      try {
        Object.defineProperty(wrapper, '__riseGodModeDamage', { value: true });

        if (typeof window.__riseNativeSource === 'function') {
          window.__riseNativeSource(wrapper, original);
        }
      } catch {

      }

      Object.defineProperty(player, key, before
        ? { ...before, value: wrapper }
        : { value: wrapper, writable: true, configurable: true });

      return () => {
        if (player[key] !== wrapper) {
          return;
        }

        if (before) {
          Object.defineProperty(player, key, before);
        } else {
          delete player[key];
        }
      };
    }

    function reconcile(game) {
      const player = game?.player;
      const shouldProtect = Boolean(
        enabled &&
        game?.state === 'play' &&
        player &&
        !player.dead &&
        !(Number(player.deathTime) > 0) &&
        Number.isFinite(player.health)
      );

      if (hook && (hook.game !== game || hook.player !== player)) {
        const old = hook;
        hook = null;

        for (const undo of old.cleanup.reverse()) {
          try {
            undo();
          } catch {

          }
        }
      }

      if (!hook && game && player) {
        const cleanup = [];

        try {
          const undo = protectHealth(game, player);

          if (undo) {
            cleanup.push(undo);
          }
        } catch {

        }

        for (const name of ['hurt', 'takeDamage']) {
          try {
            const undo = protectDamage(game, player, name);

            if (undo) {
              cleanup.push(undo);
            }
          } catch {

          }
        }

        if (cleanup.length) {
          hook = { game, player, cleanup };
        }
      }

      if (!shouldProtect || !hook) {
        return;
      }

      try {
        const full = maxHealth(player);

        if (player.health < full) {
          player.health = full;
        }
      } catch {

      }
    }

    bridge.onConfig(CHANNEL, (data) => {
      if (data.type !== 'config' || data.module !== 'godmode') {
        return;
      }

      enabled = Boolean(data.enabled);
      mode = data.mode === 'NoPacket' ? 'NoPacket' : 'Vanilla';
      reconcile(window.game);
    });

    setInterval(() => {
      reconcile(window.game);
    }, 250);
  }
})();
