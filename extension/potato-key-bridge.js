(() => {
  'use strict';

  const PARENT_ORIGIN = 'https://www.bilibili.com';
  const CHANNEL = 'rise-key';

  if (window.self === window.top) {
    return;
  }

  const seen = new WeakSet();
  let paletteOpen = false;

  function typing() {
    try {
      const active = document.activeElement;

      if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable)) {
        return true;
      }

      const screen = window.game?.ui?.screen;

      if (screen && (screen.isChat === true || /ChatScreen$/.test(String(screen.constructor?.name || '')))) {
        return true;
      }
    } catch {

    }

    return false;
  }

  function post(message) {
    try {
      window.parent.postMessage(message, PARENT_ORIGIN);
    } catch {

    }
  }

  function forwardPalette(event) {
    post({
      channel: 'rise-palette-key',
      type: 'key',
      key: event.key,
      code: event.code || '',
      keyCode: event.keyCode,
      repeat: Boolean(event.repeat),
      ctrlKey: Boolean(event.ctrlKey),
      metaKey: Boolean(event.metaKey),
      shiftKey: Boolean(event.shiftKey),
      altKey: Boolean(event.altKey)
    });
  }

  function forward(event) {
    if (seen.has(event)) {
      return;
    }

    seen.add(event);

    if (paletteOpen) {
      forwardPalette(event);
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }

    if (event.key === '.' || event.key === '。') {
      return;
    }

    if (typing()) {
      return;
    }

    if (event.key === 'Escape') {
      if (event.repeat) {
        return;
      }

      post({
        channel: CHANNEL,
        type: 'key',
        key: event.key,
        keyCode: event.keyCode
      });
      return;
    }

    post({
      channel: CHANNEL,
      type: 'down',
      code: event.code || event.key,
      key: event.key,
      repeat: Boolean(event.repeat)
    });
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

  function forwardMouse(event) {
    if (seen.has(event)) {
      return;
    }

    seen.add(event);

    if (paletteOpen || typing()) {
      return;
    }

    post({
      channel: CHANNEL,
      type: 'down',
      code: buttonCode(event.button),
      key: ''
    });
  }

  window.addEventListener('keydown', forward, true);
  document.addEventListener('keydown', forward, true);
  window.addEventListener('mousedown', forwardMouse, true);
  document.addEventListener('mousedown', forwardMouse, true);

  window.addEventListener('message', (event) => {
    if (event.origin !== PARENT_ORIGIN || !event.data || typeof event.data !== 'object') {
      return;
    }

    const data = event.data;

    if (data.channel === 'rise-palette' && data.type === 'state') {
      paletteOpen = Boolean(data.open);
      return;
    }
  });

})();
