(() => {
  'use strict';

  const GAME_ORIGIN = 'https://www.bilibilitoy.com';
  const GAME_PREFIX = '/toy/potatoepic/';
  const CONFIG_KEY = 'rise.configs';
  const DEFAULT_KEY = 'rise.config.default';
  const BIND_KEY = 'rise.binds';
  const CONFIG_BIND_KEY = 'rise.configbinds';
  const CONFIG_VERSION = 1;

  const UNKNOWN = "Unknown command! Try .help if you're lost";
  const BIND_INVALID = 'Invalid module or config';
  const BIND_USAGE = '.bind <list/module/config> (KEY)';
  const CONFIG_USAGE = 'Usage: .config save/load/delete/list/folder';
  const CONFIG_ACTIONS = 'Valid actions are save, load, delete, list, and folder';
  const CONFIG_NOTFOUND = 'Config file not found!';
  const CONFIG_ACCIDENT = 'Accidentally loaded this config? Use .config load latest, to load the most recent autosaved config';
  const CONFIG_SAVED = 'Saved config file!';
  const CONFIG_REMINDER = 'Remember if you want to share this config, use .config folder to open the path!';
  const CONFIG_RESERVED = 'This is a reserved file name.';
  const CONFIG_DELETED = 'Deleted %s config file!';
  const CONFIG_SELECTLOAD = 'Click on the config you want to load.';
  const CONFIG_FOLDER = 'Opened config folder';
  const INVALID_ARGS = 'Invalid command arguments.';

  const PALETTE_PLACEHOLDER = 'Search commands or type a command';
  const PALETTE_EMPTY = 'No matching commands';
  const PALETTE_HINT_COMMANDS = 'Enter to run | Tab inserts alias | ESC closes';
  const PALETTE_HINT_ARGUMENTS = 'Enter/Tab to complete | ESC closes';
  const PALETTE_PREV_META = 'Previous command';
  const BIND_SUBTITLE_CONFIG = 'Config';
  const BIND_META_UNBOUND = 'Currently unbound';
  const BIND_EMPTY_HINT = 'In game, press any key or mouse button to bind, or Escape for NONE';
  const CONFIG_SUBCOMMAND = 'Config subcommand';
  const CONFIG_SUBCOMMAND_META = '.config save/load/delete/list/folder/create';
  const CONFIG_SUBCOMMANDS = ['save', 'load', 'delete', 'list', 'folder', 'create'];
  const BIND_ALIASES = ['bind', 'binds', 'keybind', 'b'];
  const CONFIG_ALIASES = ['config', 'configs', 'cfg', 'settings', 'c'];

  function tr(key, fallback) {
    try {
      const api = window.__riseI18n;
      if (api && typeof api.t === 'function') {
        const value = api.t(key, null);
        if (typeof value === 'string') {
          return value;
        }
      }
    } catch {

    }
    return fallback;
  }

  function trf(key, fallback, ...args) {
    try {
      const api = window.__riseI18n;
      if (api && typeof api.tf === 'function') {
        const value = api.tf(key, null, ...args);
        if (typeof value === 'string') {
          return value;
        }
      }
    } catch {

    }
    let index = 0;
    return String(fallback === undefined || fallback === null ? '' : fallback).replace(/%s/g, () => (index < args.length ? String(args[index++]) : '%s'));
  }

  function moduleDisplayName(name) {
    try {
      const api = window.__riseI18n;
      if (api && typeof api.modName === 'function') {
        const value = api.modName(name, null);
        if (typeof value === 'string') {
          return value;
        }
      }
    } catch {

    }
    return name;
  }

  const COMMAND_KEYS = {
    help: { desc: 'command.help.description' },
    bind: { desc: 'command.bind.description' },
    config: { desc: 'command.config.description', usage: 'command.config.usage' },
    transfer: { desc: 'command.transfer.description', usage: 'command.transfer.usage' },
    resourcepack: { desc: 'command.resourcepack.description', usage: 'command.resourcepack.usage' }
  };

  const COMMANDS = [
    {
      name: 'help',
      aliases: ['help', '?'],
      desc: 'Gives you a list of all commands',
      usage: ''
    },
    {
      name: 'bind',
      aliases: ['bind', 'binds', 'keybind', 'b'],
      desc: 'Binds a module to the given key',
      usage: ''
    },
    {
      name: 'config',
      aliases: ['config', 'configs', 'cfg', 'settings', 'c'],
      desc: 'Allows you to save/load configuration files',
      usage: 'Usage: .config save/load/list/folder'
    },
    {
      name: 'transfer',
      aliases: ['transfer'],
      desc: 'Force-connects to a multiplayer server through the original WebSocket client (auto-selects ws/wss, default ports 80/443)',
      usage: 'Usage: .transfer ip[:port]'
    },
    {
      name: 'resourcepack',
      aliases: ['resourcepack', 'rp'],
      desc: 'Import and manage client-side resource packs (blocks, items and entities)',
      usage: 'Usage: .resourcepack <import|load|unload|list|delete>'
    }
  ];

  const NAMED_KEYS = {
    space: 'Space',
    shift: 'ShiftLeft',
    lshift: 'ShiftLeft',
    rshift: 'ShiftRight',
    ctrl: 'ControlLeft',
    control: 'ControlLeft',
    lctrl: 'ControlLeft',
    lcontrol: 'ControlLeft',
    rctrl: 'ControlRight',
    rcontrol: 'ControlRight',
    alt: 'AltLeft',
    lalt: 'AltLeft',
    lmenu: 'AltLeft',
    ralt: 'AltRight',
    rmenu: 'AltRight',
    tab: 'Tab',
    enter: 'Enter',
    return: 'Enter',
    backspace: 'Backspace',
    back: 'Backspace',
    delete: 'Delete',
    del: 'Delete',
    insert: 'Insert',
    ins: 'Insert',
    home: 'Home',
    end: 'End',
    pageup: 'PageUp',
    prior: 'PageUp',
    pagedown: 'PageDown',
    next: 'PageDown',
    up: 'ArrowUp',
    down: 'ArrowDown',
    left: 'ArrowLeft',
    right: 'ArrowRight',
    capslock: 'CapsLock',
    capital: 'CapsLock',
    escape: 'Escape',
    esc: 'Escape',
    minus: 'Minus',
    equals: 'Equal',
    equal: 'Equal',
    lbracket: 'BracketLeft',
    rbracket: 'BracketRight',
    backslash: 'Backslash',
    semicolon: 'Semicolon',
    apostrophe: 'Quote',
    comma: 'Comma',
    period: 'Period',
    slash: 'Slash',
    grave: 'Backquote',
    '`': 'Backquote',
    '-': 'Minus',
    '=': 'Equal',
    '[': 'BracketLeft',
    ']': 'BracketRight',
    '\\': 'Backslash',
    ';': 'Semicolon',
    "'": 'Quote',
    ',': 'Comma',
    '.': 'Period',
    '/': 'Slash'
  };

  const KEY_LABELS = {
    Space: 'Space',
    ShiftLeft: 'Shift',
    ShiftRight: 'RShift',
    ControlLeft: 'Ctrl',
    ControlRight: 'RCtrl',
    AltLeft: 'Alt',
    AltRight: 'RAlt',
    Tab: 'Tab',
    Enter: 'Enter',
    Backspace: 'Backspace',
    Delete: 'Delete',
    Insert: 'Insert',
    Home: 'Home',
    End: 'End',
    PageUp: 'PageUp',
    PageDown: 'PageDown',
    ArrowUp: 'Up',
    ArrowDown: 'Down',
    ArrowLeft: 'Left',
    ArrowRight: 'Right',
    CapsLock: 'CapsLock',
    Escape: 'Escape',
    Backquote: '`',
    Minus: '-',
    Equal: '=',
    BracketLeft: '[',
    BracketRight: ']',
    Backslash: '\\',
    Semicolon: ';',
    Quote: "'",
    Comma: ',',
    Period: '.',
    Slash: '/'
  };

  const LEGACY_KEYS = {
    27: 'Escape',
    32: 'Space',
    45: 'Insert',
    9: 'Tab',
    13: 'Enter',
    8: 'Backspace',
    46: 'Delete',
    36: 'Home',
    35: 'End',
    33: 'PageUp',
    34: 'PageDown',
    37: 'ArrowLeft',
    38: 'ArrowUp',
    39: 'ArrowRight',
    40: 'ArrowDown',
    16: 'ShiftLeft',
    17: 'ControlLeft',
    18: 'AltLeft'
  };

  const CHAT_RED = '#FF5555';
  const CHAT_DARK_GRAY = '#555555';
  const CHAT_GRAY = '#AAAAAA';
  const CHAT_WHITE = '#FFFFFF';
  const CHAT_ACCENT = {
    AUBERGINE: '#AA00AA',
    AQUA: '#55FFFF',
    BANANA: '#FFFF55',
    BLEND: '#55FFFF',
    BLOSSOM: '#00AAAA',
    BUBBLEGUM: '#FF55FF',
    CANDY_CANE: '#FF5555',
    CHERRY: '#FF5555',
    CHRISTMAS: '#FF5555',
    CORAL: '#00AAAA',
    DIGITAL_HORIZON: '#55FFFF',
    EXPRESS: '#AA00AA',
    LIME_WATER: '#55FFFF',
    LUSH: '#55FF55',
    HALOGEN: '#FF5555',
    HYPER: '#FF55FF',
    MAGIC: '#5555FF',
    MAY: '#FF55FF',
    ORANGE_JUICE: '#FFAA00',
    PASTEL: '#FF55FF',
    PUMPKIN: '#FFAA00',
    SATIN: '#FF5555',
    SNOWY_SKY: '#55FFFF',
    STEEL_FADE: '#5555FF',
    SUNDAE: '#FF5555',
    SUNKIST: '#FFFF55',
    WATER: '#55FFFF',
    LEGACY: '#55FFFF',
    WINTER: '#AAAAAA',
    PEONY: '#00AAAA',
    SHADOW: '#55FFFF',
    WOOD: '#00AA00',
    CREIDA: '#FFFFFF',
    CREIDA_TWO: '#FFFFFF',
    GOTHIC: '#FFFFFF',
    SEN: '#AA00AA',
    PURPLE: '#FFFFFF',
    TEST: '#FF5555',
    NORD: '#55FFFF'
  };

  function chatAccent() {
    try {
      const list = Array.isArray(window.RISE_THEMES) ? window.RISE_THEMES : null;
      const saved = Number(S.riseTheme);
      const theme = list && list.length ? list[Number.isInteger(saved) && saved >= 0 && saved < list.length ? saved : 0] : null;
      const id = String(theme && theme.id ? theme.id : '').toUpperCase();
      return CHAT_ACCENT[id] || CHAT_WHITE;
    } catch {
      return CHAT_WHITE;
    }
  }

  const ENTRIES = COMMANDS.map((command) => ({
    name: command.name,
    aliases: command.aliases,
    desc: command.desc,
    descLow: command.desc.toLowerCase(),
    usage: command.usage || '',
    aliasText: command.aliases.slice(1, 4).join(', ')
  }));

  function refreshEntries() {
    for (const entry of ENTRIES) {
      const command = COMMANDS.find((item) => item.name === entry.name) || {};
      const keys = COMMAND_KEYS[entry.name] || {};
      entry.desc = keys.desc ? tr(keys.desc, command.desc || '') : (command.desc || '');
      entry.descLow = entry.desc.toLowerCase();
      entry.usage = keys.usage ? tr(keys.usage, command.usage || '') : (command.usage || '');
    }
  }
  refreshEntries();

  let lastTrigger = '';
  let lastTriggerAt = 0;
  let pendingConfigLoad = null;

  function readJson(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key) || 'null') || fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  function moduleByName(name) {
    const lower = String(name || '').toLowerCase();
    return MODS.find((mod) => mod.name.toLowerCase() === lower) ||
      MODS.find((mod) => mod.nm?.n?.toLowerCase() === lower) ||
      null;
  }

  function normalizeCode(value) {
    if (typeof value === 'string') {
      if (value.startsWith('Key') || value.startsWith('Digit') || value.startsWith('F') ||
          value.startsWith('Arrow') || value.startsWith('Numpad') || value.startsWith('Mouse') || KEY_LABELS[value]) {
        return value;
      }
    }

    if (typeof value === 'number') {
      return LEGACY_KEYS[value] || `KeyCode${value}`;
    }

    return String(value || '');
  }

  function keyFromEvent(event) {
    return event.code || normalizeCode(event.keyCode);
  }

  function parseKey(input) {
    const raw = String(input === undefined || input === null ? '' : input).trim();

    if (!raw) {
      return 0;
    }

    const upper = raw.toUpperCase();

    if (upper === 'NONE' || upper === 'UNBOUND') {
      return 0;
    }

    if (upper === 'LEFTCLICK' || upper === 'LEFTMOUSE' || upper === 'MOUSE1' || upper === 'MB1') {
      return 'Mouse1';
    }

    if (upper === 'RIGHTCLICK' || upper === 'RIGHTMOUSE' || upper === 'MOUSE2' || upper === 'MB2') {
      return 'Mouse2';
    }

    if (upper === 'MIDDLECLICK' || upper === 'MIDDLEMOUSE' || upper === 'MOUSE3' || upper === 'MB3') {
      return 'Mouse3';
    }

    const mouse = /^(?:MOUSE|MB)(\d+)$/.exec(upper);

    if (mouse) {
      const num = parseInt(mouse[1], 10);

      if (num >= 1) {
        return `Mouse${num}`;
      }
    }

    const lower = raw.toLowerCase();

    if (NAMED_KEYS[lower]) {
      return NAMED_KEYS[lower];
    }

    if (/^F(?:[1-9]|1[0-9]|2[0-4])$/.test(upper)) {
      return upper;
    }

    if (/^KEY[A-Z]$/.test(upper)) {
      return `Key${upper.slice(3)}`;
    }

    if (/^DIGIT[0-9]$/.test(upper)) {
      return `Digit${upper.slice(5)}`;
    }

    if (/^NUMPAD[0-9]$/.test(upper)) {
      return `Numpad${upper.slice(6)}`;
    }

    if (/^NUM[0-9]$/.test(upper)) {
      return `Numpad${upper.slice(3)}`;
    }

    if (/^[A-Z]$/.test(upper)) {
      return `Key${upper}`;
    }

    if (/^[0-9]$/.test(upper)) {
      return `Digit${upper}`;
    }

    return 0;
  }

  function bindCodeString(key) {
    if (!key || key === 0) {
      return 'NONE';
    }

    const k = String(key);

    if (/^Mouse\d+$/.test(k)) {
      return k.toUpperCase();
    }

    if (/^Key[A-Z]$/.test(k)) {
      return k.slice(3);
    }

    if (/^Digit[0-9]$/.test(k)) {
      return k.slice(5);
    }

    if (/^Numpad[0-9]$/.test(k)) {
      return k.toUpperCase();
    }

    const names = {
      Space: 'SPACE',
      ShiftLeft: 'LSHIFT',
      ShiftRight: 'RSHIFT',
      ControlLeft: 'LCONTROL',
      ControlRight: 'RCONTROL',
      AltLeft: 'LMENU',
      AltRight: 'RMENU',
      Tab: 'TAB',
      Enter: 'RETURN',
      Backspace: 'BACK',
      Delete: 'DELETE',
      Insert: 'INSERT',
      Home: 'HOME',
      End: 'END',
      PageUp: 'PRIOR',
      PageDown: 'NEXT',
      ArrowUp: 'UP',
      ArrowDown: 'DOWN',
      ArrowLeft: 'LEFT',
      ArrowRight: 'RIGHT',
      CapsLock: 'CAPITAL',
      Escape: 'ESCAPE',
      Backquote: 'GRAVE',
      Minus: 'MINUS',
      Equal: 'EQUALS',
      BracketLeft: 'LBRACKET',
      BracketRight: 'RBRACKET',
      Backslash: 'BACKSLASH',
      Semicolon: 'SEMICOLON',
      Quote: 'APOSTROPHE',
      Comma: 'COMMA',
      Period: 'PERIOD',
      Slash: 'SLASH'
    };

    if (names[k]) {
      return names[k];
    }

    return k.toUpperCase();
  }

  function keyLabel(key) {
    if (!key || key === 0) {
      return 'NONE';
    }

    const code = normalizeCode(key);

    if (code === 'Mouse1') {
      return 'Left Click';
    }

    if (code === 'Mouse2') {
      return 'Right Click';
    }

    if (code === 'Mouse3') {
      return 'Middle Click';
    }

    const mouse = /^Mouse(\d+)$/.exec(code);

    if (mouse) {
      return `Button ${mouse[1]}`;
    }

    return bindCodeString(code) || 'NONE';
  }

  function keyMatches(key, code) {
    if (!key || !code) {
      return false;
    }

    const stored = normalizeCode(key);

    return stored === code;
  }

  function saveBinds() {
    const binds = {};

    for (const mod of MODS) {
      if (mod.key) {
        binds[mod.name] = mod.key;
      }
    }

    writeJson(BIND_KEY, binds);
  }

  function saveModuleBind(mod) {
    if (mod) {
      saveBinds();
    }
  }

  function loadBinds() {
    const binds = readJson(BIND_KEY, {});

    for (const [name, key] of Object.entries(binds)) {
      const mod = moduleByName(name);

      if (mod) {
        mod.key = key;
      }
    }
  }

  function readConfigBinds() {
    const map = readJson(CONFIG_BIND_KEY, {});
    return map && typeof map === 'object' ? map : {};
  }

  function saveConfigBinds(map) {
    writeJson(CONFIG_BIND_KEY, map || {});
  }

  function readConfigs() {
    const configs = readJson(CONFIG_KEY, {});
    return configs && typeof configs === 'object' ? configs : {};
  }

  function writeConfigs(configs) {
    return writeJson(CONFIG_KEY, configs);
  }

  function serializeModule(mod) {
    return {
      name: mod.name,
      enabled: Boolean(mod.on),
      key: mod.key || 0,
      settings: mod.settings.map((setting) => ({
        name: setting.n,
        type: setting.t,
        value: setting.t === 'c'
          ? (Array.isArray(setting.v) ? setting.v.slice() : setting.v)
          : setting.t === 'e'
            ? (setting.vals?.[setting.v] ?? setting.v)
            : setting.v
      }))
    };
  }

  function applySetting(setting, entry) {
    if (!setting || !entry) {
      return;
    }

    if (setting.t === 'e') {
      let index = Number(entry.value);

      if (typeof entry.value === 'string' && Array.isArray(setting.vals)) {
        index = setting.vals.indexOf(entry.value);
      }

      if (Number.isInteger(index) && index >= 0 && index < setting.vals.length) {
        setting.v = index;
      }
    } else if (setting.t === 'b') {
      setting.v = entry.value ? 1 : 0;
      setting.bs = setting.v;
    } else if (setting.t === 'n') {
      const value = Number(entry.value);

      if (Number.isFinite(value)) {
        setting.v = value;
      }
    } else if (setting.t === 'c') {
      if (Array.isArray(entry.value)) {
        setting.v = entry.value.slice();
      }
    }
  }

  function applyConfig(config) {
    if (!config || !Array.isArray(config.modules)) {
      return false;
    }

    for (const entry of config.modules) {
      const mod = moduleByName(entry.name);

      if (!mod) {
        continue;
      }

      if (Array.isArray(entry.settings)) {
        for (const stored of entry.settings) {
          applySetting(mod.settings.find((setting) => setting.n === stored.name), stored);
        }
      }

      if (entry.key !== undefined) {
        mod.key = entry.key;
      }

      if (mod.name !== 'ClickGui') {
        setModuleOn(mod, Boolean(entry.enabled));
      }
    }

    saveBinds();

    return true;
  }

  function snapshotConfig(name) {
    return {
      version: CONFIG_VERSION,
      name,
      savedAt: Date.now(),
      modules: MODS.map(serializeModule)
    };
  }

  function saveConfigNamed(name) {
    const configs = readConfigs();
    configs[name] = snapshotConfig(name);
    return writeConfigs(configs);
  }

  function loadConfigNamed(name) {
    const configs = readConfigs();
    const config = configs[name];

    if (!config) {
      return false;
    }

    return applyConfig(config);
  }

  function deleteConfigNamed(name) {
    const configs = readConfigs();

    if (!Object.prototype.hasOwnProperty.call(configs, name)) {
      return false;
    }

    delete configs[name];
    writeConfigs(configs);

    try {
      const binds = readConfigBinds();

      if (Object.prototype.hasOwnProperty.call(binds, name)) {
        delete binds[name];
        saveConfigBinds(binds);
      }
    } catch {

    }

    return true;
  }

  function bindModuleAliases(mod) {
    const list = [];

    if (mod.name) {
      list.push(String(mod.name));
    }

    for (const alias of mod.alias || []) {
      if (alias) {
        list.push(String(alias));
      }
    }

    return list;
  }

  function riseCategoryName(cat) {
    const id = cat === 'Visual' ? 'RENDER' : cat === 'Misc' ? 'OTHER' : String(cat || 'OTHER').toUpperCase();
    const fallback = cat === 'Visual' ? 'Render' : cat === 'Misc' ? 'Other' : String(cat || 'Exploit');
    try {
      const api = window.__riseI18n;
      if (api && typeof api.catName === 'function') {
        const value = api.catName(id, null);
        if (typeof value === 'string') {
          return value;
        }
      }
    } catch {

    }
    return fallback;
  }

  function bindableToken(b) {
    if (!b) {
      return '';
    }

    if (b.kind === 'config') {
      return b.name;
    }

    const aliases = [b.mod.name].concat(b.mod.alias || []).filter((x) => x && String(x).trim());

    if (aliases.length) {
      const single = aliases.find((x) => !String(x).includes(' '));

      return String(single || aliases[0]);
    }

    return b.mod.name;
  }

  function bindableKey(b) {
    if (!b) {
      return 0;
    }

    if (b.kind === 'module') {
      return b.mod.key || 0;
    }

    const map = readConfigBinds();
    return map[b.name] || 0;
  }

  function setBindableKey(b, key) {
    if (!b) {
      return;
    }

    if (b.kind === 'module') {
      b.mod.key = key;
      saveBinds();
      return;
    }

    const map = readConfigBinds();

    if (key) {
      map[b.name] = key;
    } else {
      delete map[b.name];
    }

    saveConfigBinds(map);
  }

  function allBindables() {
    const list = [];

    for (const mod of MODS) {
      if (!mod) {
        continue;
      }

      const display = moduleDisplayName(mod.name);
      list.push({
        kind: 'module',
        mod,
        name: mod.name,
        display,
        aliases: bindModuleAliases(mod),
        subtitle: trf('ui.command.palette.bind.subtitle.module', '%s • Module', riseCategoryName(mod.cat))
      });
    }

    for (const name of Object.keys(readConfigs())) {
      list.push({
        kind: 'config',
        name,
        aliases: [name],
        subtitle: tr('ui.command.palette.bind.subtitle.config', BIND_SUBTITLE_CONFIG)
      });
    }

    return list;
  }

  function normNoSpace(text) {
    return String(text || '').toLowerCase().replace(/ /g, '');
  }

  function bindableByToken(token) {
    const query = normNoSpace(token);

    if (!query) {
      return null;
    }

    for (const b of allBindables()) {
      if (normNoSpace(b.name) === query) {
        return b;
      }

      for (const alias of b.aliases || []) {
        if (normNoSpace(alias) === query) {
          return b;
        }
      }
    }

    return null;
  }

  function inGameHotkeysAllowed() {
    try {
      return document.documentElement?.getAttribute('data-rise-ingame') === '1';
    } catch {
      return false;
    }
  }

  function triggerBound(code) {
    if (!code || code === 'Escape') {
      return;
    }

    if (!inGameHotkeysAllowed()) {
      return;
    }

    if (window.__risePalette && window.__risePalette.isOpen()) {
      return;
    }

    const now = performance.now();

    if (code === lastTrigger && now - lastTriggerAt < 80) {
      return;
    }

    lastTrigger = code;
    lastTriggerAt = now;

    const clickGui = typeof getMod === 'function' ? getMod('ClickGui') : null;

    if (clickGui && !S.binding && !S.bindBool && keyMatches(clickGui.key, code)) {
      S.open = !S.open;
      S.wheel = 0;

      if (typeof killHint === 'function') {
        killHint();
      }

      return;
    }

    if (S.open || S.binding || S.bindBool) {
      return;
    }

    for (const mod of MODS) {
      if (mod === clickGui) {
        continue;
      }

      if (keyMatches(mod.key, code)) {
        setModuleOn(mod, !mod.on);
      }
    }

    const configBinds = readConfigBinds();

    for (const [name, key] of Object.entries(configBinds)) {
      if (keyMatches(key, code)) {
        loadConfigNamed(name);
        break;
      }
    }
  }

  function emitParts(out, parts) {
    let text = '';

    for (const part of parts) {
      text += String(part[0] === undefined || part[0] === null ? '' : part[0]);
    }

    out.push({ text, parts, color: CHAT_WHITE });
  }

  function emit(out, text) {
    emitParts(out, [[`Rise » ${text}`, null]]);
  }

  function emitRaw(out, text) {
    emitParts(out, [[String(text), null]]);
  }

  function findCommand(token) {
    const lower = String(token || '').toLowerCase();

    for (const command of COMMANDS) {
      if (command.aliases.some((alias) => alias.toLowerCase() === lower)) {
        return command;
      }
    }

    return null;
  }

  function commandHelp(out) {
    for (const command of COMMANDS) {
      const cap = command.name ? command.name[0].toUpperCase() + command.name.slice(1) : '';
      emitParts(out, [
        [`Rise » ${cap} [${command.aliases.join(', ')}] `, null],
        ['» ', CHAT_DARK_GRAY],
        [COMMAND_KEYS[command.name] && COMMAND_KEYS[command.name].desc ? tr(COMMAND_KEYS[command.name].desc, command.desc) : command.desc, CHAT_GRAY]
      ]);
    }
  }

  function commandBind(out, args) {
    if (args.length === 3) {
      const target = bindableByToken(args[1]);

      if (!target) {
        emit(out, tr('command.bind.invalidmodule', BIND_INVALID));
        return;
      }

      const key = parseKey(args[2]);
      setBindableKey(target, key);
      emit(out, `Bound ${target.kind === 'module' ? moduleDisplayName(target.name) : target.name} to ${keyLabel(key)}`);
      emit(out, 'Remember you can bind configs by doing .bind configname key');
      return;
    }

    if (args.length === 2 && args[1].toLowerCase() === 'list') {
      emit(out, 'Displaying all active binds');

      for (const b of allBindables()) {
        const key = bindableKey(b);

        if (!key) {
          continue;
        }

        const alias0 = b.kind === 'module' ? moduleDisplayName(b.mod.name) : b.name;
        const accent = chatAccent();
        emitParts(out, [[`> ${alias0}`, accent], [` ${keyLabel(key)}`, CHAT_WHITE]]);
      }

      return;
    }

    emitParts(out, [['Rise » ', null], [INVALID_ARGS, CHAT_RED]]);
    emit(out, `Correct Usage: ${BIND_USAGE}`);
  }

  function commandConfig(out, args) {
    if (args.length === 1) {
      return;
    }

    const action = args[1].toLowerCase();

    if (args.length === 2) {
      if (action === 'list') {
        emit(out, tr('command.config.selectload', CONFIG_SELECTLOAD));

        for (const name of Object.keys(readConfigs())) {
          emitParts(out, [[`> ${name}`, chatAccent()]]);
        }

        return;
      }

      if (action === 'folder') {
        emit(out, tr('command.config.folder', CONFIG_FOLDER));
        return;
      }

      emit(out, tr('command.config.actions', CONFIG_ACTIONS));
      return;
    }

    if (args.length === 3) {
      const name = args[2];

      if (action === 'load') {
        const configs = readConfigs();

        if (!Object.prototype.hasOwnProperty.call(configs, name)) {
          emit(out, tr('command.config.notfound', CONFIG_NOTFOUND));
          return;
        }

        if (name.toLowerCase() !== 'latest') {
          configs.latest = snapshotConfig('latest');
          writeConfigs(configs);
        }

        if (loadConfigNamed(name)) {
          pendingConfigLoad = name;
          emit(out, trf('command.config.loaded', 'Loaded %s config file!', name));
          emit(out, tr('command.config.accident', CONFIG_ACCIDENT));
        } else {
          emit(out, tr('command.config.notfound', CONFIG_NOTFOUND));
        }

        return;
      }

      if (action === 'create' || action === 'save') {
        if (name.toLowerCase() === 'latest') {
          emit(out, tr('command.config.reserved', CONFIG_RESERVED));
          return;
        }

        if (saveConfigNamed(name)) {
          emit(out, tr('command.config.saved', CONFIG_SAVED));
          emit(out, tr('command.config.reminder', CONFIG_REMINDER));
        }

        return;
      }

      if (action === 'delete' || action === 'del' || action === 'remove') {
        if (name.toLowerCase() === 'latest') {
          emit(out, tr('command.config.reserved', CONFIG_RESERVED));
          return;
        }

        if (deleteConfigNamed(name)) {
          emit(out, trf('command.config.deleted', CONFIG_DELETED, name));
        } else {
          emit(out, tr('command.config.notfound', CONFIG_NOTFOUND));
        }

        return;
      }

      emit(out, tr('command.config.usage', CONFIG_USAGE));
      return;
    }

    emit(out, tr('command.config.actions', CONFIG_ACTIONS));
  }

  function rpOut(text, color) {
    const c = color || '#FFFFFF';

    return { text, color: c, parts: [[text, c]] };
  }

  function commandResourcePack(out, args) {
    const api = window.__riseResourcePacks;
    const rawSub = String(args[1] === undefined || args[1] === null ? '' : args[1]).toLowerCase();
    const subMap = {
      i: 'import',
      import: 'import',
      l: 'load',
      load: 'load',
      ul: 'unload',
      unload: 'unload',
      list: 'list',
      d: 'delete',
      delete: 'delete'
    };
    const sub = subMap[rawSub];

    if (!api) {
      emit(out, tr('command.resourcepack.unavailable', 'Resource pack manager is not ready'));
      return;
    }

    if (!sub || sub === 'import' && args.length !== 2 || sub === 'list' && args.length !== 2) {
      emit(out, tr('command.resourcepack.invalid', 'Invalid resource pack command. Usage: .resourcepack <import|load|unload|list|delete>'));
      return;
    }

    if (sub === 'import') {
      emit(out, tr('command.resourcepack.importing', 'Select a resource pack ZIP file…'));
      api.pickAndImport().then((result) => {
        if (!result || result.canceled) {
          return;
        }

        const lines = [];

        for (const name of result.imported || []) {
          lines.push(rpOut(trf('command.resourcepack.imported', 'Imported resource pack: %s', name), '#7CFFB2'));
        }

        for (const error of result.errors || []) {
          const extra = error.error === 'notzip' ? tr('command.resourcepack.notzip', 'Not a valid ZIP file') : String(error.error || '');
          const label = String(error.name || '') + (extra ? ' (' + extra + ')' : '');

          lines.push(rpOut(trf('command.resourcepack.importfailed', 'Import failed: %s', label), '#FF8888'));
        }

        if (lines.length) {
          sendOutput(lines);
        }
      }).catch((error) => {
        sendOutput([rpOut(trf('command.resourcepack.importfailed', 'Import failed: %s', String(error && error.message || error)), '#FF8888')]);
      });
      return;
    }

    const name = args.slice(2).join(' ').trim();

    if (sub !== 'list' && !name) {
      emit(out, tr('command.resourcepack.emptyname', 'Missing resource pack name'));
      return;
    }

    if (sub === 'list') {
      api.list().then((items) => {
        const lines = [];

        if (!items || !items.length) {
          lines.push(rpOut(tr('command.resourcepack.nopacks', 'No resource packs imported'), '#AAAAAA'));
        } else {
          lines.push(rpOut(tr('command.resourcepack.listheader', 'Resource packs:'), '#FFFFFF'));

          for (const item of items) {
            const tag = item.loaded
              ? trf('command.resourcepack.loadedtag', '[loaded #%s]', item.order)
              : tr('command.resourcepack.unloadedtag', '[not loaded]');

            lines.push(rpOut((item.loaded ? '' : '') + tag + ' ' + item.name, item.loaded ? '#7CFFB2' : '#AAAAAA'));
          }
        }

        sendOutput(lines);
      }).catch((error) => {
        sendOutput([rpOut(trf('command.resourcepack.importfailed', 'Import failed: %s', String(error && error.message || error)), '#FF8888')]);
      });
      return;
    }

    if (sub === 'load') {
      api.load(name).then((result) => {
        if (result && result.ok) {
          sendOutput([rpOut(trf('command.resourcepack.loaded', 'Loaded resource pack: %s (#%s)', result.name, result.order), '#7CFFB2')]);
        } else {
          sendOutput([rpOut(trf('command.resourcepack.notfound', 'Resource pack not found: %s', result && result.name || name), '#FF8888')]);
        }
      }).catch((error) => {
        sendOutput([rpOut(trf('command.resourcepack.importfailed', 'Import failed: %s', String(error && error.message || error)), '#FF8888')]);
      });
      return;
    }

    if (sub === 'unload') {
      api.unload(name).then((result) => {
        if (result && result.ok) {
          sendOutput([rpOut(trf('command.resourcepack.unloaded', 'Unloaded resource pack: %s', result.name), '#FFD24A')]);
        } else {
          sendOutput([rpOut(trf('command.resourcepack.notfound', 'Resource pack not found: %s', result && result.name || name), '#FF8888')]);
        }
      }).catch((error) => {
        sendOutput([rpOut(trf('command.resourcepack.importfailed', 'Import failed: %s', String(error && error.message || error)), '#FF8888')]);
      });
      return;
    }

    if (sub === 'delete') {
      api.deletePack(name).then((result) => {
        if (result && result.ok) {
          sendOutput([rpOut(trf('command.resourcepack.deleted', 'Deleted resource pack: %s', result.name), '#FFD24A')]);
        } else {
          sendOutput([rpOut(trf('command.resourcepack.notfound', 'Resource pack not found: %s', result && result.name || name), '#FF8888')]);
        }
      }).catch((error) => {
        sendOutput([rpOut(trf('command.resourcepack.importfailed', 'Import failed: %s', String(error && error.message || error)), '#FF8888')]);
      });
    }
  }

  function parseTransferTarget(raw) {
    let s = String(raw === undefined || raw === null ? '' : raw).trim();

    if (!s || /\s/.test(s)) {
      return '';
    }

    let scheme = '';
    const schemeMatch = s.match(/^([a-z][a-z0-9+.-]*):\/\//i);

    if (schemeMatch) {
      scheme = schemeMatch[1].toLowerCase();

      if (scheme !== 'ws' && scheme !== 'wss') {
        return '';
      }

      s = s.slice(schemeMatch[0].length);
    }

    if (!s || /[\/?#@\s]/.test(s)) {
      return '';
    }

    let host = '';
    let portText = '';

    if (s.startsWith('[')) {
      const close = s.indexOf(']');

      if (close < 0) {
        return '';
      }

      host = s.slice(1, close);
      const rest = s.slice(close + 1);

      if (rest) {
        if (!rest.startsWith(':') || rest.length === 1) {
          return '';
        }

        portText = rest.slice(1);
      }
    } else {
      const colon = s.indexOf(':');

      if (colon < 0) {
        host = s;
      } else if (s.indexOf(':', colon + 1) >= 0) {
        return '';
      } else {
        host = s.slice(0, colon);
        portText = s.slice(colon + 1);

        if (!portText) {
          return '';
        }
      }

      if (!host || !/^[a-z0-9.-]+$/i.test(host)) {
        return '';
      }
    }

    if (!host) {
      return '';
    }

    if (portText && !/^[0-9]{1,5}$/.test(portText)) {
      return '';
    }

    if (!scheme) {
      const bare = host.toLowerCase();
      const loopback = bare === 'localhost' || bare === '::1' || /^127\./.test(bare);
      const explicitPort = portText ? Number(portText) : 0;

      if (loopback) {
        scheme = 'ws';
      } else if (location.protocol === 'https:' || explicitPort === 443) {
        scheme = 'wss';
      } else {
        scheme = 'ws';
      }
    }

    const port = portText ? Number(portText) : (scheme === 'wss' ? 443 : 80);

    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      return '';
    }

    let parsed;

    try {
      parsed = new URL((host.includes(':') ? 'ws://[' + host + ']:' : 'ws://' + host + ':') + port);
    } catch {
      return '';
    }

    return scheme + '://' + parsed.hostname + ':' + port;
  }

  function commandTransfer(out, args) {
    if (args.length !== 2) {
      emit(out, tr('command.transfer.invalid', 'Invalid address. Usage: .transfer ip[:port]'));
      return;
    }

    const target = parseTransferTarget(args[1]);

    if (!target) {
      emit(out, tr('command.transfer.invalid', 'Invalid address. Usage: .transfer ip[:port]'));
      return;
    }

    if (!findGameFrame()) {
      emit(out, tr('command.transfer.nogame', 'Game is not ready'));
      return;
    }

    sendToGame({
      channel: 'rise-command',
      type: 'transfer',
      address: target
    });
    emit(out, trf('command.transfer.sending', 'Transferring to %s…', target));
  }

  function dispatch(line, chatInput) {
    const out = [];
    const pack = (code) => ({ code, out });

    let s = String(line === undefined || line === null ? '' : line).trim();

    if (!s) {
      return pack('not');
    }

    const dot = s.startsWith('.');
    const slash = !chatInput && s.startsWith('/');

    if (dot) {
      s = s.slice(1);
    } else if (slash) {
      s = s.slice(1);
    } else if (chatInput) {
      return pack('not');
    }

    if (!s) {
      emit(out, tr('command.unknown', UNKNOWN));
      return pack('unknown');
    }

    const args = s.trim().split(/\s+/);
    const command = findCommand(args[0]);

    if (!command) {
      emit(out, tr('command.unknown', UNKNOWN));
      return pack('unknown');
    }

    try {
      if (command.name === 'help') {
        commandHelp(out);
      } else if (command.name === 'bind') {
        commandBind(out, args);
      } else if (command.name === 'config') {
        commandConfig(out, args);
      } else if (command.name === 'transfer') {
        commandTransfer(out, args);
      } else if (command.name === 'resourcepack') {
        commandResourcePack(out, args);
      }
    } catch {

    }

    try {
      trackerRecordCommand(command, args);

      if (pendingConfigLoad) {
        const loadedName = pendingConfigLoad;
        pendingConfigLoad = null;
        trackerConfigLoaded(loadedName);
      }
    } catch {

    }

    return pack('executed');
  }

  function findGameFrame() {
    for (const frame of document.querySelectorAll('iframe')) {
      let src = '';

      try {
        src = String(frame.src || '');
      } catch {

      }

      if (src.startsWith(GAME_ORIGIN + GAME_PREFIX)) {
        return frame;
      }
    }

    return null;
  }

  function isGameSource(source) {
    const frame = findGameFrame();

    return Boolean(frame && frame.contentWindow === source);
  }

  function sendToGame(message) {
    const frame = findGameFrame();

    if (!frame?.contentWindow) {
      return;
    }

    try {
      frame.contentWindow.postMessage(message, GAME_ORIGIN);
    } catch {

    }
  }

  function sendOutput(lines) {
    if (!Array.isArray(lines) || lines.length === 0) {
      return;
    }

    sendToGame({
      channel: 'rise-command',
      type: 'output',
      lines
    });
  }

  function commandScore(entry, query) {
    if (!query) {
      return 1;
    }

    let score = 0;
    const name = entry.name.toLowerCase();

    if (name.startsWith(query)) {
      score += 6;
    } else if (name.includes(query)) {
      score += Math.max(0, 4 - name.indexOf(query) * 0.1);
    }

    for (let i = 1; i < entry.aliases.length; i += 1) {
      const alias = entry.aliases[i].toLowerCase();

      if (alias.startsWith(query)) {
        score += 3;
      } else if (alias.includes(query)) {
        score += Math.max(0, 2 - alias.indexOf(query) * 0.05);
      }
    }

    if (entry.descLow.includes(query)) {
      score += 1;
    }

    return score;
  }

  const PALETTE_SCALE = 2;
  const paletteView = { w: 0, h: 0 };
  let palettePushTimer = 0;
  const SUGGESTED_META = 'Suggested';
  const REASONS = {
    'ui.command.palette.suggested.reason.recentConfig': 'Recently loaded config',
    'ui.command.palette.suggested.reason.recentBind': 'Recently bound target',
    'ui.command.palette.suggested.reason.dirtyConfig': 'Unsaved changes since load',
    'ui.command.palette.suggested.reason.bindUnboundFrequent': 'Frequently used unbound module',
    'ui.command.palette.suggested.reason.toggleFrequent': 'Frequently toggled',
    'ui.command.palette.suggested.reason.moduleFrequent': 'Frequently configured',
    'ui.command.palette.suggested.reason.mostUsedConfig': 'Most used config',
    'ui.command.palette.suggested.reason.toggleRecent': 'Recently using toggle',
    'ui.command.palette.suggested.reason.moduleRecent': 'Recently using module',
    'ui.command.palette.suggested.reason.friendRecent': 'Recently using friend',
    'ui.command.palette.suggested.reason.serverJoin': 'Just joined server',
    'ui.command.palette.suggested.reason.mostUsed': 'Most used'
  };

  function reasonText(key) {
    if (key === undefined || key === null) {
      return '';
    }

    return tr(key, REASONS[key] || '');
  }

  const TRACK_KEY = 'rise.commandUsage';
  const TR = {
    loaded: false,
    counts: new Map(),
    eligible: new Map(),
    times: new Map(),
    lastExecuted: null,
    lastLoadedConfig: null,
    lastLoadedConfigFp: null,
    lastLoadedConfigAt: 0,
    lastBindTarget: null,
    lastServerJoinAt: 0,
    lastServerHost: null,
    sessionPrev: 0,
    sessionCur: 0,
    configMap: new Map()
  };

  function trackerLoad() {
    if (TR.loaded) {
      return;
    }

    TR.loaded = true;

    try {
      const raw = JSON.parse(localStorage.getItem(TRACK_KEY) || 'null');

      if (!raw || typeof raw !== 'object') {
        return;
      }

      if (typeof raw.lastExecuted === 'string' && raw.lastExecuted.trim()) {
        TR.lastExecuted = raw.lastExecuted.trim();
      }

      if (typeof raw.lastLoadedConfig === 'string' && raw.lastLoadedConfig.trim()) {
        TR.lastLoadedConfig = raw.lastLoadedConfig.trim();
      }

      if (typeof raw.lastLoadedConfigFingerprint === 'string' && raw.lastLoadedConfigFingerprint.trim()) {
        TR.lastLoadedConfigFp = raw.lastLoadedConfigFingerprint.trim();
      }

      if (Number.isFinite(Number(raw.lastLoadedConfigAt))) {
        TR.lastLoadedConfigAt = Number(raw.lastLoadedConfigAt) || 0;
      }

      if (typeof raw.lastBindTarget === 'string' && raw.lastBindTarget.trim()) {
        TR.lastBindTarget = raw.lastBindTarget.trim();
      }

      if (Number.isFinite(Number(raw.lastServerJoinAt))) {
        TR.lastServerJoinAt = Number(raw.lastServerJoinAt) || 0;
      }

      if (typeof raw.lastServerHost === 'string' && raw.lastServerHost.trim()) {
        TR.lastServerHost = raw.lastServerHost.trim();
      }

      if (raw.counts && typeof raw.counts === 'object') {
        for (const [key, value] of Object.entries(raw.counts)) {
          const num = Number(value);

          if (key && Number.isFinite(num) && num > 0) {
            TR.counts.set(key, Math.floor(num));
          }
        }
      }

      if (raw.suggestionNextEligibleAt && typeof raw.suggestionNextEligibleAt === 'object') {
        for (const [key, value] of Object.entries(raw.suggestionNextEligibleAt)) {
          const num = Number(value);

          if (key && Number.isFinite(num) && num > 0) {
            TR.eligible.set(key, Math.floor(num));
          }
        }
      }
    } catch {

    }
  }

  function trackerSave() {
    try {
      const obj = { version: '6.9.5' };

      if (TR.lastExecuted && String(TR.lastExecuted).trim()) {
        obj.lastExecuted = String(TR.lastExecuted).trim();
      }

      if (TR.lastLoadedConfig && String(TR.lastLoadedConfig).trim()) {
        obj.lastLoadedConfig = String(TR.lastLoadedConfig).trim();
      }

      if (TR.lastLoadedConfigFp && String(TR.lastLoadedConfigFp).trim()) {
        obj.lastLoadedConfigFingerprint = String(TR.lastLoadedConfigFp).trim();
      }

      if (TR.lastLoadedConfigAt > 0) {
        obj.lastLoadedConfigAt = TR.lastLoadedConfigAt;
      }

      if (TR.lastBindTarget && String(TR.lastBindTarget).trim()) {
        obj.lastBindTarget = String(TR.lastBindTarget).trim();
      }

      if (TR.lastServerJoinAt > 0) {
        obj.lastServerJoinAt = TR.lastServerJoinAt;
      }

      if (TR.lastServerHost && String(TR.lastServerHost).trim()) {
        obj.lastServerHost = String(TR.lastServerHost).trim();
      }

      const eligible = {};

      for (const [key, value] of TR.eligible.entries()) {
        if (key && Number.isFinite(value) && value > 0) {
          eligible[key] = value;
        }
      }

      obj.suggestionNextEligibleAt = eligible;
      const counts = {};

      for (const [key, value] of TR.counts.entries()) {
        if (key && Number.isFinite(value) && value > 0) {
          counts[key] = value;
        }
      }

      obj.counts = counts;
      localStorage.setItem(TRACK_KEY, JSON.stringify(obj));
    } catch {

    }
  }

  function hashText(text) {
    const str = String(text === undefined || text === null ? '' : text);
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;

    for (let i = 0; i < str.length; i += 1) {
      const c = str.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193);
      h2 = Math.imul(h2 ^ c, 0x85ebca6b);
    }

    const a = (h1 >>> 0).toString(16).padStart(8, '0');
    const b = (h2 >>> 0).toString(16).padStart(8, '0');
    return a + b;
  }

  function currentConfigMap() {
    const map = {};

    for (const mod of MODS) {
      if (!mod) {
        continue;
      }

      const bag = {};

      for (const setting of mod.settings || []) {
        if (!setting || setting.n === 'Visible') {
          continue;
        }

        let value = setting.v;

        if (setting.t === 'c' && Array.isArray(value)) {
          value = value.slice(0, 3);
        }

        bag[setting.n] = value;
      }

      map[mod.name] = JSON.stringify(bag);
    }

    return map;
  }

  function currentFingerprint() {
    try {
      return hashText(JSON.stringify(currentConfigMap()));
    } catch {
      return null;
    }
  }

  function trackerConfigLoaded(name) {
    if (name === undefined || name === null) {
      return;
    }

    const trimmed = String(name).trim();

    if (!trimmed || trimmed.toLowerCase() === 'latest') {
      return;
    }

    trackerLoad();

    try {
      const map = currentConfigMap();
      const per = new Map();

      for (const key of Object.keys(map)) {
        per.set(key, hashText(map[key]));
      }

      TR.lastLoadedConfig = trimmed;
      TR.lastLoadedConfigFp = hashText(JSON.stringify(map));
      TR.lastLoadedConfigAt = Date.now();
      TR.configMap = per;
      trackerSave();
    } catch {

    }
  }

  function trackerSessionStart() {
    trackerLoad();
    TR.sessionPrev = TR.sessionCur;
    TR.sessionCur = Date.now();
  }

  function trackerSessionElapsed() {
    return TR.sessionPrev > 0 && TR.sessionCur > 0 ? Math.max(0, TR.sessionCur - TR.sessionPrev) : -1;
  }

  function trackerDirtyModuleCount() {
    try {
      if (!TR.configMap.size) {
        return -1;
      }

      const map = currentConfigMap();
      let diff = 0;

      for (const [key, stored] of TR.configMap.entries()) {
        const cur = map[key];

        if (cur !== undefined) {
          const h = hashText(cur);

          if (stored !== null && h !== stored) {
            diff += 1;
          }
        }
      }

      return diff;
    } catch {
      return -1;
    }
  }

  function trackerCount(key) {
    if (!key) {
      return 0;
    }

    trackerLoad();
    return TR.counts.get(key) || 0;
  }

  function trackerTime(key) {
    trackerLoad();
    return TR.times.get(key) || 0;
  }

  function trackerRecordKey(key) {
    if (!key) {
      return;
    }

    trackerLoad();
    TR.times.set(key, Date.now());
    TR.counts.set(key, (TR.counts.get(key) || 0) + 1);
    trackerSave();
  }

  function trackerRecent(key, windowMs) {
    if (!key || !(windowMs > 0)) {
      return false;
    }

    trackerLoad();
    const t = TR.times.get(key) || 0;
    return t > 0 && Date.now() - t <= windowMs;
  }

  function trackerEligible(key) {
    if (!key) {
      return true;
    }

    trackerLoad();
    return Date.now() >= (TR.eligible.get(key) || 0);
  }

  function trackerShown(key) {
    if (!key) {
      return;
    }

    trackerLoad();
    const k = 'suggest.shown:' + key;
    TR.counts.set(k, (TR.counts.get(k) || 0) + 1);
    trackerSave();
  }

  function trackerAccepted(key) {
    if (!key) {
      return;
    }

    trackerLoad();
    const now = Date.now();
    TR.eligible.set(key, Math.max(TR.eligible.get(key) || 0, now + 60000));
    const k = 'suggest.accepted:' + key;
    TR.counts.set(k, (TR.counts.get(k) || 0) + 1);
    trackerSave();
  }

  function trackerIgnored(key) {
    if (!key) {
      return;
    }

    trackerLoad();
    const now = Date.now();
    const k = 'suggest.ignored:' + key;
    const count = (TR.counts.get(k) || 0) + 1;
    TR.counts.set(k, count);
    const shift = Math.min(4, count - 1);
    const cool = key.startsWith('config.save.dirty:')
      ? Math.min(1800000, 300000 * (1 << shift))
      : Math.min(600000, 30000 * (1 << shift));
    TR.eligible.set(key, Math.max(TR.eligible.get(key) || 0, now + cool));
    trackerSave();
  }

  function trackerTopKeys(prefix, limit) {
    trackerLoad();

    if (!prefix || !(limit > 0)) {
      return [];
    }

    const list = [];

    for (const [key, value] of TR.counts.entries()) {
      if (key && key.startsWith(prefix) && value > 0) {
        list.push([key, value]);
      }
    }

    list.sort((a, b) => b[1] - a[1]);
    return list.slice(0, limit).map((item) => item[0]);
  }

  function trackerAliasChoice(cmdName) {
    const cmd = COMMANDS.find((c) => c.name === cmdName);

    if (!cmd) {
      return '.' + cmdName;
    }

    const lower = cmdName.toLowerCase();
    let best = null;
    let bestCount = -1;
    let bestTime = -1;
    let bestLen = Infinity;

    for (const expr of cmd.aliases) {
      if (expr === null || expr === undefined) {
        continue;
      }

      const t = String(expr).trim();

      if (!t) {
        continue;
      }

      const key = 'cmd.alias:' + lower + ':' + t.toLowerCase();
      const count = trackerCount(key);
      const time = trackerTime(key);
      const len = t.length;

      if (count > bestCount || (count === bestCount && time > bestTime) || (count === bestCount && time === bestTime && len < bestLen)) {
        best = t;
        bestCount = count;
        bestTime = time;
        bestLen = len;
      }
    }

    return '.' + (best || cmdName);
  }

  function trackerArgCount(cmdLower, argIndex, value) {
    const v = String(value === undefined || value === null ? '' : value).trim();

    if (!cmdLower || !v) {
      return 0;
    }

    return trackerCount('arg:' + cmdLower + ':' + argIndex + ':' + v.toLowerCase());
  }

  function riseAliasesOfBindable(b) {
    if (!b) {
      return [];
    }

    if (b.kind === 'config') {
      return [b.name];
    }

    return [b.mod.name].concat(b.mod.alias || []).filter((x) => x !== null && x !== undefined && String(x).trim()).map((x) => String(x));
  }

  function riseTokenOfAliases(aliases, name) {
    let fallback = null;

    for (const raw of aliases || []) {
      if (raw === null || raw === undefined) {
        continue;
      }

      const s = String(raw).trim();

      if (!s) {
        continue;
      }

      const stripped = s.replace(/ /g, '');

      if (!stripped) {
        continue;
      }

      if (!s.includes(' ')) {
        return stripped;
      }

      if (fallback === null) {
        fallback = stripped;
      }
    }

    if (fallback !== null) {
      return fallback;
    }

    const nm = String(name === undefined || name === null ? '' : name).trim().replace(/ /g, '');
    return nm || null;
  }

  function resolveCanonicalToken(value) {
    try {
      const b = bindableByToken(value);

      if (b) {
        return riseTokenOfAliases(riseAliasesOfBindable(b), b.name);
      }

      const mod = moduleByName(value);

      if (mod) {
        return riseTokenOfAliases([mod.name].concat(mod.alias || []), mod.name);
      }
    } catch {

    }

    return null;
  }

  function trackerRecordCommand(command, args) {
    if (!command || !Array.isArray(args) || !args.length) {
      return;
    }

    trackerLoad();
    const joined = args.join(' ').trim();

    if (joined) {
      TR.lastExecuted = '.' + joined;
    }

    const s1 = command.name || args[0];
    const s2 = String(s1).trim().toLowerCase();

    if (!s2) {
      trackerSave();
      return;
    }

    trackerRecordKey('cmd:' + s2);
    const first = String(args[0] === undefined || args[0] === null ? '' : args[0]).trim();

    if (first) {
      trackerRecordKey('cmd.alias:' + s2 + ':' + first.toLowerCase());
    }

    for (let i = 1; i < args.length; i += 1) {
      const token = String(args[i] === undefined || args[i] === null ? '' : args[i]).trim();

      if (!token) {
        continue;
      }

      const low = token.toLowerCase();
      const argIdx = i - 1;
      trackerRecordKey('arg:' + s2 + ':' + argIdx + ':' + low);
      const resolved = resolveCanonicalToken(token);

      if (resolved) {
        const rLow = resolved.toLowerCase();

        if (rLow && rLow !== low) {
          trackerRecordKey('arg:' + s2 + ':' + argIdx + ':' + rLow);
        }
      }
    }

    if (s2 === 'config' && args.length >= 3) {
      if (String(args[1]).toLowerCase() === 'load') {
        const name = String(args[2] === undefined || args[2] === null ? '' : args[2]).trim();

        if (name) {
          trackerRecordKey('config.load:' + name.toLowerCase());

          if (name.toLowerCase() !== 'latest') {
            TR.lastLoadedConfig = name;
            TR.lastLoadedConfigFp = null;
            TR.lastLoadedConfigAt = 0;
          }
        }
      }
    }

    if (s2 === 'bind' && args.length >= 2) {
      const target = String(args[1] === undefined || args[1] === null ? '' : args[1]).trim();

      if (target) {
        trackerRecordKey('bind.target:' + target.toLowerCase());
        TR.lastBindTarget = target.replace(/ /g, '');
      }
    }

    trackerSave();
  }

  function trackerLastExecuted() {
    trackerLoad();
    return TR.lastExecuted;
  }

  function trackerLastLoadedConfig() {
    trackerLoad();
    return TR.lastLoadedConfig;
  }

  function trackerLastLoadedConfigFp() {
    trackerLoad();
    return TR.lastLoadedConfigFp;
  }

  function trackerLastLoadedConfigAt() {
    trackerLoad();
    return TR.lastLoadedConfigAt;
  }

  function bindableMeta(b) {
    const key = bindableKey(b);
    return key ? trf('ui.command.palette.bind.meta.bound', 'Bound to %s', keyLabel(key)) : tr('ui.command.palette.bind.meta.unbound', BIND_META_UNBOUND);
  }

  function matchLevel(value, query) {
    const q = String(query === undefined || query === null ? '' : query).trim().toLowerCase().replace(/ /g, '');

    if (!q) {
      return 0;
    }

    const s = normNoSpace(value);

    if (!s) {
      return 1;
    }

    if (s === q) {
      return 4;
    }

    if (s.startsWith(q)) {
      return 3;
    }

    return s.includes(q) ? 2 : 1;
  }

  function canonicalCommand(token) {
    const t = String(token === undefined || token === null ? '' : token).trim();

    if (!t) {
      return '';
    }

    const cmd = findCommand(t);
    return cmd ? cmd.name.toLowerCase() : t.toLowerCase();
  }

  function bindProvider(ctx) {
    const args = ctx.args;

    if (args.length !== 0 && args.length > 1) {
      return [];
    }

    const query = String(args[0] === undefined || args[0] === null ? '' : args[0]).toLowerCase();
    const cmdLower = canonicalCommand(ctx.cmd);
    const rows = [];
    const seen = new Set();

    for (const b of allBindables()) {
      if (query) {
        const nameLow = String(b.name || '').toLowerCase();
        const aliases = riseAliasesOfBindable(b);
        const hit = nameLow.includes(query) || aliases.some((alias) => String(alias || '').toLowerCase().includes(query));

        if (!hit) {
          continue;
        }
      }

      const token = String(bindableToken(b)).replace(/ /g, '');

      if (!token) {
        continue;
      }

      const low = token.toLowerCase();

      if (seen.has(low)) {
        continue;
      }

      seen.add(low);

      let level = 1;
      level = Math.max(level, matchLevel(b.name, query));

      for (const alias of riseAliasesOfBindable(b)) {
        level = Math.max(level, matchLevel(alias, query));
      }

      let usage = trackerArgCount(cmdLower, 0, token);
      const nm = String(b.name || '').replace(/ /g, '');

      if (nm) {
        usage = Math.max(usage, trackerArgCount(cmdLower, 0, nm));
      }

      for (const alias of riseAliasesOfBindable(b)) {
        const s = String(alias || '').replace(/ /g, '');

        if (s) {
          usage = Math.max(usage, trackerArgCount(cmdLower, 0, s));
        }
      }

      const subtitle = b.kind === 'module' ? b.subtitle : tr('ui.command.palette.bind.subtitle.config', BIND_SUBTITLE_CONFIG);
      const display = b.kind === 'module' ? (b.display || moduleDisplayName(b.name)) : b.name;
      rows.push({ level, usage, token, name: b.name, display, subtitle, meta: bindableMeta(b) });
    }

    rows.sort((a, b) => {
      if (b.level !== a.level) {
        return b.level - a.level;
      }

      if (b.usage !== a.usage) {
        return b.usage - a.usage;
      }

      const a1 = a.token.toLowerCase();
      const b1 = b.token.toLowerCase();

      if (a1.length !== b1.length) {
        return a1.length - b1.length;
      }

      const n1 = String(a.name || a.token).toLowerCase();
      const n2 = String(b.name || b.token).toLowerCase();
      return n1 < n2 ? -1 : n1 > n2 ? 1 : 0;
    });

    const out = [];

    for (let i = 0; i < Math.min(80, rows.length); i += 1) {
      const row = rows[i];
      out.push({
        primary: row.display || row.name || row.token,
        secondary: row.subtitle,
        meta: row.meta,
        token: row.token,
        argIndex: 0,
        appendSpace: true
      });
    }

    return out;
  }

  function configProvider(ctx) {
    const args = ctx.args;

    if (args.length === 0) {
      return [];
    }

    const cmdLower = canonicalCommand(ctx.cmd);

    if (args.length === 1) {
      const query = args[0] === undefined || args[0] === null ? '' : String(args[0]).toLowerCase();
      const out = [];

      for (const sub of CONFIG_SUBCOMMANDS) {
        if (!query || sub.startsWith(query)) {
          const append = sub === 'save' || sub === 'load' || sub === 'create';
          out.push({
            primary: sub,
            secondary: CONFIG_SUBCOMMAND,
            meta: CONFIG_SUBCOMMAND_META,
            token: sub,
            argIndex: 0,
            appendSpace: append,
            sub
          });
        }
      }

      out.sort((a, b) => {
        const rank = (s) => (s === query ? 2 : s.startsWith(query) ? 1 : 0);
        const ra = rank(a.sub);
        const rb = rank(b.sub);

        if (ra !== rb) {
          return rb - ra;
        }

        const ua = trackerArgCount(cmdLower, 0, a.sub);
        const ub = trackerArgCount(cmdLower, 0, b.sub);

        if (ua !== ub) {
          return ub - ua;
        }

        return a.sub < b.sub ? -1 : a.sub > b.sub ? 1 : 0;
      });

      return out.map(({ sub, ...rest }) => rest);
    }

    const verb = String(args[0] === undefined || args[0] === null ? '' : args[0]).toLowerCase();

    if (verb !== 'load' && verb !== 'save' && verb !== 'create') {
      return [];
    }

    const query = args[1] === undefined || args[1] === null ? '' : String(args[1]).toLowerCase();
    const out = [];

    for (const name of Object.keys(readConfigs())) {
      const low = name.toLowerCase();

      if (!query || low.startsWith(query)) {
        out.push({
          primary: name,
          secondary: tr('ui.command.palette.bind.subtitle.config', BIND_SUBTITLE_CONFIG),
          meta: `.config ${verb} ${name}`,
          token: name,
          argIndex: 1,
          appendSpace: false,
          low
        });
      }
    }

    out.sort((a, b) => {
      const aExact = Boolean(query) && a.low === query;
      const bExact = Boolean(query) && b.low === query;

      if (aExact !== bExact) {
        return aExact ? -1 : 1;
      }

      const ua = trackerArgCount(cmdLower, 1, a.primary);
      const ub = trackerArgCount(cmdLower, 1, b.primary);

      if (ua !== ub) {
        return ub - ua;
      }

      return a.low < b.low ? -1 : a.low > b.low ? 1 : 0;
    });

    return out.map(({ low, ...rest }) => rest);
  }

  const RESOURCEPACK_SUBS = [
    { name: 'import', aliases: ['i'], key: 'command.resourcepack.sub.import', fallback: 'Import a resource pack ZIP (persisted)', space: false },
    { name: 'load', aliases: ['l'], key: 'command.resourcepack.sub.load', fallback: 'Load a resource pack; later loaded overrides earlier', space: true },
    { name: 'unload', aliases: ['ul'], key: 'command.resourcepack.sub.unload', fallback: 'Unload a loaded resource pack', space: true },
    { name: 'list', aliases: [], key: 'command.resourcepack.sub.list', fallback: 'List imported resource packs', space: false },
    { name: 'delete', aliases: ['d'], key: 'command.resourcepack.sub.delete', fallback: 'Delete a resource pack from storage', space: true }
  ];

  function resourcepackProvider(ctx) {
    const args = ctx.args || [];
    const cmd = ctx.cmdLow === 'rp' ? 'rp' : 'resourcepack';

    if (args.length === 1) {
      const query = String(args[0] === undefined || args[0] === null ? '' : args[0]).toLowerCase();
      const ranked = [];

      for (let orderIndex = 0; orderIndex < RESOURCEPACK_SUBS.length; orderIndex++) {
        const item = RESOURCEPACK_SUBS[orderIndex];
        const names = [item.name].concat(item.aliases);
        let rank = 0;

        if (!query) {
          rank = 1;
        } else if (item.name === query || item.aliases.includes(query)) {
          rank = 3;
        } else if (item.name.startsWith(query)) {
          rank = 2;
        } else if (item.aliases.some((alias) => alias.startsWith(query))) {
          rank = 1;
        } else {
          continue;
        }

        const aliasText = item.aliases.length ? ' (' + item.aliases.join('/') + ')' : '';

        ranked.push({
          rank,
          orderIndex,
          name: item.name,
          primary: item.name,
          secondary: tr(item.key, item.fallback),
          meta: '.' + cmd + ' ' + item.name + aliasText,
          token: item.name,
          argIndex: 0,
          appendSpace: item.space
        });
      }

      ranked.sort((a, b) => {
        if (b.rank !== a.rank) {
          return b.rank - a.rank;
        }

        return a.orderIndex - b.orderIndex;
      });

      return ranked.map(({ rank, orderIndex, name, ...rest }) => rest);
    }

    if (args.length === 2) {
      const rawSub = String(args[0] === undefined || args[0] === null ? '' : args[0]).toLowerCase();
      const map = { i: 'import', import: 'import', l: 'load', load: 'load', ul: 'unload', unload: 'unload', d: 'delete', delete: 'delete', list: 'list' };
      const sub = map[rawSub] || rawSub;

      if (sub !== 'load' && sub !== 'unload' && sub !== 'delete') {
        return [];
      }

      const api = window.__riseResourcePacks;

      if (!api || typeof api.getPacks !== 'function') {
        return [];
      }

      const query = String(args[1] === undefined || args[1] === null ? '' : args[1]).toLowerCase();
      const out = [];

      for (const item of api.getPacks() || []) {
        const name = String(item && item.name || '');

        if (!name) {
          continue;
        }

        if (sub === 'unload' && !item.loaded) {
          continue;
        }

        const low = name.toLowerCase();

        if (query && !low.startsWith(query)) {
          continue;
        }

        const state = item.loaded
          ? trf('command.resourcepack.suggestion.loaded', 'loaded #%s', item.order)
          : tr('command.resourcepack.suggestion.unloaded', 'not loaded');

        out.push({
          primary: name,
          secondary: state,
          meta: '.' + cmd + ' ' + sub + ' ' + name,
          token: name,
          argIndex: 1,
          appendSpace: false,
          low,
          loaded: Boolean(item.loaded),
          order: Number(item.order) || 0
        });
      }

      out.sort((a, b) => {
        if (a.loaded !== b.loaded) {
          return a.loaded ? -1 : 1;
        }

        if (a.loaded && b.loaded) {
          return a.order - b.order;
        }

        return a.low < b.low ? -1 : a.low > b.low ? 1 : 0;
      });

      return out.map(({ low, loaded, order, ...rest }) => rest);
    }

    return [];
  }

  function providerFor(cmdLow) {
    if (BIND_ALIASES.includes(cmdLow)) {
      return bindProvider;
    }

    if (CONFIG_ALIASES.includes(cmdLow)) {
      return configProvider;
    }

    if (cmdLow === 'resourcepack' || cmdLow === 'rp') {
      return resourcepackProvider;
    }

    return null;
  }

  const P = {
    open: false,
    prev: 'game',
    openedAt: 0,
    text: '.',
    caret: 1,
    sel: 0,
    hover: -1,
    scroll: 0,
    scrollTarget: 0,
    wheelAt: 0,
    scrollAt: 0,
    mouse: { x: -1, y: -1 },
    focused: true,
    status: '',
    statusColor: [255, 90, 90],
    statusAt: 0,
    suggestions: [],
    sugMode: false,
    ctx: null,
    bindTarget: null,
    filtered: [],
    prevRow: null,
    prevReason: '',
    prevTrackKey: null,
    prevShown: false,
    prevAccepted: false,
    qsArmed: true,
    prevAt: 0,
    sugRow: null,
    sugRowOn: false
  };

  function prefixChar(text) {
    const t = String(text === undefined || text === null ? '' : text).trim();

    if (t.startsWith('.')) {
      return '.';
    }

    if (t.startsWith('/')) {
      return '/';
    }

    return '';
  }

  function stripPrefix(text) {
    if (text === undefined || text === null) {
      return '';
    }

    let s = String(text).trim();

    if (s.startsWith('.') || s.startsWith('/')) {
      s = s.slice(1);
    }

    return s;
  }

  function parseCtx(text) {
    const raw = String(text === undefined || text === null ? '' : text);
    const noPrefix = raw.startsWith('.') || raw.startsWith('/') ? raw.slice(1) : raw;
    const endsSpace = noPrefix.endsWith(' ');
    const trimmed = noPrefix.trim();

    if (!trimmed) {
      return null;
    }

    const tokens = trimmed.split(/\s+/);
    const cmdLow = tokens[0].toLowerCase();
    let args;

    if (tokens.length === 1) {
      args = [tokens[0].length === trimmed.length ? '' : trimmed.slice(tokens[0].length).trim()];
    } else {
      args = tokens.slice(1);

      if (endsSpace) {
        args.push('');
      }
    }

    return { cmd: tokens[0], cmdLow, args, trimmed, endsSpace };
  }

  function bindTargetForCtx(ctx) {
    if (!ctx || !BIND_ALIASES.includes(ctx.cmdLow)) {
      return null;
    }

    const args = ctx.args;

    if (!args || args.length === 0 || args.length > 2) {
      return null;
    }

    const first = String(args[0] === undefined || args[0] === null ? '' : args[0]).trim();

    if (!first) {
      return null;
    }

    if (args.length >= 2 && String(args[1] === undefined || args[1] === null ? '' : args[1]).trim()) {
      return null;
    }

    return bindableByToken(first);
  }

  function bindHistoryEntries(limit) {
    const out = [];

    if (!(limit > 0)) {
      return out;
    }

    for (const mod of MODS) {
      if (!mod || (mod.key || 0) !== 0) {
        continue;
      }

      const names = [];

      for (const raw of [mod.name].concat(mod.alias || [])) {
        if (raw === null || raw === undefined) {
          continue;
        }

        const s = String(raw).replace(/ /g, '').trim();

        if (s) {
          names.push(s);
        }
      }

      const seen = new Set();
      const uniq = [];

      for (const s of names) {
        const low = s.toLowerCase();

        if (seen.has(low)) {
          continue;
        }

        seen.add(low);
        uniq.push(s);
      }

      let bestAlias = null;
      let bestLow = null;
      let bestScore = 0;

      for (const alias of uniq) {
        const low = alias.toLowerCase();
        const score = trackerCount('bind.target:' + low) * 3 + trackerCount('arg:toggle:0:' + low) * 2 + trackerCount('arg:bind:0:' + low);

        if (score <= bestScore) {
          continue;
        }

        bestScore = score;
        bestAlias = alias;
        bestLow = low;
      }

      if (!bestAlias || !bestLow || bestScore <= 0) {
        continue;
      }

      out.push({ alias: bestAlias, low: bestLow, score: bestScore });
    }

    out.sort((a, b) => b.score - a.score);
    return out.slice(0, limit);
  }

  function mostUsedConfigLine() {
    try {
      const list = trackerTopKeys('config.load:', 8);

      if (!list.length) {
        return null;
      }

      for (const key of list) {
        const name = key.startsWith('config.load:') ? key.slice('config.load:'.length) : null;

        if (!name || name.toLowerCase() === 'latest') {
          continue;
        }

        return '.config load ' + name;
      }

      return null;
    } catch {
      return null;
    }
  }

  function mostUsedCommand() {
    let best = null;
    let bestCount = 0;

    for (const entry of ENTRIES) {
      const count = trackerCount('cmd:' + entry.name.toLowerCase());

      if (count > bestCount) {
        bestCount = count;
        best = entry.name;
      }
    }

    return best;
  }

  function prevIndex() {
    if (P.sugMode) {
      return -1;
    }

    return P.prevRow !== null ? 0 : -1;
  }

  function suggestedIndex() {
    if (P.sugMode) {
      return -1;
    }

    if (!P.sugRowOn || P.sugRow === null) {
      return -1;
    }

    return prevIndex() !== -1 ? 1 : 0;
  }

  function commandIndexForRow(rowIndex) {
    const pi = prevIndex();

    if (pi !== -1 && rowIndex === pi) {
      return -1;
    }

    const si = suggestedIndex();

    if (si === -1) {
      return rowIndex;
    }

    if (rowIndex === si) {
      return -1;
    }

    let off = 0;

    if (pi !== -1 && rowIndex > pi) {
      off += 1;
    }

    if (si !== -1 && rowIndex > si) {
      off += 1;
    }

    return rowIndex - off;
  }

  function setPrevRow(line, reason, trackKey, now) {
    P.prevRow = line;
    P.prevReason = reason || '';
    P.prevTrackKey = trackKey || null;
    P.prevShown = true;
    P.prevAt = now;
    P.prevAccepted = false;

    try {
      trackerShown(trackKey);
    } catch {

    }
  }

  function refreshPrevRow() {
    if (P.sugMode) {
      return;
    }

    const stripped = stripPrefix(P.text);

    if (stripped) {
      if (P.qsArmed && P.prevShown && !P.prevAccepted && P.prevTrackKey) {
        try {
          trackerIgnored(P.prevTrackKey);
        } catch {

        }
      }

      P.qsArmed = false;
      P.prevShown = false;
      P.prevAccepted = false;
      P.prevTrackKey = null;
      P.prevReason = '';
      P.prevRow = null;
      P.prevAt = 0;
      return;
    }

    P.qsArmed = true;
    const now = Date.now();

    if (P.prevShown && P.prevRow !== null && P.prevTrackKey !== null && !P.prevAccepted && now - P.prevAt < 1000) {
      return;
    }

    P.prevRow = null;
    P.prevReason = '';
    P.prevTrackKey = null;

    try {
      const lastCfg = trackerLastLoadedConfig();
      const lastFp = trackerLastLoadedConfigFp();
      const lastCfgAt = trackerLastLoadedConfigAt();

      if (lastCfg && String(lastCfg).trim() && lastFp && String(lastFp).trim() && String(lastCfg).trim().toLowerCase() !== 'latest') {
        if (!(lastCfgAt > 0 && now - lastCfgAt < 7500)) {
          const fp = currentFingerprint();
          const dirty = fp !== null && fp !== String(lastFp);

          if (dirty) {
            const key = 'config.save.dirty:' + String(lastCfg).trim().toLowerCase();

            if (trackerEligible(key)) {
              setPrevRow(trackerAliasChoice('config') + ' save ' + String(lastCfg).trim(), 'ui.command.palette.suggested.reason.dirtyConfig', key, now);
              return;
            }
          }
        }
      }

      try {
        const elapsed = trackerSessionElapsed();
        const diff = trackerDirtyModuleCount();

        if (elapsed >= 180000 && diff >= 6 && lastCfg && String(lastCfg).trim() && lastFp && String(lastFp).trim() && String(lastCfg).trim().toLowerCase() !== 'latest') {
          const fp = currentFingerprint();
          const dirty = fp !== null && fp !== String(lastFp);

          if (dirty) {
            const key = 'config.save.big:' + String(lastCfg).trim().toLowerCase();

            if (trackerEligible(key)) {
              setPrevRow(trackerAliasChoice('config') + ' save ' + String(lastCfg).trim(), 'ui.command.palette.suggested.reason.dirtyConfig', key, now);
              return;
            }
          }
        }
      } catch {

      }

      if (trackerRecent('cmd:bind', 30000)) {
        const list = bindHistoryEntries(6);

        for (const item of list) {
          const key = 'bind.unbound:' + item.low;

          if (!trackerEligible(key)) {
            continue;
          }

          setPrevRow(trackerAliasChoice('bind') + ' ' + item.alias, 'ui.command.palette.suggested.reason.bindUnboundFrequent', key, now);
          return;
        }
      }

      if (trackerRecent('cmd:config', 30000)) {
        const most = mostUsedConfigLine();

        if (most && (lastCfgAt === 0 || now - lastCfgAt > 120000)) {
          const key = 'config.load.mostUsed';

          if (trackerEligible(key)) {
            setPrevRow(trackerAliasChoice('config') + most.substring('.config'.length), 'ui.command.palette.suggested.reason.mostUsedConfig', key, now);
            return;
          }
        }
      }

      const topCmd = mostUsedCommand();

      if (topCmd) {
        const key = 'cmd.mostUsed';

        if (trackerEligible(key)) {
          setPrevRow('.' + topCmd, 'ui.command.palette.suggested.reason.mostUsed', key, now);
          return;
        }
      }

      if (P.prevRow === null) {
        if (topCmd) {
          setPrevRow('.' + topCmd, 'ui.command.palette.suggested.reason.mostUsed', 'cmd.mostUsed', now);
        } else if (P.filtered.length) {
          setPrevRow('.' + P.filtered[0].name, 'ui.command.palette.suggested.reason.mostUsed', 'cmd.topResult', now);
        }
      }
    } catch {
      P.prevRow = null;
      P.prevReason = '';
      P.prevTrackKey = null;
    }
  }

  function refreshSuggestedRow() {
    if (P.sugMode) {
      P.sugRowOn = false;
      return;
    }

    const stripped = stripPrefix(P.text);

    if (stripped) {
      P.sugRowOn = false;
      return;
    }

    try {
      const last = trackerLastExecuted();

      if (last === undefined || last === null) {
        P.sugRowOn = false;
        return;
      }

      let obj = String(last).trim();

      if (!obj) {
        P.sugRowOn = false;
        return;
      }

      const s3 = stripPrefix(obj).toLowerCase().trim();
      const arr = s3 ? s3.split(/\s+/) : [];

      if (arr.length >= 3 && arr[1] === 'load' && arr[2] === 'latest') {
        const configCmd = COMMANDS.find((c) => c.name === 'config');

        if (configCmd) {
          const first = arr[0];
          const match = configCmd.aliases.some((a) => a.toLowerCase() === first);

          if (match) {
            P.sugRowOn = false;
            return;
          }
        }
      }

      if (!obj.startsWith('.') && !obj.startsWith('/')) {
        obj = '.' + obj;
      }

      P.sugRow = obj;
      P.sugRowOn = true;
    } catch {
      P.sugRowOn = false;
    }
  }

  function refreshTopRows() {
    refreshPrevRow();
    refreshSuggestedRow();
  }

  function rowsModel() {
    refreshTopRows();
    const list = [];

    if (!P.sugMode) {
      if (P.prevRow !== null) {
        list.push({ kind: 'prev', line: P.prevRow, reason: reasonText(P.prevReason) });
      }

      if (P.sugRowOn && P.sugRow !== null) {
        list.push({ kind: 'sug', line: P.sugRow, reason: reasonText(P.prevReason) });
      }

      for (const entry of P.filtered) {
        list.push({ kind: 'cmd', entry });
      }

      return list;
    }

    for (let i = 0; i < P.suggestions.length; i += 1) {
      list.push({ kind: 'suggestion', index: i, sug: P.suggestions[i] });
    }

    return list;
  }

  function inputMetrics(panelX, panelY, panelW) {
    const fontH = 0.605 * 20;
    return {
      x: panelX + 11.5,
      y: panelY - 0.5 + (36 - fontH) / 2 + 1.5,
      w: panelW + 1 - 24,
      h: fontH
    };
  }

  function geom() {
    const PK = PALETTE_SCALE;
    const W = Math.max(1, (paletteView.w || window.innerWidth || 1) / PK);
    const Hh = Math.max(1, (paletteView.h || window.innerHeight || 1) / PK);
    const now = performance.now();
    const anim = Math.min(1, Math.max(0, (now - P.openedAt) / 1));
    const rows = rowsModel();
    const n = rows.length;
    const n2 = Math.max(1, n);
    const content = n2 * 30 - 2;
    const maxH = Math.min(Hh - 80, Math.max(300, Hh * 0.6));
    const targetH = Math.max(200, Math.min(maxH, 36 - 1 + 14 + Math.max(28, content) + 10));
    const panelW = Math.min(W - 80, 500);
    const panelH = targetH;
    const panelX = (W - panelW) / 2;
    const panelY = (Hh - maxH) / 2 + (1 - anim) * 12;
    const listX = panelX - 0.5;
    const listY = panelY - 0.5 + 36 + 10;
    const listW = panelW + 1;
    const listH = panelH - (36 - 1 + 14);
    const contentH = n * 30 - 2;
    const maxScroll = Math.max(0, contentH - (listH - 8));
    const input = inputMetrics(panelX, panelY, panelW);

    return {
      W,
      Hh,
      anim,
      rows,
      n,
      panelX,
      panelY,
      panelW,
      panelH,
      listX,
      listY,
      listW,
      listH,
      maxScroll,
      input,
      rowStep: 30,
      rowHeight: 28
    };
  }  function tickScroll() {
    const g = geom();
    const now = performance.now();
    const elapsed = Math.max(0, Math.min(500, now - (P.scrollAt || now)));
    P.scrollAt = now;

    if (!(g.maxScroll > 0)) {
      P.scroll = 0;
      P.scrollTarget = 0;
      return g;
    }

    if (P.scrollTarget > 0) {
      P.scrollTarget = 0;
    }

    if (P.scrollTarget < -g.maxScroll) {
      P.scrollTarget = -g.maxScroll;
    }

    if (elapsed > 0) {
      P.scroll += (P.scrollTarget - P.scroll) * (1 - Math.pow(0.99, elapsed));
    }

    return g;
  }

  function recompute() {
    refreshEntries();
    const qLow = stripPrefix(P.text).toLowerCase();

    if (!qLow) {
      P.filtered = ENTRIES.slice().sort((a, b) => {
        const ua = trackerCount('cmd:' + a.name.toLowerCase());
        const ub = trackerCount('cmd:' + b.name.toLowerCase());

        if (ua !== ub) {
          return ub - ua;
        }

        const a1 = a.name.toLowerCase();
        const b1 = b.name.toLowerCase();
        return a1 < b1 ? -1 : a1 > b1 ? 1 : 0;
      });
    } else {
      const scored = [];

      for (const entry of ENTRIES) {
        const score = commandScore(entry, qLow);

        if (score > 0) {
          scored.push({ score, entry });
        }
      }

      scored.sort((a, b) => {
        if (b.score !== a.score) {
          return b.score - a.score;
        }

        const ua = trackerCount('cmd:' + a.entry.name.toLowerCase());
        const ub = trackerCount('cmd:' + b.entry.name.toLowerCase());

        if (ua !== ub) {
          return ub - ua;
        }

        const a1 = a.entry.name.toLowerCase();
        const b1 = b.entry.name.toLowerCase();
        return a1 < b1 ? -1 : a1 > b1 ? 1 : 0;
      });

      P.filtered = scored.map((item) => item.entry);
    }

    P.suggestions = [];
    P.sugMode = false;
    P.ctx = null;
    P.bindTarget = null;

    const text = P.text;

    if (text) {
      const ctx = parseCtx(text);

      if (ctx) {
        const provider = providerFor(ctx.cmdLow);

        if (provider) {
          P.ctx = ctx;
          P.suggestions = provider(ctx) || [];
          P.sugMode = P.suggestions.length > 0;
        }

        if (BIND_ALIASES.includes(ctx.cmdLow)) {
          P.bindTarget = bindTargetForCtx(ctx);
        }
      }
    }

    const count = rowsModel().length;

    if (count <= 0) {
      P.sel = 0;
      P.scrollTarget = 0;
      P.scroll = 0;
    } else {
      P.sel = Math.max(0, Math.min(P.sel, count - 1));
    }
  }

  function setText(value, caret) {
    let next = String(value === undefined || value === null ? '' : value);

    if (next.length > 400) {
      next = next.slice(0, 400);
    }

    P.text = next;
    P.caret = Math.max(0, Math.min(P.text.length, caret === undefined || caret === null ? P.text.length : caret));
    recompute();
  }

  function emptyText() {
    if (P.ctx && BIND_ALIASES.includes(P.ctx.cmdLow) && P.bindTarget) {
      return BIND_EMPTY_HINT;
    }

    return tr('ui.command.palette.empty', PALETTE_EMPTY);
  }

  function hintText() {
    return P.sugMode ? tr('ui.command.palette.hint.arguments', PALETTE_HINT_ARGUMENTS) : tr('ui.command.palette.hint.commands', PALETTE_HINT_COMMANDS);
  }

  function ghostSuffix() {
    const text = P.text;

    if (!text || !text.trim()) {
      return '';
    }

    if (P.sugMode && P.suggestions.length) {
      const sug = P.suggestions[Math.max(0, Math.min(P.sel, P.suggestions.length - 1))];

      if (!sug) {
        return '';
      }

      const s = stripPrefix(text);
      const arr = s.trim() ? s.trim().split(/\s+/) : [];
      const idx = sug.argIndex + 1;
      const cur = arr.length > idx ? arr[idx] : null;

      if (cur) {
        if (cur && sug.token.toLowerCase().startsWith(cur.toLowerCase()) && cur.toLowerCase() !== sug.token.toLowerCase()) {
          return sug.token.slice(cur.length);
        }

        return '';
      }

      const needSpace = arr.length <= idx && !text.endsWith(' ');
      return `${needSpace ? ' ' : ''}${sug.token}`;
    }

    if (!P.filtered.length) {
      return '';
    }

    const prefixed = text.startsWith('.') || text.startsWith('/');

    if (!prefixed) {
      return '';
    }

    const pi = prevIndex();
    const si = suggestedIndex();

    if (pi !== -1 && P.sel === pi && P.prevRow !== null) {
      const cur = text.length > 0 ? text.slice(1) : '';
      let line = P.prevRow.trim();

      if (line.startsWith('.') || line.startsWith('/')) {
        line = line.slice(1);
      }

      if (line.toLowerCase().startsWith(cur.toLowerCase()) && cur.toLowerCase() !== line.toLowerCase()) {
        return line.slice(Math.min(cur.length, line.length));
      }

      return '';
    }

    if (si !== -1 && P.sel === si && P.sugRow !== null) {
      const cur = text.length > 0 ? text.slice(1) : '';
      let line = P.sugRow.trim();

      if (line.startsWith('.') || line.startsWith('/')) {
        line = line.slice(1);
      }

      if (line.toLowerCase().startsWith(cur.toLowerCase()) && cur.toLowerCase() !== line.toLowerCase()) {
        return line.slice(Math.min(cur.length, line.length));
      }

      return '';
    }

    const ci = commandIndexForRow(P.sel);

    if (ci < 0 || ci >= P.filtered.length) {
      return '';
    }

    const name = P.filtered[ci].name;
    const s = stripPrefix(text);

    if (name.toLowerCase().startsWith(s.toLowerCase()) && s.toLowerCase() !== name.toLowerCase()) {
      return name.slice(s.length);
    }

    return '';
  }

  function setStatus(text, color) {
    P.status = String(text || '');
    P.statusColor = color || [255, 90, 90];
    P.statusAt = performance.now();
  }

  function applyArg(index, token, appendSpace) {
    const raw = P.text === undefined || P.text === null ? '' : P.text;
    const prefix = prefixChar(raw);
    const s = stripPrefix(raw);

    if (!s) {
      return;
    }

    const list = s.split(/\s+/);

    while (list.length <= index + 1) {
      list.push('');
    }

    list[index + 1] = token;

    const parts = list.filter((item) => item !== undefined && item !== null && item !== '');
    let out = parts.join(' ');

    if (prefix) {
      out = prefix + out;
    }

    if (appendSpace) {
      out += ' ';
    }

    setText(out, out.length);
  }

  function applySuggestion() {
    if (!P.sugMode || !P.suggestions.length) {
      return;
    }

    P.sel = Math.max(0, Math.min(P.sel, P.suggestions.length - 1));
    const sug = P.suggestions[P.sel];
    applyArg(sug.argIndex, sug.token, sug.appendSpace);
  }

  function sugDiffers() {
    if (!P.sugMode || !P.suggestions.length) {
      return false;
    }

    const raw = P.text === undefined || P.text === null ? '' : P.text;
    const prefix = prefixChar(raw);
    const s = (prefix && raw.startsWith(prefix) ? raw.slice(1) : raw).trim();

    if (!s) {
      return false;
    }

    const parts = s.split(/\s+/);
    const sug = P.suggestions[Math.max(0, Math.min(P.sel, P.suggestions.length - 1))];
    const idx = sug.argIndex;

    if (idx + 1 >= parts.length) {
      return true;
    }

    return parts[idx + 1] !== sug.token;
  }

  function fillPrevRow() {
    if (P.prevRow === null) {
      return;
    }

    if (P.prevTrackKey) {
      try {
        trackerAccepted(P.prevTrackKey);
      } catch {

      }
    }

    P.prevAccepted = true;
    let value = P.prevRow;

    if (!value.endsWith(' ')) {
      value += ' ';
    }

    setText(value, value.length);
  }

  function fillSuggestedRow() {
    if (P.sugRow === null) {
      return;
    }

    let value = P.sugRow;

    if (!value.endsWith(' ')) {
      value += ' ';
    }

    setText(value, value.length);
  }

  function completeCommand() {
    if (P.sugMode) {
      return;
    }

    const pi = prevIndex();

    if (pi !== -1 && P.sel === pi) {
      fillPrevRow();
      return;
    }

    const si = suggestedIndex();

    if (si !== -1 && P.sel === si) {
      fillSuggestedRow();
      return;
    }

    const ci = commandIndexForRow(P.sel);

    if (ci < 0 || ci >= P.filtered.length) {
      return;
    }

    const next = `.${P.filtered[ci].name} `;
    setText(next, next.length);
  }

  function executeLine(line) {
    const value = String(line || '').trim();

    if (!value) {
      return;
    }

    const res = dispatch(value, false);
    sendOutput(res.out);

    if (res.code === 'executed') {
      closePalette();
      return;
    }

    if (res.code === 'unknown') {
      setStatus(tr('command.unknown', UNKNOWN), [255, 90, 90]);
    }
  }

  function executeText() {
    executeLine(P.text.trim());
  }

  function executeCommandRow(entry) {
    if (!entry) {
      return;
    }

    executeLine(`.${entry.name}`);
  }

  function executePrevRow() {
    if (P.prevRow === null) {
      return;
    }

    if (P.prevTrackKey) {
      try {
        trackerAccepted(P.prevTrackKey);
      } catch {

      }
    }

    P.prevAccepted = true;
    executeLine(P.prevRow);
  }

  function executeSuggestedRow() {
    if (P.sugRow === null) {
      return;
    }

    executeLine(P.sugRow);
  }

  function commandNameForRow(row, raw) {
    if (!row) {
      return null;
    }

    if (row.kind === 'cmd') {
      return row.entry.name;
    }

    if (row.kind === 'prev') {
      const parts = stripPrefix(P.prevRow || '').split(/\s+/).filter(Boolean);
      return parts.length ? parts[0] : null;
    }

    if (row.kind === 'sug') {
      const parts = stripPrefix(P.sugRow || '').split(/\s+/).filter(Boolean);
      return parts.length ? parts[0] : null;
    }

    return null;
  }

  function enter() {
    if (!P.sugMode) {
      const raw = P.text === undefined || P.text === null ? '' : P.text;
      const s = stripPrefix(raw);

      if (s && !s.includes(' ')) {
        const rows = rowsModel();
        const row = rows[Math.max(0, Math.min(P.sel, rows.length - 1))];
        const cmdName = commandNameForRow(row, raw);

        if (cmdName) {
          const trimmed = raw.trim();
          const ends = raw.endsWith(' ');
          const bare = (trimmed === `.${cmdName}` || trimmed === `/${cmdName}`) && ends;

          if (bare) {
            executeText();
          } else {
            completeCommand();
          }

          return;
        }

        completeCommand();
        return;
      }
    }

    if (P.sugMode && sugDiffers()) {
      applySuggestion();
      return;
    }

    if (!String(P.text || '').trim()) {
      completeCommand();
      return;
    }

    executeText();
  }

  function moveSel(delta) {
    const count = rowsModel().length;

    if (count <= 0) {
      return;
    }

    P.sel = Math.max(0, Math.min(count - 1, P.sel + delta));
    const g = tickScroll();
    const limitTop = g.listY + 6;
    const limitBottom = g.listY + g.listH - 6;
    const rowTop = g.listY + 6 + P.scroll + P.sel * g.rowStep;
    const rowBottom = rowTop + g.rowHeight;

    if (rowTop < limitTop) {
      P.scrollTarget = Math.min(0, P.scrollTarget + (limitTop - rowTop));
    }

    if (rowBottom > limitBottom) {
      P.scrollTarget = Math.max(-g.maxScroll, P.scrollTarget - (rowBottom - limitBottom));
    }
  }

  function insertText(value) {
    const text = String(value || '');

    if (!text) {
      return;
    }

    const i = Math.max(0, Math.min(P.caret, P.text.length));
    const next = P.text.slice(0, i) + text + P.text.slice(i);
    setText(next, i + text.length);
  }

  function backspace(ctrl) {
    let i = Math.max(0, Math.min(P.caret, P.text.length));

    if (i <= 0) {
      return;
    }

    if (ctrl) {
      setText(P.text.slice(i), 0);
      return;
    }

    setText(P.text.slice(0, i - 1) + P.text.slice(i), i - 1);
  }

  function del() {
    const i = Math.max(0, Math.min(P.caret, P.text.length));

    if (i >= P.text.length) {
      return;
    }

    setText(P.text.slice(0, i) + P.text.slice(i + 1), i);
  }

  function buttonCode(button) {
    if (button === 2) {
      return 'Mouse2';
    }

    if (button === 1) {
      return 'Mouse3';
    }

    if (button === 0) {
      return 'Mouse1';
    }

    return `Mouse${button + 1}`;
  }

  function eventKeyCode(ev) {
    if (ev.key === 'Escape') {
      return 0;
    }

    const code = String(ev.code || '');

    if (/^Key[A-Z]$/.test(code) || /^Digit[0-9]$/.test(code) || /^F(?:[1-9]|1[0-9]|2[0-4])$/.test(code) || /^Numpad[0-9]$/.test(code)) {
      return code;
    }

    if (code === 'Space') {
      return 'Space';
    }

    const named = NAMED_KEYS[String(ev.key || '').toLowerCase()];

    if (named) {
      return named;
    }

    if (KEY_LABELS[code] || code.startsWith('Arrow') || code === 'ShiftRight' || code === 'ControlRight' || code === 'AltRight') {
      return code;
    }

    if (code) {
      return code;
    }

    if (typeof ev.keyCode === 'number' && ev.keyCode && LEGACY_KEYS[ev.keyCode]) {
      return LEGACY_KEYS[ev.keyCode];
    }

    return parseKey(ev.key);
  }

  function bindFromPalette(target, code) {
    const source = target.kind === 'module' ? target.mod.name : target.name;
    const token = String(source).replace(/ /g, '');
    const codeText = bindCodeString(code);
    const line = `.bind ${token} ${codeText}`;
    const res = dispatch(line, false);
    sendOutput(res.out);
    P.bindTarget = null;

    if (res.code === 'executed') {
      closePalette();
      return;
    }

    if (res.code === 'unknown') {
      setStatus(tr('command.unknown', UNKNOWN), [255, 90, 90]);
    }
  }

  function pasteClipboard() {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
        navigator.clipboard.readText().then((text) => {
          if (!P.open || !text) {
            return;
          }

          insertText(String(text).replace(/[\r\n]+/g, ' '));
        }).catch(() => {

        });
      }
    } catch {

    }
  }

  function copyClipboard() {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(P.text).catch(() => {

        });
      }
    } catch {

    }
  }

  function paletteKey(ev) {
    if (!P.open || !ev) {
      return false;
    }

    const key = typeof ev.key === 'string' ? ev.key : '';
    const code = typeof ev.code === 'string' ? ev.code : '';
    const ctrl = Boolean(ev.ctrlKey || ev.metaKey);
    const alt = Boolean(ev.altKey);

    if (P.bindTarget) {
      if (!ctrl && !alt && (key === 'Shift' || key === 'Control' || key === 'Alt' || key === 'Meta' || key === 'CapsLock')) {
        return true;
      }

      const bindCode = key === 'Escape' ? 0 : eventKeyCode({ key, code, keyCode: ev.keyCode });
      bindFromPalette(P.bindTarget, bindCode);
      return true;
    }

    if (key === 'Escape') {
      closePalette();
      return true;
    }

    if (key === 'ArrowUp') {
      moveSel(-1);
      return true;
    }

    if (key === 'ArrowDown') {
      moveSel(1);
      return true;
    }

    if (key === 'Tab') {
      if (P.sugMode && P.suggestions.length) {
        applySuggestion();
      } else {
        completeCommand();
      }

      return true;
    }

    if (key === 'Enter') {
      enter();
      return true;
    }

    if (!P.focused) {
      return true;
    }

    if (key === 'ArrowLeft') {
      P.caret = ctrl ? 0 : Math.max(0, P.caret - 1);
      return true;
    }

    if (key === 'ArrowRight') {
      P.caret = ctrl ? P.text.length : Math.min(P.text.length, P.caret + 1);
      return true;
    }

    if (key === 'Home') {
      P.caret = 0;
      return true;
    }

    if (key === 'End') {
      P.caret = P.text.length;
      return true;
    }

    if (key === 'Backspace') {
      backspace(ctrl);
      return true;
    }

    if (key === 'Delete') {
      del();
      return true;
    }

    if (ctrl && (key === 'v' || key === 'V')) {
      pasteClipboard();
      return true;
    }

    if (ctrl && (key === 'c' || key === 'C')) {
      copyClipboard();
      return true;
    }

    if (key.length === 1 && !ctrl && !alt) {
      insertText(key);
      return true;
    }

    return true;
  }

  function hitRow(x, y) {
    const g = geom();

    if (x < g.listX || x > g.listX + g.listW || y < g.listY || y > g.listY + g.listH) {
      return -1;
    }

    const n = g.rows.length;

    if (!n) {
      return -1;
    }

    const top = g.listY + 6 + P.scroll;

    for (let i = 0; i < n; i += 1) {
      const ry = top + i * g.rowStep;

      if (y >= ry && y <= ry + g.rowHeight) {
        return i;
      }
    }

    return -1;
  }

  function hitInput(x, y) {
    const g = geom();
    const r = g.input;

    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  function paletteMouseMove(clientX, clientY) {
    const x = clientX / PALETTE_SCALE;
    const y = clientY / PALETTE_SCALE;
    P.mouse.x = x;
    P.mouse.y = y;
    P.hover = hitRow(x, y);
  }  function paletteMouseDown(clientX, clientY, button, shift) {
    if (!P.open) {
      return false;
    }

    if (P.bindTarget) {
      if (button === 0 || button === 1 || button === 2) {
        bindFromPalette(P.bindTarget, buttonCode(button));
      }

      return true;
    }

    const x = clientX / PALETTE_SCALE;
    const y = clientY / PALETTE_SCALE;
    const g = geom();

    if (button === 0) {
      const inPanel = x >= g.panelX && x <= g.panelX + g.panelW && y >= g.panelY && y <= g.panelY + g.panelH;

      if (!inPanel) {
        closePalette();
        return true;
      }
    }

    const insideInput = hitInput(x, y);
    P.focused = button === 0 && insideInput;

    if (P.focused) {
      P.caret = P.text.length;
    }

    if (button !== 0) {
      return true;
    }

    P.mouse.x = x;
    P.mouse.y = y;
    const idx = hitRow(x, y);

    if (idx === -1) {
      return true;
    }

    P.sel = idx;

    if (P.sugMode) {
      applySuggestion();
      return true;
    }

    const pi = prevIndex();
    const si = suggestedIndex();

    if (shift && pi !== -1 && idx === pi) {
      executePrevRow();
      return true;
    }

    if (si !== -1 && idx === si) {
      executeSuggestedRow();
      return true;
    }

    const ci = commandIndexForRow(idx);

    if (ci >= 0 && ci < P.filtered.length) {
      executeCommandRow(P.filtered[ci]);
    }

    return true;
  }  function paletteWheel(delta) {
    if (!P.open) {
      return;
    }

    const now = performance.now();

    if (now - P.wheelAt < 50) {
      return;
    }

    P.wheelAt = now;
    const g = geom();

    if (!(g.maxScroll > 0)) {
      P.scrollTarget = 0;
      P.scroll = 0;
      return;
    }

    const stepUp = delta > 0 ? 30 : -30;
    P.scrollTarget = Math.max(-g.maxScroll - 30, Math.min(30, P.scrollTarget + stepUp));
  }

  function sendPaletteSnapshot() {
    let state = null;

    if (P.open) {
      try {
        state = paletteState();
      } catch {
        state = null;
      }
    }

    sendToGame({ channel: 'rise-command', type: 'palette-state', state });
  }

  function startPalettePush() {
    if (palettePushTimer) return;

    palettePushTimer = setInterval(() => {
      if (P.open) sendPaletteSnapshot();
    }, 16);
  }

  function stopPalettePush() {
    if (!palettePushTimer) return;

    clearInterval(palettePushTimer);
    palettePushTimer = 0;
  }

  function openPalette(prev) {
    P.open = true;
    P.prev = prev || 'game';
    P.text = '.';
    P.caret = 1;
    P.sel = 0;
    P.hover = -1;
    P.scroll = 0;
    P.scrollTarget = 0;
    P.scrollAt = performance.now();
    P.wheelAt = 0;
    P.status = '';
    P.statusAt = 0;
    P.openedAt = performance.now();
    P.focused = true;
    P.prevRow = null;
    P.prevReason = '';
    P.prevTrackKey = null;
    P.prevShown = false;
    P.prevAccepted = false;
    P.qsArmed = true;
    P.prevAt = 0;
    P.sugRow = null;
    P.sugRowOn = false;

    try {
      trackerSessionStart();
    } catch {

    }

    recompute();
    sendToGame({ channel: 'rise-palette', type: 'state', open: true });
    startPalettePush();
    sendPaletteSnapshot();
    document.dispatchEvent(new CustomEvent('rise:palette', { detail: { open: true } }));
  }

  function closePalette() {
    if (!P.open) {
      return;
    }

    P.open = false;
    P.focused = false;
    stopPalettePush();
    sendToGame({ channel: 'rise-palette', type: 'state', open: false });
    sendPaletteSnapshot();

    if (P.prev === 'chat') {
      sendToGame({ channel: 'rise-command', type: 'restore-chat' });
    }

    document.dispatchEvent(new CustomEvent('rise:palette', { detail: { open: false } }));
  }

  function paletteState() {
    const g = tickScroll();
    const PK = PALETTE_SCALE;
    const now = performance.now();
    const elapsed = P.status ? now - P.statusAt : 1e9;
    const statusAlpha = Math.max(0, Math.min(1, 1 - elapsed / 3000));

    return {
      open: P.open,
      scale: PK,
      anim: g.anim,
      panelX: g.panelX * PK,
      panelY: g.panelY * PK,
      panelW: g.panelW * PK,
      panelH: g.panelH * PK,
      listX: g.listX * PK,
      listY: g.listY * PK,
      listW: g.listW * PK,
      listH: g.listH * PK,
      scroll: P.scroll * PK,
      maxScroll: g.maxScroll * PK,
      rowStep: g.rowStep * PK,
      rowHeight: g.rowHeight * PK,
      rows: g.rows,
      sel: P.sel,
      hover: P.hover,
      focused: P.focused,
      text: P.text,
      caret: P.caret,
      sugMode: P.sugMode,
      ghost: ghostSuffix(),
      hint: hintText(),
      empty: emptyText(),
      placeholder: tr('ui.command.palette.placeholder', PALETTE_PLACEHOLDER),
      status: P.status,
      statusColor: P.statusColor,
      statusAlpha,
      prevMeta: tr('ui.command.palette.previous.meta', PALETTE_PREV_META),
      suggestedMeta: tr('ui.command.palette.suggested.meta', SUGGESTED_META),
      input: {
        x: g.input.x * PK,
        y: g.input.y * PK,
        w: g.input.w * PK,
        h: g.input.h * PK
      },
      openedAt: P.openedAt
    };
  }  window.__risePalette = {
    isOpen: () => P.open,
    open: (prev) => openPalette(prev),
    close: () => closePalette(),
    key: (ev) => paletteKey(ev),
    state: () => paletteState()
  };

  window.addEventListener('keydown', (event) => {
    if (P.open) {
      paletteKey(event);
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }

    if (event.repeat) {
      return;
    }

    const target = event.target;

    if (
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
    ) {
      return;
    }

    const code = keyFromEvent(event);
    const clickGui = typeof getMod === 'function' ? getMod('ClickGui') : null;
    const toggles = Boolean(clickGui && !S.binding && !S.bindBool && inGameHotkeysAllowed() && keyMatches(clickGui.key, code));

    if (!toggles && (S.open || S.binding || S.bindBool)) {
      return;
    }

    if ((event.key === '.' || event.key === '。') && !toggles && !(S.open || S.binding || S.bindBool)) {
      openPalette('game');
      event.preventDefault();
      return;
    }

    triggerBound(code);
  }, true);

  window.addEventListener('mousemove', (event) => {
    if (!P.open) {
      return;
    }

    paletteMouseMove(event.clientX, event.clientY);
  }, true);

  window.addEventListener('mousedown', (event) => {
    if (!P.open) {
      return;
    }

    paletteMouseDown(event.clientX, event.clientY, event.button, event.shiftKey);
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);

  window.addEventListener('wheel', (event) => {
    if (!P.open) {
      return;
    }

    paletteWheel(event.deltaY < 0 ? 1 : -1);
    event.preventDefault();
    event.stopImmediatePropagation();
  }, { capture: true, passive: false });

  window.addEventListener('contextmenu', (event) => {
    if (!P.open) {
      return;
    }

    event.preventDefault();
  }, true);

  window.addEventListener('message', (event) => {
    if (event.origin !== GAME_ORIGIN || !isGameSource(event.source)) {
      return;
    }

    const data = event.data;

    if (!data || typeof data !== 'object') {
      return;
    }

    if (data.channel === 'rise-command') {
      if (data.type === 'view') {
        const vw = Math.round(Number(data.w) || 0);
        const vh = Math.round(Number(data.h) || 0);

        if (vw > 0 && vh > 0) {
          paletteView.w = vw;
          paletteView.h = vh;

          if (P.open) sendPaletteSnapshot();
        }

        return;
      }

      if (data.type === 'palette-pointer') {
        if (!P.open) return;

        const px = Number(data.x) || 0;
        const py = Number(data.y) || 0;
        const action = String(data.action || '');

        if (action === 'move') {
          paletteMouseMove(px, py);
        } else if (action === 'down') {
          paletteMouseDown(px, py, Number(data.button) || 0, Boolean(data.shift));
        } else if (action === 'wheel') {
          paletteWheel(Number(data.deltaY) < 0 ? 1 : -1);
        }

        return;
      }

      if (data.type === 'run') {
        const res = dispatch(String(data.line || ''), true);
        sendOutput(res.out);
        return;
      }

      if (data.type === 'open-palette') {
        if (S.open || S.binding || S.bindBool || window.__RISE_HUD__?.chat?.open) {
          return;
        }

        if (document.documentElement.getAttribute('data-rise-ingame') !== '1') {
          return;
        }

        openPalette('game');
        return;
      }

      return;
    }

    if (data.channel === 'rise-palette-key' && data.type === 'key') {
      if (P.open) {
        paletteKey({
          key: data.key,
          code: data.code,
          keyCode: data.keyCode,
          repeat: Boolean(data.repeat),
          ctrlKey: Boolean(data.ctrlKey),
          metaKey: Boolean(data.metaKey),
          shiftKey: Boolean(data.shiftKey),
          altKey: Boolean(data.altKey)
        });
      }

      return;
    }

    if (data.channel === 'rise-key' && (data.type === 'down' || data.type === 'key')) {
      if (P.open) {
        paletteKey({
          key: data.key || (data.keyCode === 27 ? 'Escape' : ''),
          code: data.code || '',
          keyCode: data.keyCode
        });
        return;
      }

      if (data.repeat) {
        return;
      }

      if (window.__RISE_HUD__?.chat?.open) {
        return;
      }

      triggerBound(normalizeCode(data.code || data.keyCode || data.key));
    }
  });

  window.__riseCommands = {
    saveModuleBind,
    loadConfig: (name) => loadConfigNamed(name),
    deleteConfig: (name) => deleteConfigNamed(name),
    run: (line, chatInput) => dispatch(line, chatInput === undefined ? false : chatInput),
    commands: COMMANDS.map((command) => command.name)
  };

  loadBinds();

  const defaultConfig = localStorage.getItem(DEFAULT_KEY);

  if (defaultConfig && readConfigs()[defaultConfig]) {
    loadConfigNamed(defaultConfig);
  }
})();
