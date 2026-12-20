(() => {
  'use strict';

  const PARENT_ORIGIN = 'https://www.bilibili.com';
  const GAME_ORIGIN = 'https://www.bilibilitoy.com';
  const CHANNEL = 'rise-imgui';
  const pending = [];
  let paletteOpen = false;
  let bootStarted = false;
  let appLoaded = false;
  let loading = false;
  let bootstrap = null;
  let renderWrapped = false;
  let helloCount = 0;
  let lastView = '';

  if (window.self === window.top || location.origin !== GAME_ORIGIN) {
    return;
  }

  function postParent(message) {
    try {
      window.parent.postMessage(message, PARENT_ORIGIN);
    } catch {

    }
  }

  function stopEvent(event) {
    try {
      event.preventDefault();
    } catch {

    }

    try {
      event.stopImmediatePropagation();
    } catch {

    }
  }

  function uiInputActive() {
    try {
      return typeof window.__riseUiCaptureActive === 'function' && Boolean(window.__riseUiCaptureActive());
    } catch {
      return false;
    }
  }

  function callUiInput(name, event) {
    const api = window.__riseUiInput;

    if (!api || typeof api[name] !== 'function') {
      return false;
    }

    try {
      api[name](event);
      return true;
    } catch (error) {
      console.error('[Rise ImGui input]', error);
      return false;
    }
  }

  function forwardPalettePointer(action, event) {
    postParent({
      channel: 'rise-command',
      type: 'palette-pointer',
      action,
      x: Number(event.clientX) || 0,
      y: Number(event.clientY) || 0,
      button: typeof event.button === 'number' ? event.button : 0,
      shift: Boolean(event.shiftKey),
      deltaY: Number(event.deltaY) || 0
    });
  }

  window.addEventListener('mousemove', (event) => {
    if (uiInputActive()) {
      callUiInput('mouseMove', event);
      stopEvent(event);
      return;
    }

    if (paletteOpen) {
      forwardPalettePointer('move', event);
      stopEvent(event);
    }
  }, true);

  window.addEventListener('mousedown', (event) => {
    if (uiInputActive()) {
      callUiInput('mouseDown', event);
      stopEvent(event);
      return;
    }

    if (paletteOpen) {
      forwardPalettePointer('down', event);
      stopEvent(event);
    }
  }, true);

  window.addEventListener('mouseup', (event) => {
    if (uiInputActive()) {
      callUiInput('mouseUp', event);
      stopEvent(event);
      return;
    }

    if (paletteOpen) {
      forwardPalettePointer('up', event);
      stopEvent(event);
    }
  }, true);

  window.addEventListener('wheel', (event) => {
    if (uiInputActive()) {
      callUiInput('wheel', event);
      stopEvent(event);
      return;
    }

    if (paletteOpen) {
      forwardPalettePointer('wheel', event);
      stopEvent(event);
    }
  }, { capture: true, passive: false });

  window.addEventListener('contextmenu', (event) => {
    if (uiInputActive()) {
      callUiInput('contextMenu', event);
      stopEvent(event);
      return;
    }

    if (paletteOpen) {
      forwardPalettePointer('contextmenu', event);
      stopEvent(event);
    }
  }, true);

  window.addEventListener('keydown', (event) => {
    if (!uiInputActive()) {
      return;
    }

    callUiInput('keyDown', event);
    stopEvent(event);
  }, true);

  window.addEventListener('keyup', (event) => {
    if (!uiInputActive()) {
      return;
    }

    stopEvent(event);
  }, true);

  window.addEventListener('pointermove', (event) => {
    if (uiInputActive() || paletteOpen) {
      try {
        event.stopImmediatePropagation();
      } catch {

      }
    }
  }, true);

  window.addEventListener('pointerdown', (event) => {
    if (uiInputActive() || paletteOpen) {
      try {
        event.stopImmediatePropagation();
      } catch {

      }
    }
  }, true);

  function extensionBase() {
    const root = document.documentElement;
    const base = root ? String(root.getAttribute('data-rise-extension-base') || '') : '';

    return base ? base.replace(/\/?$/, '/') : '';
  }

  function gameReady() {
    const game = window.game;
    const renderer = game && game.renderer;

    return Boolean(
      game && game.ui && game.state && game.state !== 'boot' &&
      renderer && renderer.canvas && renderer.gl && renderer.iconAtlas && renderer.texArray
    );
  }

  function sendView() {
    const renderer = window.game && window.game.renderer;
    const canvas = renderer && renderer.canvas;
    const w = Math.max(1, Math.round((canvas && canvas.clientWidth) || window.innerWidth || 1));
    const h = Math.max(1, Math.round((canvas && canvas.clientHeight) || window.innerHeight || 1));
    const key = w + 'x' + h;

    if (key === lastView) {
      return;
    }

    lastView = key;
    postParent({ channel: 'rise-command', type: 'view', w, h });
  }

  function reportError(error) {
    console.error('[Rise ImGui]', error);
    window.__riseImguiError = String(error && error.stack || error);
    postParent({
      channel: CHANNEL,
      type: 'error',
      message: String(error && error.stack || error)
    });
  }

  function wrapRender() {
    if (renderWrapped) {
      return;
    }

    const game = window.game;
    const raw = game && game.render;

    if (!game || typeof raw !== 'function') {
      return;
    }

    if (game.__riseImguiRenderWrap === raw) {
      renderWrapped = true;
      return;
    }

    const wrapped = function riseImguiRender(...args) {
      const result = raw.apply(this, args);

      try {
        if (window.__riseImguiReady && typeof window.__riseImguiFrame === 'function') {
          window.__riseImguiFrame(performance.now());
        }
      } catch (error) {
        console.error('[Rise ImGui frame]', error);
      }

      return result;
    };

    wrapped.__riseImguiRenderWrap = true;
    try {
      game.render = wrapped;
      game.__riseImguiRenderWrap = wrapped;
      renderWrapped = true;
    } catch {

    }
  }

  function deliver(message) {
    if (!appLoaded) {
      pending.push(message);

      if (pending.length > 96) {
        pending.shift();
      }

      return;
    }

    if (typeof window.__riseHostMessage === 'function') {
      try {
        window.__riseHostMessage(message);
      } catch (error) {
        console.error('[Rise ImGui message]', error);
      }
    }
  }

  function loadApp() {
    if (appLoaded || loading) {
      return;
    }

    loading = true;
    const base = String(
      bootstrap && bootstrap.base ||
      (extensionBase() ? extensionBase() + 'rise/' : '')
    ).replace(/\/?$/, '/');

    if (!base) {
      loading = false;
      reportError(new Error('Missing extension base'));
      return;
    }

    window.__RISE_BASE__ = base;
    const start = window.__riseStartImGui;

    if (typeof start !== 'function') {
      loading = false;
      reportError(new Error('ImGui bundle missing'));
      return;
    }

    Promise.resolve().then(() => start()).then(() => {
      loading = false;
      appLoaded = true;

      if (typeof window.__riseImguiFrame !== 'function') {
        reportError(new Error('ImGui frame hook missing'));
      }

      const queued = pending.splice(0, pending.length);

      for (const message of queued) {
        if (typeof window.__riseHostMessage === 'function') {
          try {
            window.__riseHostMessage(message);
          } catch (error) {
            console.error('[Rise ImGui replay]', error);
          }
        }
      }

      postParent({ channel: CHANNEL, type: 'ready' });
    }).catch((error) => {
      loading = false;
      reportError(error);
    });
  }

  function handleBootstrap(data) {
    bootstrap = data;
    window.__RISE_MODULES__ = Array.isArray(data.modules) ? data.modules : [];
    window.__RISE_THEME__ = Number.isInteger(data.theme) ? data.theme : 0;
    window.__RISE_CONFIGS__ = data.configs && typeof data.configs === 'object' ? data.configs : {};
    window.__RISE_HUD_LAYOUT__ = data.hudLayout && typeof data.hudLayout === 'object' ? data.hudLayout : {};
    window.__RISE_IMGUI_GAME__ = true;

    if (window.game && window.game.renderer) {
      window.__RISE_CANVAS__ = window.game.renderer.canvas;
    }

    if (data.base) {
      window.__RISE_BASE__ = String(data.base);
    }

    wrapRender();
    loadApp();
  }

  window.addEventListener('message', (event) => {
    if (event.origin !== PARENT_ORIGIN) {
      return;
    }

    const data = event.data;

    if (!data || typeof data !== 'object') {
      return;
    }

    if (data.channel === 'rise-palette' && data.type === 'state') {
      paletteOpen = Boolean(data.open);
      return;
    }

    if (data.channel === 'rise-command' && data.type === 'palette-state') {
      paletteOpen = Boolean(data.state && data.state.open);
      deliver(data);
      return;
    }

    if (data.channel !== CHANNEL) {
      return;
    }

    if (data.type === 'bootstrap') {
        handleBootstrap(data);
      return;
    }

    deliver(data);
  });

  function hello() {
    if (bootstrap) {
      return;
    }

    helloCount += 1;
    postParent({ channel: CHANNEL, type: 'hello' });

    if (helloCount < 120) {
      setTimeout(hello, 500);
    }
  }

  function boot() {
    if (bootStarted) {
      return;
    }

    if (!gameReady()) {
      setTimeout(boot, 100);
      return;
    }

    bootStarted = true;
    window.__RISE_IMGUI_GAME__ = true;
    window.__RISE_CANVAS__ = window.game.renderer.canvas;
    wrapRender();
    sendView();
    window.addEventListener('resize', () => setTimeout(sendView, 0));
    setInterval(sendView, 500);
    hello();
  }

  boot();
})();
