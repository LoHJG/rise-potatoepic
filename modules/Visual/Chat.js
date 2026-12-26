(() => {
  'use strict';

  const CHANNEL = 'rise-chat';
  const GAME_ORIGIN = 'https://www.bilibilitoy.com';
  const GAME_PREFIX = '/toy/potatoepic/';
  const HEARTBEAT_MS = 500;
  const SEND_INTERVAL_MS = 120;
  const MAX_LINES = 120;

  function installBaseRunCommandCapture() {
    if (window.__riseRunCommandCaptureInstalled) {
      return;
    }

    window.__riseRunCommandCaptureInstalled = true;

    try {
      const proto = Node.prototype;
      const originalAppend = proto.appendChild;

      if (typeof originalAppend !== 'function' || originalAppend.__riseCapture) {
        return;
      }

      function captureAppend(node) {
        let injected = false;

        try {
          if (
            node &&
            node.tagName === 'SCRIPT' &&
            !node.src &&
            typeof node.text === 'string' &&
            !window.__riseBaseRunCommand &&
            /\bfunction runCommand\s*\(/.test(node.text)
          ) {
            node.text += '\n;try{window.__riseBaseRunCommand=runCommand;}catch(e){}';
            injected = true;
          }
        } catch {

        }

        const result = originalAppend.apply(this, arguments);

        if (injected) {
          try {
            proto.appendChild = originalAppend;
          } catch {

          }
        }

        return result;
      }

      captureAppend.__riseCapture = true;
      proto.appendChild = captureAppend;
    } catch {

    }
  }

  if (location.hostname === 'www.bilibilitoy.com' && location.pathname.startsWith(GAME_PREFIX)) {
    installBaseRunCommandCapture();
    bootGame();

    return;
  }

  let cachedFrame = null;
  let lastSentKey = '';
  let lastSentAt = 0;

  function setting(module, name, fallback) {
    const entry = module.settings.find((value) => value.n === name);

    return entry ? entry.v : fallback;
  }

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

  function draw() {
    const module = getMod('Chat');

    if (!module) {
      return;
    }

    const now = performance.now();

    if (now - lastSentAt < SEND_INTERVAL_MS) {
      return;
    }

    const config = {
      channel: CHANNEL,
      type: 'config',
      enabled: Boolean(module.on),
      background: Boolean(setting(module, 'Background', 1)),
      width: Number(setting(module, 'Width', 320)) || 320,
      openHeight: Number(setting(module, 'Open Height', 130)) || 0,
      closedHeight: Number(setting(module, 'Max Closed Height', 130)) || 0,
      fade: Number(setting(module, 'Message disappearance speed', 5000)) || 0
    };
    const key = JSON.stringify(config);

    if (key === lastSentKey && now - lastSentAt < HEARTBEAT_MS) {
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
    name: 'Chat',
    desc: 'Renders a custom chat',
    cat: 'Visual',
    nm: { l: 'chat', ls: 'chat', n: 'Chat', ns: 'Chat' },
    disp: 'Width',
    settings: [
      { t: 'b', n: 'Background', d: 'Whether or not to render the background.', v: 1 },
      { t: 'n', n: 'Width', d: 'The width of the chat.', v: 320, min: 40, max: 320, step: 1 },
      { t: 'n', n: 'Open Height', d: 'The height of the chat while open.', v: 130, min: 0, max: 200, step: 1 },
      { t: 'n', n: 'Max Closed Height', d: 'The maximum height while closed.', v: 130, min: 0, max: 500, step: 1 },
      { t: 'n', n: 'Message disappearance speed', d: 'How long messages stay visible.', v: 5000, min: 0, max: 5000, step: 1 },
      { t: 'b', n: 'Hide Player Source Messages', d: 'Hides messages that come from another player.', v: 0 },
      { t: 'b', n: 'Image Chat', d: 'Renders images from links in chat.', v: 1 },
      { t: 'b', n: 'Pinyin Chinese IME', d: 'Chinese IME support for the chat input.', v: 0 }
    ],
    defaultOn: true,
    renderOrder: 34,
    onRender: draw,
    onEnable() {
      lastSentKey = '';
      lastSentAt = 0;
      draw();
    }
  });

  function bootGame() {
    let tries = 0;

    function start() {
      if (!window.UI || !window.UI.prototype) {
        if (tries++ < 400) {
          setTimeout(start, 25);
        }

        return;
      }

      try {
        installGame();
      } catch (error) {
        if (tries++ < 400) {
          setTimeout(start, 250);
        }
      }
    }

    start();
  }

  function installGame() {
    const proto = window.UI.prototype;
    const originalDrawChat = proto.drawChat;
    const style = document.createElement('style');
    let enabled = false;
    let slashPatched = null;
    let timer = 0;
    let openedAt = 0;
    let wasOpen = false;

    style.textContent = [
      '#textinput.pchat {',
      '  opacity: 0 !important;',
      '  background: transparent !important;',
      '  border: 0 !important;',
      '  box-shadow: none !important;',
      '}'
    ].join('\n');

    function noopChat() {}

    function chatScreenClass() {
      try {
        if (typeof ChatScreen !== 'undefined' && ChatScreen) {
          return ChatScreen;
        }
      } catch {

      }

      try {
        return window.eval('typeof ChatScreen !== "undefined" ? ChatScreen : null');
      } catch {

      }

      return null;
    }

    function wrapChatScreenDraw() {
      try {
        const cls = chatScreenClass();

        if (!cls || !cls.prototype) {
          return;
        }

        const proto = cls.prototype;
        const wrapper = proto.__riseDrawWrapper;

        if (wrapper && proto.draw === wrapper) {
          return;
        }

        if (typeof proto.draw !== 'function') {
          return;
        }

        const orig = proto.draw;

        if (wrapper) {
          proto.__riseDrawOrig = orig;
          proto.draw = wrapper;
          return;
        }

        const wrapped = function riseChatScreenDraw(...args) {
          if (enabled) {
            return;
          }

          const current = proto.__riseDrawOrig;
          return typeof current === 'function' ? current.apply(this, args) : undefined;
        };

        proto.__riseDrawWrapper = wrapped;
        proto.__riseDrawOrig = orig;
        proto.draw = wrapped;
      } catch {

      }
    }
    setInterval(wrapChatScreenDraw, 250);

    function hideVanilla() {
      if (!style.isConnected && document.head) {
        document.head.append(style);
      }

      if (proto.drawChat !== noopChat) {
        proto.__riseDrawChat = proto.__riseDrawChat || proto.drawChat;
        proto.drawChat = noopChat;
      }
    }

    function showVanilla() {
      if (style.isConnected) {
        style.remove();
      }

      if (proto.__riseDrawChat) {
        proto.drawChat = proto.__riseDrawChat;
      }
    }

    function slashActive() {
      return enabled;
    }

    function runOriginalSlashCommand(game, raw, fallback) {
      const message = String(raw || '').trim();

      if (!message) {
        return;
      }

      const base = window.__riseBaseRunCommand;

      if (typeof base === 'function') {
        base.call(window, game, message);
        return;
      }

      return fallback.apply(window, [game, message]);
    }

    function restoreSlashPatch() {
      if (!slashPatched) {
        return;
      }

      const base = slashPatched.__riseSlashBase;

      try {
        if (window.runCommand === slashPatched) {
          window.runCommand = base;
        }
      } catch {

      }

      slashPatched = null;
    }

    function ensureSlashUnlock() {
      let current = null;

      try {
        current = window.runCommand;
      } catch {
        return;
      }

      if (typeof current !== 'function') {
        return;
      }

      if (!slashActive()) {
        restoreSlashPatch();
        return;
      }

      if (current.__riseSlashUnlock || current === slashPatched) {
        return;
      }

      const original = current;

      function slashUnlockedRunCommand(game, text) {
        if (slashActive()) {
          const message = String(text || '').trim();

          if (message.startsWith('/')) {
            return runOriginalSlashCommand(game, message, original);
          }
        }

        return original.apply(this, arguments);
      }

      slashUnlockedRunCommand.__riseSlashUnlock = true;
      slashUnlockedRunCommand.__riseSlashBase = original;

      try {
        window.runCommand = slashUnlockedRunCommand;
        slashPatched = slashUnlockedRunCommand;
      } catch {

      }
    }

    function colorOf(value) {
      const text = String(value || '#FFFFFF').trim();
      const match = /^#?([0-9a-f]{6})$/i.exec(text);

      if (!match) {
        return [242, 239, 233];
      }

      const hex = match[1];

      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16)
      ];
    }

    function flatten(item) {
      if (!item) {
        return '';
      }

      if (Array.isArray(item.parts)) {
        return item.parts.map((part) => String(part?.[0] ?? '')).join('');
      }

      return String(item.text ?? '');
    }

    function snapshot() {
      const game = window.game;
      const ui = game?.ui;

      if (!ui) {
        return { lines: [], open: false, openedFor: 0, input: '', focused: false };
      }

      const source = Array.isArray(ui.chat) ? ui.chat : [];
      const lines = [];

      for (let index = Math.max(0, source.length - MAX_LINES); index < source.length; index += 1) {
        const item = source[index];
        const text = flatten(item);

        if (!text) {
          continue;
        }

        const born = Number(item.t) || 0;

        const parts = Array.isArray(item.parts)
          ? item.parts.map((part) => [
            String(part && part[0] !== undefined && part[0] !== null ? part[0] : ''),
            part && typeof part[1] === 'string' && part[1] ? part[1] : null
          ])
          : null;

        lines.push({
          t: born,
          at: Date.now() - Math.max(0, performance.now() - (born || performance.now())),
          text,
          color: colorOf(item.color),
          parts
        });
      }

      const input = ui.input;
      const focused = Boolean(input && document.activeElement === input);
      const chatScreen = Boolean(ui.screen && (ui.screen.isChat === true || /ChatScreen$/.test(String(ui.screen.constructor?.name || ''))));
      const open = chatScreen || focused || Boolean(input && input.classList && input.classList.contains('pchat'));
      const now = performance.now();

      if (open && !wasOpen) {
        openedAt = now;
      }

      wasOpen = open;

      return {
        lines,
        open,
        openedFor: open && openedAt ? Math.max(0, now - openedAt) : 0,
        input: String(input?.value ?? ''),
        focused
      };
    }

    function post() {
      const data = snapshot();

      window.__RISE_HOST_CHAT__ = {
        lines: data.lines,
        open: data.open,
        openedFor: data.openedFor,
        prefix: 'Rise » ',
        input: data.input.slice(0, 200),
        focused: data.focused,
        t: performance.now()
      };
    }

    function loop() {
      if (!enabled) {
        return;
      }

      post();
    }

    function onConfig(event) {
      const data = event.data;

      if (!data || typeof data !== 'object' || data.channel !== CHANNEL || data.type !== 'config') {
        return;
      }

      enabled = Boolean(data.enabled);
      ensureSlashUnlock();

      if (enabled) {
        hideVanilla();
        wrapChatScreenDraw();

        if (!timer) {
          timer = setInterval(loop, 33);
        }
      } else {
        showVanilla();

        if (timer) {
          clearInterval(timer);
          timer = 0;
        }

        window.__RISE_HOST_CHAT__ = null;
      }
    }

    function openNow() {
      const ui = window.game?.ui;
      const input = ui?.input;

      if (ui?.screen && (ui.screen.isChat === true || /ChatScreen$/.test(String(ui.screen.constructor?.name || '')))) {
        return true;
      }

      if (input && document.activeElement === input) {
        return true;
      }

      return Boolean(input && input.classList && input.classList.contains('pchat'));
    }

    function onWheel(event) {
      if (!enabled || !openNow()) {
        return;
      }

      const st = window.__rise && window.__rise.st;

      if (st) {
        st.wheelDelta = (st.wheelDelta || 0) + (event.deltaY < 0 ? 1 : -1);
      }
    }

    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('message', onConfig);
    window.addEventListener('beforeunload', () => {
      if (timer) {
        clearInterval(timer);
      }

      showVanilla();
      restoreSlashPatch();
    });

    if (proto.drawChat !== noopChat) {
      proto.__riseDrawChat = originalDrawChat;
    }

    wrapChatScreenDraw();
    setInterval(ensureSlashUnlock, 250);
  }
})();