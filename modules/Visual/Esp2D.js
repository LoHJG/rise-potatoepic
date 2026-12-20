
(() => {
  'use strict';

  const GAME_PREFIX = '/toy/potatoepic/';
  const GAME_ORIGIN = 'https://www.bilibilitoy.com';
  const ANIMALS = /^(pig|cow|sheep|chicken|rabbit|horse|donkey|mule|llama|cat|ocelot|wolf|fox|bee|turtle|frog|tadpole|axolotl|panda|polar_bear|mooshroom|parrot|bat|squid|glow_squid|dolphin|cod|salmon|pufferfish|tropical_fish|goat|camel|sniffer|allay)$/;

  if (location.hostname === 'www.bilibilitoy.com' && location.pathname.startsWith(GAME_PREFIX)) {
    bootGame();

    return;
  }

  const SEND_INTERVAL_MS = 100;
  const HEARTBEAT_MS = 500;

  let lastSentKey = '';
  let lastSentAt = 0;
  let cachedFrame = null;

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

  function setting(module, name, fallback) {
    const entry = module.settings.find((value) => value.n === name);

    return entry ? entry.v : fallback;
  }

  function themeColor(index, fallback) {
    try {
      const color = typeof themed === 'function' ? themed(index) : null;

      if (Array.isArray(color) && color.length >= 3) {
        return color.slice(0, 3).map((value) => {
          const number = Number(value);

          return Number.isFinite(number) ? Math.max(0, Math.min(255, Math.round(number))) : 0;
        });
      }
    } catch {

    }

    return fallback.slice();
  }

  const SETTINGS_VERSION = 'rise.esp2d.version';
  const SETTINGS_TARGET = '5';
  const DEFAULTS = { Box: 0, 'Health Bar Mode': 0, 'Armor Bar': 0, Targets: 0, Player: 1, Invisibles: 0, Animals: 0, Mobs: 0, 'Player Teammates': 1, Glow: 0 };

  function migrateSettings(module) {
    if (localStorage.getItem(SETTINGS_VERSION) === SETTINGS_TARGET) {
      return;
    }

    for (const entry of module.settings) {
      if (!Object.prototype.hasOwnProperty.call(DEFAULTS, entry.n)) {
        continue;
      }

      entry.v = DEFAULTS[entry.n];
    }

    localStorage.setItem(SETTINGS_VERSION, SETTINGS_TARGET);
  }


  function syncConfig() {
    const module = getMod('2D ESP');

    if (!module) {
      return;
    }

    migrateSettings(module);

    const now = performance.now();

    if (now - lastSentAt < SEND_INTERVAL_MS) {
      return;
    }

    const config = {
      channel: 'rise-esp2d',
      type: 'config',
      enabled: Boolean(module.on),
      box: Number(setting(module, 'Box', 0)) || 0,
      health: Number(setting(module, 'Health Bar Mode', 0)) || 0,
      armor: Boolean(setting(module, 'Armor Bar', 0)),
      player: Boolean(setting(module, 'Player', 1)),
      invisibles: Boolean(setting(module, 'Invisibles', 0)),
      animals: Boolean(setting(module, 'Animals', 0)),
      mobs: Boolean(setting(module, 'Mobs', 0)),
      teammates: Boolean(setting(module, 'Player Teammates', 1)),
      glow: Boolean(setting(module, 'Glow', 0)),
      color: themeColor(0, [255, 80, 160]),
      color2: themeColor(1, themeColor(0, [120, 60, 220]))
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
    name: '2D ESP',
    desc: 'Displays a 2D box with health and armor around players',
    cat: 'Visual',
    nm: { l: 'esp2d', ls: 'esp2d', n: '2D ESP', ns: '2D ESP' },
    disp: '',
    settings: [
      { t: 'e', n: 'Box', d: 'The style of the box.', v: 0, vals: ['Normal', 'CS', 'None'] },
      { t: 'e', n: 'Health Bar Mode', d: 'The style of the health bar.', v: 0, vals: ['Health', 'Standard', 'Gradient', 'None'] },
      { t: 'b', n: 'Armor Bar', d: 'Whether or not to render the armor bar.', v: 0 },
      { t: 'b', n: 'Targets', d: 'Toggles the target filter switches.', v: 0 },
      { t: 'b', n: 'Player', d: 'Whether or not to render players.', v: 1, e: '!V(\"Targets\")' },
      { t: 'b', n: 'Invisibles', d: 'Whether or not to render invisible entities.', v: 0, e: '!V(\"Targets\")' },
      { t: 'b', n: 'Animals', d: 'Whether or not to render animals.', v: 0, e: '!V(\"Targets\")' },
      { t: 'b', n: 'Mobs', d: 'Whether or not to render mobs.', v: 0, e: '!V(\"Targets\")' },
      { t: 'b', n: 'Player Teammates', d: 'Whether or not to render teammates.', v: 1, e: '!V(\"Targets\")' },
      { t: 'b', n: 'Glow', d: 'Whether or not to glow the box.', v: 0 }
    ],
    onRender: syncConfig,
    onEnable() {}
  });

  function bootGame() {
    let tries = 0;

    function start() {
      const bridge = window.RiseGame;

      if (!bridge) {
        if (tries++ < 400) {
          setTimeout(start, 25);
        }

        return;
      }

      try {
        installGame(bridge);
      } catch (error) {
        if (tries++ < 400) {
          setTimeout(start, 250);
        }
      }
    }

    start();
  }

  function installGame(bridge) {
    const HALF_WIDTH = 0.35;
    const BLACK = [0, 0, 0];
    const BACKING_ALPHA = 180 / 255;
    const corners = Array.from({ length: 8 }, () => [0, 0, 0]);

    let config = {
      enabled: false,
      box: 0,
      health: 0,
      armor: false,
      player: true,
      invisibles: false,
      animals: false,
      mobs: false,
      teammates: true,
      glow: false,
      color: [255, 80, 160],
      color2: [120, 60, 220]
    };
    let g = null;
    let width = 0;
    let height = 0;

    function allFinite() {
      for (let index = 0; index < arguments.length; index += 1) {
        if (!Number.isFinite(arguments[index])) {
          return false;
        }
      }

      return true;
    }

    function fill(x, y, w, h, color, alpha) {
      if (!g || !allFinite(x, y, w, h) || w <= 0 || h <= 0) {
        return;
      }

      g.fill(x, y, w, h, color, alpha === undefined ? 1 : alpha);
    }

    function gradient(x, y, w, h, from, to) {
      if (!g || !allFinite(x, y, w, h) || w <= 0 || h <= 0) {
        return;
      }

      g.gradient(x, y, w, h, from, to);
    }

    function bloom(layer, color) {
      if (g && typeof g.bloom === 'function') {
        g.bloom(layer, color);
        return;
      }

      layer();
    }

    function healthColor(ratio) {
      const k = Math.max(0, Math.min(1, ratio)) / 3;
      const index = Math.floor(k * 6);
      const f = k * 6 - index;
      const q = 1 - f;

      switch (index % 6) {
        case 0: return [255, Math.round(f * 255), 0];
        case 1: return [Math.round(q * 255), 255, 0];
        case 2: return [0, 255, Math.round(f * 255)];
        case 3: return [0, Math.round(q * 255), 255];
        case 4: return [Math.round(f * 255), 0, 255];
        default: return [255, 0, Math.round(q * 255)];
      }
    }

    function mix(a, b, t) {
      const k = Math.max(0, Math.min(1, t));

      return [
        Math.round(a[0] + (b[0] - a[0]) * k),
        Math.round(a[1] + (b[1] - a[1]) * k),
        Math.round(a[2] + (b[2] - a[2]) * k)
      ];
    }

    function screenBox(actor, camera) {
      const raw = actor._entity;
      const position = actor.pos;
      const x = Number(position.x) || 0;
      const y = Number(position.y) || 0;
      const z = Number(position.z) || 0;
      const widthValue = Number(raw?.w ?? raw?.width);
      const heightValue = Number(raw?.h);
      const entityWidth = widthValue > 0.05 ? widthValue : 0.6;
      const entityHeight = heightValue > 0.2 ? heightValue : (Number(actor.e?.h) > 0.2 ? Number(actor.e.h) : 1.8);
      const half = (entityWidth + 0.14) / 2;
      const tall = entityHeight;
      const minX = x - half;
      const minY = y;
      const minZ = z - half;
      const maxX = x + half;
      const maxY = y + tall;
      const maxZ = z + half;
      const point = actor.pos.clone();

      corners[0][0] = minX; corners[0][1] = minY; corners[0][2] = minZ;
      corners[1][0] = minX; corners[1][1] = minY; corners[1][2] = maxZ;
      corners[2][0] = minX; corners[2][1] = maxY; corners[2][2] = minZ;
      corners[3][0] = minX; corners[3][1] = maxY; corners[3][2] = maxZ;
      corners[4][0] = maxX; corners[4][1] = minY; corners[4][2] = minZ;
      corners[5][0] = maxX; corners[5][1] = minY; corners[5][2] = maxZ;
      corners[6][0] = maxX; corners[6][1] = maxY; corners[6][2] = minZ;
      corners[7][0] = maxX; corners[7][1] = maxY; corners[7][2] = maxZ;

      let left = Infinity;
      let top = Infinity;
      let right = -Infinity;
      let bottom = -Infinity;
      let found = false;

      for (let index = 0; index < 8; index += 1) {
        const corner = corners[index];

        point.set(corner[0], corner[1], corner[2]);
        camera.project(point);

        if (!(point.w > 0) || !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
          continue;
        }

        if (!(point.z >= -1) || !(point.z < 1)) {
          continue;
        }

        const screenX = (point.x * 0.5 + 0.5) * width;
        const screenY = (-point.y * 0.5 + 0.5) * height;

        found = true;

        if (screenX < left) left = screenX;
        if (screenX > right) right = screenX;
        if (screenY < top) top = screenY;
        if (screenY > bottom) bottom = screenY;
      }

      if (!found || !allFinite(left, top, right, bottom) || right - left < 1 || bottom - top < 2) {
        return null;
      }

      return { x1: left, y1: top, x2: right, y2: bottom };
    }

    function drawBox(box, accent, accent2) {
      const x1 = box.x1;
      const y1 = box.y1;
      const x2 = box.x2;
      const y2 = box.y2;
      const boxW = x2 - x1;
      const boxH = y2 - y1;

      if (config.box === 0) {
        const layer = () => {
          gradient(x1, y1 + 0.5, 0.5, boxH - 0.5, accent, accent2);
          gradient(x1, y1, boxW, 0.5, accent, accent2);
          gradient(x2, y1, 0.5, boxH, accent, accent2);
          gradient(x1, y2, boxW + 0.5, 0.5, accent, accent2);
        };

        fill(x1 - 0.5, y1 + 1, 1.5, boxH - 1.5, BLACK, 1);
        fill(x1 - 0.5, y1 - 0.5, boxW + 1.5, 1.5, BLACK, 1);
        fill(x2 - 0.5, y1 + 1, 1.5, boxH, BLACK, 1);
        fill(x1 - 0.5, y2 - 0.5, boxW, 1.5, BLACK, 1);

        if (config.glow) {
          bloom(layer, accent);
        }

        layer();

        return;
      }

      if (config.box === 1) {
        const armX = boxW / 4;
        const armY = boxH / 4;
        const layer = () => {
          fill(x1, y1 + 0.5, 0.5, armY, accent2, 1);
          fill(x1, y2 - armY, 0.5, armY, accent2, 1);
          fill(x1, y1, armX, 0.5, accent2, 1);
          fill(x2 - armX, y1, armX, 0.5, accent2, 1);
          fill(x2, y1, 0.5, armY + 0.5, accent2, 1);
          fill(x2, y2 - armY, 0.5, armY + 0.5, accent2, 1);
          fill(x1, y2, armX, 0.5, accent2, 1);
          fill(x2 - armX, y2, armX, 0.5, accent2, 1);
        };

        fill(x1 - 0.5, y1 + 1, 1.5, armY, BLACK, 1);
        fill(x1 - 0.5, y2 - armY - 0.5, 1.5, armY, BLACK, 1);
        fill(x1 - 0.5, y1 - 0.5, armX + 1, 1.5, BLACK, 1);
        fill(x2 - armX - 0.5, y1 - 0.5, armX + 1.5, 1.5, BLACK, 1);
        fill(x2 - 0.5, y1 + 1, 1.5, armY, BLACK, 1);
        fill(x2 - 0.5, y2 - armY - 0.5, 1.5, armY, BLACK, 1);
        fill(x1 - 0.5, y2 - 0.5, armX + 1, 1.5, BLACK, 1);
        fill(x2 - armX - 0.5, y2 - 0.5, armX + 1.5, 1.5, BLACK, 1);

        if (config.glow) {
          bloom(layer, accent);
        }

        layer();
      }
    }

    function drawHealth(actor, box, accent, accent2) {
      if (config.health === 3) {
        return;
      }

      const x1 = box.x1;
      const y1 = box.y1;
      const boxH = box.y2 - box.y1;
      const maxHealth = Math.max(1, Number(actor.maxHealth) || 20);
      const ratio = Math.max(0, Math.min(1, (Number(actor.health) || 0) / maxHealth));
      const offset = (boxH - 2) * (1 - ratio);
      const barHeight = boxH - offset + 0.5;

      fill(x1 - 2.5, y1 - 0.5, 1.5, boxH + 1.5, BLACK, BACKING_ALPHA);

      if (config.health === 0) {
        const color = healthColor(ratio);

        if (config.glow) {
          bloom(() => fill(x1 - 2, y1 + offset, 2, barHeight, color, 1), color);
        }

        fill(x1 - 2, y1 + offset, 0.5, barHeight, color, 1);

        return;
      }

      if (config.health === 1) {
        if (config.glow) {
          bloom(() => fill(x1 - 2, y1 + offset, 2, barHeight, accent, 1), accent);
        }

        fill(x1 - 2, y1 + offset, 0.5, barHeight, accent, 1);

        return;
      }

      const color = mix(accent, accent2, ratio);

      if (config.glow) {
        bloom(() => gradient(x1 - 2, y1 + offset, 2, barHeight, color, accent2), color);
      }

      gradient(x1 - 2, y1 + offset, 0.5, barHeight, color, accent2);
    }

    function drawArmor(actor, box, accent, accent2) {
      if (!config.armor) {
        return;
      }

      const armor = Math.max(0, Math.min(20, Number(actor._entity?.armor) || 0)) / 20;

      if (armor <= 0) {
        return;
      }

      const x1 = box.x1;
      const y2 = box.y2;
      const boxW = box.x2 - box.x1;

      fill(x1 - 0.5, y2 + 1.5, boxW + 1.5, 1.5, BLACK, BACKING_ALPHA);

      if (config.glow) {
        bloom(() => {
          fill(x1 - 0.5, y2 + 1.5, boxW + 1.5, 1.5, BLACK, BACKING_ALPHA);
          gradient(x1, y2 + 2, (boxW + 2) * armor, 0.5, accent, mix(accent, accent2, armor));
        }, accent);
      }

      gradient(x1, y2 + 2, (boxW + 0.5) * armor, 0.5, accent, mix(accent, accent2, armor));
    }

    function draw(api) {
      if (!api || typeof api.fill !== 'function' || typeof api.gradient !== 'function') {
        return;
      }

      g = api;
      width = Math.max(1, Math.round(Number(api.width) || window.innerWidth || 1));
      height = Math.max(1, Math.round(Number(api.height) || window.innerHeight || 1));

      try {
        if (!bridge.active || !config.enabled) {
          return;
        }

        const gh = bridge.getGH();

        if (!gh?.ready || gh.G.state !== 'playing') {
          return;
        }

        const camera = gh.debug?.gfx?.camera;
        const player = gh.debug?.player;
        const actors = gh.debug?.match?.actors;

        if (!camera || !player?.pos || !Array.isArray(actors)) {
          return;
        }

        const accent = config.color;
        const accent2 = config.color2;

        for (const actor of actors) {
          if (!actor?.pos || actor === player) {
            continue;
          }

          const raw = actor._entity;

          if (raw) {
            if (raw.dead || Number(raw.deathTime) > 0) {
              continue;
            }

            const invisible = raw.invisible === true || (typeof raw.hasEffect === 'function' && raw.hasEffect('invisibility'));

            if (invisible && !config.invisibles) {
              continue;
            }
          } else if (actor.alive === false) {
            continue;
          }

          const type = String(actor.type || 'player');
          const isPlayer = type === 'player' || actor._entity?.xzDummy === true;
          const isAnimal = !isPlayer && ANIMALS.test(type);

          if (isPlayer && !config.player) {
            continue;
          }

          if (isAnimal && !config.animals) {
            continue;
          }

          if (!isPlayer && !isAnimal && !config.mobs) {
            continue;
          }

          if (Number(actor.team) === Number(player.team) && !config.teammates) {
            continue;
          }

          const box = screenBox(actor, camera);

          if (!box) {
            continue;
          }

          drawBox(box, accent, accent2);
          drawHealth(actor, box, accent, accent2);
          drawArmor(actor, box, accent, accent2);
        }
      } finally {
        g = null;
      }
    }

    bridge.onConfig('rise-esp2d', (data) => {
      if (data.type !== 'config') {
        return;
      }

      const pick = (value, fallback) => (Array.isArray(value) && value.length >= 3
        ? value.slice(0, 3).map((entry) => {
          const number = Number(entry);

          return Number.isFinite(number) ? Math.max(0, Math.min(255, Math.round(number))) : 0;
        })
        : fallback);

      config = {
        enabled: Boolean(data.enabled),
        box: Number(data.box) || 0,
        health: Number(data.health) || 0,
        armor: Boolean(data.armor),
        player: data.player !== false,
        invisibles: Boolean(data.invisibles),
        animals: Boolean(data.animals),
        mobs: Boolean(data.mobs),
        teammates: data.teammates !== false,
        glow: Boolean(data.glow),
        color: pick(data.color, config.color),
        color2: pick(data.color2, config.color2)
      };
    });

    window.__riseEsp2D = { draw };
  }
})();
