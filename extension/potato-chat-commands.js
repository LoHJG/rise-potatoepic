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
  });

})();
