(() => {
  'use strict';

  const CHANNEL = 'rise-hotbar';
  const GAME_ORIGIN = 'https://www.bilibilitoy.com';
  const GAME_PREFIX = '/toy/potatoepic/';
  const PARENT_ORIGIN = 'https://www.bilibili.com';
  const SEND_INTERVAL_MS = 100;
  const HEARTBEAT_MS = 500;

  if (location.hostname === 'www.bilibilitoy.com' && location.pathname.startsWith(GAME_PREFIX)) {
    bootGame();
    return;
  }

  let cachedFrame = null;
  let lastSentKey = '';
  let lastSentAt = 0;

  function findGameFrame() {
    if (cachedFrame?.isConnected && String(cachedFrame.src).startsWith(GAME_ORIGIN + GAME_PREFIX)) {
      return cachedFrame;
    }

    cachedFrame = null;

    for (const frame of document.querySelectorAll('iframe')) {
      if (String(frame.src).startsWith(GAME_ORIGIN + GAME_PREFIX)) {
        cachedFrame = frame;
        return frame;
      }
    }

    return null;
  }

  function syncConfig(force = false) {
    const module = getMod('Hot Bar');

    if (!module) {
      return;
    }

    const now = performance.now();

    if (!force && now - lastSentAt < SEND_INTERVAL_MS) {
      return;
    }

    const config = {
      channel: CHANNEL,
      type: 'config',
      enabled: Boolean(module.on)
    };
    const key = JSON.stringify(config);

    if (!force && key === lastSentKey && now - lastSentAt < HEARTBEAT_MS) {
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
    name: 'Hot Bar',
    desc: 'Lets you customize your hotbar',
    cat: 'Visual',
    nm: { l: 'hotbar', ls: 'hot bar', n: 'HotBar', ns: 'Hot Bar' },
    disp: '',
    settings: [
      { t: 'b', n: 'Show XP Bar', d: 'Whether or not to show the XP bar.', v: 1 }
    ],
    defaultOn: true,
    renderOrder: 36,
    onRender: () => syncConfig(),
    onEnable() {
      lastSentKey = '';
      lastSentAt = 0;
      syncConfig(true);
    }
  });

  function bootGame() {
    const state = { enabled: false, hooked: false };

    window.addEventListener('keydown', (event) => {
      if (!state.enabled || event.repeat || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      let slot = -1;
      const match = /^(?:Digit|Numpad)([1-9])$/.exec(event.code || '');

      if (match) {
        slot = Number(match[1]) - 1;
      } else if (/^[1-9]$/.test(event.key || '')) {
        slot = Number(event.key) - 1;
      }

      if (slot < 0) {
        return;
      }

      const game = window.game;
      const ui = game && game.ui;

      if (!game || !ui || game.state !== 'play' || ui.screen || !game.player || !game.player.inv) {
        return;
      }

      if (document.documentElement.getAttribute('data-rise-imgui-open') === '1') {
        return;
      }

      try {
        const palette = window.__risePalette;
        if (palette && typeof palette.isOpen === 'function' && palette.isOpen()) {
          return;
        }
      } catch {

      }

      const active = document.activeElement;

      if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable)) {
        const hiddenInput = active === ui.input && !ui.screen;

        if (!hiddenInput) {
          return;
        }
      }

      game.player.inv.sel = slot;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);

    window.addEventListener('message', (event) => {
      if (event.origin !== PARENT_ORIGIN) {
        return;
      }

      const data = event.data;

      if (!data || typeof data !== 'object' || data.channel !== CHANNEL || data.type !== 'config') {
        return;
      }

      state.enabled = Boolean(data.enabled);
    });

    let tries = 0;

    function start() {
      const game = window.game;

      if (
        document.readyState !== 'complete' ||
        !game ||
        !game.ui ||
        !window.Potato ||
        !game.state ||
        game.state === 'boot'
      ) {
        if (tries++ < 1200) {
          setTimeout(start, 50);
        }

        return;
      }

      try {
        installHotBar(game, state);
      } catch {
        if (tries++ < 1200) {
          setTimeout(start, 100);
        }
      }
    }

    start();
  }

  function installHotBar(game, state) {
    if (window.__riseHotBarInstalled) {
      return;
    }

    const proto = Object.getPrototypeOf(game.ui);
    const originalHud = proto.drawHUD;

    if (typeof originalHud !== 'function' || typeof proto.sprite !== 'function' || typeof proto.drawItem !== 'function') {
      throw new Error('HotBar: UI.drawHUD unavailable');
    }

    window.__riseHotBarInstalled = true;
    state.hooked = true;

    const SUPPRESS = /^(heart_|food_|armor_|air|hotbar|xp_|jump_bar)/;
    const SPRITE_RE = /^(heart_|food_|armor_|air|hotbar|xp)/;
    const ICON_SIZE = 64;
    const iconCache = new Map();
    let iconSig = '';
    let iconsDirty = false;
    let previousCardsHook;
    let cardsInstalled = false;
    let spriteSignature = [];

    function noCardsHook() {
      if (state.enabled) {
        return [];
      }

      return typeof previousCardsHook === 'function' ? previousCardsHook.apply(this, arguments) : undefined;
    }

    function applyCards() {
      const potato = window.Potato;

      if (!potato) {
        return;
      }

      if (state.enabled) {
        if (!cardsInstalled) {
          previousCardsHook = potato.cardsHook;
          cardsInstalled = true;
          potato.cardsHook = noCardsHook;
          return;
        }

        if (potato.cardsHook === noCardsHook) {
          return;
        }

        previousCardsHook = potato.cardsHook;
        potato.cardsHook = noCardsHook;
        return;
      }

      if (cardsInstalled) {
        if (potato.cardsHook === noCardsHook) {
          potato.cardsHook = previousCardsHook;
        }

        cardsInstalled = false;
        previousCardsHook = undefined;
      }
    }

    function erasePotatoBars(ui) {
      const g = ui.game;
      const player = g && g.player;

      if (!player || g.state !== 'play' || ui.hideHud || g.mode === 'spectator' || player.creative) {
        return;
      }

      const touch = Boolean(ui.touch && ui.touch.on && ui.touch.on());
      const safe = typeof ui.safe === 'function' ? ui.safe() : { l: 0, b: 0 };
      const width = 81;
      const height = 8;
      const left = touch ? Math.floor(ui.w / 2 - width / 2) : 10 + (Number(safe.l) || 0);
      const bottom = touch
        ? ui.h - 8 - 18 - 7 - height - (Number(safe.b) || 0)
        : ui.h - 10 - height - (Number(safe.b) || 0);
      const low = (Number(player.health) || 0) + (Number(player.absorption) || 0) <= 4;
      const underwater = Boolean(player.eyeInWater) || (Number(player.air) || 0) < 300;
      const top = bottom - (underwater ? 7 : 4) - (low ? 4 : 0);
      const pad = low ? 7 : 2;
      const x = left - pad;
      const y = top;
      const w = width + pad * 2;
      const h = Math.max(1, bottom + 10 - y);
      const ctx = ui.ctx;

      ctx.save();

      try {
        ctx.clearRect(x, y, w, h);
        ctx.clearRect(Math.floor(ui.w / 2 - 18), ui.h - 39, 36, 16);

        if (typeof ui.drawChat === 'function') {
          for (const rect of [[x, y, w, h], [Math.floor(ui.w / 2 - 18), ui.h - 39, 36, 16]]) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(rect[0], rect[1], rect[2], rect[3]);
            ctx.clip();
            ui.drawChat();
            ctx.restore();
          }
        }
      } finally {
        ctx.restore();
      }
    }

    proto.drawHUD = function (...args) {
      if (!state.enabled) {
        return originalHud.apply(this, args);
      }

      const savedSprite = proto.sprite;
      const savedDrawItem = proto.drawItem;
      const savedPart = proto.part;

      proto.sprite = function (name) {
        if (typeof name === 'string' && SUPPRESS.test(name)) {
          return;
        }

        return savedSprite.apply(this, arguments);
      };
      proto.drawItem = function () {};

      if (typeof savedPart === 'function') {
        proto.part = function (id) {
          if (id === 'potBars' || id === 'potCards') {
            return;
          }

          return savedPart.apply(this, arguments);
        };
      }

      let result;

      try {
        result = originalHud.apply(this, args);
      } finally {
        proto.sprite = savedSprite;
        proto.drawItem = savedDrawItem;

        if (typeof savedPart === 'function') {
          proto.part = savedPart;
        }
      }

      try {
        erasePotatoBars(this);
      } catch {

      }

      return result;
    };

    function exportSprites(force = false) {
      const images = game.ui && game.ui.img;

      if (!images) {
        return;
      }

      const probes = [images.heart_full, images.food_full, images.armor_full, images.hotbar, images.xp_bg];
      const signature = probes.map((image) => {
        if (!image) return 'null';
        return (image.complete === false ? '0' : '1') + ':' + (Number(image.naturalWidth || image.width) || 0) + 'x' + (Number(image.naturalHeight || image.height) || 0);
      });

      if (!force && spriteSignature.length && signature.every((value, index) => value === spriteSignature[index])) {
        return;
      }

      const pack = {};

      for (const name of Object.keys(images)) {
        if (!SPRITE_RE.test(name)) {
          continue;
        }

        const image = images[name];

        if (!image || image.complete === false) {
          continue;
        }

        const width = Number(image.naturalWidth || image.width) || 0;
        const height = Number(image.naturalHeight || image.height) || 0;

        if (!width || !height || width > 256 || height > 64) {
          continue;
        }

        try {
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const cx = canvas.getContext('2d');
          cx.imageSmoothingEnabled = false;
          cx.drawImage(image, 0, 0, width, height);
          pack[name] = { url: canvas.toDataURL('image/png'), w: width, h: height };
        } catch {

        }
      }

      if (Object.keys(pack).length) {
        spriteSignature = signature;
        window.__RISE_HOST_HUD_SPRITES__ = pack;
      }
    }

    function stackKey(stack) {
      try {
        return JSON.stringify(stack);
      } catch {
        return String(stack.id) + '|' + String(stack.count) + '|' + String(stack.dmg);
      }
    }

    function renderIcon(ui, stack) {
      const canvas = document.createElement('canvas');
      canvas.width = ICON_SIZE;
      canvas.height = ICON_SIZE;
      const cx = canvas.getContext('2d');
      cx.imageSmoothingEnabled = false;
      const oldCtx = ui.ctx;

      ui.ctx = cx;

      try {
        cx.save();
        cx.scale(ICON_SIZE / 16, ICON_SIZE / 16);
        cx.imageSmoothingEnabled = false;
        ui.drawItem(stack, 0, 0, {});
        cx.restore();
      } catch {
        try {
          cx.restore();
        } catch {

        }
      } finally {
        ui.ctx = oldCtx;
      }

      try {
        return canvas.toDataURL('image/png');
      } catch {
        return null;
      }
    }

    function hasEffect(player, name) {
      try {
        return typeof player.hasEffect === 'function' && Boolean(player.hasEffect(name));
      } catch {
        return false;
      }
    }

    function publishHotBar() {
      const ui = game.ui;
      const player = game.player;

      if (!ui || !player || !player.inv || !Array.isArray(player.inv.slots)) {
        window.__RISE_HOST_HOTBAR__ = null;
        return;
      }

      const slots = player.inv.slots;
      const keys = new Array(9).fill(null);

      for (let index = 0; index < 9; index += 1) {
        const stack = slots[index];

        if (!stack) {
          continue;
        }

        const key = stackKey(stack);
        keys[index] = key;

        if (!iconCache.has(key)) {
          const url = renderIcon(ui, stack);

          if (url) {
            iconCache.set(key, { url, w: ICON_SIZE, h: ICON_SIZE });
            iconsDirty = true;
          }
        }
      }

      if (iconCache.size > 128) {
        const keep = new Set(keys.filter(Boolean));

        for (const key of [...iconCache.keys()]) {
          if (!keep.has(key)) {
            iconCache.delete(key);
          }
        }
      }

      const signature = keys.join('\n');

      if (iconsDirty || signature !== iconSig || !window.__RISE_HOST_HOTBAR_ICONS__) {
        const pack = {};

        for (const key of keys) {
          if (key && iconCache.has(key)) {
            pack[key] = iconCache.get(key);
          }
        }

        window.__RISE_HOST_HOTBAR_ICONS__ = pack;
        iconSig = signature;
        iconsDirty = false;
      }

      const tick = Number(game.tickCount) || 0;
      const level = typeof game.xpLevel === 'function' ? Number(game.xpLevel()) || 0 : 0;
      let progress = 0;

      try {
        const needed = Math.max(1e-6, Number(game.xpNeeded(level)) || 1);
        const total = typeof game.xpTotalFor === 'function' ? Number(game.xpTotalFor(level)) || 0 : 0;
        progress = Math.max(0, Math.min(1, ((Number(player.xp) || 0) - total) / needed));
      } catch {
        progress = 0;
      }

      let armor = 0;

      try {
        armor = player.inv.armorPoints ? Number(player.inv.armorPoints()) || 0 : 0;
      } catch {
        armor = 0;
      }

      window.__RISE_HOST_HOTBAR__ = {
        visible: game.state === 'play' && !ui.hideHud && game.mode !== 'spectator',
        tickCount: tick,
        creative: Boolean(player.creative || game.mode === 'creative'),
        hardcore: Boolean(game.hardcore),
        sel: Number(player.inv.sel) || 0,
        health: Number(player.health) || 0,
        maxHealth: Number(player.maxHealth) || 20,
        absorption: Number(player.absorption) || 0,
        armor: armor,
        food: Number(player.food) || 0,
        saturation: Number(player.saturation) || 0,
        air: Number(player.air) || 300,
        eyeInWater: Boolean(player.eyeInWater),
        xp: Number(player.xp) || 0,
        xpLevel: level,
        xpProgress: progress,
        effects: {
          poison: hasEffect(player, 'poison'),
          wither: hasEffect(player, 'wither'),
          regeneration: hasEffect(player, 'regeneration'),
          hunger: hasEffect(player, 'hunger'),
          frozen: (Number(player.frozenT) || 0) >= 140
        },
        slots: keys
      };
    }

    function frame() {
      if (!state.hooked) {
        return;
      }

      try {
        applyCards();
        exportSprites(false);
        publishHotBar();
      } catch {

      }

      requestAnimationFrame(frame);
    }

    applyCards();
    exportSprites(true);
    publishHotBar();
    requestAnimationFrame(frame);
  }
})();
