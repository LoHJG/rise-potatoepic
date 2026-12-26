(() => {
  'use strict';

  const CHANNEL = 'rise-rankup';
  const GAME_ORIGIN = 'https://www.bilibilitoy.com';
  const GAME_PREFIX = '/toy/potatoepic/';
  const HEARTBEAT_MS = 500;
  const LIMIT = 800;
  const ROUND_WINS = 3;
  const ROUND_LOSSES = 0;
  const MATCH_DELAY = 20500;
  const RESPONSE_TIMEOUT = 5000;
  const LOOP_DELAY = 350;

  if (location.hostname === 'www.bilibilitoy.com' && location.pathname.startsWith(GAME_PREFIX)) {
    bootGame();
    return;
  }

  let cachedFrame = null;
  let lastKey = '';
  let lastAt = 0;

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

  function syncConfig(force = false) {
    const module = getMod('Rank UP');

    if (!module) {
      return;
    }

    const now = performance.now();
    const config = {
      channel: CHANNEL,
      type: 'config',
      module: 'rankup',
      enabled: Boolean(module.on)
    };
    const key = JSON.stringify(config);

    if (!force && key === lastKey && now - lastAt < HEARTBEAT_MS) {
      return;
    }

    const frame = findGameFrame();

    if (!frame?.contentWindow) {
      return;
    }

    frame.contentWindow.postMessage(config, GAME_ORIGIN);
    lastKey = key;
    lastAt = now;
  }

  register({
    game: 'potatoepic',
    name: 'Rank UP',
    desc: 'Up your rank score when bellow 800.',
    cat: 'Misc',
    nm: { l: 'rankup', ls: 'rank up', n: 'RankUP', ns: 'Rank UP' },
    disp: '',
    settings: [],
    defaultOn: false,
    onRender: () => syncConfig(),
    onEnable() {
      lastKey = '';
      lastAt = 0;
      syncConfig(true);
    }
  });

  setInterval(() => syncConfig(), 250);

  function bootGame() {
    let attempts = 0;

    function start() {
      const bridge = window.RiseGame;

      if (!bridge) {
        if (attempts++ < 200) {
          setTimeout(start, 25);
        }

        return;
      }

      installGame(bridge);
    }

    start();
  }

  function installGame(bridge) {
    let enabled = false;
    let token = 0;
    let currentScore = null;
    let socket = null;
    let hookInstalled = false;
    let waiters = { aiStart: null, aiScored: null };

    function sleep(ms) {
      return new Promise((resolve) => setTimeout(resolve, ms));
    }

    function xz() {
      try {
        return window.XZ || null;
      } catch {
        return null;
      }
    }

    function gameInstance() {
      try {
        return window.game || null;
      } catch {
        return null;
      }
    }

    function account() {
      try {
        if (typeof Account !== 'undefined' && Account) {
          return Account;
        }

        return window.Account || null;
      } catch {
        return null;
      }
    }

    function isPmSocket(ws) {
      try {
        const url = new URL(ws.url, location.href);
        return url.pathname === '/pm' || url.pathname.endsWith('/pm');
      } catch {
        return false;
      }
    }

    function parseMessage(data) {
      if (typeof data !== 'string') {
        return null;
      }

      try {
        const parsed = JSON.parse(data);
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
      } catch {
        return null;
      }
    }

    function applyScore(score) {
      try {
        const duel = xz()?.duel;

        if (!duel) {
          return;
        }

        if (duel.rec && typeof duel.rec === 'object') {
          duel.rec.score = score;
        }

        if (duel.meInfo && typeof duel.meInfo === 'object') {
          duel.meInfo.score = score;
        }
      } catch {

      }
    }

    function settle(type, value) {
      const waiter = waiters[type];

      if (!waiter) {
        return;
      }

      waiters[type] = null;

      if (waiter.timer) {
        clearTimeout(waiter.timer);
      }

      waiter.resolve(value);
    }

    function settleAll() {
      settle('aiStart', null);
      settle('aiScored', null);
    }

    function onSocketMessage(event) {
      if (!enabled) {
        return;
      }

      const message = parseMessage(event?.data);

      if (!message || typeof message.t !== 'string') {
        return;
      }

      if (message.t === 'aiScored') {
        const score = Number(message.score);

        if (Number.isFinite(score)) {
          currentScore = score;
          applyScore(score);
        }
      }

      const waiter = waiters[message.t];

      if (!waiter) {
        return;
      }

      if (waiter.id && message.id !== waiter.id) {
        return;
      }

      settle(message.t, message);
    }

    function captureSocket(ws) {
      if (!ws || socket === ws) {
        return;
      }

      socket = ws;

      try {
        if (!ws.__riseRankUpListener) {
          const listener = (event) => onSocketMessage(event);
          ws.addEventListener('message', listener);
          ws.addEventListener('close', () => {
            if (socket === ws) {
              socket = null;
            }
          });
          Object.defineProperty(ws, '__riseRankUpListener', {
            value: listener,
            configurable: true
          });
        }
      } catch {

      }
    }

    function attachSocket(ws) {
      if (!ws) {
        return;
      }

      captureSocket(ws);
    }

    function installSocketHook() {
      if (hookInstalled || typeof WebSocket !== 'function' || !WebSocket.prototype) {
        return;
      }

      try {
        const proto = WebSocket.prototype;
        const originalSend = proto.send;

        if (typeof originalSend !== 'function' || originalSend.__riseRankUpSend) {
          hookInstalled = true;
          return;
        }

        function rankUpSend(data) {
          try {
            if (isPmSocket(this)) {
              captureSocket(this);
            }
          } catch {

          }

          return originalSend.apply(this, arguments);
        }

        rankUpSend.__riseRankUpSend = true;
        proto.send = rankUpSend;
        hookInstalled = true;
      } catch {
        hookInstalled = true;
      }
    }

    function waitFor(type, id, timeout) {
      settle(type, null);

      return new Promise((resolve) => {
        const waiter = {
          id: id || null,
          resolve,
          timer: 0
        };

        waiters[type] = waiter;
        waiter.timer = setTimeout(() => {
          if (waiters[type] === waiter) {
            waiters[type] = null;
            resolve(null);
          }
        }, timeout);
      });
    }

    async function refreshScore() {
      const acc = account();

      if (acc && acc.loggedIn && typeof acc.api === 'function') {
        try {
          const result = await acc.api('/api/ladder/me');
          const score = Number(result?.me?.score);

          if (Number.isFinite(score)) {
            currentScore = score;
            applyScore(score);
            return score;
          }
        } catch {

        }
      }

      try {
        const record = xz()?.ladderRecord?.();

        if (record) {
          const score = Number(record.score);

          if (Number.isFinite(score)) {
            currentScore = score;
            return score;
          }
        }
      } catch {

      }

      try {
        const duel = xz()?.duel;
        const score = Number(duel?.meInfo?.score ?? duel?.rec?.score);

        if (Number.isFinite(score)) {
          currentScore = score;
          return score;
        }
      } catch {

      }

      return Number.isFinite(currentScore) ? currentScore : null;
    }

    function sendPacket(message) {
      try {
        return Boolean(xz()?.pmSend?.(message));
      } catch {
        return false;
      }
    }

    async function openPm() {
      const api = xz();
      const game = gameInstance();

      if (!api || typeof api.pmOpen !== 'function' || typeof api.pmSend !== 'function' || !game) {
        return false;
      }

      try {
        const ws = await api.pmOpen(game);
        attachSocket(ws);
        return true;
      } catch {
        return false;
      }
    }

    async function sendStart() {
      if (!enabled) {
        return null;
      }

      if (!await openPm()) {
        return null;
      }

      if (!enabled) {
        return null;
      }

      const response = waitFor('aiStart', null, RESPONSE_TIMEOUT);

      if (!sendPacket({ t: 'aiStart', diff: 'hard', mode: '1v1' })) {
        settle('aiStart', null);
        return null;
      }

      return response;
    }

    async function sendResult(id) {
      if (!enabled) {
        return null;
      }

      const response = waitFor('aiScored', id, RESPONSE_TIMEOUT);

      if (!sendPacket({ t: 'aiResult', id, won: ROUND_WINS, lost: ROUND_LOSSES })) {
        settle('aiScored', null);
        return null;
      }

      return response;
    }

    async function waitMatchWindow(runToken) {
      const until = performance.now() + MATCH_DELAY;

      while (enabled && runToken === token) {
        const left = until - performance.now();

        if (left <= 0) {
          return true;
        }

        await sleep(Math.min(250, left));
      }

      return false;
    }

    function announceScore(score) {
      try {
        const game = gameInstance();
        const ui = game && game.ui;
        const text = 'Rise » Level Up ' + score + '!';
        const color = '#7CFFB2';

        if (!ui) {
          return;
        }

        if (Array.isArray(ui.chat)) {
          ui.chat.push({ t: performance.now(), text, color });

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

    async function runLoop(runToken) {
      while (enabled && runToken === token) {
        let score = currentScore;

        if (!Number.isFinite(score)) {
          score = await refreshScore();
        }

        if (!enabled || runToken !== token) {
          return;
        }

        if (!Number.isFinite(score)) {
          await sleep(800);
          continue;
        }

        if (score > LIMIT) {
          return;
        }

        const before = Number.isFinite(score) ? score : null;
        const start = await sendStart();

        if (!enabled || runToken !== token) {
          return;
        }

        if (!start || typeof start.id !== 'string' || !start.id) {
          await sleep(700);
          continue;
        }

        if (!await waitMatchWindow(runToken)) {
          return;
        }

        const scored = await sendResult(start.id);

        if (!enabled || runToken !== token) {
          return;
        }

        if (scored) {
          const next = Number(scored.score);

          if (Number.isFinite(next)) {
            const gained = Number.isFinite(before) ? next > before : Number(scored.d) > 0;
            currentScore = next;
            applyScore(next);

            if (gained) {
              announceScore(next);
            }
          } else {
            await refreshScore();
          }
        } else {
          await refreshScore();
        }

        if (!enabled || runToken !== token) {
          return;
        }

        if (Number.isFinite(currentScore) && currentScore > LIMIT) {
          return;
        }

        await sleep(LOOP_DELAY);
      }
    }

    function setEnabled(next) {
      const value = Boolean(next);

      if (value === enabled) {
        return;
      }

      enabled = value;
      token += 1;

      if (!enabled) {
        settleAll();
        return;
      }

      currentScore = null;
      runLoop(token).catch(() => {});
    }

    installSocketHook();
    setInterval(installSocketHook, 500);

    bridge.onConfig(CHANNEL, (data) => {
      if (!data || data.type !== 'config' || data.module !== 'rankup') {
        return;
      }

      setEnabled(data.enabled);
    });
  }
})();
