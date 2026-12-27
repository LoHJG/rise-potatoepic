(() => {
  'use strict';

  const CHANNEL = 'rise-combat';

  if (location.hostname === 'www.bilibilitoy.com' && location.pathname.startsWith('/toy/potatoepic/')) {
    bootGame();
    return;
  }

  const GAME_ORIGIN = 'https://www.bilibilitoy.com';
  const GAME_PATH = '/toy/potatoepic/';
  const MIN_SEND_INTERVAL_MS = 100;
  const HEARTBEAT_MS = 500;

  let lastSentKey = '';
  let lastSentAt = 0;
  let cachedFrame = null;

  function findGameFrame() {
    if (cachedFrame?.isConnected &&
        cachedFrame.src.startsWith(`${GAME_ORIGIN}${GAME_PATH}`)) {
      return cachedFrame;
    }

    cachedFrame = null;

    for (const frame of document.querySelectorAll('iframe')) {
      if (frame.src.startsWith(`${GAME_ORIGIN}${GAME_PATH}`)) {
        cachedFrame = frame;
        return frame;
      }
    }

    return null;
  }

  function setting(module, name, fallback) {
    const value = module.settings.find((entry) => entry.n === name);
    return value ? value.v : fallback;
  }

  function syncConfig() {
    const module = getMod('Kill Aura');

    if (!module) {
      return;
    }

    const now = performance.now();

    if (now - lastSentAt < MIN_SEND_INTERVAL_MS) {
      return;
    }

    const modeSetting = module.settings.find((entry) => entry.n === 'Attack Mode');
    const modeValue = modeSetting?.vals?.[modeSetting.v];
    const attackModeSetting = module.settings.find((entry) => entry.n === 'Mode');
    const attackModeValue = attackModeSetting?.vals?.[attackModeSetting.v];
    const espSetting = module.settings.find((entry) => entry.n === 'Target ESP Mode');
    const espValue = espSetting?.vals?.[espSetting.v];
    const boxSetting = module.settings.find((entry) => entry.n === 'Box Mode');
    const boxValue = boxSetting?.vals?.[boxSetting.v];
    const normColor = (value, fallback) => (Array.isArray(value) && value.length >= 3
      ? value.slice(0, 3).map((v) => Math.max(0, Math.min(255, Math.round(Number(v) || 0))))
      : fallback);
    const colorA = normColor(typeof themed === 'function' ? themed(0) : null, [255, 80, 160]);
    const colorB = normColor(typeof themed === 'function' ? themed(600) : null, [120, 180, 255]);
    const config = {
      channel: CHANNEL,
      type: 'config',
      module: 'killaura',
      enabled: Boolean(module.on),
      mode: ['Single', 'Multi', 'Switch'].includes(modeValue) ? modeValue : 'Switch',
      attackMode: attackModeValue === 'Vanilla' ? 'Vanilla' : 'PotatoEpic',
      range: Math.max(0, Math.min(1000, Number(setting(module, 'Range', 20)) || 0)),
      attackThroughWalls: Boolean(setting(module, 'Attack through walls', true)),
      randomAimPoint: Boolean(setting(module, 'Random aim point', false)),
      moveFix: Boolean(setting(module, 'Move Fix', false)),
      espMode: ['Ring', 'Box', 'None'].includes(espValue) ? espValue : 'Ring',
      coloredSigmaRing: Boolean(setting(module, 'Colored Sigma Ring', true)),
      boxMode: ['Above', 'Full'].includes(boxValue) ? boxValue : 'Above',
      color: colorA,
      color2: colorB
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

  const settings = [
    {
      t: 'e',
      n: 'Attack Mode',
      d: 'Single stays on one target; Multi fires one shot at every target in range; Switch cycles after each attack.',
      v: 2,
      vals: ['Single', 'Multi', 'Switch']
    },
    {
      t: 'e',
      n: 'Mode',
      d: 'PotatoEpic fires held guns; Vanilla performs the vanilla swing attack with held item cooldown.',
      v: 0,
      vals: ['PotatoEpic', 'Vanilla']
    },
    {
      t: 'n',
      n: 'Range',
      d: 'The range at which to attack enemies.',
      v: 20,
      min: 0,
      max: 1000,
      step: 0.5
    },
    {
      t: 'b',
      n: 'Attack through walls',
      d: 'Whether or not to attack through walls',
      v: 1
    },
    {
      t: 'b',
      n: 'Random aim point',
      d: 'Aims at a random point inside the head AABB each shot.',
      v: 0
    },
    {
      t: 'b',
      n: 'Move Fix',
      d: 'Keeps your movement direction while aura rotates, like Rise movement correction.',
      v: 0
    },
    {
      t: 'e',
      n: 'Target ESP Mode',
      d: 'The target ESP mode.',
      v: 0,
      vals: ['Ring', 'Box', 'None']
    },
    {
      t: 'b',
      n: 'Colored Sigma Ring',
      d: 'Whether or not the sigma ring is colored.',
      v: 1,
      e: "!EQ(G(\"Target ESP Mode\"),\"Ring\")"
    },
    {
      t: 'e',
      n: 'Box Mode',
      d: 'The target ESP box mode.',
      v: 0,
      vals: ['Above', 'Full'],
      e: "!EQ(G(\"Target ESP Mode\"),\"Box\")"
    }
  ];

  register({
    name: 'Kill Aura',
    desc: 'Automatically attacks nearby entities',
    cat: "Combat",
    nm: { l: 'killaura', ls: 'kill aura', n: 'KillAura', ns: 'Kill Aura' },
    alias: ['Aura', 'AimAura', 'ForceField', 'Force Field', 'Kill Aura'],
    disp: 'Attack Mode',
    settings,
    onRender: syncConfig,
    onEnable() {}
  });

  function bootGame() {
    let attempts = 0;

    function start() {
      const bridge = window.RiseGame;

      if (!bridge) {
        if (attempts++ < 100) {
          setTimeout(start, 25);
        }

        return;
      }

      installGame(bridge);
    }

    start();
  }

  function installGame(bridge) {
    installPotatoAura(bridge);
  }

  function installPotatoAura(bridge) {
    let enabled = false;
    let config = {
      mode: 'Switch',
      range: 20,
      attackThroughWalls: true,
      randomAimPoint: false,
      moveFix: false,
      attackMode: 'PotatoEpic',
      espMode: 'Ring',
      coloredSigmaRing: true,
      boxMode: 'Above',
      color: [255, 80, 160],
      color2: [120, 180, 255]
    };
    let target = null;
    let singleTarget = null;
    let aimScratch = null;
    let randomAimEpoch = 0;
    const randomAimCache = new WeakMap();
    let renderAim = null;
    let aimPoint = null;
    let aimYaw = null;
    let aimPitch = null;
    let aimStamp = 0;
    let multiVolley = false;
    let originalGetBlock = null;
    let propsPlayer = null;
    let actualPlayerYaw = 0;
    let moveFixState = null;
    let clientMoveFixState = null;
    let aimTickWrapper = null;
    let inLookInput = false;
    let inAimWrite = false;
    let lookHookInstalled = false;
    const FREEZE_EPS = 0.14;
    let fireHooksInstalled = false;
    let auraMouseForced = false;
    let auraMouseSaved = false;
    let auraMouseGame = null;
    let triggerHookInstalled = false;
    let renderHookInstalled = false;

    function registerNativeSource(wrapper, original) {
      try {
        if (typeof window.__riseNativeSource === 'function') {
          window.__riseNativeSource(wrapper, original);
        }
      } catch {

      }
    }

    function playerOrigin(player) {
      try {
        const actual = window.game?.player;
        const eye = typeof window.XZ?.eyeOf === 'function'
          ? window.XZ.eyeOf(actual || player)
          : null;

        if (eye && eye.every(Number.isFinite)) {
          return { x: eye[0], y: eye[1], z: eye[2] };
        }
      } catch {

      }

      const pos = player?.pos;
      const height = Math.max(0.2, Number(player?.e?.h) || 1.8);

      return {
        x: Number(pos?.[0] ?? pos?.x) || 0,
        y: (Number(pos?.[1] ?? pos?.y) || 0) + height * 0.9,
        z: Number(pos?.[2] ?? pos?.z) || 0
      };
    }

    function randomHeadAim(actor) {
      if (!config.randomAimPoint || !actor) {
        return null;
      }

      const key = actor._entity || actor;
      const cached = randomAimCache.get(key);
      const box = typeof bridge.headBox === 'function' ? bridge.headBox(actor) : null;

      if (!box || box.length < 6 || !box.every((value) => Number.isFinite(Number(value)))) {
        return null;
      }

      let placement = cached && cached.epoch === randomAimEpoch ? cached : null;

      if (!placement) {
        const random = () => (Math.random() + Math.random()) * 0.5;
        placement = {
          epoch: randomAimEpoch,
          u: random(),
          v: random(),
          w: random()
        };
        randomAimCache.set(key, placement);
      }

      const inset = 0.04;
      const minX = Number(box[0]) + inset;
      const minY = Number(box[1]) + inset;
      const minZ = Number(box[2]) + inset;
      const maxX = Number(box[3]) - inset;
      const maxY = Number(box[4]) - inset;
      const maxZ = Number(box[5]) - inset;

      return {
        x: minX + placement.u * Math.max(0, maxX - minX),
        y: minY + placement.v * Math.max(0, maxY - minY),
        z: minZ + placement.w * Math.max(0, maxZ - minZ)
      };
    }

    function validTarget(context, actor, eye) {
      if (!actor || actor.alive === false || !bridge.isEnemy(actor, context.player)) {
        return null;
      }

      const point = aimScratch || (aimScratch = context.player.pos.clone());
      bridge.headPoint(actor, point);

      const randomHead = randomHeadAim(actor);

      if (randomHead) {
        point.set(randomHead.x, randomHead.y, randomHead.z);
      }

      const dx = point.x - eye.x;
      const dy = point.y - eye.y;
      const dz = point.z - eye.z;
      const distance = Math.hypot(dx, dy, dz);

      if (distance > config.range) {
        return null;
      }

      if (!config.attackThroughWalls && !bridge.worldLineClear(eye, point)) {
        return null;
      }

      return { actor, point: { x: point.x, y: point.y, z: point.z }, distance };
    }

    function selectTarget(context) {
      const eye = playerOrigin(context.player);

      if (config.mode === 'Single' && target) {
        const current = validTarget(context, target, eye);

        if (current) {
          return current;
        }
      }

      let best = null;

      for (const actor of context.actors) {
        const candidate = validTarget(context, actor, eye);

        if (candidate && (!best || candidate.distance < best.distance)) {
          best = candidate;
        }
      }

      return best;
    }

    function targetAngles(eye, point) {
      const dx = point.x - eye.x;
      const dy = point.y - eye.y;
      const dz = point.z - eye.z;

      return {
        yaw: Math.atan2(-dx, -dz),
        pitch: Math.max(-1.5, Math.min(1.5, Math.atan2(dy, Math.hypot(dx, dz))))
      };
    }

    function clearFireAim() {
      aimYaw = null;
      aimPitch = null;

      if (originalGetBlock) {
        try {
          window.game.world.getBlock = originalGetBlock;
        } catch {

        }

        originalGetBlock = null;
      }
    }

    function movementYaw(yaw, forward, strafe) {
      let angle = (Number(yaw) || 0) * 180 / Math.PI;

      if (forward < 0) {
        angle += 180;
      }

      let factor = 1;

      if (forward < 0) {
        factor = -0.5;
      } else if (forward > 0) {
        factor = 0.5;
      }

      if (strafe > 0) {
        angle -= 90 * factor;
      }

      if (strafe < 0) {
        angle += 90 * factor;
      }

      return angle;
    }

    function angleDistance(a, b) {
      let difference = (a - b) % 360;

      if (difference > 180) {
        difference -= 360;
      }

      if (difference < -180) {
        difference += 360;
      }

      return Math.abs(difference);
    }

    function applyMoveFix(input, fromYaw, toYaw) {
      const forward = Number(input?.fwd) || 0;
      const strafe = Number(input?.strafe) || 0;

      if (!forward && !strafe) {
        return input;
      }

      const wanted = movementYaw(fromYaw, forward, strafe);
      let best = Infinity;
      let bestForward = forward;
      let bestStrafe = strafe;

      for (let candidateForward = -1; candidateForward <= 1; candidateForward++) {
        for (let candidateStrafe = -1; candidateStrafe <= 1; candidateStrafe++) {
          if (!candidateForward && !candidateStrafe) {
            continue;
          }

          const angle = movementYaw(toYaw, candidateForward, candidateStrafe);
          const distance = angleDistance(wanted, angle);

          if (distance < best) {
            best = distance;
            bestForward = candidateForward;
            bestStrafe = candidateStrafe;
          }
        }
      }

      return {
        ...input,
        fwd: bestForward,
        strafe: bestStrafe
      };
    }

    function installMoveFixHook(game) {
      if (!game || typeof game.readInput !== 'function') {
        return;
      }

      const originalReadInput = game.readInput;

      if (originalReadInput.__riseMoveFix) {
        return;
      }

      const wrapped = function auraReadInput(...args) {
        const input = originalReadInput.apply(this, args);

        if (!config.moveFix) {
          return input;
        }

        if (moveFixState) {
          return applyMoveFix(input, moveFixState.fromYaw, moveFixState.toYaw);
        }

        if (!renderAim || !Number(input?.fwd) && !Number(input?.strafe)) {
          return input;
        }

        const player = window.game?.player;

        if (!player) {
          return input;
        }

        const fromYaw = player === propsPlayer
          ? actualPlayerYaw
          : Number(player.yaw) || 0;
        clientMoveFixState = {
          fromYaw,
          toYaw: renderAim.yaw
        };

        return applyMoveFix(input, fromYaw, renderAim.yaw);
      };

      try {
        Object.defineProperty(wrapped, '__riseMoveFix', { value: true });
      } catch {

      }

      game.readInput = wrapped;
    }

    function installClientMoveFix(player) {
      if (!player || typeof player.tick !== 'function' || player.tick.__riseMoveFix) {
        return;
      }

      const originalTick = player.tick;

      const wrapped = function auraPlayerTick(...args) {
        const oldYaw = aimYaw;
        const oldPitch = aimPitch;

        if (!config.moveFix) {
          aimYaw = null;
          aimPitch = null;

          try {
            return originalTick.apply(this, args);
          } finally {
            aimYaw = oldYaw;
            aimPitch = oldPitch;
          }
        }

        const state = clientMoveFixState;
        const jumping = Boolean(args[0]?.jump);
        clientMoveFixState = null;

        if (!state && !(jumping && renderAim)) {
          return originalTick.apply(this, args);
        }

        aimYaw = state ? state.toYaw : renderAim.yaw;

        try {
          return originalTick.apply(this, args);
        } finally {
          aimYaw = oldYaw;
        }
      };

      try {
        Object.defineProperty(wrapped, '__riseMoveFix', { value: true });
      } catch {

      }

      player.tick = wrapped;
    }

    function installProps(player) {
      if (!player) {
        return;
      }

      const currentYaw = Object.getOwnPropertyDescriptor(player, 'yaw')?.get;
      const currentPitch = Object.getOwnPropertyDescriptor(player, 'pitch')?.get;

      if (propsPlayer === player && currentYaw?.__riseAim && currentPitch?.__riseAim) {
        return;
      }

      const yawDescriptor = Object.getOwnPropertyDescriptor(player, 'yaw');
      const pitchDescriptor = Object.getOwnPropertyDescriptor(player, 'pitch');

      if ((yawDescriptor && !yawDescriptor.configurable) || (pitchDescriptor && !pitchDescriptor.configurable)) {
        return;
      }

      let actualYaw = Number(player.yaw) || 0;
      let actualPitch = Number(player.pitch) || 0;
      actualPlayerYaw = actualYaw;

      const getYaw = function riseAimYaw() {
        return aimYaw === null ? actualYaw : aimYaw;
      };

      const getPitch = function riseAimPitch() {
        return aimPitch === null ? actualPitch : aimPitch;
      };

      Object.defineProperty(getYaw, '__riseAim', { value: true });
      Object.defineProperty(getPitch, '__riseAim', { value: true });

      try {
        Object.defineProperty(player, 'yaw', {
          configurable: true,
          enumerable: yawDescriptor?.enumerable ?? true,
          get: getYaw,
          set(value) {
            const next = Number(value) || 0;

            if (renderAim && freezeRotation(next, renderAim.yaw)) {
              return;
            }

            actualYaw = next;
            actualPlayerYaw = actualYaw;
          }
        });

        Object.defineProperty(player, 'pitch', {
          configurable: true,
          enumerable: pitchDescriptor?.enumerable ?? true,
          get: getPitch,
          set(value) {
            const next = Number(value) || 0;

            if (renderAim && freezeRotation(next, renderAim.pitch)) {
              return;
            }

            actualPitch = next;
          }
        });

        propsPlayer = player;
      } catch {

      }
    }

    function beginFireAim() {
      if (multiVolley || !renderAim || !aimPoint) {
        return;
      }

      if (config.attackThroughWalls && !originalGetBlock && window.game?.world?.getBlock) {
        originalGetBlock = window.game.world.getBlock;

        try {
          window.game.world.getBlock = function auraGetBlock() {
            return 0;
          };
        } catch {
          originalGetBlock = null;
        }
      }

      aimYaw = renderAim.yaw;
      aimPitch = renderAim.pitch;
      const stamp = ++aimStamp;

      queueMicrotask(() => {
        if (stamp === aimStamp) {
          clearFireAim();
        }
      });
    }

    function wrapGap(a, b) {
      let delta = (a - b) % (Math.PI * 2);

      if (delta > Math.PI) {
        delta -= Math.PI * 2;
      }

      if (delta < -Math.PI) {
        delta += Math.PI * 2;
      }

      return Math.abs(delta);
    }

    function freezeRotation(value, aim) {
      if (inLookInput || inAimWrite || !enabled || !config.moveFix || !renderAim) {
        return false;
      }

      return wrapGap(value, aim) <= FREEZE_EPS;
    }

    function writePlayerAngles(player, yaw, pitch) {
      const previous = inAimWrite;

      inAimWrite = true;

      try {
        player.yaw = yaw;
        player.pitch = pitch;
      } finally {
        inAimWrite = previous;
      }
    }

    function installLookHook() {
      const sens = window.Sens;

      if (lookHookInstalled || !sens || typeof sens.turn !== 'function') {
        return;
      }

      const original = sens.turn;

      sens.turn = function riseSensTurn(...args) {
        inLookInput = true;

        try {
          return original.apply(this, args);
        } finally {
          inLookInput = false;
        }
      };

      lookHookInstalled = true;
    }

    function exposeAimWrite() {
      window.__riseWriteAngles = writePlayerAngles;
    }

    function aimReady(game) {
      return Boolean(
        enabled &&
        target &&
        renderAim &&
        game?.player &&
        game.player === window.game?.player
      );
    }

    function withAim(game, run) {
      installProps(game.player);
      installMoveFixHook(game);

      const oldYaw = aimYaw;
      const oldPitch = aimPitch;
      const oldMoveFix = moveFixState;
      const fromYaw = propsPlayer === game.player
        ? actualPlayerYaw
        : Number(game.player.yaw) || 0;

      moveFixState = config.moveFix
        ? { fromYaw, toYaw: renderAim.yaw }
        : null;
      aimYaw = renderAim.yaw;
      aimPitch = renderAim.pitch;

      try {
        return run();
      } finally {
        aimYaw = oldYaw;
        aimPitch = oldPitch;
        moveFixState = oldMoveFix;
      }
    }

    function installAimTick() {
      const game = window.game;
      const proto = game && Object.getPrototypeOf(game);

      if (!proto || typeof proto.tick !== 'function' || proto.tick === aimTickWrapper || proto.tick.__riseHasAimTick) {
        return;
      }

      const original = proto.tick;

      aimTickWrapper = function riseAimTick(...args) {
        const inner = window.game;

        if (!aimReady(inner)) {
          return original.apply(this, args);
        }

        return withAim(inner, () => original.apply(this, args));
      };

      try {
        Object.defineProperty(aimTickWrapper, '__riseAimTick', { value: true });
        Object.defineProperty(aimTickWrapper, '__riseHasAimTick', { value: true });
        registerNativeSource(aimTickWrapper, original);
        proto.tick = aimTickWrapper;
      } catch {

      }
    }
    function installTriggerHook(game) {
      if (triggerHookInstalled || !game || typeof game.handleInteraction !== 'function') {
        return;
      }

      triggerHookInstalled = true;
      const originalInteraction = game.handleInteraction;

      game.handleInteraction = function auraInteraction(...args) {
        const result = originalInteraction.apply(this, args);
        const xz = window.XZ;

        if (
          enabled &&
          config.attackMode === 'PotatoEpic' &&
          target &&
          aimPoint &&
          renderAim &&
          this.player &&
          typeof xz?.trigger === 'function'
        ) {
          try {
            xz.trigger(this, true);

            const player = this.player;
            const gun = typeof xz.gun === 'function'
              ? xz.gun(player?.inv?.held)
              : null;
            const state = typeof xz.state === 'function'
              ? xz.state(player)
              : null;

            if (!multiVolley && gun && !gun.auto && state) {
              state.edge = true;
            }
          } catch {

          }
        }

        return result;
      };
    }

    function vanillaAttackReady(game, player) {
      if (!game || !player || player.usingItem) {
        return false;
      }

      if (Number(game.attackCd) > 0) {
        return false;
      }

      const speed = typeof game.attackSpeed === 'function' ? Number(game.attackSpeed()) : 4;
      const period = 20 / Math.max(0.1, Number.isFinite(speed) && speed > 0 ? speed : 4);
      const strength = typeof game.attackStrength === 'function'
        ? Number(game.attackStrength(0.5))
        : ((Number(player.attackT) || 0) + 0.5) / period;

      return Number.isFinite(strength) && strength >= 0.999;
    }

    function attemptVanillaAttack(game, actor) {
      if (
        !enabled ||
        config.attackMode !== 'Vanilla' ||
        !game ||
        game.state !== 'play' ||
        game.ui?.screen ||
        !actor
      ) {
        return;
      }

      const player = game.player;
      const entity = actor._entity;

      if (
        !player ||
        player === actor ||
        player.dead ||
        Number(player.deathTime) > 0 ||
        !entity ||
        entity.dead ||
        Number(entity.deathTime) > 0 ||
        !vanillaAttackReady(game, player)
      ) {
        return;
      }

      if (game.net) {
        if (entity.netId == null || typeof game.net.send !== 'function') {
          return;
        }

        game.net.send({ t: 'attack', id: entity.netId });
        game.net.send({ t: 'swing' });
        player.swing();
        player.attackT = 0;
        game.attackCd = 4;
        return;
      }

      if (typeof game.attack !== 'function') {
        return;
      }

      game.targetPart = null;
      game.attack(entity);
      game.attackCd = Math.max(2, Number(game.attackCd) || 0);
    }

    function currentAimInjection() {
      if (!enabled || !target) {
        return null;
      }

      const aim = window.RiseAuraAimPoint;

      if (!aim || !aim.point || !aim.origin) {
        return null;
      }

      if (performance.now() - Number(aim.at || 0) > 150) {
        return null;
      }

      return aim;
    }

    function installFireHooks(xz) {
      if (fireHooksInstalled || !xz) {
        return;
      }

      fireHooksInstalled = true;

      if (typeof xz.trace === 'function' && !xz.trace.__riseAuraTrace) {
        const originalTrace = xz.trace;
        const wrappedTrace = function auraTrace(game, shooter, origin, direction, ...rest) {
          const aim = currentAimInjection();

          if (aim && game?.player && shooter === game.player) {
            const dx = aim.point.x - origin[0];
            const dy = aim.point.y - origin[1];
            const dz = aim.point.z - origin[2];
            const length = Math.hypot(dx, dy, dz);

            if (length > 0.001) {
              direction = [dx / length, dy / length, dz / length];
            }
          }

          return originalTrace.call(this, game, shooter, origin, direction, ...rest);
        };

        Object.defineProperty(wrappedTrace, '__riseAuraTrace', { value: true });
        registerNativeSource(wrappedTrace, originalTrace);
        xz.trace = wrappedTrace;
      }

      if (typeof xz.tracer === 'function' && !xz.tracer.__riseAuraTracer) {
        const originalTracer = xz.tracer;
        const wrappedTracer = function auraTracer(game, origin, endpoint, ...rest) {
          const aim = currentAimInjection();

          if (aim && game?.player) {
            endpoint = [aim.point.x, aim.point.y, aim.point.z];
          }

          return originalTracer.call(this, game, origin, endpoint, ...rest);
        };

        Object.defineProperty(wrappedTracer, '__riseAuraTracer', { value: true });
        registerNativeSource(wrappedTracer, originalTracer);
        xz.tracer = wrappedTracer;
      }

      if (typeof xz.fireSoundOf === 'function' && !xz.fireSoundOf.__riseAuraFireSound) {
        const originalFireSoundOf = xz.fireSoundOf;
        const wrappedFireSoundOf = function auraFireSoundOf(stack) {
          if (
            !multiVolley &&
            enabled &&
            target &&
            aimPoint &&
            renderAim &&
            window.game?.state === 'play' &&
            stack === window.game?.player?.inv?.held
          ) {
            beginFireAim();
          }

          return originalFireSoundOf.apply(this, arguments);
        };

        Object.defineProperty(wrappedFireSoundOf, '__riseAuraFireSound', { value: true });
        registerNativeSource(wrappedFireSoundOf, originalFireSoundOf);
        xz.fireSoundOf = wrappedFireSoundOf;
      }

      if (typeof xz.spreadNow === 'function' && !xz.spreadNow.__riseAuraSpread) {
        const originalSpread = xz.spreadNow;
        const wrappedSpread = function auraSpread(...args) {
          if (enabled && target && aimPoint && aimYaw !== null) {
            const key = args[1];
            const gun = key && typeof xz.gun === 'function' ? xz.gun(key) : null;

            if (gun && Number(gun.pellets) > 1) {
              const eye = playerOrigin(window.game?.player);
              const distance = Math.hypot(
                aimPoint.x - eye.x,
                aimPoint.y - eye.y,
                aimPoint.z - eye.z
              );
              const angle = Math.atan2(0.12, Math.max(1, distance)) * 180 / Math.PI;

              return Math.max(0.05, Math.min(0.8, angle * 0.8));
            }

            return 0;
          }

          return originalSpread.apply(this, args);
        };

        Object.defineProperty(wrappedSpread, '__riseAuraSpread', { value: true });
        registerNativeSource(wrappedSpread, originalSpread);
        xz.spreadNow = wrappedSpread;
      }

      const originalFired = xz.onFired;
      const wrappedFired = function auraFired(game, player, ...args) {
        try {
          return originalFired?.apply(this, arguments);
        } finally {
          if (player !== game?.player) {
            return;
          }

          randomAimEpoch++;
          clearFireAim();
          setFireHeld(false);

          const state = typeof xz.state === 'function' ? xz.state(player) : null;
          const gun = typeof xz.gun === 'function' ? xz.gun(player.inv?.held) : null;

          if (!multiVolley && enabled && target && gun && !gun.auto && state) {
            state.edge = true;
          }

          if (multiVolley) {
            if (state) {
              state.next = 1e9;
              state.edge = false;
            }

            return;
          }

          if (config.mode !== 'Multi' || !enabled || !target) {
            return;
          }

          const context = bridge.getContext();

          if (!context) {
            return;
          }

          const eye = playerOrigin(context.player);
          const fired = target;
          const seen = new Set([fired]);
          const candidates = [];

          for (const actor of context.actors) {
            if (seen.has(actor)) {
              continue;
            }

            const candidate = validTarget(context, actor, eye);

            if (candidate) {
              seen.add(actor);
              candidates.push(candidate);
            }
          }

          candidates.sort((left, right) => left.distance - right.distance);

          multiVolley = true;

          try {
            for (const candidate of candidates) {
              if (gun && typeof xz.rounds === 'function' && xz.rounds(player.inv.held) <= 0) {
                break;
              }

              const angles = targetAngles(eye, candidate.point);
              aimYaw = angles.yaw;
              aimPitch = angles.pitch;

              if (state) {
                state.next = 0;
              }

              const wasAuto = gun ? gun.auto : false;
              let autoChanged = false;

              try {
                if (gun) {
                  gun.auto = false;
                  autoChanged = true;
                }

                xz.trigger(game, true);
                xz.playerTick(game);
              } finally {
                if (autoChanged) {
                  gun.auto = wasAuto;
                }

                xz.trigger(game, false);
              }
            }

            if (state) {
              state.next = 1e9;
              state.edge = false;
            }

            const rate = Math.max(0.01, Number(gun?.rate) || 1);

            queueMicrotask(() => {
              const nextState = typeof xz.state === 'function' ? xz.state(player) : null;

              if (nextState) {
                nextState.next = (Number(game?.tickCount) || 0) + 20 / rate;
                nextState.edge = false;
              }
            });
          } finally {
            multiVolley = false;
            clearFireAim();
            setFireHeld(false);
          }
        }
      };

      Object.defineProperty(wrappedFired, '__riseAuraFired', { value: true });
      registerNativeSource(wrappedFired, originalFired);
      xz.onFired = wrappedFired;
    }

    function installRenderHook(game) {
      if (renderHookInstalled || !game || typeof game.drawMob !== 'function') {
        return;
      }

      renderHookInstalled = true;
      const originalDrawMob = game.drawMob;

      game.drawMob = function drawMobAura(entity, ...args) {
        if (entity !== this.player || !renderAim) {
          return originalDrawMob.call(this, entity, ...args);
        }

        const yaw = this.player.yaw;
        const pitch = this.player.pitch;
        const bodyYaw = this.player.bodyYaw;
        const prevBodyYaw = this.player.prevBodyYaw;

        writePlayerAngles(this.player, renderAim.yaw, renderAim.pitch);
        this.player.bodyYaw = renderAim.yaw;
        this.player.prevBodyYaw = renderAim.yaw;

        try {
          return originalDrawMob.call(this, entity, ...args);
        } finally {
          writePlayerAngles(this.player, yaw, pitch);
          this.player.bodyYaw = bodyYaw;
          this.player.prevBodyYaw = prevBodyYaw;
        }
      };
    }

    function setFireHeld(wanted) {
      const xz = window.XZ;

      if (!xz || typeof xz.trigger !== 'function') {
        return;
      }

      try {
        xz.trigger(window.game, wanted);
      } catch {

      }
    }

    function setAuraMouseHeld(wanted) {
      const game = window.game;

      if (!game || !Array.isArray(game.mouseBtn)) {
        return;
      }

      if (!wanted) {
        if (auraMouseForced) {
          if (auraMouseGame?.mouseBtn) {
            auraMouseGame.mouseBtn[0] = auraMouseSaved;
          }

          auraMouseForced = false;
          auraMouseGame = null;
        }

        return;
      }

      if (auraMouseForced && auraMouseGame === game) {
        game.mouseBtn[0] = true;
        return;
      }

      if (auraMouseForced && auraMouseGame?.mouseBtn) {
        auraMouseGame.mouseBtn[0] = auraMouseSaved;
      }

      auraMouseGame = game;
      auraMouseSaved = Boolean(game.mouseBtn[0]);
      auraMouseForced = true;
      game.mouseBtn[0] = true;
    }

    bridge.onConfig(CHANNEL, (data) => {
      if (data.type !== 'config' || data.module !== 'killaura') {
        return;
      }

      const range = Number(data.range);
      const mode = ['Single', 'Multi', 'Switch'].includes(data.mode) ? data.mode : 'Switch';

      if (config.mode !== mode && mode !== 'Single') {
        singleTarget = null;
      }

      const norm = (value, fallback) => (Array.isArray(value) && value.length >= 3
        ? value.slice(0, 3).map((v) => Math.max(0, Math.min(255, Math.round(Number(v) || 0))))
        : fallback);
      config = {
        mode,
        range: Number.isFinite(range) ? bridge.clamp(range, 0, 1000) : 20,
        attackThroughWalls: data.attackThroughWalls !== false,
        randomAimPoint: data.randomAimPoint === true,
        moveFix: data.moveFix === true,
        attackMode: data.attackMode === 'Vanilla' ? 'Vanilla' : 'PotatoEpic',
        espMode: ['Ring', 'Box', 'None'].includes(data.espMode) ? data.espMode : 'Ring',
        coloredSigmaRing: data.coloredSigmaRing !== false,
        boxMode: ['Above', 'Full'].includes(data.boxMode) ? data.boxMode : 'Above',
        color: norm(data.color, [255, 80, 160]),
        color2: norm(data.color2, [120, 180, 255])
      };
      enabled = Boolean(data.enabled);
      randomAimEpoch++;

      if (config.attackMode !== 'PotatoEpic') {
        setAuraMouseHeld(false);
        setFireHeld(false);
      }

      if (!enabled) {
        target = null;
        singleTarget = null;
        renderAim = null;
        aimPoint = null;
        window.RiseAuraTarget = null;
        window.RiseAuraAimPoint = null;
        setAuraMouseHeld(false);
        clearFireAim();
        setFireHeld(false);
        if (espCtx) {
          espCtx.clearRect(0, 0, espW, espH);
        }
      }
    });

    bridge.onBeforePlayerUpdate(() => {
      if (!enabled) {
        target = null;
        singleTarget = null;
        renderAim = null;
        aimPoint = null;
        window.RiseAuraTarget = null;
        window.RiseAuraAimPoint = null;
        setAuraMouseHeld(false);
        setFireHeld(false);
        return;
      }

      const context = bridge.getContext();

      if (!context) {
        target = null;
        singleTarget = null;
        renderAim = null;
        aimPoint = null;
        window.RiseAuraTarget = null;
        window.RiseAuraAimPoint = null;
        setAuraMouseHeld(false);
        setFireHeld(false);
        return;
      }

      const eye = playerOrigin(context.player);
      const selected = selectTarget(context);

      if (!selected) {
        target = null;
        renderAim = null;
        aimPoint = null;
        window.RiseAuraTarget = null;
        window.RiseAuraAimPoint = null;
        setAuraMouseHeld(false);
        setFireHeld(false);

        if (config.mode === 'Single') {
          singleTarget = null;
        }

        return;
      }

      target = selected.actor;
      aimPoint = selected.point;
      window.RiseAuraTarget = selected.actor;
      window.RiseAuraTargetAt = performance.now();
      window.RiseAuraAimPoint = {
        origin: { x: eye.x, y: eye.y, z: eye.z },
        point: { x: selected.point.x, y: selected.point.y, z: selected.point.z },
        at: performance.now()
      };

      if (config.mode === 'Single') {
        singleTarget = target;
      }

      const angles = targetAngles(eye, selected.point);
      renderAim = {
        yaw: angles.yaw,
        pitch: angles.pitch,
        at: performance.now()
      };
      installRenderHook(window.game);
      installProps(window.game?.player);
      installMoveFixHook(window.game);
      installClientMoveFix(window.game?.player);
      installTriggerHook(window.game);
      installFireHooks(window.XZ);
      installLookHook();
      exposeAimWrite();
      installAimTick();

      if (config.attackMode === 'Vanilla') {
        setAuraMouseHeld(false);
        setFireHeld(false);
        attemptVanillaAttack(window.game, target);
      } else {
        setAuraMouseHeld(true);
      }
    });

    let espCanvas = null;
    let espCtx = null;
    let espW = 0;
    let espH = 0;
    let espDpr = 0;
    let espTargetsAt = 0;
    let espTargetsList = [];

    function espColorMix(a, b, t) {
      return [
        Math.round(a[0] + (b[0] - a[0]) * t),
        Math.round(a[1] + (b[1] - a[1]) * t),
        Math.round(a[2] + (b[2] - a[2]) * t)
      ];
    }

    function espEnsure() {
      if (espCanvas) {
        return espCanvas;
      }

      if (!document.documentElement) {
        return null;
      }

      const canvas = document.createElement('canvas');
      canvas.id = 'rise-aura-esp-overlay';
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.cssText = [
        'position: fixed',
        'inset: 0',
        'display: block',
        'width: 100vw',
        'height: 100vh',
        'pointer-events: none',
        'z-index: 2147483647'
      ].join(';');

      document.documentElement.append(canvas);
      espCanvas = canvas;
      espCtx = canvas.getContext('2d');
      espResize();
      return espCanvas;
    }

    function espResize() {
      if (!espCanvas || !espCtx) {
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(window.innerWidth));
      const height = Math.max(1, Math.round(window.innerHeight));
      const pixelWidth = Math.round(width * dpr);
      const pixelHeight = Math.round(height * dpr);

      if (espCanvas.width !== pixelWidth || espCanvas.height !== pixelHeight) {
        espCanvas.width = pixelWidth;
        espCanvas.height = pixelHeight;
      }

      espCanvas.style.width = `${width}px`;
      espCanvas.style.height = `${height}px`;
      espCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      espW = width;
      espH = height;
      espDpr = dpr;
    }

    function espProject(camera, forward, point, x, y, z, out) {
      point.set(x, y, z);
      const dx = x - camera.position.x;
      const dy = y - camera.position.y;
      const dz = z - camera.position.z;

      if (dx * forward.x + dy * forward.y + dz * forward.z <= 0.06) {
        return false;
      }

      point.project(camera);

      if (!Number.isFinite(point.x) || !Number.isFinite(point.y) || !Number.isFinite(point.z)) {
        return false;
      }

      if (point.z < -1 || point.z > 1) {
        return false;
      }

      out[0] = (point.x * 0.5 + 0.5) * espW;
      out[1] = (-point.y * 0.5 + 0.5) * espH;
      return true;
    }

    function espHull(points) {
      points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

      if (points.length < 3) {
        return [];
      }

      const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
      const lower = [];

      for (const p of points) {
        while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
          lower.pop();
        }

        lower.push(p);
      }

      const upper = [];

      for (let i = points.length - 1; i >= 0; i -= 1) {
        const p = points[i];

        while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
          upper.pop();
        }

        upper.push(p);
      }

      lower.pop();
      upper.pop();
      return lower.concat(upper);
    }

    function espDrawBox(camera, forward, point, minX, minY, minZ, maxX, maxY, maxZ, color, alpha) {
      const xs = [minX, minX, minX, minX, maxX, maxX, maxX, maxX];
      const ys = [minY, minY, maxY, maxY, minY, minY, maxY, maxY];
      const zs = [minZ, maxZ, minZ, maxZ, minZ, maxZ, minZ, maxZ];
      const pts = [];
      const tmp = [0, 0];

      for (let i = 0; i < 8; i += 1) {
        if (!espProject(camera, forward, point, xs[i], ys[i], zs[i], tmp)) {
          return;
        }

        pts.push([tmp[0], tmp[1]]);
      }

      const hull = espHull(pts);

      if (hull.length < 3) {
        return;
      }

      espCtx.beginPath();
      espCtx.moveTo(hull[0][0], hull[0][1]);

      for (let i = 1; i < hull.length; i += 1) {
        espCtx.lineTo(hull[i][0], hull[i][1]);
      }

      espCtx.closePath();
      espCtx.fillStyle = `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha})`;
      espCtx.fill();
    }

    function espRing(actor, camera, forward, point, now) {
      const ent = actor._entity;
      const pos = actor.pos;
      const w = Math.max(0.1, Number(ent?.w) || 0.6);
      const h = Math.max(0.2, Number(ent?.h) || 1.8);
      const radius = w * 1.1;
      const yTop = pos.y + h * 0.5445 + Math.sin(now / 200);
      const yBot = yTop - Math.cos(now / 200) * 0.5;
      const base = config.coloredSigmaRing ? config.color : [255, 255, 255];
      const accent = config.coloredSigmaRing ? config.color2 : [255, 255, 255];
      const segments = 64;
      const tops = [];
      const bots = [];
      const tmp = [0, 0];

      for (let j = 0; j <= segments; j += 1) {
        const ang = j * ((Math.PI * 2) / segments);
        const x = pos.x + radius * Math.cos(ang);
        const z = pos.z + radius * Math.sin(ang);
        const topOk = espProject(camera, forward, point, x, yTop, z, tmp);
        tops.push(topOk ? [tmp[0], tmp[1]] : null);
        const botOk = espProject(camera, forward, point, x, yBot, z, tmp);
        bots.push(botOk ? [tmp[0], tmp[1]] : null);
      }

      for (let j = 0; j < segments; j += 1) {
        const t0 = tops[j];
        const t1 = tops[j + 1];
        const b0 = bots[j];
        const b1 = bots[j + 1];

        if (!t0 || !t1 || !b0 || !b1) {
          continue;
        }

        const f = (Math.sin(now * 0.002 + j * ((Math.PI * 2) / segments)) + 1) * 0.5;
        const c = espColorMix(base, accent, f);
        const grad = espCtx.createLinearGradient(
          (t0[0] + t1[0]) / 2, (t0[1] + t1[1]) / 2,
          (b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2
        );
        grad.addColorStop(0, `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${63 / 255})`);
        grad.addColorStop(1, `rgba(${c[0]}, ${c[1]}, ${c[2]}, 0)`);
        espCtx.fillStyle = grad;
        espCtx.beginPath();
        espCtx.moveTo(t0[0], t0[1]);
        espCtx.lineTo(t1[0], t1[1]);
        espCtx.lineTo(b1[0], b1[1]);
        espCtx.lineTo(b0[0], b0[1]);
        espCtx.closePath();
        espCtx.fill();
      }

      espCtx.lineWidth = 0.5;

      for (let j = 0; j < segments; j += 1) {
        const t0 = tops[j];
        const t1 = tops[j + 1];

        if (!t0 || !t1) {
          continue;
        }

        const f = (Math.sin(now * 0.002 + j * ((Math.PI * 2) / segments)) + 1) * 0.5;
        const c = espColorMix(base, accent, f);
        espCtx.strokeStyle = `rgba(${c[0]}, ${c[1]}, ${c[2]}, 1)`;
        espCtx.beginPath();
        espCtx.moveTo(t0[0], t0[1]);
        espCtx.lineTo(t1[0], t1[1]);
        espCtx.stroke();
      }
    }

    function espFullBox(actor, camera, forward, point) {
      const ent = actor._entity;
      const pos = actor.pos;
      const w = Math.max(0.1, Number(ent?.w) || 0.6);
      const h = Math.max(0.2, Number(ent?.h) || 1.8);
      const half = w / 1.15;
      const tall = h + (ent?.sneaking ? -0.2 : 0.1);
      const red = Number(ent?.hurtTime) > 0;
      const color = red ? [255, 0, 0] : config.color;
      espDrawBox(
        camera, forward, point,
        pos.x - half + 0.1, pos.y, pos.z - half + 0.1,
        pos.x + half - 0.1, pos.y + tall + 0.1, pos.z + half - 0.1,
        color, 60 / 255
      );
    }

    function espAboveBox(actor, camera, forward, point) {
      const ent = actor._entity;
      const pos = actor.pos;
      const w = Math.max(0.1, Number(ent?.w) || 0.6);
      const eye = typeof ent?.eye === 'function' ? Number(ent.eye()) || 1.62 : Number(ent?.eyeH) || 1.62;
      const color = Number(ent?.hurtTime) > 0 ? [255, 0, 0] : config.color;
      const y = pos.y + eye * 1.2;
      espDrawBox(
        camera, forward, point,
        pos.x - w / 1.75, y, pos.z - w / 1.75,
        pos.x + w / 1.75, y + 0.1, pos.z + w / 1.75,
        color, 40 / 255
      );
    }

    function espDraw(now) {
      const canvas = espEnsure();

      if (!canvas || !espCtx) {
        return;
      }

      if (
        window.innerWidth !== espW ||
        window.innerHeight !== espH ||
        Math.min(window.devicePixelRatio || 1, 2) !== espDpr
      ) {
        espResize();
      }

      espCtx.clearRect(0, 0, espW, espH);

      if (!enabled || !bridge.active || config.espMode === 'None') {
        return;
      }

      const context = bridge.getContext();

      if (!context || !context.player?.pos || !context.camera) {
        return;
      }

      const actor = window.RiseAuraTarget;
      const targetAt = Number(window.RiseAuraTargetAt) || 0;
      const fresh = Boolean(actor && actor.alive !== false && now - targetAt < 500);

      if (!fresh) {
        return;
      }

      let list;

      if (config.mode === 'Single') {
        list = [actor];
      } else {
        if (now - espTargetsAt > 100) {
          espTargetsAt = now;
          const eye = playerOrigin(context.player);
          const out = [];

          for (const a of context.actors || []) {
            if (!a || a.alive === false) {
              continue;
            }

            if (validTarget(context, a, eye)) {
              out.push(a);
            }
          }

          espTargetsList = out;
        }

        list = espTargetsList;
      }

      const forward = context.player.pos.clone();
      context.camera.getWorldDirection(forward);
      const point = context.player.pos.clone();
      espCtx.lineJoin = 'round';

      for (const a of list) {
        if (!a || a.alive === false || !a.pos) {
          continue;
        }

        try {
          if (config.espMode === 'Ring') {
            espRing(a, context.camera, forward, point, now);
          } else if (config.espMode === 'Box') {
            if (config.boxMode === 'Full') {
              espFullBox(a, context.camera, forward, point);
            } else {
              espAboveBox(a, context.camera, forward, point);
            }
          }
        } catch {

        }
      }
    }

    function espLoop() {
      try {
        espDraw(performance.now());
      } catch {

      }

      window.requestAnimationFrame(espLoop);
    }

    window.requestAnimationFrame(espLoop);

    setInterval(() => {
      installFireHooks(window.XZ);
      installLookHook();
      exposeAimWrite();
      installAimTick();
    }, 200);
  }
})();