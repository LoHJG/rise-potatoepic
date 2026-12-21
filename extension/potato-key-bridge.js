(() => {
  'use strict';

  const PARENT_ORIGIN = 'https://www.bilibili.com';
  const CHANNEL = 'rise-key';

  if (window.self === window.top) {
    return;
  }

  try {
    const root = document.documentElement;
    const base = chrome.runtime.getURL('');
    const version = chrome.runtime.getManifest().version;
    const apply = (element) => {
      element.setAttribute('data-rise-extension-base', base);
      element.setAttribute('data-rise-version', version);
    };

    if (root) {
      apply(root);
    } else {
      document.addEventListener('DOMContentLoaded', () => {
        try {
          apply(document.documentElement);
        } catch {

        }
      }, { once: true });
    }
  } catch {

  }

  const seen = new WeakSet();
  let paletteOpen = false;

  function typing() {
    try {
      const active = document.activeElement;

      if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable)) {
        const ui = window.game?.ui;
        const screen = ui?.screen;
        const hiddenGameInput = Boolean(ui && active === ui.input && !screen);
        let visible = true;

        try {
          const style = getComputedStyle(active);
          visible = Boolean(style && style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0');
        } catch {

        }

        if (!hiddenGameInput && visible) {
          return true;
        }
      }

      const screen = window.game?.ui?.screen;

      if (screen && (screen.isChat === true || /ChatScreen$/.test(String(screen.constructor?.name || '')))) {
        return true;
      }
    } catch {

    }

    return false;
  }

  function canUseHotkeys() {
    try {
      return document.documentElement?.getAttribute('data-rise-hotkeys') === '1';
    } catch {
      return false;
    }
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

    if (document.documentElement && document.documentElement.getAttribute('data-rise-imgui-open') === '1') {
      return;
    }

    if (paletteOpen) {
      forwardPalette(event);
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }

    if (!canUseHotkeys()) {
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

    if (document.documentElement && document.documentElement.getAttribute('data-rise-imgui-open') === '1') {
      return;
    }

    if (paletteOpen || typing() || !canUseHotkeys()) {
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
