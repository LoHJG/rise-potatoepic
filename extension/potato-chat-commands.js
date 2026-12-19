(() => {
  'use strict';

  const PARENT_ORIGIN = 'https://www.bilibili.com';

  if (window.self === window.top) {
    return;
  }


  function post(message) {
    try {
      window.parent.postMessage(message, PARENT_ORIGIN);
    } catch {

    }
  }

  function resolveTransferAddress(raw) {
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

  async function transferToServer(raw) {
    const target = resolveTransferAddress(raw);

    if (!target) {
      return;
    }

    const game = window.game;

    if (!game || typeof game.joinServer !== 'function') {
      return;
    }

    try {
      if (game.ui && typeof game.ui.hideInput === 'function') {
        game.ui.hideInput();
      }
    } catch {

    }

    try {
      if (game.p2pHost && typeof game.p2pHost.close === 'function') {
        game.p2pHost.close();
      }
    } catch {

    }

    try {
      const guest = game.p2pGuest;

      if (guest) {
        game.p2pGuest = null;

        if (typeof guest.leave === 'function') {
          guest.leave();
        }
      }
    } catch {

    }

    try {
      if (game.net && typeof game.net.close === 'function') {
        game.net.close();
      }
    } catch {

    }

    try {
      game.net = null;
    } catch {

    }

    if (game.worldMeta && game.worldMeta.xzduel) {
      try {
        if (typeof game.quitToTitle === 'function') {
          const leaving = game.quitToTitle();

          if (leaving && typeof leaving.then === 'function') {
            await leaving;
          }
        }
      } catch {

      }
    }

    const current = window.game;

    if (!current || typeof current.joinServer !== 'function') {
      return;
    }

    const settings = current.settings || {};
    let rawName = (typeof Account !== 'undefined' && Account.loggedIn && Account.name) || settings.netName || ('Web' + Math.floor(9000 * Math.random() + 1000));
    let name = String(rawName).replace(/[^A-Za-z0-9_]/g, '').slice(0, 16);

    if (!name) {
      name = 'Web' + Math.floor(9000 * Math.random() + 1000);
    }

    settings.netUrl = target;
    settings.netName = name;

    try {
      if (typeof current.saveSettings === 'function') {
        current.saveSettings();
      }
    } catch {

    }

    try {
      if (current.ui && typeof current.ui.hideInput === 'function') {
        current.ui.hideInput();
      }
    } catch {

    }

    current.state = 'loading';
    current.joinServer(target, name);
  }

  function install() {
    const orig = window.runCommand;

    if (typeof orig !== 'function' || orig.__riseWrap) {
      return Boolean(orig && orig.__riseWrap);
    }

    function riseRunCommand(game, text) {
      const line = String(text === undefined || text === null ? '' : text).trim();

      if (line.startsWith('.')) {
        post({
          channel: 'rise-command',
          type: 'run',
          line
        });
        return;
      }

      return orig.apply(this, arguments);
    }

    riseRunCommand.__riseWrap = true;

    try {
      window.runCommand = riseRunCommand;
    } catch {

    }

    return true;
  }

  install();
  setInterval(install, 100);

  function pushLine(item) {
    try {
      const ui = window.game && window.game.ui;

      if (!ui) {
        return;
      }

      const text = String(item && item.text !== undefined ? item.text : item);
      const color = String(item && item.color ? item.color : '#FFFFFF');
      const rawParts = item && Array.isArray(item.parts) ? item.parts : null;
      let parts = null;

      if (rawParts && rawParts.length) {
        parts = [];

        for (const part of rawParts) {
          if (!part) {
            continue;
          }

          const pText = String(part[0] === undefined || part[0] === null ? '' : part[0]);
          const pColor = typeof part[1] === 'string' && part[1] ? part[1] : null;

          if (pText) {
            parts.push([pText, pColor]);
          }
        }
      }

      if (Array.isArray(ui.chat)) {
        const entry = { text, color, t: performance.now() };

        if (parts && parts.length) {
          entry.parts = parts;
        }

        ui.chat.push(entry);

        if (ui.chat.length > 100) {
          ui.chat.shift();
        }

        return;
      }

      if (typeof ui.message === 'function') {
        ui.message(text, color);
      }
    } catch {

    }
  }

  function restoreChat() {
    const ui = window.game && window.game.ui;

    if (!ui) {
      return;
    }

    try {
      window.dispatchEvent(new KeyboardEvent('keydown', {
        key: 't',
        code: 'KeyT',
        keyCode: 84,
        which: 84,
        bubbles: true
      }));
    } catch {

    }
  }

  function canOpenPalette() {
    const g = window.game;

    if (!g || g.state !== 'play') {
      return false;
    }

    if (g.ui && g.ui.screen) {
      return false;
    }

    const el = document.activeElement;

    if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) {
      return false;
    }

    return true;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }

    if (event.key !== '.' && event.key !== '。') {
      return;
    }

    if (!canOpenPalette()) {
      return;
    }

    event.preventDefault();
    event.stopImmediatePropagation();
    post({
      channel: 'rise-command',
      type: 'open-palette',
      from: 'game'
    });
  }, true);

  window.addEventListener('message', (event) => {
    if (event.origin !== PARENT_ORIGIN || !event.data || typeof event.data !== 'object') {
      return;
    }

    const data = event.data;

    if (data.channel !== 'rise-command') {
      return;
    }

    if (data.type === 'output' && Array.isArray(data.lines)) {
      for (const item of data.lines) {
        pushLine(item);
      }

      return;
    }

    if (data.type === 'restore-chat') {
      restoreChat();
    }

    if (data.type === 'transfer') {
      transferToServer(data.address);
    }
  });

})();
