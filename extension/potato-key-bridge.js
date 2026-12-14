(() => {
  'use strict';

  const PARENT_ORIGIN = 'https://www.bilibili.com';
  const CHANNEL = 'rise-key';

  if (window.self === window.top) {
    return;
  }

  const seen = new WeakSet();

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

  function forward(event) {
    if (seen.has(event)) {
      return;
    }

    seen.add(event);

    if (typing()) {
      return;
    }

    if (event.key === 'Escape') {
      if (event.repeat) {
        return;
      }

      try {
        window.parent.postMessage({
          channel: CHANNEL,
          type: 'key',
          key: event.key,
          keyCode: event.keyCode
        }, PARENT_ORIGIN);
      } catch {

      }

      return;
    }

    if (event.repeat) {
      return;
    }

    
    try {
      window.parent.postMessage({
        channel: CHANNEL,
        type: 'down',
        code: event.code || event.key,
        key: event.key
      }, PARENT_ORIGIN);
    } catch {

    }
  }

  window.addEventListener('keydown', forward, true);
  document.addEventListener('keydown', forward, true);

})();
