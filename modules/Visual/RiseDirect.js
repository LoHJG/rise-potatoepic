(function () {
  'use strict';

  const THEME_KEY = 'rise.theme';
  const STATE_KEY = 'rise.state';
  const INTERFACE_KEY = 'rise.interface.v2';
  const INTERFACE_NAME = 'Interface';
  const CLICKGUI_NAME = 'Click GUI';
  const HUD_DRAG_NAMES = new Set(['Keystrokes', 'TargetInfo', 'FPSCounter', 'BPSCounter']);

  let canvas = null;
  let started = false;
  let ready = false;
  let hideTimer = 0;
  let applying = false;
  let lastTheme = -1;
  let syncTimer = 0;
  let remoteHudRects = {};
  let lastHostConfigs = '';
  let lastHostLayout = '';

  const NAME_MAP = new Map();
  const LEGACY_NAMES = {
    Keystrokes: 'Key Strokes',
    AimBot: 'Aim Bot',
    FastShot: 'Fast Shot',
    InfAmmo: 'Inf Ammo',
    KillAura: 'Kill Aura',
    NoRecoil: 'No Recoil',
    TriggerBot: 'Trigger Bot',
    DeviceSpoof: 'Device Spoof',
    KillSound: 'Kill Sound',
    PossessedAI: 'Possessed AI',
    TEST: 'Test',
    ToggleSounds: 'Toggle Sounds',
    UIDSpoof: 'UID Spoof',
    UnLock: 'Unlock',
    VLTracker: 'VL Tracker',
    FastStop: 'Fast Stop',
    CreativeInv: 'Creative Inv',
    GodMode: 'God Mode',
    CookieLogin: 'Cookie Login'
  };

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw == null) return fallback;
      const value = JSON.parse(raw);
      return value == null ? fallback : value;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {

    }
  }

  function riseName(mod) {
    return mod.name === 'ClickGui' ? CLICKGUI_NAME : mod.name;
  }

  function category(cat) {
    if (cat === 'Combat') return 'COMBAT';
    if (cat === 'Movement') return 'MOVEMENT';
    if (cat === 'Player') return 'PLAYER';
    if (cat === 'Visual') return 'RENDER';
    if (cat === 'Ghost') return 'GHOST';
    return 'EXPLOIT';
  }

  function aliasOf(mod) {
    const list = [];
    const nm = mod.nm || {};

    for (const key of ['l', 'ls', 'n', 'ns']) {
      const value = nm[key];
      if (value && !list.includes(value)) list.push(value);
    }

    for (const value of mod.alias || []) {
      if (value && !list.includes(value)) list.push(value);
    }

    return list;
  }

  const MV = (f, n, o, v, extra) => Object.assign({ f, n, cls: 'ModeValue', t: 'm', o, v }, extra || {});
  const BV = (f, n, v, extra) => Object.assign({ f, n, cls: 'BooleanValue', t: 'b', v: v ? 1 : 0 }, extra || {});
  const NV = (f, n, v, mn, mx, s, extra) => Object.assign({ f, n, cls: 'NumberValue', t: 'n', v, mn, mx, s }, extra || {});
  const SV = (f, n, v, extra) => Object.assign({ f, n, cls: 'StringValue', t: 's', v }, extra || {});

  function interfaceValues() {
    const modern = { p: ['Modern'], pmv: 'Mode' };
    const classic = { p: ['Classic'], pmv: 'Mode' };
    const creida = { p: ['Creida'], pmv: 'Mode' };

    return [
      MV('mode', 'Mode', ['Modern', 'Wurst', 'Classic', 'Creida'], 'Modern'),
      MV('arrayListColorMode', 'ArrayList Color Mode', ['Static', 'Fade', 'Breathe'], 'Fade', modern),
      MV('arrayListFontMode', 'ArrayList Font', ['Apple UI', 'Minecraft', 'Custom'], 'Apple UI', modern),
      SV('customInstalledFont', 'Custom Installed Font', 'Arial', { p: ['Modern'], pmv: 'Mode', e: '!EQ2(G("ArrayList Font"), "Custom")' }),
      MV('shaderEffect', 'Shader Effect', ['Glow', 'Shadow'], 'Shadow', modern),
      BV('dropShadow', 'Drop Shadow', 1, modern),
      BV('sidebar', 'Sidebar', 1, modern),
      BV('particles', 'Particles on Kill', 1, modern),
      MV('background', 'BackGround', ['Off', 'Normal'], 'Normal', modern),
      SV('customClientName', 'Custom Client Name', '', modern),
      MV('cColorMode', 'ArrayList Color Mode', ['Static', 'Rainbow', 'Fade'], 'Rainbow', classic),
      MV('cAlign', 'ArrayList Alignment', ['Right', 'Left'], 'Right', classic),
      BV('arraylistSideBar', 'Arraylist Side Bar', 0, classic),
      BV('arraylistBackground', 'Arraylist Background', 0, classic),
      BV('showFps', 'Show Fps', 0, classic),
      BV('showTime', 'Show Time', 0, classic),
      BV('showPing', 'Show Ping', 0, classic),
      BV('showCoordinates', 'Show Coordinates', 1, classic),
      SV('cClientName', 'Custom Client Name', 'Rise', classic),
      BV('cFont', 'Font', 1, creida),
      MV('modulesToShow', 'Modules to Show', ['All', 'Exclude render', 'Only bound'], 'Exclude render'),
      BV('suffix', 'Suffix', 1),
      BV('lowercase', 'Lowercase', 0),
      BV('removeSpaces', 'Remove Spaces', 0),
      BV('aoc', 'Shaders', 1),
      BV('toggleNotifications', 'Toggle Notifications', 0),
      NV('blurRadius', 'Blur Radius', 12, 1, 30, 1),
      NV('blurCompression', 'Blur Compression', 3.0, 1.0, 10.0, 0.1),
      NV('bloomRadius', 'Bloom Radius', 14, 1, 30, 1),
      NV('bloomCompression', 'Bloom Compression', 2.0, 1.0, 10.0, 0.1),
      NV('backgroundAlpha', 'Background Alpha', 110, 0, 255, 1),
      NV('roundingRadius', 'Rounding Radius', 5, 0, 20, 0.5),
      MV('informationType', 'Information Type', ['Rise', 'Traditional'], 'Rise')
    ];
  }

  
  function sanitizeValue(def, raw) {
    if (raw === undefined || raw === null) return def.v;

    if (def.t === 'n') {
      const number = Number(raw);
      if (!Number.isFinite(number)) return def.v;
      const min = Number.isFinite(Number(def.mn)) ? Number(def.mn) : number;
      const max = Number.isFinite(Number(def.mx)) ? Number(def.mx) : number;
      return Math.max(min, Math.min(max, number));
    }

    if (def.t === 'b') return Number(raw) ? 1 : 0;

    if (def.t === 'm') {
      return Array.isArray(def.o) && def.o.includes(String(raw)) ? String(raw) : def.v;
    }

    return String(raw);
  }

  function interfaceModule() {
    const saved = readJson(INTERFACE_KEY, {});
    const values = interfaceValues().map((value) => {
      const base = Object.assign({}, value, { dv: value.dv !== undefined ? value.dv : value.v });
      return Object.prototype.hasOwnProperty.call(saved, value.f)
        ? Object.assign(base, { v: sanitizeValue(value, saved[value.f]) })
        : base;
    });
    const on = Object.prototype.hasOwnProperty.call(saved, '__on') && !saved.__on ? 0 : 1;

    return {
      n: INTERFACE_NAME,
      c: 'RENDER',
      d: 'The clients interface with all information',
      a: ['hud', 'arraylist', 'watermark'],
      on,
      x: values
    };
  }

  function colorHex(color) {
    const list = Array.isArray(color) ? color : [255, 255, 255];

    return '#' + list.slice(0, 3)
      .map((value) => Math.max(0, Math.min(255, Math.round(Number(value) || 0))).toString(16).padStart(2, '0'))
      .join('');
  }

  function hexColor(hex) {
    const text = String(hex || '').replace('#', '').trim();

    if (!/^[0-9a-f]{6}$/i.test(text)) return null;

    return [
      parseInt(text.slice(0, 2), 16),
      parseInt(text.slice(2, 4), 16),
      parseInt(text.slice(4, 6), 16),
      255
    ];
  }

  function settingData(setting, index) {
    const data = {
      f: String(index),
      n: setting.n,
      cls: 'BooleanValue',
      t: 'b',
      v: setting.v ? 1 : 0
    };

    if (typeof setting.e === 'string') {
      data.e = setting.e;
    }

    if (setting.t === 'n') {
      data.cls = 'NumberValue';
      data.t = 'n';
      data.v = Number(setting.v) || 0;
      data.dv = Number(setting.def !== undefined ? setting.def : setting.v) || 0;
      data.mn = Number(setting.min) || 0;
      data.mx = Number(setting.max) || 10;
      data.s = Number(setting.step) || 1;
    } else if (setting.t === 'r') {
      data.cls = 'BoundsNumberValue';
      data.t = 'r';
      data.a = Number(setting.v) || 0;
      data.b = Number(setting.v) || 0;
      data.v = Number(setting.v) || 0;
      const rangeDef = setting.def !== undefined ? setting.def : setting.v;
      data.dlo = Number(Array.isArray(rangeDef) ? rangeDef[0] : rangeDef) || 0;
      data.dhi = Number(Array.isArray(rangeDef) ? rangeDef[1] : rangeDef) || 0;
      data.mn = Number(setting.min) || 0;
      data.mx = Number(setting.max) || 10;
      data.s = Number(setting.step) || 1;
    } else if (setting.t === 'e' || setting.t === 'm') {
      data.cls = 'ModeValue';
      data.t = 'm';
      data.o = Array.isArray(setting.vals) ? setting.vals.slice() : [];
      data.v = data.o[Number(setting.v) || 0] || data.o[0] || 'None';
    } else if (setting.t === 'c') {
      data.cls = 'ColorValue';
      data.t = 's';
      data.v = colorHex(setting.v);
    } else if (setting.t === 's') {
      data.t = 's';
      data.v = String(setting.v ?? '');
    }

    return data;
  }

  function moduleValues(mod) {
    return mod.settings
      .map((setting, index) => ({ setting, index }))
      .filter(({ setting }) => setting.vis !== false && setting.n !== 'Visible')
      .map(({ setting, index }) => settingData(setting, index));
  }

  function modulesData() {
    NAME_MAP.clear();

    const list = MODS.map((mod) => {
      const name = riseName(mod);
      NAME_MAP.set(name, mod);

      return {
        n: name,
        c: category(mod.cat),
        d: mod.desc || '',
        a: aliasOf(mod),
        on: mod.on ? 1 : 0,
        x: moduleValues(mod)
      };
    });

    list.push(interfaceModule());

    return list;
  }

  function ensureTheme() {
    if (!Number.isInteger(S.riseTheme) || S.riseTheme < 0) {
      let saved = -1;

      try {
        const raw = localStorage.getItem(THEME_KEY);
        saved = raw == null ? -1 : Number(raw);
      } catch {

      }

      S.riseTheme = Number.isInteger(saved) && saved >= 0 ? saved : 3;
    }

    lastTheme = S.riseTheme;
  }

  function themePayload() {
    return Number.isInteger(S.riseTheme) && S.riseTheme >= 0 ? S.riseTheme : 0;
  }

  function post(message) {
    window.postMessage(message, '*');
  }

  function postToGameUi(message) {
    const hit = gameFrame();

    if (!hit || !hit.frame.contentWindow) return false;

    try {
      hit.frame.contentWindow.postMessage({ channel: 'rise-imgui', ...message }, 'https://www.bilibilitoy.com');
      return true;
    } catch {
      return false;
    }
  }

  function readLocalObject(key) {
    try {
      const raw = localStorage.getItem(key);
      const value = raw ? JSON.parse(raw) : {};
      return value && typeof value === 'object' ? value : {};
    } catch {
      return {};
    }
  }

  function pushHostSettings(force) {
    if (!ready) return;

    const configs = readLocalObject('rise.configs');
    const layout = readLocalObject('rise.hud.layout');
    const configKey = JSON.stringify(configs);
    const layoutKey = JSON.stringify(layout);

    if (force || configKey !== lastHostConfigs) {
      lastHostConfigs = configKey;
      postToGameUi({ type: 'configs', configs });
    }

    if (force || layoutKey !== lastHostLayout) {
      lastHostLayout = layoutKey;
      postToGameUi({ type: 'hudLayout', layout });
    }
  }

  function sendOpen(value) {
    if (!ready) return;
    postToGameUi({ type: 'open', value: Boolean(value) });
  }

  function sendSync() {
    if (!ready) return;

    const states = {};
    const values = {};

    for (const mod of MODS) {
      const name = riseName(mod);
      states[name] = mod.on ? 1 : 0;
      const bag = {};
      mod.settings.forEach((setting, index) => {
        if (setting.vis === false) return;
        if (setting.t === 'c') {
          bag[String(index)] = colorHex(setting.v);
        } else if (setting.t === 'e' || setting.t === 'm') {
          bag[String(index)] = Array.isArray(setting.vals) ? (setting.vals[setting.v] ?? '') : String(setting.v ?? '');
        } else {
          bag[String(index)] = setting.v;
        }
      });
      values[name] = bag;
    }

    postToGameUi({
      type: 'sync',
      states,
      values,
      open: Boolean(S.open),
      theme: themePayload()
    });
    pushHostSettings();
  }

  function applySetting(mod, entry) {
    const setting = mod.settings[Number(entry.f)];

    if (!setting || setting.vis === false) return;

    if (setting.t === 'b') {
      setting.v = Number(entry.v) ? 1 : 0;
    } else if (setting.t === 'e' || setting.t === 'm') {
      if (Array.isArray(entry.v)) return;
      const found = Array.isArray(setting.vals) ? setting.vals.indexOf(String(entry.v)) : -1;
      if (found >= 0) setting.v = found;
    } else if (setting.t === 'n' || setting.t === 'r') {
      const number = Number(entry.v);
      if (!Number.isFinite(number)) return;
      const min = Number(setting.min);
      const max = Number(setting.max);
      setting.v = Math.max(Number.isFinite(min) ? min : number, Math.min(Number.isFinite(max) ? max : number, number));
    } else if (setting.t === 'c') {
      const rgb = hexColor(entry.v);
      if (rgb) setting.v = rgb;
    } else if (setting.t === 's') {
      setting.v = String(entry.v ?? '');
    }
  }

  function storeState(state) {
    const snapshot = readJson(STATE_KEY, {}) || {};
    snapshot.states = snapshot.states || {};
    snapshot.values = snapshot.values || {};

    for (const changed of state.modules) {
      if (!changed || typeof changed.n !== 'string') continue;

      if (changed.n === INTERFACE_NAME) {
        const bag = readJson(INTERFACE_KEY, {}) || {};
        bag.__on = Number(changed.on) ? 1 : 0;
        for (const value of changed.x || []) bag[value.f] = value.v;
        writeJson(INTERFACE_KEY, bag);
        continue;
      }

      snapshot.states[changed.n] = Number(changed.on) ? 1 : 0;
      const values = snapshot.values[changed.n] || (snapshot.values[changed.n] = {});
      for (const value of changed.x || []) values[value.f] = value.v;
    }

    writeJson(STATE_KEY, snapshot);
  }

  function applyState(state) {
    if (applying || !state || !Array.isArray(state.modules)) return;

    applying = true;

    try {
      storeState(state);

      for (const changed of state.modules) {
        if (!changed || typeof changed.n !== 'string') continue;
        const mod = NAME_MAP.get(changed.n);
        if (!mod) continue;

        if (changed.n !== CLICKGUI_NAME && Boolean(changed.on) !== Boolean(mod.on) && typeof setModuleOn === 'function') {
          setModuleOn(mod, Boolean(changed.on));
        }

        for (const value of changed.x || []) applySetting(mod, value);
      }

      const theme = Number(state.theme);

      if (Number.isInteger(theme) && theme >= 0) {
        S.riseTheme = theme;

        if (theme !== lastTheme) {
          lastTheme = theme;
          try {
            localStorage.setItem(THEME_KEY, String(theme));
          } catch {

          }
        }
      }
    } finally {
      applying = false;
    }
  }

  function loadState() {
    const snapshot = readJson(STATE_KEY, null);

    if (!snapshot) return;

    let migrated = false;

    for (const oldName of Object.keys(LEGACY_NAMES)) {
      const newName = LEGACY_NAMES[oldName];

      if (snapshot.states && Object.prototype.hasOwnProperty.call(snapshot.states, oldName)) {
        if (!Object.prototype.hasOwnProperty.call(snapshot.states, newName)) {
          snapshot.states[newName] = snapshot.states[oldName];
        }

        delete snapshot.states[oldName];
        migrated = true;
      }

      if (snapshot.values && Object.prototype.hasOwnProperty.call(snapshot.values, oldName)) {
        if (!Object.prototype.hasOwnProperty.call(snapshot.values, newName)) {
          snapshot.values[newName] = snapshot.values[oldName];
        }

        delete snapshot.values[oldName];
        migrated = true;
      }
    }

    if (migrated) writeJson(STATE_KEY, snapshot);

    for (const mod of MODS) {
      const name = riseName(mod);

      if (snapshot.states && Object.prototype.hasOwnProperty.call(snapshot.states, name)) {
        mod.on = Boolean(snapshot.states[name]);
      }

      const bag = snapshot.values && snapshot.values[name];

      if (!bag) continue;

      for (const field of Object.keys(bag)) {
        applySetting(mod, { f: field, v: bag[field] });
      }
    }
  }

  function makeCanvas() {
    if (canvas) return canvas;

    canvas = document.createElement('canvas');
    canvas.id = 'rise-direct-canvas';
    canvas.style.position = 'fixed';
    canvas.style.left = '0';
    canvas.style.top = '0';
    canvas.style.width = '100vw';
    canvas.style.height = '100vh';
    canvas.style.zIndex = '2147483647';
    canvas.style.pointerEvents = 'none';
    canvas.style.display = 'block';
    canvas.style.background = 'transparent';
    document.documentElement.appendChild(canvas);

    return canvas;
  }

  function setPointer(active) {
    if (canvas) canvas.style.pointerEvents = active ? 'auto' : 'none';
  }

  function sendBootstrap() {
    if (!started) return false;

    return postToGameUi({
      type: 'bootstrap',
      base: window.__RISE_BASE__ || '',
      theme: themePayload(),
      modules: modulesData(),
      configs: readLocalObject('rise.configs'),
      hudLayout: readLocalObject('rise.hud.layout')
    });
  }

  function refreshHostUi() {
    try {
      document.dispatchEvent(new CustomEvent('rise:ui:refresh'));
    } catch {

    }
  }

  function start() {
    if (started) return;

    const audio = document.documentElement.getAttribute('data-rise-audio-base') || '';

    if (!audio) return;

    const base = audio.replace(/assets\/audio\/?$/, 'rise/');

    ensureTheme();
    loadState();

    window.__RISE_BASE__ = base;
    window.__RISE_MODULES__ = modulesData();
    window.__RISE_THEME__ = themePayload();
    started = true;
    ready = true;

    sendSync();

    if (!syncTimer) {
      syncTimer = setInterval(() => {
        sendSync();
        pushHostSettings();
      }, 400);
    }

  }

  
  function gameFrame() {
    for (const frame of document.querySelectorAll('iframe')) {
      let src = '';

      try {
        src = frame.src || frame.getAttribute('src') || '';
      } catch {

      }

      if (!src.includes('/toy/potatoepic/')) continue;

      const rect = frame.getBoundingClientRect();

      if (!rect || rect.width < 2 || rect.height < 2) continue;

      return { frame, rect };
    }

    return null;
  }

  function gameFrameRect() {
    const hit = gameFrame();

    if (!hit) return null;

    return {
      x: Math.round(hit.rect.left),
      y: Math.round(hit.rect.top),
      w: Math.round(hit.rect.width),
      h: Math.round(hit.rect.height)
    };
  }

  function pushCursorRelease(value) {
    const hit = gameFrame();

    if (!hit || !hit.frame.contentWindow) return;

    try {
      hit.frame.contentWindow.postMessage({
        channel: 'rise-ui',
        type: 'cursor',
        value: Boolean(value)
      }, 'https://www.bilibilitoy.com');
    } catch {

    }
  }

  function pushGameRect() {
    const bridge = window.__riseBridge;

    if (!ready || !bridge || typeof bridge.setGameRect !== 'function') return;

    const rect = gameFrameRect();

    if (rect) bridge.setGameRect(rect.x, rect.y, rect.w, rect.h);
  }

  window.addEventListener('resize', pushGameRect);

  
  let lastOpen = null;
  let lastPalette = false;

  
  function pushOpen() {
    const want = Boolean(S.open);
    const root = document.documentElement;

    if (root) {
      const attr = want ? '1' : '0';

      if (root.getAttribute('data-rise-panel') !== attr) {
        root.setAttribute('data-rise-panel', attr);
      }
    }

    if (want === lastOpen) return;

    lastOpen = want;

    pushCursorRelease(want);
    if (ready) sendOpen(want);
  }

  function drawRise() {
    ensureTheme();

    if (!started) start();
    if (!started) return;

    pushOpen();

    const palette = Boolean(window.__risePalette && window.__risePalette.isOpen && window.__risePalette.isOpen());
    const active = Boolean(S.open || palette);

    if (palette !== lastPalette) {
      lastPalette = palette;
      pushCursorRelease(active);
    }

    if (active) {
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = 0;
      }

      setPointer(true);
      return;
    }

    setPointer(false);
  }

  function closeRiseUi() {
    S.open = false;
    setPointer(false);
    lastOpen = false;
    sendOpen(false);
  }

  function hide() {
    setPointer(false);

    if (hideTimer) {
      clearTimeout(hideTimer);
      hideTimer = 0;
    }
  }

  function syncRiseInterfaceSettings() {
    sendSync();
  }

  document.addEventListener('rise:module-toggle', () => {
    sendSync();
  });

  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data || typeof event.data !== 'object') return;

    const data = event.data;

    if (data.type === 'rise-state') {
      applyState(data);
    }
  });

  
  
  window.addEventListener('message', (event) => {
    if (event.origin !== 'https://www.bilibilitoy.com' && event.origin !== 'null') return;

    const data = event.data;

    if (!data || typeof data !== 'object' || data.channel !== 'rise-levelinfo' || data.type !== 'state') return;

    const root = document.documentElement;

    if (root) {
      const attr = data.inGame ? '1' : '0';

      if (root.getAttribute('data-rise-ingame') !== attr) {
        root.setAttribute('data-rise-ingame', attr);
      }
    }
  });

  function isGameUiSource(source) {
    const hit = gameFrame();
    return Boolean(hit && hit.frame.contentWindow === source);
  }

  function handleGameUiMessage(event) {
    if (event.origin !== 'https://www.bilibilitoy.com' || !isGameUiSource(event.source)) {
      return;
    }

    const data = event.data;

    if (!data || typeof data !== 'object' || data.channel !== 'rise-imgui') {
      return;
    }

    if (data.type === 'hello') {
      if (!started) start();
      if (started) sendBootstrap();
      return;
    }

    if (data.type === 'ready') {
      sendSync();
      sendOpen(Boolean(S.open));
      pushHostSettings(true);
      return;
    }

    if (data.type === 'state') {
      if (data.state) applyState(data.state);
      if (data.hudRects && typeof data.hudRects === 'object') remoteHudRects = data.hudRects;
      return;
    }

    if (data.type === 'hudRects') {
      if (data.rects && typeof data.rects === 'object') remoteHudRects = data.rects;
      return;
    }

    if (data.type === 'hudMove') {
      const name = String(data.name || '');
      const x = Number(data.x);
      const y = Number(data.y);

      if (!HUD_DRAG_NAMES.has(name) || !Number.isFinite(x) || !Number.isFinite(y)) {
        return;
      }

      HUD_LAYOUT[name] = { x, y };

      if (data.final) {
        if (typeof hudSave === 'function') hudSave();
        pushHostSettings();
      }

      return;
    }

    if (data.type === 'setValue') {
      try {
        window.__riseSetValue(String(data.name || ''), String(data.field === undefined ? '' : data.field), data.value);
      } catch {

      }
      return;
    }

    if (data.type === 'request-open') {
      const next = Boolean(data.value);

      if (S.open !== next) {
        S.open = next;

        if (!next) {
          S.down = [false, false, false];
          S.dragSetting = null;
          S.picker = null;
        }

        refreshHostUi();
        sendOpen(next);
        sendSync();
      }
      return;
    }

    if (data.type === 'exec') {
      try {
        window.__riseCommands?.run?.(String(data.line || ''), false);
      } catch {

      }
      return;
    }

    if (data.type === 'error') {
      console.error('[Rise ImGui]', data.message);
    }
  }

  window.addEventListener('message', handleGameUiMessage);

  window.__riseBridge = window.__riseBridge || {
    setOpen(value) {
      S.open = Boolean(value);
      refreshHostUi();
    },
    setTheme(index) {
      if (Number.isInteger(index)) S.riseTheme = index;
    },
    sync() {

    },
    setXyz() {

    },
    setSeed() {

    },
    setGameScreen() {

    },
    setGameRect() {

    },
    refreshRows() {

    },
    getState() {
      return {};
    },
    getHudRects() {
      return remoteHudRects;
    }
  };

  window.drawRise = drawRise;
  window.hideRiseFrame = hide;
  window.closeRiseUi = closeRiseUi;
  let valueWriteTimer = 0;

  window.__riseSetValue = (riseModuleName, fieldIndex, value) => {
    try {
      const mod = MODS.find((entry) => riseName(entry) === riseModuleName);

      if (!mod) return;

      const setting = mod.settings[Number(fieldIndex)];

      if (!setting) return;

      if (setting.t === 'r' && Array.isArray(value)) setting.v = Number(value[0]) || 0;
      else if (setting.t === 'b') setting.v = value ? 1 : 0;
      else if (setting.t === 'n') setting.v = Number(value) || 0;
      else if (setting.t === 'e' || setting.t === 'm') {
        const vals = Array.isArray(setting.vals) ? setting.vals : [];
        const found = vals.indexOf(String(value));
        setting.v = found >= 0 ? found : Math.max(0, Math.min(vals.length ? vals.length - 1 : 0, Number(value) || 0));
      }
      else if (setting.t === 's') setting.v = String(value ?? '');
      else setting.v = value;

      mod.__dirty = true;

      clearTimeout(valueWriteTimer);
      valueWriteTimer = setTimeout(() => {
        storeState({ modules: [{ n: riseModuleName, on: mod.on ? 1 : 0, x: moduleValues(mod) }] });
      }, 250);
    } catch {

    }
  };
  window.syncRiseInterfaceSettings = syncRiseInterfaceSettings;
  window.RiseModules = () => window.__RISE_MODULES__ || [];
})();