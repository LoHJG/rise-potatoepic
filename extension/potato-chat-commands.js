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

  const WS_PROXY_CHANNEL = 'rise-potato-ws';
  const WS_PROXY_SOCKETS = new Map();
  let wsProxySeq = 0;

  function bytesToBase64(bytes) {
    const chunk = 32768;
    let binary = '';

    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }

    return btoa(binary);
  }

  function createTransferWebSocketClass() {
    function RiseTransferWebSocket(url, protocols) {
      if (!(this instanceof RiseTransferWebSocket)) {
        return new RiseTransferWebSocket(url, protocols);
      }

      const parsed = new URL(String(url), window.location.href);

      if (parsed.protocol !== 'ws:' && parsed.protocol !== 'wss:') {
        throw new SyntaxError('Invalid WebSocket URL');
      }

      this.url = parsed.href;
      this.readyState = 0;
      this.protocol = '';
      this.extensions = '';
      this.bufferedAmount = 0;
      this.onopen = null;
      this.onmessage = null;
      this.onerror = null;
      this.onclose = null;
      this._binaryType = 'blob';
      this._listeners = new Map();
      this._id = 'transfer_' + Date.now().toString(36) + '_' + (++wsProxySeq);
      WS_PROXY_SOCKETS.set(this._id, this);
      window.postMessage({
        channel: WS_PROXY_CHANNEL,
        dir: 'to-ext',
        id: this._id,
        op: 'open',
        url: this.url
      }, window.location.origin);
    }

    Object.defineProperty(RiseTransferWebSocket.prototype, 'binaryType', {
      configurable: true,
      enumerable: true,
      get() {
        return this._binaryType;
      },
      set(value) {
        if (value === 'arraybuffer' || value === 'blob') {
          this._binaryType = value;
        }
      }
    });

    RiseTransferWebSocket.prototype.addEventListener = function(type, listener) {
      if (typeof listener !== 'function') {
        return;
      }

      let set = this._listeners.get(type);

      if (!set) {
        set = new Set();
        this._listeners.set(type, set);
      }

      set.add(listener);
    };

    RiseTransferWebSocket.prototype.removeEventListener = function(type, listener) {
      const set = this._listeners.get(type);

      if (set) {
        set.delete(listener);
      }
    };

    RiseTransferWebSocket.prototype._post = function(message) {
      try {
        window.postMessage(
          Object.assign({ channel: WS_PROXY_CHANNEL, dir: 'to-ext', id: this._id }, message),
          window.location.origin
        );
      } catch {

      }
    };

    RiseTransferWebSocket.prototype._emit = function(type, event) {
      const handler = this['on' + type];

      if (typeof handler === 'function') {
        try {
          handler.call(this, event);
        } catch (error) {
          setTimeout(() => {
            throw error;
          }, 0);
        }
      }

      const set = this._listeners.get(type);

      if (set) {
        for (const listener of Array.from(set)) {
          try {
            listener.call(this, event);
          } catch (error) {
            setTimeout(() => {
              throw error;
            }, 0);
          }
        }
      }
    };

    RiseTransferWebSocket.prototype.send = function(data) {
      if (this.readyState === 0) {
        throw new DOMException('WebSocket is not open', 'InvalidStateError');
      }

      if (this.readyState !== 1) {
        return;
      }

      if (typeof data === 'string') {
        this._post({ op: 'send', data });
        return;
      }

      if (data instanceof ArrayBuffer) {
        this._post({ op: 'send-binary', data: bytesToBase64(new Uint8Array(data)) });
        return;
      }

      if (ArrayBuffer.isView(data)) {
        this._post({
          op: 'send-binary',
          data: bytesToBase64(new Uint8Array(data.buffer, data.byteOffset, data.byteLength))
        });
        return;
      }

      if (typeof Blob !== 'undefined' && data instanceof Blob) {
        data.arrayBuffer().then((buffer) => {
          if (this.readyState === 1) {
            this.send(buffer);
          }
        }).catch(() => {

        });
        return;
      }

      this._post({ op: 'send', data: String(data) });
    };

    RiseTransferWebSocket.prototype.close = function(code, reason) {
      if (this.readyState === 2 || this.readyState === 3) {
        return;
      }

      this.readyState = 2;
      this._post({
        op: 'close',
        code: code === undefined ? 1000 : Number(code) || 1000,
        reason: reason === undefined ? '' : String(reason)
      });
    };

    RiseTransferWebSocket.prototype._handle = function(message) {
      if (message.op === 'open') {
        if (this.readyState !== 0) {
          return;
        }

        this.readyState = 1;
        this._emit('open', new Event('open'));
        return;
      }

      if (message.op === 'message') {
        if (this.readyState !== 1) {
          return;
        }

        let payload = message.data;

        if (message.binary) {
          payload = this._binaryType === 'arraybuffer' ? message.data : new Blob([message.data]);
        }

        this._emit('message', new MessageEvent('message', { data: payload }));
        return;
      }

      if (message.op === 'error') {
        this._emit('error', new Event('error'));
        return;
      }

      if (message.op === 'close') {
        const previous = this.readyState;
        this.readyState = 3;
        WS_PROXY_SOCKETS.delete(this._id);

        if (previous !== 3) {
          this._emit('close', new CloseEvent('close', {
            code: Number(message.code) || 1006,
            reason: String(message.reason || ''),
            wasClean: Number(message.code) === 1000
          }));
        }
      }
    };

    for (const [key, value] of [['CONNECTING', 0], ['OPEN', 1], ['CLOSING', 2], ['CLOSED', 3]]) {
      RiseTransferWebSocket[key] = value;
      RiseTransferWebSocket.prototype[key] = value;
    }

    return RiseTransferWebSocket;
  }

  window.addEventListener('message', (event) => {
    if (event.source !== window || event.origin !== window.location.origin) {
      return;
    }

    const data = event.data;

    if (!data || typeof data !== 'object' || data.channel !== WS_PROXY_CHANNEL || data.dir !== 'to-page') {
      return;
    }

    const socket = WS_PROXY_SOCKETS.get(String(data.id || ''));

    if (socket) {
      socket._handle(data);
    }
  });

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
    const previousWebSocket = window.WebSocket;

    try {
      window.WebSocket = createTransferWebSocketClass();
      current.joinServer(target, name);
    } finally {
      window.WebSocket = previousWebSocket;
    }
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
