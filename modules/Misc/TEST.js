(() => {
  'use strict';

  const CHANNEL = 'rise-misc';
  const GAME_ORIGIN = 'https://www.bilibilitoy.com';
  const HEARTBEAT_MS = 500;
  const DEFAULT_RANGE = 32;
  const MAX_BLOCKS = 6000;
  const IRON_BARS = 1381;
  const STONE_BRICKS = 23;
  const LOOP_MS = 250;
  const TOP_BENCH = 2147483647;
  const TOP_CORES = 2147483647;

  if (location.hostname === 'www.bilibilitoy.com' && location.pathname.startsWith('/toy/potatoepic/')) {
    bootGame();
    return;
  }

  let lastSentKey = '';
  let lastSentAt = 0;

  function findGameFrame() {
    for (const frame of document.querySelectorAll('iframe')) {
      if (frame.src.startsWith(`${GAME_ORIGIN}/toy/potatoepic/`)) {
        return frame;
      }
    }

    return null;
  }

  function syncConfig(force = false) {
    const module = getMod('Test');

    if (!module) {
      return;
    }

    const rangeSetting = module.settings.find((setting) => setting.n === 'Jail range');
    const range = Math.max(1, Math.min(1000, Math.round(Number(rangeSetting?.v) || DEFAULT_RANGE)));
    const killAI = Boolean(module.settings.find((setting) => setting.n === 'Kill AI')?.v ?? 1);
    const jailCell = Boolean(module.settings.find((setting) => setting.n === 'Jail cell')?.v ?? 1);
    const funnyAI = Boolean(module.settings.find((setting) => setting.n === 'Funny AI')?.v ?? 0);
    const summonAI = Boolean(module.settings.find((setting) => setting.n === 'Summon AI')?.v ?? 0);
    const godAI = Boolean(module.settings.find((setting) => setting.n === 'GodMode AI')?.v ?? 0);
    const now = performance.now();
    const config = {
      channel: CHANNEL,
      type: 'config',
      module: 'test',
      enabled: Boolean(module.on),
      range,
      killAI,
      jailCell,
      funnyAI,
      summonAI,
      godAI
    };
    const key = JSON.stringify(config);

    if (!force && key === lastSentKey && now - lastSentAt < HEARTBEAT_MS) {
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
    name: 'Test',
    desc: '(Dev) Testing module for Rise Developers',
    cat: 'Misc',
    nm: { l: 'test', ls: 'test', n: 'TEST', ns: 'TEST' },
    disp: 'Jail range',
    settings: [
      {
        t: 'b',
        n: 'Kill AI',
        d: 'Kills all AI while hosting.',
        v: 1
      },
      {
        t: 'b',
        n: 'Funny AI',
        d: 'Makes AI invincible and spins them around the host in 3D.',
        v: 0
      },
      {
        t: 'b',
        n: 'Jail cell',
        d: 'Cages nearby players in iron bars.',
        v: 1
      },
      {
        t: 'n',
        n: 'Jail range',
        d: 'Only cage players within this distance of the host.',
        v: DEFAULT_RANGE,
        min: 1,
        max: 1000,
        step: 1
      },
      {
        t: 'b',
        n: 'Summon AI',
        d: 'Spawns 15 extra AI bots for both teams while hosting.',
        v: 0
      },
      {
        t: 'b',
        n: 'GodMode AI',
        d: 'Locks all friendly AI at full health.',
        v: 0
      }
    ],
    onRender: () => syncConfig(),
    onEnable() {
      lastSentKey = '';
      lastSentAt = 0;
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
    let range = DEFAULT_RANGE;
    let killAIEnabled = true;
    let jailCellEnabled = true;
    let funnyAIEnabled = false;
    let summonAIEnabled = false;
    let godAIEnabled = false;
    let spoofOn = false;
    let spoofUndo = [];
    const lastCage = new Map();

    function fakeConnection() {
      return {
        type: 'ethernet',
        effectiveType: '4g',
        downlink: 10000,
        downlinkMax: 10000,
        uplink: 10000,
        rtt: 1,
        saveData: false,
        onchange: null,
        addEventListener() {},
        removeEventListener() {},
        dispatchEvent() {
          return true;
        }
      };
    }

    function patchStats(report) {
      try {
        const entries = [];

        if (report && typeof report.forEach === 'function') {
          report.forEach((value) => entries.push(value));
        }

        for (const entry of entries) {
          if (!entry || typeof entry !== 'object') {
            continue;
          }

          if ('currentRoundTripTime' in entry) {
            entry.currentRoundTripTime = 0.001;
          }

          if ('roundTripTime' in entry) {
            entry.roundTripTime = 0.001;
          }

          if ('totalRoundTripTime' in entry) {
            entry.totalRoundTripTime = 0.001;
          }
        }
      } catch {

      }

      return report;
    }

    function applySpoof() {
      if (spoofOn) {
        return;
      }

      spoofOn = true;
      spoofUndo = [];

      try {
        const cores = Object.getOwnPropertyDescriptor(Navigator.prototype, 'hardwareConcurrency');

        Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', {
          configurable: true,
          get: () => TOP_CORES
        });

        spoofUndo.push(() => {
          if (cores) {
            Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', cores);
          } else {
            delete Navigator.prototype.hardwareConcurrency;
          }
        });
      } catch {

      }

      try {
        const conn = Object.getOwnPropertyDescriptor(Navigator.prototype, 'connection')
          || Object.getOwnPropertyDescriptor(Navigator.prototype, 'webkitConnection');
        const fake = fakeConnection();

        Object.defineProperty(Navigator.prototype, 'connection', {
          configurable: true,
          get: () => fake
        });
        Object.defineProperty(Navigator.prototype, 'webkitConnection', {
          configurable: true,
          get: () => fake
        });

        spoofUndo.push(() => {
          if (conn) {
            Object.defineProperty(Navigator.prototype, 'connection', conn);
          } else {
            delete Navigator.prototype.connection;
          }

          delete Navigator.prototype.webkitConnection;
        });
      } catch {

      }

      try {
        const proto = WebSocket.prototype;
        const originalSend = proto.send;

        proto.send = function riseSpoofSend(data) {
          try {
            if (typeof data === 'string' && data.indexOf('"bench"') !== -1) {
              const message = JSON.parse(data);

              if (message && typeof message === 'object') {
                if ('bench' in message) {
                  message.bench = TOP_BENCH;
                }

                if ('net' in message) {
                  message.net = 'ethernet';
                }

                if ('cores' in message) {
                  message.cores = TOP_CORES;
                }

                data = JSON.stringify(message);
              }
            }
          } catch {

          }

          return originalSend.call(this, data);
        };

        try {
          Object.defineProperty(proto.send, '__riseSpoofSend', { value: true });
        } catch {

        }

        spoofUndo.push(() => {
          proto.send = originalSend;
        });
      } catch {

      }

      try {
        const RTC = window.RTCPeerConnection || window.webkitRTCPeerConnection;

        if (RTC && RTC.prototype && typeof RTC.prototype.getStats === 'function') {
          const originalStats = RTC.prototype.getStats;

          RTC.prototype.getStats = function riseSpoofStats(...args) {
            const result = originalStats.apply(this, args);

            if (result && typeof result.then === 'function') {
              return result.then(patchStats);
            }

            return patchStats(result);
          };

          spoofUndo.push(() => {
            RTC.prototype.getStats = originalStats;
          });
        }
      } catch {

      }
    }

    function revertSpoof() {
      if (!spoofOn) {
        return;
      }

      spoofOn = false;

      for (let index = spoofUndo.length - 1; index >= 0; index -= 1) {
        try {
          spoofUndo[index]();
        } catch {

        }
      }

      spoofUndo = [];
    }

    function xze() {
      try {
        return window.XZE || null;
      } catch {
        return null;
      }
    }

    function game() {
      try {
        return window.game || null;
      } catch {
        return null;
      }
    }

    function isAirBlock(g, x, y, z) {
      try {
        if (!g?.world || typeof g.world.getBlock !== 'function') {
          return false;
        }

        return Number(g.world.getBlock(x, y, z)) === 0;
      } catch {
        return false;
      }
    }

    function cageFor(pos, g) {
      const x = Math.floor(Number(pos?.[0]));
      const y = Math.floor(Number(pos?.[1]));
      const z = Math.floor(Number(pos?.[2]));

      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
        return [];
      }

      const blocks = [];
      const seen = new Set();

      const add = (bx, by, bz, id) => {
        const key = `${bx},${by},${bz}`;

        if (seen.has(key) || !isAirBlock(g, bx, by, bz)) {
          return;
        }

        seen.add(key);
        blocks.push([bx, by, bz, id, 0]);
      };

      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          add(x + dx, y - 1, z + dz, STONE_BRICKS);
          add(x + dx, y + 2, z + dz, STONE_BRICKS);
        }
      }

      for (let dy = 0; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          for (let dz = -1; dz <= 1; dz++) {
            if (dx === 0 && dz === 0) {
              continue;
            }

            if (Math.abs(dx) === 1 || Math.abs(dz) === 1) {
              add(x + dx, y + dy, z + dz, IRON_BARS);
            }
          }
        }
      }

      return blocks;
    }

    function applyLocal(blocks) {
      const g = game();

      if (!blocks.length) {
        return;
      }

      try {
        if (g?.world && typeof g.world.setBlock === 'function') {
          for (const [x, y, z, id, meta] of blocks) {
            g.world.setBlock(x, y, z, id, meta);
          }

          g.flushMesh?.();
        }
      } catch {

      }
    }

    function broadcast(blocks) {
      const z = xze();

      if (!blocks.length) {
        return;
      }

      if (z?.Net && typeof z.Net.send === 'function') {
        for (let index = 0; index < blocks.length; index += MAX_BLOCKS) {
          z.Net.send({
            t: 'xste',
            l: blocks.slice(index, index + MAX_BLOCKS)
          });
        }
      }
    }

    function funnyHost() {
      const R = xze()?.R;
      return Boolean(R?.st === 'play' && R.net && String(R.net.host) === String(R.net.me));
    }
    function pmState() {
      const state = window.XZ?.duel;
      return state && typeof state === 'object' ? state : null;
    }

    function pmHost() {
      const state = pmState();
      return Boolean(state && state.st === 'play' && state.host && Array.isArray(state.bots));
    }

    function funnyTick() {
      const z = xze();
      const g = game();
      const R = z?.R;
      const AI = z?.AI;

      if (
        !enabled ||
        !funnyAIEnabled ||
        !z ||
        !g?.player ||
        !R ||
        R.st !== 'play' ||
        !R.net ||
        String(R.net.host) !== String(R.net.me) ||
        !AI ||
        !Array.isArray(AI.bots)
      ) {
        return;
      }

      const t = performance.now() / 1000;
      const hx = Number(g.player.pos[0]);
      const hy = Number(g.player.pos[1]);
      const hz = Number(g.player.pos[2]);

      for (let index = 0; index < AI.bots.length; index += 1) {
        const bot = AI.bots[index];

        if (!bot || !bot.e) {
          continue;
        }

        const e = bot.e;

        if (!bot.__riseFunnyOriginal) {
          bot.__riseFunnyOriginal = {
            health: Number(e.health),
            maxHealth: Number(e.maxHealth),
            invisible: !!e.invisible,
            botDead: !!bot.dead,
            tok: bot.tok,
            next: bot.next,
            mag: bot.mag,
            relT: bot.relT,
            throwT: bot.throwT,
            nades: bot.nades ? { ...bot.nades } : null
          };
        }

        const phase = bot.__riseFunnyPhase ?? (bot.__riseFunnyPhase = Math.random() * Math.PI * 2);
        const speed = bot.__riseFunnySpeed ?? (bot.__riseFunnySpeed = 0.45 + Math.random() * 0.65);
        const radius = bot.__riseFunnyRadius ?? (bot.__riseFunnyRadius = 2.5 + Math.random() * 2.5);
        const theta = t * speed + phase;
        const elevation = Math.sin(t * 0.85 + phase * 1.7) * 0.95;
        const horizontal = Math.cos(elevation) * radius;
        const x = hx + Math.cos(theta) * horizontal;
        const y = hy + 1.15 + Math.sin(elevation) * radius;
        const zPos = hz + Math.sin(theta) * horizontal;
        const yaw = t * 2.4 + phase;
        const pitch = -1.5;

        bot.dead = false;
        bot.sentDead = false;
        bot.tok = false;
        bot.next = Infinity;
        bot.mag = 0;
        bot.relT = Infinity;
        bot.throwT = Infinity;
        bot.path = null;
        bot.lastSeen = null;
        bot.tg = null;
        bot.vis = false;

        if (bot.nades) {
          bot.nades.frag = 0;
          bot.nades.flashbang = 0;
        }

        bot.pos = [x, y, zPos];
        bot.yaw = yaw;
        bot.pitch = pitch;

        e.pos = [x, y, zPos];
        e.prev = [x, y, zPos];
        e.netPos = [x, y, zPos];
        e.vel = [0, 0, 0];
        e.lerpN = 0;
        e.dead = false;
        e.deathTime = 0;
        e.invisible = false;
        e.health = 1e9;
        e.maxHealth = 1e9;
        e.yaw = yaw;
        e.bodyYaw = yaw;
        e.prevBodyYaw = yaw;
        e.netYaw = yaw;
        e.netHead = yaw;
        e.headYaw = yaw;
        e.pitch = pitch;
        e.netPitch = pitch;
      }
    }

    function funnyTickPm() {
      if (!enabled || !funnyAIEnabled) {
        return;
      }

      const state = pmState();
      const g = game();
      const origin = g?.player?.pos;

      if (
        !state ||
        state.st !== 'play' ||
        !state.host ||
        !Array.isArray(state.bots) ||
        !Array.isArray(origin)
      ) {
        return;
      }

      const t = performance.now() / 1000;
      const hx = Number(origin[0]);
      const hy = Number(origin[1]);
      const hz = Number(origin[2]);

      for (const bot of state.bots) {
        if (!bot || bot.net || !bot.e) {
          continue;
        }

        const e = bot.e;

        if (!bot.__riseFunnyPm) {
          bot.__riseFunnyPm = {
            health: Number(e.health),
            maxHealth: Number(e.maxHealth),
            invisible: !!e.invisible,
            dead: !!e.dead,
            botDead: !!bot.dead
          };
        }

        if (typeof e.hurt === 'function' && !e.hurt.__riseFunnyPm) {
          const originalHurt = e.hurt;
          const hurt = function riseFunnyPmHurt(...args) {
            if (enabled && funnyAIEnabled && pmHost()) {
              return false;
            }

            return originalHurt.apply(this, args);
          };

          try {
            Object.defineProperty(hurt, '__riseFunnyPm', { value: true });
            e.hurt = hurt;
          } catch {

          }
        }

        const phase = bot.__riseFunnyPhase ?? (bot.__riseFunnyPhase = Math.random() * Math.PI * 2);
        const speed = bot.__riseFunnySpeed ?? (bot.__riseFunnySpeed = 0.45 + Math.random() * 0.65);
        const radius = bot.__riseFunnyRadius ?? (bot.__riseFunnyRadius = 2.5 + Math.random() * 2.5);
        const theta = t * speed + phase;
        const elevation = Math.sin(t * 0.85 + phase * 1.7) * 0.95;
        const horizontal = Math.cos(elevation) * radius;
        const x = hx + Math.cos(theta) * horizontal;
        const y = hy + 1.15 + Math.sin(elevation) * radius;
        const zPos = hz + Math.sin(theta) * horizontal;
        const yaw = t * 2.4 + phase;
        const pitch = -1.5;

        bot.dead = false;
        bot.respawnAt = 0;
        bot.vx = 0;
        bot.vz = 0;
        bot.way = null;
        bot.mode = 'hunt';
        bot.lastSeen = null;
        bot.guess = null;
        bot.seen = 0;
        bot.next = Infinity;
        bot.relT = Infinity;
        bot.mag = 0;
        bot.burst = 0;
        bot.pos = [x, y, zPos];
        bot.yaw = yaw;
        bot.ty = y;

        e.pos = [x, y, zPos];
        e.prev = [x, y, zPos];
        e.netPos = [x, y, zPos];
        e.vel = [0, 0, 0];
        e.lerpN = 0;
        e.dead = false;
        e.deathTime = 0;
        e.invisible = false;
        e.health = 1e9;
        e.maxHealth = 1e9;
        e.yaw = yaw;
        e.netYaw = yaw;
        e.netHead = yaw;
        e.pitch = pitch;
        e.netPitch = pitch;
      }
    }

    function restoreFunnyPm() {
      const state = pmState();

      if (!state || !Array.isArray(state.bots)) {
        return;
      }

      for (const bot of state.bots) {
        const original = bot?.__riseFunnyPm;
        const e = bot?.e;

        if (!original) {
          continue;
        }

        if (e) {
          e.maxHealth = original.maxHealth;
          e.health = original.health;
          e.dead = original.dead;
          e.deathTime = 0;
          e.invisible = original.invisible;
        }

        bot.dead = original.botDead;
        bot.respawnAt = 0;

        delete bot.__riseFunnyPm;
        delete bot.__riseFunnyPhase;
        delete bot.__riseFunnySpeed;
        delete bot.__riseFunnyRadius;
      }
    }

    function restoreFunnyAI() {
      restoreFunnyPm();

      const AI = xze()?.AI;

      if (!AI || !Array.isArray(AI.bots)) {
        return;
      }

      for (const bot of AI.bots) {
        const original = bot?.__riseFunnyOriginal;
        const e = bot?.e;

        if (!original || !e) {
          continue;
        }

        const maxHealth = Number.isFinite(original.maxHealth) && original.maxHealth > 0
          ? original.maxHealth
          : 100;
        const health = Number.isFinite(original.health) && original.health > 0
          ? Math.min(original.health, maxHealth)
          : maxHealth;

        e.maxHealth = maxHealth;
        e.health = Math.max(1, health);
        e.dead = false;
        e.deathTime = 0;
        e.invisible = original.invisible;
        bot.dead = false;
        bot.sentDead = false;
        bot.tok = original.tok;
        bot.next = Number.isFinite(original.next) ? original.next : 0;
        bot.mag = original.mag;
        bot.relT = Number.isFinite(original.relT) ? original.relT : 0;
        bot.throwT = Number.isFinite(original.throwT) ? original.throwT : 0;

        if (bot.nades && original.nades) {
          Object.assign(bot.nades, original.nades);
        }

        delete bot.__riseFunnyOriginal;
        delete bot.__riseFunnyPhase;
        delete bot.__riseFunnySpeed;
        delete bot.__riseFunnyRadius;
      }
    }

    function installFunnyAIHooks() {
      const AI = xze()?.AI;

      if (!AI || AI.__riseFunnyAI) {
        return;
      }

      const originalTick = AI.tick;
      const originalHurt = AI.hurtBot;

      const tick = function funnyAITick(...args) {
        if (enabled && funnyAIEnabled && funnyHost()) {
          funnyTick();
          return;
        }

        return originalTick.apply(this, args);
      };

      const hurt = function funnyAIHurt(...args) {
        if (enabled && funnyAIEnabled && funnyHost()) {
          return false;
        }

        return originalHurt.apply(this, args);
      };

      try {
        Object.defineProperty(tick, '__riseFunnyAI', { value: true });
        Object.defineProperty(hurt, '__riseFunnyAI', { value: true });
      } catch {

      }

      AI.tick = tick;
      AI.hurtBot = hurt;
      AI.__riseFunnyAI = true;
    }

    function killAllAI() {
      const z = xze();
      const g = game();
      const R = z?.R;
      const AI = z?.AI;

      if (
        !z ||
        !g ||
        !R ||
        R.st !== 'play' ||
        !R.net ||
        String(R.net.host) !== String(R.net.me) ||
        !AI ||
        !Array.isArray(AI.bots)
      ) {
        return;
      }

      const bots = [...AI.bots];

      if (!bots.length) {
        return;
      }

      for (const bot of bots) {
        if (!bot || bot.dead) {
          continue;
        }

        try {
          z.Net?.botDown?.(bot, 0, false);
        } catch {

        }
      }

      try {
        AI.clear?.(g, R);
      } catch {
        for (const bot of bots) {
          bot.dead = true;

          if (bot.e) {
            bot.e.dead = true;
            bot.e.health = 0;
            bot.e.invisible = true;
          }
        }
      }
    }

    function killAllAIPm() {
      const state = pmState();

      if (!state || state.st !== 'play' || !state.host || !Array.isArray(state.bots)) {
        return;
      }

      for (const bot of state.bots) {
        if (!bot || bot.net || bot.dead) {
          continue;
        }

        bot.dead = true;
        bot.respawnAt = 0;

        if (bot.e) {
          bot.e.dead = true;
          bot.e.health = 0;
          bot.e.invisible = true;
        }
      }
    }

    const SUMMON_COUNT = 10;
    const suppressedEnemies = [];

    function removeSummoned() {
      const state = pmState();
      const g = game();

      if (!state || !Array.isArray(state.bots)) {
        return;
      }

      for (let index = state.bots.length - 1; index >= 0; index -= 1) {
        const bot = state.bots[index];

        if (!bot || !bot.__riseSummoned) {
          continue;
        }

        state.bots.splice(index, 1);

        const e = bot.e;

        if (e) {
          try {
            e.dead = true;
            e.health = 0;
            e.invisible = true;
          } catch {

          }

          const entityIndex = Array.isArray(g?.entities) ? g.entities.indexOf(e) : -1;

          if (entityIndex !== -1) {
            g.entities.splice(entityIndex, 1);
          }
        }
      }

      while (suppressedEnemies.length) {
        const entry = suppressedEnemies.pop();
        const bot = entry && entry.bot;
        const e = bot && bot.e;

        if (!bot) {
          continue;
        }

        bot.dead = false;

        if (e) {
          try {
            e.dead = false;
            e.health = 20;
            e.invisible = false;
          } catch {

          }

          if (Array.isArray(g?.entities) && g.entities.indexOf(e) === -1) {
            g.entities.push(e);
          }
        }

        if (state.bots.indexOf(bot) === -1) {
          state.bots.push(bot);
        }
      }
    }

    const SUMMON_POOL = ['企鹅小队长', '土豆泥', '薯条侠', '烤土豆', '马铃薯', '土豆丝', '小薯饼', '大胃企鹅', '炸薯球', '芝士焗薯'];

    function summonNames(taken, count) {
      const pool = SUMMON_POOL.slice();

      for (let index = pool.length - 1; index > 0; index -= 1) {
        const pick = Math.floor(Math.random() * (index + 1));
        const swap = pool[index];
        pool[index] = pool[pick];
        pool[pick] = swap;
      }

      const names = [];

      for (const base of pool) {
        if (names.length >= count) {
          break;
        }

        const name = 'AI · ' + base;

        if (taken.has(name)) {
          continue;
        }

        taken.add(name);
        names.push(name);
      }

      return names;
    }
    function summonPos(g, base, index) {
      const column = index % 5;
      const row = Math.floor(index / 5);
      const x = Number(base[0]) + (column - 2) * 1.4;
      const z = Number(base[2]) + (row - 1) * 1.4;
      const floorY = Math.floor(Number(base[1]));
      let y = Number(base[1]);

      for (let step = 0; step < 10; step += 1) {
        const candidate = floorY + step;

        if (isAirBlock(g, Math.floor(x), candidate, Math.floor(z)) && isAirBlock(g, Math.floor(x), candidate + 1, Math.floor(z))) {
          y = candidate;
          break;
        }
      }

      return [x, y, z, 0];
    }

    function summonedHurt(record, amount, opts) {
      const state = pmState();
      const g = game();
      const e = record && record.e;

      if (!state || !e || record.dead || !opts || !opts.bullet) {
        return false;
      }

      const round = state.m;

      if (!round || round.ph !== 'fight') {
        return false;
      }

      if (record.team === 'h') {
        return false;
      }

      let dmg = Number(amount) || 0;

      if (!dmg) {
        return false;
      }

      const bomb = window.XZ && window.XZ.bomb && window.XZ.bomb.H ? window.XZ.bomb.H : null;

      try {
        if (bomb && typeof bomb.on === 'function' && bomb.on() && typeof bomb.armor === 'function') {
          dmg = bomb.armor(record.name, dmg, !(!opts.hit || opts.hit.part !== 'h'));
        }
      } catch {

      }

      try {
        if (bomb && typeof bomb.dealt === 'function') {
          const key = typeof bomb.meKey === 'function' ? bomb.meKey() : null;

          if (key) {
            bomb.dealt(key, record.name, Math.min(dmg, e.health));
          }
        }
      } catch {

      }

      e.health = Math.max(0, e.health - dmg);
      e.hurtTime = 10;
      record.hitByMe = true;

      if (g?.player && Array.isArray(g.player.pos)) {
        const now = performance.now();
        record.lastSeen = { pos: g.player.pos.slice(), t: now };
        record.guess = g.player.pos.slice();
        record.guessT = now + 1500;
        record.seen = Math.max(record.seen || 0, 0.6 * (record.react || 400));
      }

      if (e.health <= 0) {
        record.dead = true;
        record.respawnAt = 0;
        e.health = 0;
        e.invisible = true;
        e.dead = true;

        try {
          if (bomb && typeof bomb.feed === 'function') {
            const me = (state.meInfo && state.meInfo.name) || (typeof window.XZ.acctName === 'function' ? window.XZ.acctName() : '') || '你';
            bomb.feed({ kn: me, vn: record.name, k: 'ar', hs: false });
          }
        } catch {

        }
      }

      return true;
    }

    function createSummoned(state, g, name, team, pos) {
      const Ctor = typeof NetPlayer === 'function' ? NetPlayer : null;

      if (!Ctor || !g || !Array.isArray(g.entities)) {
        return null;
      }

      let e = null;

      try {
        e = new Ctor(g, pos[0], pos[1], pos[2], name);
      } catch {
        return null;
      }

      e.remote = true;
      e.alwaysTick = true;
      e.persistent = false;
      e.netPos = pos.slice(0, 3);
      e.lerpN = 0;

      if (typeof netEntityTick === 'function') {
        e.tick = netEntityTick;
      }

      e.netYaw = e.netHead = e.yaw = Number(pos[3]) || 0;
      e.look = null;
      e.maxHealth = 20;
      e.health = 20;
      e.xzDuel = true;
      e.isSavedEntity = () => false;

      if (team === 'h') {
        e.xzMate = true;
      }

      const record = {
        e,
        name,
        team,
        at: pos.slice(0, 4),
        pos: pos.slice(0, 3),
        yaw: Number(pos[3]) || 0,
        dead: false,
        wp: null,
        wpT: 0,
        seen: 0,
        next: 0,
        react: 500,
        strafe: 1,
        __riseSummoned: true
      };

      e.hurt = function riseSummonedHurt(amount, opts) {
        return summonedHurt(record, amount, opts);
      };

      g.entities.push(e);

      return record;
    }

    function summonTick() {
      const state = pmState();
      const g = game();

      if (!state || state.st !== 'play' || !state.host || !Array.isArray(state.bots) || !g?.player) {
        return;
      }

      if (state.bots.some((bot) => bot && bot.__riseSummoned)) {
        return;
      }

      const playerPos = g.player.pos;

      if (!Array.isArray(playerPos)) {
        return;
      }

      const myTeam = state.myTeam || (state.host ? 'h' : 'g');

      for (let index = state.bots.length - 1; index >= 0; index -= 1) {
        const bot = state.bots[index];

        if (!bot || bot.net || bot.__riseSummoned || bot.team === myTeam) {
          continue;
        }

        suppressedEnemies.push({ bot });
        state.bots.splice(index, 1);
        bot.dead = true;

        if (bot.e) {
          try {
            bot.e.dead = true;
            bot.e.health = 0;
            bot.e.invisible = true;
          } catch {

          }

          const entityIndex = Array.isArray(g.entities) ? g.entities.indexOf(bot.e) : -1;

          if (entityIndex !== -1) {
            g.entities.splice(entityIndex, 1);
          }
        }
      }

      const allies = state.bots.filter((bot) => bot && !bot.net && bot.team === myTeam).length;
      const need = Math.max(0, SUMMON_COUNT - allies);

      if (!need) {
        return;
      }

      const taken = new Set(state.bots.filter((bot) => bot && bot.name).map((bot) => bot.name));
      const names = summonNames(taken, need);

      for (let index = 0; index < names.length; index += 1) {
        const pos = summonPos(g, playerPos, index);
        const record = createSummoned(state, g, names[index], myTeam, pos);

        if (record) {
          state.bots.push(record);
        }
      }
    }
    function godModeAI() {
      const state = pmState();

      if (!state || state.st !== 'play' || !Array.isArray(state.bots)) {
        return;
      }

      const myTeam = state.myTeam || (state.host ? 'h' : 'g');

      for (const bot of state.bots) {
        if (!bot || bot.net || bot.team !== myTeam || !bot.e) {
          continue;
        }

        const e = bot.e;
        const max = Number.isFinite(e.maxHealth) && e.maxHealth > 0 ? e.maxHealth : 20;

        if (e.health !== max) {
          e.health = max;
        }

        if (bot.dead) {
          bot.dead = false;
          bot.respawnAt = 0;
        }

        if (e.dead) {
          e.dead = false;
          e.deathTime = 0;
        }

        if (e.invisible) {
          e.invisible = false;
        }
      }
    }

    function publishTestState() {
      const z = xze();
      const R = z?.R;
      const net = R?.net;
      let active = false;
      let isHost = false;
      let hostPid = null;
      let hostEntity = null;

      if (enabled && z && R?.st === 'play' && net) {
        active = true;
        hostPid = net.host;
        isHost = net.me != null && String(hostPid) === String(net.me);

        if (!isHost && net.remotes && typeof net.remotes.get === 'function') {
          const remote = net.remotes.get(hostPid) || net.remotes.get(Number(hostPid));
          hostEntity = remote?.e || null;
        }
      }

      window.RiseTestState = {
        enabled,
        active,
        isHost,
        hostPid,
        hostEntity
      };
    }

    function tick() {
      publishTestState();

      if (!enabled) {
        removeSummoned();
        lastCage.clear();
        return;
      }

      if (!summonAIEnabled) {
        removeSummoned();
      } else {
        try {
          summonTick();
        } catch {

        }
      }

      if (godAIEnabled) {
        try {
          godModeAI();
        } catch {

        }
      }

      if (funnyAIEnabled) {
        funnyTickPm();
      }

      if (killAIEnabled) {
        try {
          killAllAIPm();
        } catch {

        }
      }

      const z = xze();
      const g = game();
      const R = z?.R;
      const net = R?.net;

      if (
        !z ||
        !g?.player ||
        !R ||
        R.st !== 'play' ||
        !net ||
        net.me == null ||
        String(net.host) !== String(net.me) ||
        !(net.remotes instanceof Map)
      ) {
        return;
      }

      const origin = g.player.pos;

      if (!Array.isArray(origin)) {
        return;
      }

      const now = performance.now();

      if (funnyAIEnabled) {
        funnyTick();
      }

      if (!jailCellEnabled) {
        lastCage.clear();
      } else {
        const allBlocks = [];

      for (const remote of net.remotes.values()) {
        if (!remote || remote.left || remote.dead || remote.out) {
          continue;
        }

        const pos = remote.pos;

        if (!Array.isArray(pos) || pos[1] <= -50) {
          continue;
        }

        const distance = Math.hypot(
          Number(pos[0]) - Number(origin[0]),
          Number(pos[1]) - Number(origin[1]),
          Number(pos[2]) - Number(origin[2])
        );

        if (!Number.isFinite(distance) || distance > range) {
          continue;
        }

        const previous = lastCage.get(remote.pid);

        if (previous) {
          const dx = Number(pos[0]) - (previous.x + 0.5);
          const dy = Number(pos[1]) - (previous.y + 0.5);
          const dz = Number(pos[2]) - (previous.z + 0.5);

          if (Math.abs(dx) <= 1.25 && Math.abs(dy) <= 1.25 && Math.abs(dz) <= 1.25) {
            continue;
          }
        }

        const blocks = cageFor(pos, g);

        if (!blocks.length) {
          continue;
        }

        lastCage.set(remote.pid, {
          x: Math.floor(Number(pos[0])),
          y: Math.floor(Number(pos[1])),
          z: Math.floor(Number(pos[2])),
          at: now
        });
        allBlocks.push(...blocks);
      }

        if (allBlocks.length) {
          applyLocal(allBlocks);
          broadcast(allBlocks);
        }
      }

      if (killAIEnabled) {
        try {
          killAllAI();
        } catch {

        }
      }
    }

    installFunnyAIHooks();
    setInterval(installFunnyAIHooks, 500);
    setInterval(tick, LOOP_MS);
    bridge.onBeforePlayerUpdate(() => {
      if (enabled && funnyAIEnabled) {
        funnyTickPm();
      }

      if (enabled && godAIEnabled) {
        try {
          godModeAI();
        } catch {

        }
      }
    });

    bridge.onConfig(CHANNEL, (data) => {
      if (data.type !== 'config' || data.module !== 'test') {
        return;
      }

      enabled = Boolean(data.enabled);
      range = Math.max(1, Math.min(1000, Math.round(Number(data.range) || DEFAULT_RANGE)));
      const wasFunny = funnyAIEnabled;
      const wasSummon = summonAIEnabled;
      killAIEnabled = data.killAI !== false;
      jailCellEnabled = data.jailCell !== false;
      funnyAIEnabled = data.funnyAI === true;
      summonAIEnabled = data.summonAI === true;
      godAIEnabled = data.godAI === true;

      if (wasSummon && !summonAIEnabled) {
        removeSummoned();
      }

      if (wasFunny && !funnyAIEnabled) {
        restoreFunnyAI();
      }

      if (enabled) {
        applySpoof();
      } else {
        revertSpoof();
        restoreFunnyAI();
        lastCage.clear();
        publishTestState();
      }

      if (enabled && !jailCellEnabled) {
        lastCage.clear();
      }

    });
  }
})();
