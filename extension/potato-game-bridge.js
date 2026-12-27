(() => {
  'use strict';

  if (window.RiseGame?.game === 'potatoepic') {
    return;
  }

  const PARENT_ORIGIN = 'https://www.bilibili.com';
  const liveSockets = new Set();

  (function trackWebSockets() {
    try {
      const Native = window.WebSocket;

      if (!Native || Native.__riseTracked) {
        return;
      }

      function Tracked(url, protocols) {
        const socket = protocols === undefined ? new Native(url) : new Native(url, protocols);

        try {
          liveSockets.add(socket);
          socket.addEventListener('close', () => liveSockets.delete(socket));
          socket.addEventListener('error', () => liveSockets.delete(socket));
        } catch {

        }

        return socket;
      }

      Tracked.prototype = Native.prototype;
      Object.setPrototypeOf(Tracked, Native);

      for (const key of ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED']) {
        Tracked[key] = Native[key];
      }

      Tracked.__riseTracked = true;
      window.WebSocket = Tracked;
    } catch {

    }
  })();
  const configHandlers = new Map();
  const frameCallbacks = [];
  const autoFireRequests = new Set();
  let game = null;
  let gfx = null;
  let hookedGame = null;
  let lastFrameAt = 0;

  function makeVector(x = 0, y = 0, z = 0) {
    return {
      x,
      y,
      z,
      set(nx, ny, nz) {
        this.x = nx;
        this.y = ny;
        this.z = nz;
        return this;
      },
      copy(vector) {
        this.x = Number(vector?.x) || 0;
        this.y = Number(vector?.y) || 0;
        this.z = Number(vector?.z) || 0;
        return this;
      },
      clone() {
        return makeVector(this.x, this.y, this.z);
      },
      project(camera) {
        camera.project(this, this);
        return this;
      }
    };
  }

  function vectorFrom(array) {
    return makeVector(Number(array?.[0]) || 0, Number(array?.[1]) || 0, Number(array?.[2]) || 0);
  }

  function entityPosition(entity) {
    const alpha = Number.isFinite(Number(game?.frameA)) ? Number(game.frameA) : 1;
    const position = typeof entity?.ipos === 'function' ? entity.ipos(alpha) : entity?.pos;
    return vectorFrom(position);
  }

  function entityAimPoint(entity) {
    const position = entityPosition(entity);
    const height = Math.max(0.2, Number(entity?.h) || 1.8);

    let minY = position.y;
    let maxY = position.y + height;

    const box = entityBox(entity);
    if (box) {
      minY = Number(box[1]);
      maxY = Number(box[4]);
    }

    if (!Number.isFinite(minY) || !Number.isFinite(maxY) || maxY <= minY) {
      minY = position.y;
      maxY = position.y + height;
    }

    return makeVector(
      position.x,
      minY + (maxY - minY) * 0.78,
      position.z
    );
  }

  function entityBox(entity) {
    if (typeof entity?.box !== 'function') return null;

    let box;
    try {
      box = entity.box();
    } catch {
      return null;
    }

    if (!Array.isArray(box) || box.length < 6) return null;
    if (!box.every((value) => Number.isFinite(Number(value)))) return null;

    const position = entityPosition(entity);
    const source = entity.pos;
    const dx = position.x - (Number(source?.[0]) || 0);
    const dy = position.y - (Number(source?.[1]) || 0);
    const dz = position.z - (Number(source?.[2]) || 0);

    return [
      Number(box[0]) + dx,
      Number(box[1]) + dy,
      Number(box[2]) + dz,
      Number(box[3]) + dx,
      Number(box[4]) + dy,
      Number(box[5]) + dz
    ];
  }

  function isAlive(entity) {
    if (!entity || entity.dead || Number(entity.deathTime) > 0 || entity.invisible) {
      return false;
    }

    return !(typeof entity.hasEffect === 'function' && entity.hasEffect('invisibility'));
  }

  function playerProxy(entity) {
    return {
      _entity: entity,
      get pos() {
        return entityPosition(entity);
      },
      get yaw() {
        return Number(entity.yaw) || 0;
      },
      set yaw(value) {
        entity.yaw = value;
      },
      get pitch() {
        return Number(entity.pitch) || 0;
      },
      set pitch(value) {
        entity.pitch = value;
      },
      get team() {
        return 0;
      },
      get alive() {
        return isAlive(entity);
      },
      get e() {
        return { h: Number(entity.h) || 1.8 };
      },
      get box() {
        return entityBox(entity);
      },
      get recoilYaw() {
        return Number(entity.recoilYaw) || 0;
      },
      set recoilYaw(value) {
        entity.recoilYaw = Number(value) || 0;
      },
      get recoilPitch() {
        return Number(entity.recoilPitch) || 0;
      },
      set recoilPitch(value) {
        entity.recoilPitch = Number(value) || 0;
      },
      get shake() {
        return Number(entity.shake) || 0;
      },
      set shake(value) {
        entity.shake = Number(value) || 0;
      },
      get gunShake() {
        return Number(entity.gunShake) || 0;
      },
      set gunShake(value) {
        entity.gunShake = Number(value) || 0;
      },
      get kickPitch() {
        return Number(entity.kickPitch) || 0;
      },
      set kickPitch(value) {
        entity.kickPitch = Number(value) || 0;
      },
      get kickRoll() {
        return Number(entity.kickRoll) || 0;
      },
      set kickRoll(value) {
        entity.kickRoll = Number(value) || 0;
      },
      get kickPS() {
        return Number(entity.kickPS) || 0;
      },
      set kickPS(value) {
        entity.kickPS = Number(value) || 0;
      },
      get kickRS() {
        return Number(entity.kickRS) || 0;
      },
      set kickRS(value) {
        entity.kickRS = Number(value) || 0;
      }
    };
  }

  function actorProxy(entity) {
    return {
      _entity: entity,
      get pos() {
        return entityPosition(entity);
      },
      get team() {
        return 1;
      },
      get alive() {
        return isAlive(entity);
      },
      get e() {
        return { h: Number(entity.h) || 1.8 };
      },
      get box() {
        return entityBox(entity);
      },
      get name() {
        const raw = entity.name ?? entity.rawName ?? entity.displayName ?? entity.customName ?? entity.type ?? 'Target';
        return String(raw).replace(/\u00a7./g, '').slice(0, 64);
      },
      get type() {
        return entity.type || 'player';
      },
      get health() {
        const peerHealth = Number(entity.peer?.state?.health);
        if (Number.isFinite(peerHealth)) return peerHealth;

        const value = Number(entity.health);
        return Number.isFinite(value) ? value : 20;
      },
      get maxHealth() {
        const value = Number(entity.maxHealth ?? entity.maxHp);
        return Number.isFinite(value) && value > 0 ? value : 20;
      },
      get absorption() {
        const value = Number(entity.absorption);
        return Number.isFinite(value) ? value : 0;
      },
      get hurtTime() {
        const value = Number(entity.hurtTime);
        return Number.isFinite(value) ? value : 0;
      },
      get look() {
        return entity.look || null;
      },
      get isK9() {
        return false;
      }
    };
  }

  function cameraProxy() {
    return {
      get position() {
        const position = game?.renderer?.camPos;
        if (position) return vectorFrom(position);
        return vectorFrom([
          game?.player?.pos?.[0],
          Number(game?.player?.pos?.[1] || 0) + 1.62,
          game?.player?.pos?.[2]
        ]);
      },
      getWorldDirection(out = makeVector()) {
        if (game?.lookDir) {
          const direction = game.lookDir();
          return out.set(direction[0], direction[1], direction[2]);
        }
        const yaw = Number(game?.player?.yaw) || 0;
        const pitch = Number(game?.player?.pitch) || 0;
        const cos = Math.cos(pitch);
        return out.set(-Math.sin(yaw) * cos, Math.sin(pitch), -Math.cos(yaw) * cos);
      },
      project(point, out = point) {
        const matrix = game?.renderer?.vp;
        if (!matrix) {
          out.x = Infinity;
          out.y = Infinity;
          out.z = -2;
          return out;
        }
        const x = Number(point.x) || 0;
        const y = Number(point.y) || 0;
        const z = Number(point.z) || 0;
        const cx = matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12];
        const cy = matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13];
        const cz = matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14];
        const cw = matrix[3] * x + matrix[7] * y + matrix[11] * z + matrix[15];
        if (!Number.isFinite(cw) || Math.abs(cw) < 1e-8) {
          out.x = Infinity;
          out.y = Infinity;
          out.z = -2;
          out.w = cw;
          return out;
        }
        out.x = cx / cw;
        out.y = cy / cw;
        out.z = cz / cw;
        out.w = cw;
        return out;
      }
    };
  }

  function remoteActors(player) {
    const actors = [player];
    const seen = new Set();
    for (const entity of game?.entities || []) {
      if (!entity || entity === game.player || entity.dead || Number(entity.deathTime) > 0) {
        continue;
      }
      if (entity.type !== 'player' && entity.xzDummy !== true) {
        continue;
      }
      if (seen.has(entity)) continue;
      seen.add(entity);
      actors.push(actorProxy(entity));
    }
    return actors;
  }

  let renderPartial = 0;

  function ensureGfx() {
    if (gfx) return gfx;
    const render = (...args) => game.render(...args);
    gfx = { camera: cameraProxy(), render };
    const originalRender = game.render;
    gfx.render = (...args) => {
      if (typeof args[0] === 'number' && Number.isFinite(args[0])) {
        renderPartial = Math.max(0, Math.min(1, args[0]));
      }
      return originalRender.apply(game, args);
    };
    game.render = (...args) => gfx.render(...args);
    return gfx;
  }

  function installGameHooks() {
    const next = window.game;
    if (!next || next === hookedGame) return;
    game = next;
    hookedGame = next;
    gfx = null;
    ensureGfx();
  }

  function applyAutoFire() {
    if (!game?.mouseBtn) return;
    if (autoFireRequests.size) {
      game.mouseBtn[0] = true;
      game.mouseClicked0 = true;
    } else if (!game.rawMouse?.[0]) {
      game.mouseBtn[0] = false;
    }
  }

  function requestAutoFire(id, enabled) {
    if (typeof id !== 'string') return;
    if (enabled) autoFireRequests.add(id);
    else autoFireRequests.delete(id);
    applyAutoFire();
  }

  function rayAabb(ox, oy, oz, dx, dy, dz, minX, minY, minZ, maxX, maxY, maxZ, maxDistance) {
    let near = 0;
    let far = Number(maxDistance) || Infinity;
    const origin = [ox, oy, oz];
    const direction = [dx, dy, dz];
    const min = [minX, minY, minZ];
    const max = [maxX, maxY, maxZ];

    for (let axis = 0; axis < 3; axis++) {
      const o = origin[axis];
      const d = direction[axis];
      if (Math.abs(d) < 1e-9) {
        if (o < min[axis] || o > max[axis]) return null;
        continue;
      }
      let t1 = (min[axis] - o) / d;
      let t2 = (max[axis] - o) / d;
      if (t1 > t2) [t1, t2] = [t2, t1];
      if (t1 > near) near = t1;
      if (t2 < far) far = t2;
      if (near > far) return null;
    }
    return near >= 0 ? near : null;
  }

  const hudHeadCache = new Map();
  const hudHatCache = new Map();
  const hudHeadLoading = new Set();
  let lastTargetInfoAt = 0;
  let lastTargetInfoHiddenAt = 0;
  let lastHudHeadKey = '';
  let lastHudHeadTargetId = '';
  let lastHudHeadSentAt = 0;
  let lastHudHatKey = '';
  let lastHudHatTargetId = '';
  let lastHudHatSentAt = 0;
  let lastLevelInfoAt = 0;
  let lastLevelTick = -1;
  let lastLevelTickPos = null;
  let levelBps = 0;
  const levelBpsHistory = [];

  function cleanTargetName(entity) {
    const raw = entity?.name ?? entity?.rawName ?? entity?.displayName ?? entity?.customName ?? entity?.type ?? 'Target';
    return String(raw).replace(/\u00a7./g, '').slice(0, 64);
  }

  const INITIAL_SKIN = 'p:penguin';

  function targetSkin(actor) {
    const entity = actor?._entity;
    if (!entity) return INITIAL_SKIN;

    const own = entity.look?.skin || entity.skinId || (typeof entity.skin === 'string' ? entity.skin : null);
    if (own) return String(own);

    if (entity.xzDummy) {
      return 'p:scarecrow';
    }

    return INITIAL_SKIN;
  }

  function selfSkin(game) {
    try {
      const skins = portraitSkins();
      if (skins && typeof skins.mine === 'function') {
        const mine = skins.mine(game);
        if (mine && mine.skin) return String(mine.skin);
      }
    } catch {

    }

    return targetSkin({ _entity: game && game.player }) || INITIAL_SKIN;
  }

  function ensureHudHead(skin) {
    let skins = null;

    try {
      skins = typeof Skins !== 'undefined' ? Skins : window.Skins;
    } catch {

    }

    if (!skins) {
      try {
        skins = window.eval('Skins');
      } catch {

      }
    }

    function paint(key, source) {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 8;
        canvas.height = 8;
        const context = canvas.getContext('2d');
        if (!context) return;
        context.imageSmoothingEnabled = false;
        context.drawImage(source, 8, 8, 8, 8, 0, 0, 8, 8);
        hudHeadCache.set(key, canvas.toDataURL('image/png'));
        const hatCanvas = document.createElement('canvas');
        hatCanvas.width = 8;
        hatCanvas.height = 8;
        const hatContext = hatCanvas.getContext('2d');
        if (!hatContext) return;
        hatContext.imageSmoothingEnabled = false;
        hatContext.drawImage(source, 40, 8, 8, 8, 0, 0, 8, 8);
        hudHatCache.set(key, hatCanvas.toDataURL('image/png'));
      } catch {

      }
    }

    function load(key) {
      if (!key || hudHeadCache.has(key) || hudHeadLoading.has(key) || typeof skins?.load !== 'function') {
        return Promise.resolve();
      }

      hudHeadLoading.add(key);

      return Promise.resolve(skins.load(key)).then((source) => {
        paint(key, source);
      }).catch(() => {

      }).finally(() => {
        hudHeadLoading.delete(key);
      });
    }

    const wanted = String(skin || INITIAL_SKIN);

    return load(wanted).then(() => {
      if (hudHeadCache.has(wanted) || wanted === INITIAL_SKIN) {
        return;
      }

      return load(INITIAL_SKIN).then(() => {
        const face = hudHeadCache.get(INITIAL_SKIN);
        const hat = hudHatCache.get(INITIAL_SKIN);

        if (face) {
          hudHeadCache.set(wanted, face);
        }

        if (hat) {
          hudHatCache.set(wanted, hat);
        }
      });
    });
  }

  const PORTRAIT_W = 30;
  const PORTRAIT_H = 50;
  const PORTRAIT_OS = 2;
  const PW = PORTRAIT_W * PORTRAIT_OS;
  const PH = PORTRAIT_H * PORTRAIT_OS;
  let portraitRes = null;
  let portraitCanvas = null;
  let portraitCtx = null;
  let portraitPixels = null;
  let portraitBuffer = null;
  let portraitTarget = null;
  let portraitModel = '';
  let portraitAt = -Infinity;
  let portraitUrl = '';
  let lastPortraitSent = '';
  let lastPortraitTargetId = '';
  let lastPortraitSentAt = 0;
  let portraitError = '';

  function portraitEnsure() {
    if (portraitCanvas) return true;
    portraitCanvas = document.createElement('canvas');
    portraitCanvas.width = PW;
    portraitCanvas.height = PH;
    portraitCtx = portraitCanvas.getContext('2d');
    if (!portraitCtx) {
      portraitCanvas = null;
      return false;
    }
    portraitPixels = new Uint8Array(PW * PH * 4);
    portraitBuffer = portraitCtx.createImageData(PW, PH);
    return true;
  }

  function portraitSkins() {
    try {
      return typeof Skins !== 'undefined' ? Skins : window.Skins || null;
    } catch {
      return null;
    }
  }

  function portraitPreviewModel(g, e) {
    const r = g.renderer;
    const skins = portraitSkins();
    const player = (typeof Player === 'function' && e instanceof Player) || e.type === 'player';
    const dummy = e.xzDummy && g.world?.xzRange;
    let appearance = e;

    if (dummy) {
      appearance = { look: { skin: 'p:scarecrow', slim: false } };
    } else if (player && e !== g.player && !(e.look && e.look.skin)) {
      appearance = { look: { skin: INITIAL_SKIN, slim: false } };
    }

    const usePlayerSkin = (player || dummy) && !!skins;
    if (!usePlayerSkin && e.vm && typeof e.drawVM === 'function') {
      return { model: e.type, skin: null, player: false, vm: true };
    }
    const model = usePlayerSkin ? skins.modelOf(g, appearance) : e.T?.model;
    if (!model || !r.models?.[model]) return null;
    const skin = usePlayerSkin ? skins.texOf(g, appearance) :
      (typeof e.skin === 'function' ? e.skin(r) : e.T?.tex ?? model);
    return { model, skin, player, dummy };
  }

  function portraitFbo(r) {
    if (portraitRes && portraitRes.renderer === r && !portraitRes.gl.isContextLost()) return portraitRes;
    if (portraitRes) portraitDestroy();
    const gl = r.gl;
    if (!gl || gl.isContextLost()) return null;
    const lastDraw = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING);
    const lastRead = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
    const lastTexture = gl.getParameter(gl.TEXTURE_BINDING_2D);
    const lastRb = gl.getParameter(gl.RENDERBUFFER_BINDING);
    const fb = gl.createFramebuffer();
    const texture = gl.createTexture();
    const depth = gl.createRenderbuffer();
    let ok = false;
    try {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, PW, PH);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, PW, PH);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
      ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    } finally {
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, lastDraw);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, lastRead);
      gl.bindTexture(gl.TEXTURE_2D, lastTexture);
      gl.bindRenderbuffer(gl.RENDERBUFFER, lastRb);
      r.texEp = -1;
      if (!ok) {
        gl.deleteFramebuffer(fb);
        gl.deleteTexture(texture);
        gl.deleteRenderbuffer(depth);
      }
    }
    if (!ok) return null;
    portraitRes = { renderer: r, gl, fb, texture, depth };
    return portraitRes;
  }

  function portraitDestroy() {
    if (!portraitRes) return;
    const res = portraitRes;
    portraitRes = null;
    if (!res.gl.isContextLost()) {
      res.gl.deleteFramebuffer(res.fb);
      res.gl.deleteTexture(res.texture);
      res.gl.deleteRenderbuffer(res.depth);
    }
  }

  function portraitRender(g, e, now) {
    const r = g.renderer;
    if (!r || !r.gl || typeof M4 === 'undefined') {
      portraitUrl = '';
      return;
    }
    const desc = portraitPreviewModel(g, e);
    if (!desc) {
      portraitUrl = '';
      portraitModel = '';
      return;
    }
    const targetChanged = portraitTarget !== e || portraitModel !== desc.model;

    if (targetChanged) {
      portraitUrl = '';
    } else if (now - portraitAt < 175) {
      return;
    }

    portraitTarget = e;
    portraitAt = now;
    portraitModel = desc.model;
    const fbo = portraitFbo(r);
    if (!fbo) return;
    const gl = fbo.gl;
    const states = [gl.SCISSOR_TEST, gl.DEPTH_TEST, gl.CULL_FACE, gl.BLEND, gl.STENCIL_TEST, gl.RASTERIZER_DISCARD].map((k) => [k, gl.isEnabled(k)]);
    const old = {
      draw: gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),
      read: gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),
      viewport: gl.getParameter(gl.VIEWPORT),
      clear: gl.getParameter(gl.COLOR_CLEAR_VALUE),
      depthClear: gl.getParameter(gl.DEPTH_CLEAR_VALUE),
      depthMask: gl.getParameter(gl.DEPTH_WRITEMASK),
      depthFunc: gl.getParameter(gl.DEPTH_FUNC),
      depthRange: gl.getParameter(gl.DEPTH_RANGE),
      mask: gl.getParameter(gl.COLOR_WRITEMASK),
      program: gl.getParameter(gl.CURRENT_PROGRAM),
      vao: gl.getParameter(gl.VERTEX_ARRAY_BINDING),
      tex: gl.getParameter(gl.ACTIVE_TEXTURE),
      fx: r.fxOn,
      vp: r.vp,
      cam: r.camPos,
      rec: r.shRec,
      recOnly: r.shRecOnly
    };
    const vp = M4.create();
    const m = M4.create();
    M4.ortho(vp, -1.0, 0.5, -0.3, 2.2, -12, 12);
    const turn = Math.atan(-178 / 40);
    const bodyYaw = turn * 20 * Math.PI / 180;
    const headYaw = turn * 40 * Math.PI / 180 - bodyYaw;
    const pose = { head: { rx: 0, ry: headYaw } };
    M4.rotY(m, Math.PI + bodyYaw);
    const nativeScale = desc.player || desc.dummy ? 0.9375 : desc.vm ? e.renderScale(1) : (Number(e.T?.scale) || 1) * (e.baby ? 0.5 : 1);
    M4.scale(m, nativeScale, nativeScale, nativeScale);
    const light = [1, 1];
    const environment = { tick: g.tickCount, day: 1, fogNear: 1e8, fogFar: 2e8, fogColor: [0, 0, 0], nightTint: [1, 1, 1] };
    try {
      r.fxOn = false;
      r.vp = vp;
      r.camPos = [0, 0, 0];
      r.shRec = null;
      r.shRecOnly = false;
      r.texEp = -1;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.fb);
      gl.viewport(0, 0, PW, PH);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
      gl.readBuffer(gl.COLOR_ATTACHMENT0);
      for (const [k] of states) gl.disable(k);
      gl.enable(gl.DEPTH_TEST);
      gl.depthRange(0, 1);
      gl.colorMask(true, true, true, true);
      gl.depthMask(true);
      gl.depthFunc(gl.LESS);
      gl.clearColor(0, 0, 0, 0);
      gl.clearDepth(1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (desc.vm) {
        const view = Object.assign(Object.create(e), { headYaw, pitch: 0, limbAmt: 0 });
        view.drawVM(g, r, m, 1, environment, light, null);
      } else {
        const item = e.inv?.held ?? e.hand ?? (e.heldId == null ? null : { id: e.heldId, count: 1, dmg: 0 });
        const off = e.inv?.slots?.[40] ?? e.offhand ?? null;
        const attach = typeof g.heldAttach === 'function' ? g.heldAttach(e, desc.model, item, off, light, environment) : null;
        r.drawModel(desc.model, desc.skin, m, pose, light, environment, { vp, attach, inv: true });
        const armor = desc.player ? e.inv?.slots?.slice(36, 40) : e.armorItems;
        if (armor?.some(Boolean) && g.drawArmor) {
          g.drawArmor(armor, m, pose, light, environment, { vp, inv: true, baby: !!e.baby });
        }
      }
      gl.readPixels(0, 0, PW, PH, gl.RGBA, gl.UNSIGNED_BYTE, portraitPixels);
      for (let row = 0; row < PH; row += 1) {
        portraitBuffer.data.set(portraitPixels.subarray((PH - 1 - row) * PW * 4, (PH - row) * PW * 4), row * PW * 4);
      }
      portraitCtx.putImageData(portraitBuffer, 0, 0);
      portraitUrl = portraitCanvas.toDataURL('image/png');
    } catch (err) {
      const text = String(err);
      if (portraitError !== text) {
        portraitError = text;
      }
    } finally {
      r.fxOn = old.fx;
      r.vp = old.vp;
      r.camPos = old.cam;
      r.shRec = old.rec;
      r.shRecOnly = old.recOnly;
      r.texEp = -1;
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, old.draw);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, old.read);
      gl.viewport(old.viewport[0], old.viewport[1], old.viewport[2], old.viewport[3]);
      gl.clearColor(old.clear[0], old.clear[1], old.clear[2], old.clear[3]);
      gl.clearDepth(old.depthClear);
      gl.depthMask(old.depthMask);
      gl.depthFunc(old.depthFunc);
      gl.depthRange(old.depthRange[0], old.depthRange[1]);
      gl.colorMask(old.mask[0], old.mask[1], old.mask[2], old.mask[3]);
      for (const [k, on] of states) {
        if (on) gl.enable(k);
        else gl.disable(k);
      }
      gl.useProgram(old.program);
      gl.bindVertexArray(old.vao);
      gl.activeTexture(old.tex);
    }
  }

  let selfPing = 0;
  let selfPingSeq = 0;
  let selfPingAt = 0;
  const selfPings = new Map();

  let rtcRtt = 0;
  let rtcRttAt = 0;

  function openSocketOrigin() {
    for (const socket of liveSockets) {
      try {
        if (socket && socket.readyState === 1 && socket.url) {
          const url = new URL(socket.url);
          const scheme = url.protocol === 'wss:' ? 'https:' : url.protocol === 'ws:' ? 'http:' : url.protocol;

          return scheme + '//' + url.host;
        }
      } catch {

      }
    }

    return '';
  }

  function online() {
    if (openSocketOrigin()) {
      return true;
    }

    try {
      if (game?.net) {
        return true;
      }
    } catch {

    }

    return rtcRtt > 0 && performance.now() - rtcRttAt < 15000;
  }

  function hookRtcStats() {
    try {
      const RTC = window.RTCPeerConnection || window.webkitRTCPeerConnection;

      if (!RTC || !RTC.prototype || RTC.prototype.__riseRtt) {
        return;
      }

      const original = RTC.prototype.getStats;

      if (typeof original !== 'function') {
        return;
      }

      const read = (report) => {
        try {
          const entries = [];

          if (report && typeof report.forEach === 'function') {
            report.forEach((value) => entries.push(value));
          }

          for (const entry of entries) {
            if (!entry || entry.type !== 'candidate-pair') {
              continue;
            }

            if (!(entry.nominated || entry.selected) || entry.state !== 'succeeded') {
              continue;
            }

            const value = Number(entry.currentRoundTripTime);

            if (Number.isFinite(value) && value > 0) {
              rtcRtt = Math.max(1, Math.round(value * 1000));
              rtcRttAt = performance.now();
            }
          }
        } catch {

        }

        return report;
      };

      RTC.prototype.getStats = function riseRttStats(...args) {
        const result = original.apply(this, args);

        if (result && typeof result.then === 'function') {
          return result.then(read);
        }

        return read(result);
      };

      RTC.prototype.__riseRtt = true;
    } catch {

    }
  }

  function hookPong() {
    hookRtcStats();
    try {
      const NetClient = window.NetClient;

      if (!NetClient || !NetClient.prototype || NetClient.prototype.__risePong) {
        return;
      }

      const original = NetClient.prototype.onMessage;

      if (typeof original !== 'function') {
        return;
      }

      NetClient.prototype.onMessage = function risePong(message) {
        try {
          if (message && message.t === 'pong') {
            const at = selfPings.get(message.i);

            if (at) {
              selfPings.delete(message.i);
              selfPing = Math.max(1, Math.round(performance.now() - at));
            }
          }
        } catch {

        }

        return original.apply(this, arguments);
      };

      NetClient.prototype.__risePong = true;
    } catch {

    }
  }

  let httpPing = 0;
  let httpPingAt = 0;
  let httpPingBusy = false;

  function baseUrl() {
    const origin = openSocketOrigin();

    if (origin) {
      return origin;
    }

    try {
      if (typeof RoomService !== 'undefined' && RoomService && typeof RoomService.base === 'function') {
        const base = RoomService.base();

        if (base) {
          return String(base);
        }
      }
    } catch {

    }

    try {
      return location.origin;
    } catch {

    }

    return '';
  }

  function httpPingTick(now) {
    if (httpPingBusy || now - httpPingAt < 4000) {
      return;
    }

    if (!online()) {
      return;
    }

    const base = baseUrl();

    if (!base) {
      return;
    }

    httpPingAt = now;
    httpPingBusy = true;

    const url = base.replace(/\/+$/, '') + '/favicon.ico?_rise=' + Math.floor(now);
    const started = performance.now();

    try {
      fetch(url, { cache: 'no-store', mode: 'no-cors', credentials: 'omit' })
        .then(() => {
          httpPing = Math.max(1, Math.round(performance.now() - started));
        })
        .catch(() => {

        })
        .then(() => {
          httpPingBusy = false;
        });
    } catch {
      httpPingBusy = false;
    }
  }

  function pingTick(now) {
    try {
      const net = game?.net;

      if (!net || typeof net.send !== 'function') {
        return;
      }

      if (!net.ws || net.ws.readyState !== 1) {
        return;
      }

      if (now - selfPingAt < 3000) {
        return;
      }

      selfPingAt = now;

      const id = ++selfPingSeq;

      selfPings.set(id, now);

      if (selfPings.size > 8) {
        selfPings.delete(selfPings.keys().next().value);
      }

      net.send({ t: 'ping', i: id });
    } catch {

    }
  }

  function samplePing() {
    let net = null;
    let serverNet = null;

    try {
      net = window.XZE?.R?.net || null;
    } catch {

    }

    try {
      serverNet = game?.net || null;
    } catch {

    }

    if (!online()) {
      return 0;
    }

    try {
      const telemetry = typeof Telemetry !== 'undefined' ? Telemetry : null;

      if (telemetry && Array.isArray(telemetry.rtt) && telemetry.rtt.length) {
        const last = Number(telemetry.rtt[telemetry.rtt.length - 1]);

        if (Number.isFinite(last) && last > 0) {
          return Math.max(1, Math.round(last));
        }
      }
    } catch {

    }

    if (selfPing > 0) {
      return selfPing;
    }

    if (rtcRtt > 0 && performance.now() - rtcRttAt < 15000) {
      return rtcRtt;
    }

    if (net) {
      if (Number.isFinite(net.latAll) && net.latAll > 0) {
        return Math.max(1, Math.round(net.latAll));
      }

      const lat = net.lat;

      if (lat && typeof lat === 'object') {
        const values = Object.values(lat).filter((value) => Number.isFinite(value) && value > 0);

        if (values.length) {
          return Math.max(1, Math.round(values.reduce((sum, value) => sum + value, 0) / values.length));
        }
      }
    }

    if (httpPing > 0) {
      return httpPing;
    }

    return 0;
  }
  function postLevelInfo(now) {
    try {
      if (window.parent === window) return;

      if (now - lastLevelInfoAt < 33) return;
      lastLevelInfoAt = now;

      const player = game?.player;
      const position = player?.pos;
      let x = null;
      let y = null;
      let z = null;
      let bps = 0;
      let averageBps = 0;

      if (position && Number.isFinite(Number(position[0]))) {
        x = Number(position[0]);
        y = Number(position[1]);
        z = Number(position[2]);

        const tick = Number(game?.tickCount);

        if (Number.isFinite(tick)) {
          if (lastLevelTickPos && tick !== lastLevelTick) {
            const tickDelta = Math.max(1, tick - lastLevelTick);
            const distance = Math.hypot(x - lastLevelTickPos[0], z - lastLevelTickPos[2]);
            levelBps = distance / tickDelta * 20;
            levelBpsHistory.push({ at: now, bps: levelBps });

            while (levelBpsHistory.length && now - levelBpsHistory[0].at > 1000) {
              levelBpsHistory.shift();
            }
          }

          lastLevelTick = tick;
          lastLevelTickPos = [x, y, z];
          bps = levelBps;
        } else if (lastLevelTickPos) {
          const elapsed = Math.max(0.001, Math.min(0.5, (now - lastLevelInfoAt) / 1000));
          const distance = Math.hypot(x - lastLevelTickPos[0], z - lastLevelTickPos[2]);
          bps = distance / elapsed;
          lastLevelTickPos = [x, y, z];
        } else {
          lastLevelTickPos = [x, y, z];
        }

        if (levelBpsHistory.length) {
          let total = 0;

          for (const sample of levelBpsHistory) {
            total += sample.bps;
          }

          averageBps = total / levelBpsHistory.length;
        }
      } else {
        lastLevelTick = -1;
        lastLevelTickPos = null;
        levelBps = 0;
        levelBpsHistory.length = 0;
      }

      let seed = null;
      let raid = false;

      try {
        const z = window.XZE;
        const R = z?.R;

        if (R && R.st === 'play' && R.seed != null) {
          seed = String(R.seed);
        }

        
        if (z && typeof z.inRaid === 'function') {
          raid = Boolean(z.inRaid(game));
        } else {
          raid = Boolean(R && R.st === 'play' && (R.raid === true || R.mode === 'raid'));
        }
      } catch {

      }

      hookPong();
      pingTick(now);
      httpPingTick(now);

      const ping = samplePing();

      
      
      const inGame = Boolean(game && game.state === 'play') && !isMenuScreen(game.ui?.screen);
      const fps = Math.max(0, Math.round(Number(game?.fps) || 0));
      const payload = { inGame, x, y, z, fps, bps, averageBps, ping, seed, raid };

      window.__RISE_HOST_LEVEL__ = payload;

      window.parent.postMessage({
        channel: 'rise-levelinfo',
        type: 'state',
        inGame,
        x,
        y,
        z,
        fps,
        bps,
        averageBps,
        ping,
        seed,
        raid
      }, PARENT_ORIGIN);
    } catch {

    }
  }

  const nameTagPoint = { x: 0, y: 0, z: 0 };
  const nameTagCorners = Array.from({ length: 8 }, () => [0, 0, 0]);

  let nameTagConfig = { enabled: false, player: true, invisibles: false, animals: false, mobs: false, teammates: true };
  let lastNameTagsAt = 0;

  function nameTagBox(actor, camera, forward) {
    const box = Array.isArray(actor.box) && actor.box.length >= 6 ? actor.box : null;
    const height = Number(actor.e?.h) > 0.2 ? Number(actor.e.h) : 1.8;
    const x = Number(actor.pos.x) || 0;
    const y = Number(actor.pos.y) || 0;
    const z = Number(actor.pos.z) || 0;
    const minX = box ? box[0] : x - 0.35;
    const minY = box ? box[1] : y + 0.01;
    const minZ = box ? box[2] : z - 0.35;
    const maxX = box ? box[3] : x + 0.35;
    const maxY = box ? box[4] : y + height + 0.02;
    const maxZ = box ? box[5] : z + 0.35;
    const point = actor.pos.clone();
    const width = Number(window.innerWidth) || 1;
    const heightPx = Number(window.innerHeight) || 1;

    nameTagCorners[0][0] = minX; nameTagCorners[0][1] = minY; nameTagCorners[0][2] = minZ;
    nameTagCorners[1][0] = minX; nameTagCorners[1][1] = minY; nameTagCorners[1][2] = maxZ;
    nameTagCorners[2][0] = minX; nameTagCorners[2][1] = maxY; nameTagCorners[2][2] = minZ;
    nameTagCorners[3][0] = minX; nameTagCorners[3][1] = maxY; nameTagCorners[3][2] = maxZ;
    nameTagCorners[4][0] = maxX; nameTagCorners[4][1] = minY; nameTagCorners[4][2] = minZ;
    nameTagCorners[5][0] = maxX; nameTagCorners[5][1] = minY; nameTagCorners[5][2] = maxZ;
    nameTagCorners[6][0] = maxX; nameTagCorners[6][1] = maxY; nameTagCorners[6][2] = minZ;
    nameTagCorners[7][0] = maxX; nameTagCorners[7][1] = maxY; nameTagCorners[7][2] = maxZ;

    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;

    for (let index = 0; index < 8; index += 1) {
      const corner = nameTagCorners[index];

      point.set(corner[0], corner[1], corner[2]);

      const dx = point.x - camera.position.x;
      const dy = point.y - camera.position.y;
      const dz = point.z - camera.position.z;

      if (dx * forward.x + dy * forward.y + dz * forward.z <= 0.06) {
        return null;
      }

      point.project(camera);

      if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
        return null;
      }

      const screenX = (point.x * 0.5 + 0.5) * width;
      const screenY = (-point.y * 0.5 + 0.5) * heightPx;

      if (screenX < left) left = screenX;
      if (screenX > right) right = screenX;
      if (screenY < top) top = screenY;
      if (screenY > bottom) bottom = screenY;
    }

    if (!Number.isFinite(left) || !Number.isFinite(top) || right - left < 1 || bottom - top < 2) {
      return null;
    }

    return { x: left, y: top, w: right - left, h: bottom - top };
  }

  function postNameTags(now) {
    try {
      if (window.parent === window) {
        return;
      }

      if (!nameTagConfig.enabled) {
        window.__RISE_HOST_NAMETAGS__ = null;
        return;
      }

      lastNameTagsAt = now;

      const list = [];
      const width = Number(window.innerWidth) || 0;
      const height = Number(window.innerHeight) || 0;
      const renderer = game?.renderer;
      const vp = renderer && renderer.vp ? Array.from(renderer.vp) : null;

      if (game?.state === 'play') {
        const gh = getGH();
        const camera = gh?.debug?.gfx?.camera;
        const player = gh?.debug?.player;
        const actors = gh?.debug?.match?.actors;

        if (camera && player?.pos && Array.isArray(actors)) {
          const forward = player.pos.clone();

          camera.getWorldDirection(forward);

          for (const actor of actors) {
            if (!actor?.pos || actor === player) {
              continue;
            }

            const type = String(actor.type || 'player');
            const isPlayer = type === 'player' || actor._entity?.xzDummy === true;
            const isAnimal = !isPlayer && /^(pig|cow|sheep|chicken|rabbit|horse|cat|wolf|fox|bee|turtle|frog|axolotl|panda|parrot|bat|squid|dolphin|cod|salmon|goat|camel)$/.test(type);

            const bounds = Array.isArray(actor.box) && actor.box.length >= 6 ? actor.box : null;
            const ax = Number(actor.pos.x) || 0;
            const ay = Number(actor.pos.y) || 0;
            const az = Number(actor.pos.z) || 0;
            const ah = Number(actor.e?.h) > 0.2 ? Number(actor.e.h) : 1.8;

            list.push({
              name: String(actor.name || ''),
              box: bounds
                ? [bounds[0], bounds[1], bounds[2], bounds[3], bounds[4], bounds[5]]
                : [ax - 0.35, ay + 0.01, az - 0.35, ax + 0.35, ay + ah + 0.02, az + 0.35],
              hp: Number(actor.health) || 0,
              maxHp: Math.max(1, Number(actor.maxHealth) || 20),
              alive: actor.alive !== false,
              invis: actor._entity?.invisible === true,
              kind: isPlayer ? 'player' : isAnimal ? 'animal' : 'mob',
              mate: Number(actor.team) === Number(player.team),
              boost: Boolean(actor._entity?.effects?.damageBoost || actor._entity?.boost === true)
            });
          }
        }
      }

      window.__RISE_HOST_NAMETAGS__ = { vp, w: width, h: height, actors: list, t: now };
    } catch {

    }
  }
  window.__riseCollectNameTags = () => postNameTags(performance.now());
  function postTargetInfo(now) {
    if (window.parent === window) return;

    if (now - lastTargetInfoAt < 33) return;
    lastTargetInfoAt = now;

    const ui = game && game.ui;
    const screen = ui && ui.screen;
    const chatScreen = Boolean(
      screen &&
      (screen.isChat === true || /ChatScreen$/.test(String(screen.constructor && screen.constructor.name || '')))
    );

    if (game && game.state === 'play' && game.player && chatScreen) {
      const player = game.player;
      let selfName = '';

      try {
        if (typeof Account !== 'undefined' && Account && Account.loggedIn && Account.name) {
          selfName = String(Account.name);
        }
      } catch {

      }

      if (!selfName) {
        selfName = String(game.playerName || (game.settings && game.settings.netName) || 'Player');
      }

      const skin = selfSkin(game);
      const headKey = skin || INITIAL_SKIN;
      const targetId = 'self';
      ensureHudHead(skin);
      const head = hudHeadCache.get(headKey) || hudHeadCache.get(skin) || null;
      let sendHead = null;

      if (head && (headKey !== lastHudHeadKey || targetId !== lastHudHeadTargetId || now - lastHudHeadSentAt > 2000)) {
        sendHead = head;
        lastHudHeadKey = headKey;
        lastHudHeadTargetId = targetId;
        lastHudHeadSentAt = now;
      }

      const hat = hudHatCache.get(headKey) || hudHatCache.get(skin) || null;
      let sendHat = null;

      if (hat && (headKey !== lastHudHatKey || targetId !== lastHudHatTargetId || now - lastHudHatSentAt > 2000)) {
        sendHat = hat;
        lastHudHatKey = headKey;
        lastHudHatTargetId = targetId;
        lastHudHatSentAt = now;
      }

      if (portraitEnsure()) {
        portraitRender(game, player, now);
      }

      let sendPortrait = null;

      if (portraitUrl && (portraitUrl !== lastPortraitSent || targetId !== lastPortraitTargetId || now - lastPortraitSentAt > 2000)) {
        sendPortrait = portraitUrl;
        lastPortraitSent = portraitUrl;
        lastPortraitTargetId = targetId;
        lastPortraitSentAt = now;
      }

      const health = Number(player.health) || 0;
      const maxHealth = Number(player.maxHealth) || 20;
      const preview = {
        hasTarget: true,
        preview: true,
        at: now,
        distance: 0,
        portrait: sendPortrait,
        id: 'self',
        name: selfName,
        health,
        healthKnown: true,
        maxHealth,
        localHealth: health,
        absorption: Number(player.absorption) || 0,
        hurtTime: 0,
        hurtD6: 0,
        headKey,
        head: sendHead,
        hat: sendHat,
        status: 'Winning'
      };

      window.__RISE_HOST_TARGET_INFO__ = preview;
      lastTargetInfoHiddenAt = 0;
      return;
    }

    const actor = window.RiseAuraTarget;
    const targetAt = Number(window.RiseAuraTargetAt) || 0;
    const fresh = Boolean(
      actor &&
      game?.state === 'play' &&
      !game.ui?.screen &&
      now - targetAt < 500
    );

    if (!fresh) {
      if (now - lastTargetInfoHiddenAt < 120) return;
      lastTargetInfoHiddenAt = now;
      const hidden = {
        hasTarget: false
      };

      window.__RISE_HOST_TARGET_INFO__ = hidden;
      return;
    }

    lastTargetInfoHiddenAt = 0;
    const entity = actor._entity;
    const skin = targetSkin(actor);
    const headKey = skin || 'default';
    const targetId = String(entity?.id ?? entity?.runtimeId ?? entity?.name ?? headKey);
    ensureHudHead(skin);

    const head = hudHeadCache.get(headKey) || hudHeadCache.get(skin) || null;
    let sendHead = null;

    if (head && (headKey !== lastHudHeadKey || targetId !== lastHudHeadTargetId || now - lastHudHeadSentAt > 2000)) {
      sendHead = head;
      lastHudHeadKey = headKey;
      lastHudHeadTargetId = targetId;
      lastHudHeadSentAt = now;
    }

    const hat = hudHatCache.get(headKey) || hudHatCache.get(skin) || null;
    let sendHat = null;

    if (hat && (headKey !== lastHudHatKey || targetId !== lastHudHatTargetId || now - lastHudHatSentAt > 2000)) {
      sendHat = hat;
      lastHudHatKey = headKey;
      lastHudHatTargetId = targetId;
      lastHudHatSentAt = now;
    }

    if (portraitEnsure()) {
      portraitRender(game, entity, now);
    }

    let sendPortrait = null;

    if (portraitUrl && (portraitUrl !== lastPortraitSent || targetId !== lastPortraitTargetId || now - lastPortraitSentAt > 2000)) {
      sendPortrait = portraitUrl;
      lastPortraitSent = portraitUrl;
      lastPortraitTargetId = targetId;
      lastPortraitSentAt = now;
    }

    const health = Number(actor.health);
    const maxHealth = Number(actor.maxHealth) || 20;
    const healthKnown = Number.isFinite(Number(entity?.peer?.state?.health)) ||
      Number.isFinite(Number(entity?.health));
    const localHealth = Number(game?.player?.health) || 0;
    let distance = 0;

    try {
      const gh = getGH();
      const pa = gh?.debug?.player?.pos;
      const ta = actor?.pos;

      if (pa && ta) {
        distance = Math.hypot(Number(ta.x) - Number(pa.x), Number(ta.y) - Number(pa.y), Number(ta.z) - Number(pa.z)) || 0;
      }
    } catch {

    }

    const payload = {
      hasTarget: true,
      at: now,
      distance,
      portrait: sendPortrait,
      id: targetId,
      name: cleanTargetName(entity),
      health: Number.isFinite(health) ? health : maxHealth,
      healthKnown,
      maxHealth,
      localHealth,
      absorption: Number(actor.absorption) || 0,
      hurtTime: Number(actor.hurtTime) || 0,
      hurtD6: Number(actor.hurtTime) > 0 ? (Number(actor.hurtTime) - renderPartial) * 0.5 : 0,
      headKey,
      head: sendHead,
      hat: sendHat,
      status: localHealth >= health ? 'Winning' : 'Losing'
    };

    window.__RISE_HOST_TARGET_INFO__ = payload;
  }

  function projectBoxFrame(box, vp, vw, vh) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (let i = 0; i < 8; i += 1) {
      const x = box[i & 1 ? 3 : 0];
      const y = box[i & 2 ? 4 : 1];
      const z = box[i & 4 ? 5 : 2];
      const cx = vp[0] * x + vp[4] * y + vp[8] * z + vp[12];
      const cy = vp[1] * x + vp[5] * y + vp[9] * z + vp[13];
      const cz = vp[2] * x + vp[6] * y + vp[10] * z + vp[14];
      const cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];

      if (!(cw > 1e-6)) continue;

      const nz = cz / cw;

      if (!(nz >= -1 && nz <= 1)) continue;

      const sx = ((cx / cw) * 0.5 + 0.5) * vw;
      const sy = (-(cy / cw) * 0.5 + 0.5) * vh;

      if (sx < minX) minX = sx;
      if (sx > maxX) maxX = sx;
      if (sy < minY) minY = sy;
      if (sy > maxY) maxY = sy;
    }

    if (!(maxX > minX) || !(maxY > minY)) return null;

    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  }

  function postTargetScreen(now) {
    if (window.parent === window) return;

    const actor = window.RiseAuraTarget;
    const targetAt = Number(window.RiseAuraTargetAt) || 0;
    const fresh = Boolean(
      actor &&
      game?.state === 'play' &&
      !game.ui?.screen &&
      now - targetAt < 500
    );

    if (!fresh) {
      window.__RISE_HOST_TARGET_SCREEN__ = null;
      return;
    }

    const vp = game?.renderer?.vp;
    const entity = actor._entity;

    if (!vp || !entity) {
      window.__RISE_HOST_TARGET_SCREEN__ = null;
      return;
    }

    let ix = Number(actor.pos?.x) || 0;
    let iy = Number(actor.pos?.y) || 0;
    let iz = Number(actor.pos?.z) || 0;

    if (typeof entity.ipos === 'function') {
      const ip = entity.ipos(renderPartial);

      if (ip && ip.length >= 3 && Number.isFinite(ip[0]) && Number.isFinite(ip[1]) && Number.isFinite(ip[2])) {
        ix = ip[0];
        iy = ip[1];
        iz = ip[2];
      }
    }

    const width = Math.max(0.1, Number(entity.w) || 0.6);
    const height = Math.max(0.2, Number(entity.h) || 1.8);
    const half = (width + 0.14) / 2;
    const tall = height + (entity.sneaking ? -0.1 : 0.2) + 0.01;
    const box = [ix - half, iy, iz - half, ix + half, iy + tall, iz + half];
    const vw = Number(window.innerWidth) || 1;
    const vh = Number(window.innerHeight) || 1;
    const screen = projectBoxFrame(box, vp, vw, vh);
    const id = String(entity?.id ?? entity?.runtimeId ?? entity?.name ?? (targetSkin(actor) || 'default'));

    window.__RISE_HOST_TARGET_SCREEN__ = { at: now, id, screen };
  }

  function postInputState(now) {
    if (window.parent === window) {
      return;
    }

    const keys = game?.keys || {};
    const playing = Boolean(game?.state === 'play') && !isMenuScreen(game?.ui?.screen);
    const w = Boolean(keys.KeyW || keys.w || keys.ArrowUp);
    const a = Boolean(keys.KeyA || keys.a || keys.ArrowLeft);
    const s = Boolean(keys.KeyS || keys.s || keys.ArrowDown);
    const d = Boolean(keys.KeyD || keys.d || keys.ArrowRight);
    const space = Boolean(keys.Space || keys[' '] || keys.space);

    window.__RISE_HOST_INPUT__ = {
      w: playing && w,
      a: playing && a,
      s: playing && s,
      d: playing && d,
      space: playing && space,
      playing
    };
  }

  function runFrame(now) {
    const dt = lastFrameAt ? Math.min(0.1, Math.max(0, (now - lastFrameAt) / 1000)) : 1 / 60;
    lastFrameAt = now;

    try {
      const allowed = Boolean(game && game.state === 'play' && game.player && !(game.ui && game.ui.screen));
      const root = document.documentElement;

      if (root) {
        const attr = allowed ? '1' : '0';

        if (root.getAttribute('data-rise-hotkeys') !== attr) {
          root.setAttribute('data-rise-hotkeys', attr);
        }
      }
    } catch {

    }

    postLevelInfo(now);
    postTargetInfo(now);
    postTargetScreen(now);
    postInputState(now);

    if (game?.state === 'play' && !game.ui?.screen) {
      for (const callback of frameCallbacks) {
        try {
          callback(dt);
        } catch {

        }
      }
    }
    requestAnimationFrame(runFrame);
  }

  function getGH() {
    if (!game || !isAlive(game.player)) return null;
    const player = playerProxy(game.player);
    return {
      ready: true,
      G: { state: game.state === 'play' ? 'playing' : game.state },
      debug: {
        gfx: ensureGfx(),
        player,
        match: { actors: remoteActors(player) }
      }
    };
  }

  function getContext() {
    if (!game || !isAlive(game.player)) return null;
    const player = playerProxy(game.player);
    return {
      player,
      camera: cameraProxy(),
      input: {
        mx: 0,
        my: 0,
        held(name) {
          if (name === 'Mouse2') return Boolean(game.mouseBtn?.[2]);
          if (name === 'Mouse0') return Boolean(game.mouseBtn?.[0]);
          return Boolean(game.keys?.[name]);
        }
      },
      actors: remoteActors(player)
    };
  }

  function onConfig(channel, callback) {
    if (typeof channel !== 'string' || typeof callback !== 'function') return;
    let handlers = configHandlers.get(channel);
    if (!handlers) configHandlers.set(channel, handlers = new Set());
    handlers.add(callback);
  }

  function onBeforePlayerUpdate(callback) {
    if (typeof callback === 'function') frameCallbacks.push(callback);
    installGameHooks();
  }

  function onBeforeArsenalUpdate(callback) {
    if (typeof callback === 'function') frameCallbacks.push(callback);
    installGameHooks();
  }

  function isEnemy(actor, player) {
    return Boolean(
      actor &&
      player &&
      actor !== player &&
      actor._entity !== game?.player &&
      actor._entity?.xzMate !== true &&
      actor.alive !== false
    );
  }

  function headPoint(actor, out = makeVector()) {
    const entity = actor?._entity;
    if (!entity) return out.set(0, 0, 0);

    const head = headBox(actor);
    if (head) {
      return out.set(
        (head[0] + head[3]) * 0.5,
        (head[1] + head[4]) * 0.5,
        (head[2] + head[5]) * 0.5
      );
    }

    const aim = entityAimPoint(entity);
    return out.set(aim.x, aim.y, aim.z);
  }

  function headBox(actor) {
    const entity = actor?._entity;
    if (!entity) return null;

    const box = entityBox(entity);
    const position = entityPosition(entity);
    const height = Math.max(0.2, Number(entity?.h) || 1.8);

    let minX;
    let minY;
    let minZ;
    let maxX;
    let maxY;
    let maxZ;

    if (box) {
      [minX, minY, minZ, maxX, maxY, maxZ] = box;
    } else {
      const half = 0.3;
      minX = position.x - half;
      minZ = position.z - half;
      maxX = position.x + half;
      maxZ = position.z + half;
      minY = position.y;
      maxY = position.y + height;
    }

    const width = maxX - minX;
    const depth = maxZ - minZ;
    const halfWidth = Math.min(0.25, width * 0.5);
    const halfDepth = Math.min(0.25, depth * 0.5);
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    const headMinY = Math.max(minY, maxY - 0.4);

    return [
      cx - halfWidth,
      headMinY,
      cz - halfDepth,
      cx + halfWidth,
      maxY,
      cz + halfDepth
    ];
  }

  function worldLineClear(origin, end) {
    if (!game?.raycast) return true;
    const dx = end.x - origin.x;
    const dy = end.y - origin.y;
    const dz = end.z - origin.z;
    const distance = Math.hypot(dx, dy, dz);
    if (distance < 0.01) return true;
    try {
      const hit = game.raycast(
        [origin.x, origin.y, origin.z],
        [dx / distance, dy / distance, dz / distance],
        distance,
        false,
        true
      );
      return !hit || Number(hit.t) >= distance - 0.1;
    } catch {
      return true;
    }
  }

  const bridge = {
    game: 'potatoepic',
    active: true,
    onConfig,
    onBeforePlayerUpdate,
    onBeforeArsenalUpdate,
    requestAutoFire,
    rayAabb,
    getContext,
    getGH,
    isEnemy,
    headPoint,
    headBox,
    worldLineClear,
    getFeature() {
      return null;
    },
    clamp(value, min, max) {
      const number = Number(value);
      return Math.max(min, Math.min(max, Number.isFinite(number) ? number : min));
    },
    wrapAngle(value) {
      let angle = Number(value) || 0;
      while (angle > Math.PI) angle -= Math.PI * 2;
      while (angle < -Math.PI) angle += Math.PI * 2;
      return angle;
    }
  };

  Object.defineProperty(bridge, 'physicalRmb', {
    get() {
      return Boolean(game?.mouseBtn?.[2]);
    }
  });

  function gameObject() {
    return game || window.game || null;
  }

  function isMenuScreen(screen) {
    if (!screen) {
      return false;
    }

    if (screen.riseBlank) {
      return false;
    }

    if (screen.isChat === true) {
      return false;
    }

    if (screen.constructor && /ChatScreen$/.test(String(screen.constructor.name))) {
      return false;
    }

    return true;
  }

  let cursorSession = null;

  function blankScreenClass() {
    if (window.RiseBlankScreen) {
      return window.RiseBlankScreen;
    }

    try {
      if (!window.eval('typeof ContainerScreen === "function"')) {
        return null;
      }

      window.eval((() => {
        class RiseBlankScreen extends ContainerScreen {
          constructor(g) {
            super(g, "tab_items", 195, 136, null);
            this.riseBlank = true;
            this.keepPointer = false;
          }
        }
        window.RiseBlankScreen = RiseBlankScreen;
      })());
    } catch {
      return null;
    }

    return window.RiseBlankScreen || null;
  }

  function blankifyScreen(screen) {
    const names = new Set();

    let proto = Object.getPrototypeOf(screen);

    while (proto && proto !== Object.prototype) {
      for (const key of Object.getOwnPropertyNames(proto)) {
        const descriptor = Object.getOwnPropertyDescriptor(proto, key);

        if (descriptor && typeof descriptor.value === "function") {
          names.add(key);
        }
      }

      proto = Object.getPrototypeOf(proto);
    }

    for (const key of Object.keys(screen)) {
      if (typeof screen[key] === "function") {
        names.add(key);
      }
    }

    names.delete("constructor");

    for (const key of names) {
      try {
        Object.defineProperty(screen, key, {
          value: function riseBlankNoop() { },
          writable: true,
          configurable: true,
          enumerable: false
        });
      } catch {

      }
    }

    return screen;
  }

  function duckScreen(g) {
    const noop = function () { };
    const screen = {
      game: g,
      riseBlank: true,
      keepPointer: false,
      x: 0,
      y: 0,
      width: 0,
      height: 0
    };

    return new Proxy(screen, {
      get(target, key) {
        return key in target ? target[key] : noop;
      },
      set(target, key, value) {
        target[key] = value;
        return true;
      }
    });
  }

  function installBlankScreen() {
    const g = gameObject();

    if (!g || !g.ui) {
      return null;
    }

    const current = g.ui.screen;

    if (isMenuScreen(current)) {
      return current;
    }

    if (current && current.riseBlank) {
      return current;
    }

    let screen = null;

    try {
      const C = blankScreenClass();

      if (C) {
        screen = blankifyScreen(new C(g));
      }
    } catch {
      screen = null;
    }

    if (!screen) {
      screen = duckScreen(g);
    }

    try {
      g.ui.screen = screen;

      if (typeof g.ui.hideInput === "function") {
        g.ui.hideInput();
      }

      if (typeof g.ui.showInput === "function" && false) {
        g.ui.showInput();
      }
    } catch {

    }

    return screen;
  }

  function closeBlankScreen() {
    const g = gameObject();

    if (!g || !g.ui) {
      return;
    }

    const screen = g.ui.screen;

    if (!screen || !screen.riseBlank) {
      return;
    }

    try {
      if (typeof g.ui.close === "function") {
        g.ui.close();
      } else {
        g.ui.screen = null;
      }
    } catch {
      try {
        g.ui.screen = null;
      } catch {

      }
    }
  }

  function pauseLike(screen) {
    if (!screen) return false;

    const name = (screen.constructor && screen.constructor.name) || "";

    return screen.pause === true || screen.isPause === true || /pause/i.test(name);
  }

  function clearPauseState(g) {
    try {
      if (g.paused === true) {
        g.paused = false;
      }

      if (g.isPaused === true) {
        g.isPaused = false;
      }

      if (g.state === "paused" || g.state === "pause") {
        g.state = "play";
      }
    } catch {

    }
  }

  function closePauseScreen(g) {
    try {
      if (typeof g.ui.close === "function") {
        g.ui.close();
      } else {
        g.ui.screen = null;
      }
    } catch {
      try {
        g.ui.screen = null;
      } catch {

      }
    }
  }

  function suppressPause() {
    if (!cursorSession) return;

    const g = gameObject();

    if (!g || !g.ui) return;

    if (performance.now() - cursorSession.at > 900) {
      return;
    }

    const screen = g.ui.screen;

    if (!pauseLike(screen) || screen.riseBlank) {
      return;
    }

    closePauseScreen(g);
    clearPauseState(g);
  }

  function hookPauseGuard() {
    const g = gameObject();

    if (!g || typeof g.render !== "function") {
      return;
    }

    if (g.render === g.__riseGuardRender) {
      return;
    }

    const original = g.render;
    const wrapper = function risePauseGuardRender(...args) {
      suppressPause();
      return original.apply(this, args);
    };

    g.__riseGuardRender = wrapper;
    g.render = wrapper;
  }

  function releaseCursor() {
    const g = gameObject();

    try {
      const held = Boolean(g && g.rawMouse && (g.rawMouse[0] || g.rawMouse[1] || g.rawMouse[2])) &&
        Boolean(g.canvas) && document.pointerLockElement === g.canvas;

      if (held && g) {
        g.unlockOnUp = true;
      }
    } catch {

    }

    try {
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
    } catch {

    }
  }

  function startCursorSession() {
    cursorSession = { at: performance.now() };
    hookPauseGuard();
    installBlankScreen();
    releaseCursor();
    suppressPause();
  }

  function endCursorSession() {
    cursorSession = null;
    closeBlankScreen();
  }
  window.addEventListener('message', (event) => {
    if (event.origin !== PARENT_ORIGIN || !event.data || typeof event.data !== 'object') {
      return;
    }
    const data = event.data;

    if (data.channel === 'rise-levelinfo' && data.type === 'request') {
      postLevelInfo(performance.now());
      return;
    }

    if (data.channel === 'rise-ui' && data.type === 'cursor') {
      if (data.value) {
        startCursorSession();
      } else {
        endCursorSession();
      }

      return;
    }

    const handlers = configHandlers.get(data.channel);
    if (!handlers) return;
    for (const callback of handlers) {
      try {
        callback(data);
      } catch {

      }
    }
  });

  let vlEnabled = true;
  let vlCount = 0;
  const vlSeen = new WeakSet();

  function noteVl(event) {
    try {
      if (!vlEnabled) return;

      if (event && typeof event === 'object') {
        if (vlSeen.has(event)) return;
        vlSeen.add(event);
      }

      vlCount += 1;

      const ui = game?.ui;

      if (ui && Array.isArray(ui.chat)) {
        ui.chat.push({
          t: performance.now(),
          text: 'Rise » failed VL x' + vlCount,
          color: '#FFFFFF'
        });
      }
    } catch {

    }
  }

  onConfig('rise-vltracker', (data) => {
    if (data && data.type === 'config') {
      vlEnabled = Boolean(data.enabled);
    }
  });
  function installAntiCheatSink() {
    if (typeof WebSocket !== 'function' || WebSocket.__riseIcSink) {
      return;
    }

    const NativeWebSocket = WebSocket;
    const cleanXz = new Map();
    const cleanProtoFns = new Map();
    const nativeBaseline = [];
    const cleanGlobalNames = new Set();
    const cleanStorageKeys = new Set();
    const riseName = /^_*rise/i;
    const baseOwnNames = Object.getOwnPropertyNames;
    const baseOwnDescriptor = Object.getOwnPropertyDescriptor;
    let cleanXzObject = null;
    let nativeBaselineReady = false;
    let cleanGlobalsReady = false;
    let cleanStorageReady = false;

    function nativeBaselineTargets() {
      const targets = [
        [performance, 'now'],
        [Date, 'now'],
        [window, 'requestAnimationFrame'],
        [window, 'setTimeout'],
        [window, 'setInterval'],
        [JSON, 'stringify'],
        [Function.prototype, 'toString']
      ];

      try {
        if (window.WebSocket && window.WebSocket.prototype) targets.push([window.WebSocket.prototype, 'send']);
      } catch {

      }

      try {
        if (typeof RTCDataChannel === 'function' && RTCDataChannel.prototype) targets.push([RTCDataChannel.prototype, 'send']);
      } catch {

      }

      try {
        if (typeof RTCPeerConnection === 'function' && RTCPeerConnection.prototype) targets.push([RTCPeerConnection.prototype, 'getStats']);
      } catch {

      }

      try {
        if (window.webkitRTCPeerConnection && window.webkitRTCPeerConnection !== window.RTCPeerConnection && window.webkitRTCPeerConnection.prototype) {
          targets.push([window.webkitRTCPeerConnection.prototype, 'getStats']);
        }
      } catch {

      }

      try {
        if (typeof Navigator === 'function' && Navigator.prototype) {
          for (const key of ['hardwareConcurrency', 'connection', 'webkitConnection']) {
            targets.push([Navigator.prototype, key]);
          }
        }
      } catch {

      }

      return targets;
    }

    function captureNativeBaselineOnce() {
      if (nativeBaselineReady) {
        return;
      }

      nativeBaselineReady = true;

      for (const [target, key] of nativeBaselineTargets()) {
        if (!target) {
          continue;
        }

        let value;
        let own;

        try {
          value = target[key];
          own = baseOwnDescriptor.call(Object, target, key);
        } catch {
          continue;
        }

        nativeBaseline.push({ target, key, value, own });
      }
    }

    function withNativeBaseline() {
      if (!nativeBaselineReady) {
        return () => {};
      }

      const saved = [];

      for (const entry of nativeBaseline) {
        let currentValue;
        let currentDesc;

        try {
          currentValue = entry.target[entry.key];
          currentDesc = baseOwnDescriptor.call(Object, entry.target, entry.key);
        } catch {
          continue;
        }

        if (Object.is(currentValue, entry.value)) {
          continue;
        }

        try {
          Object.defineProperty(entry.target, entry.key, {
            configurable: true,
            writable: true,
            value: entry.value
          });
          saved.push([entry.target, entry.key, currentDesc]);
        } catch {

        }
      }

      return () => {
        for (let index = saved.length - 1; index >= 0; index -= 1) {
          const [target, key, desc] = saved[index];

          try {
            if (desc) {
              Object.defineProperty(target, key, desc);
            } else if (target !== window && target !== Function.prototype && target !== performance) {
              delete target[key];
            } else {
              delete target[key];
            }
          } catch {

          }
        }
      };
    }

    function captureGlobalsBaselineOnce() {
      if (cleanGlobalsReady) {
        return;
      }

      cleanGlobalsReady = true;

      try {
        for (const name of baseOwnNames.call(Object, window)) {
          if (typeof name === 'string' && !riseName.test(name)) {
            cleanGlobalNames.add(name);
          }
        }
      } catch {

      }
    }

    function captureStorageBaselineOnce() {
      if (cleanStorageReady) {
        return;
      }

      cleanStorageReady = true;

      try {
        for (let index = 0; index < localStorage.length; index += 1) {
          const key = localStorage.key(index);

          if (typeof key === 'string') {
            cleanStorageKeys.add(key);
          }
        }
      } catch {

      }
    }

    function protoTargets() {
      const targets = [];

      try {
        if (typeof Game !== 'undefined' && Game && Game.prototype) targets.push(Game.prototype);
      } catch {

      }

      try {
        if (typeof Player !== 'undefined' && Player && Player.prototype) targets.push(Player.prototype);
      } catch {

      }

      try {
        if (typeof Entity !== 'undefined' && Entity && Entity.prototype) targets.push(Entity.prototype);
      } catch {

      }

      try {
        if (typeof NetPlayer !== 'undefined' && NetPlayer && NetPlayer.prototype) targets.push(NetPlayer.prototype);
      } catch {

      }

      try {
        if (typeof UI !== 'undefined' && UI && UI.prototype) targets.push(UI.prototype);
      } catch {

      }

      return targets;
    }

    function protoMethodClean(proto, key, fn) {
      try {
        const names = Object.getOwnPropertyNames(fn);

        for (const name of names) {
          if (name.startsWith('__rise')) return false;
        }
      } catch {

      }

      let fnName = '';

      try {
        fnName = String(fn.name || '');
      } catch {

      }

      if (/^(?:rise|aimTick|godMode|flyTravel|speedTravel|noopChat|creativeInv)/i.test(fnName)) {
        return false;
      }

      if (key === 'draw' || key === 'drawChat') {
        try {
          const drawOrig = Object.getOwnPropertyDescriptor(proto, '__riseDrawOrig');
          const chatOrig = Object.getOwnPropertyDescriptor(proto, '__riseDrawChat');

          if (key === 'draw' && drawOrig && drawOrig.value && fn !== drawOrig.value) return false;
          if (key === 'drawChat' && chatOrig && chatOrig.value && fn !== chatOrig.value) return false;
        } catch {

        }
      }

      return true;
    }

    function captureCleanProtoMethods() {
      for (const proto of protoTargets()) {
        let map = cleanProtoFns.get(proto);

        if (!map) {
          map = new Map();
          cleanProtoFns.set(proto, map);
        }

        let keys;

        try {
          keys = Object.getOwnPropertyNames(proto);
        } catch {
          continue;
        }

        for (const key of keys) {
          if (key === 'constructor' || key.startsWith('__rise')) continue;

          let desc;

          try {
            desc = Object.getOwnPropertyDescriptor(proto, key);
          } catch {
            continue;
          }

          if (!desc || typeof desc.value !== 'function') continue;
          if (!protoMethodClean(proto, key, desc.value)) continue;

          const prev = map.get(key);

          if (!prev || prev.value !== desc.value) {
            map.set(key, desc);
          }
        }
      }
    }

    function withCleanProtoMethods() {
      const saved = [];
      let gameProto = null;

      try {
        if (typeof Game !== 'undefined' && Game && Game.prototype) {
          gameProto = Game.prototype;
        }
      } catch {

      }

      for (const [proto, map] of cleanProtoFns) {
        for (const [key, clean] of map) {
          if (proto === gameProto && key === 'tick') {
            continue;
          }

          let current;

          try {
            current = Object.getOwnPropertyDescriptor(proto, key);
          } catch {
            continue;
          }

          if (!current) continue;
          if (current.value === clean.value && current.get === clean.get && current.set === clean.set) continue;

          try {
            Object.defineProperty(proto, key, clean);
            saved.push([proto, key, current]);
          } catch {

          }
        }
      }

      return () => {
        for (let index = saved.length - 1; index >= 0; index -= 1) {
          const [proto, key, desc] = saved[index];

          try {
            Object.defineProperty(proto, key, desc);
          } catch {

          }
        }
      };
    }

    function captureCleanXz() {
      const xz = window.XZ;

      if (!xz) {
        return;
      }

      try {
        if (typeof window.__riseEnsureOnFiredGuard === 'function') {
          window.__riseEnsureOnFiredGuard();
        }
      } catch {

      }

      if (!nativeBaselineReady) {
        captureNativeBaselineOnce();
      }

      if (!cleanGlobalsReady) {
        captureGlobalsBaselineOnce();
      }

      if (!cleanStorageReady) {
        captureStorageBaselineOnce();
      }

      if (cleanXzObject !== xz) {
        cleanXzObject = xz;
        cleanXz.clear();

        for (const key of Object.getOwnPropertyNames(xz)) {
          let value;

          try {
            value = xz[key];
          } catch {
            continue;
          }

          if (typeof value === 'function') {
            cleanXz.set(key, value);
          }
        }
      }

      if (typeof window.__riseOnFiredBase === 'function') {
        cleanXz.set('onFired', window.__riseOnFiredBase);
      }
    }

    function withCleanXzFunctions() {
      const xz = window.XZ;

      if (!xz || xz !== cleanXzObject) {
        return () => {};
      }

      const saved = [];

      for (const [key, clean] of cleanXz) {
        if (key === 'onFired' || key === 'spreadNow') {
          continue;
        }

        let descriptor;

        try {
          descriptor = Object.getOwnPropertyDescriptor(xz, key);
        } catch {
          continue;
        }

        if (!descriptor || descriptor.value === clean) {
          continue;
        }

        try {
          Object.defineProperty(xz, key, {
            configurable: true,
            writable: true,
            value: clean
          });
          saved.push([key, descriptor]);
        } catch {

        }
      }

      return () => {
        for (let index = saved.length - 1; index >= 0; index--) {
          const [key, descriptor] = saved[index];

          try {
            Object.defineProperty(xz, key, descriptor);
          } catch {

          }
        }
      };
    }

    function isDetectionKey(key) {
      return typeof key === 'string' && /^(?:pre|n|ref|mark|dom|xz|prop|data|cheat|dev):/.test(key);
    }

    function isIcqEvent(event) {
      if (typeof event?.data !== 'string' || !event.data.includes('"icq"')) {
        return false;
      }

      return true;
    }

    function withCleanFindings(handler, thisArg, event) {
      const nativeSlice = Array.prototype.slice;
      const nativeJoin = Array.prototype.join;
      const nativeOwnNames = Object.getOwnPropertyNames;
      const restoreNative = withNativeBaseline();
      const restoreXz = withCleanXzFunctions();
      const restoreProto = withCleanProtoMethods();
      const hiddenDom = [];
      const hiddenStorage = [];
      const hiddenPlayer = [];

      try {
        const matched = [];
        const candidates = document.querySelectorAll('[id^="rise-" i], [class*="rise-" i]');

        for (const element of candidates) {
          let idMatch = false;
          let classMatch = false;

          try {
            idMatch = Boolean(element.id) && /^rise-/i.test(element.id);
            const className = element.getAttribute('class') || '';
            classMatch = className.split(/\s+/).some((token) => /^rise-/i.test(token));
          } catch {

          }

          if (idMatch || classMatch) {
            matched.push(element);
          }
        }

        const matchedSet = new Set(matched);

        for (const element of matched) {
          let nested = false;
          let parentElement = element.parentElement;

          while (parentElement) {
            if (matchedSet.has(parentElement)) {
              nested = true;
              break;
            }

            parentElement = parentElement.parentElement;
          }

          if (nested) {
            continue;
          }

          const parent = element.parentNode;

          if (!parent || !element.isConnected) {
            continue;
          }

          hiddenDom.push({ element, parent, next: element.nextSibling });
          parent.removeChild(element);
        }
      } catch {

      }

      try {
        for (let index = localStorage.length - 1; index >= 0; index -= 1) {
          const key = localStorage.key(index);

          if (!key) {
            continue;
          }

          if (!riseName.test(key) && (!cleanStorageReady || cleanStorageKeys.has(key))) {
            continue;
          }

          hiddenStorage.push([key, localStorage.getItem(key)]);
          localStorage.removeItem(key);
        }
      } catch {

      }

      try {
        const player = window.game && window.game.player;

        if (player) {
          for (const key of ['tick', 'travel', 'takeDamage']) {
            let descriptor;

            try {
              descriptor = baseOwnDescriptor.call(Object, player, key);
            } catch {
              continue;
            }

            if (!descriptor || typeof descriptor.value !== 'function') {
              continue;
            }

            let wrapped = false;

            try {
              wrapped = baseOwnNames.call(Object, descriptor.value).some((name) => name.startsWith('__rise'));
            } catch {

            }

            if (!wrapped) {
              continue;
            }

            hiddenPlayer.push([player, key, descriptor]);

            try {
              delete player[key];
            } catch {

            }
          }
        }
      } catch {

      }

      Object.getOwnPropertyNames = function getOwnPropertyNames(target) {
        const names = nativeOwnNames.call(Object, target);

        return names.filter((name) => typeof name !== 'string' || !riseName.test(name));
      };

      Array.prototype.slice = function slice(start, end) {
        const result = nativeSlice.call(this, start, end);

        if (Array.isArray(result) && result.length && result.every(isDetectionKey)) {
          return result.filter((key) => !isDetectionKey(key));
        }

        return result;
      };

      Array.prototype.join = function join(separator) {
        if (Array.isArray(this) && this.length && this.every(isDetectionKey)) {
          return '';
        }

        return nativeJoin.call(this, separator);
      };

      try {
        return handler.call(thisArg, event);
      } finally {
        Array.prototype.slice = nativeSlice;
        Array.prototype.join = nativeJoin;
        Object.getOwnPropertyNames = nativeOwnNames;

        for (const [player, key, descriptor] of hiddenPlayer) {
          try {
            Object.defineProperty(player, key, descriptor);
          } catch {

          }
        }

        for (const { element, parent, next } of hiddenDom) {
          try {
            parent.insertBefore(element, next && next.parentNode === parent ? next : null);
          } catch {

          }
        }

        for (const [key, value] of hiddenStorage) {
          try {
            if (value === null) {
              localStorage.removeItem(key);
            } else {
              localStorage.setItem(key, value);
            }
          } catch {

          }
        }

        restoreNative();
        restoreXz();
        restoreProto();
      }
    }

    const nativeOnMessage = Object.getOwnPropertyDescriptor(NativeWebSocket.prototype, 'onmessage');
    const messageHandlers = new WeakMap();

    if (nativeOnMessage?.get && nativeOnMessage?.set) {
      try {
        Object.defineProperty(NativeWebSocket.prototype, 'onmessage', {
          configurable: true,
          enumerable: true,
          get() {
            return messageHandlers.get(this) ?? nativeOnMessage.get.call(this);
          },
          set(handler) {
            if (typeof handler !== 'function') {
              messageHandlers.delete(this);
              nativeOnMessage.set.call(this, handler);
              return;
            }

            messageHandlers.set(this, handler);
            nativeOnMessage.set.call(this, function onMessage(event) {
              if (!isIcqEvent(event)) {
                return handler.call(this, event);
              }

              noteVl(event);

              return withCleanFindings(handler, this, event);
            });
          }
        });
      } catch {

      }
    }

    const PatchedWebSocket = function RiseWebSocket(...args) {
      const socket = new NativeWebSocket(...args);

      try {
        liveSockets.add(socket);
        socket.addEventListener('close', () => liveSockets.delete(socket));
        socket.addEventListener('error', () => liveSockets.delete(socket));
        socket.addEventListener('message', (event) => {
          if (isIcqEvent(event)) {
            noteVl(event);
          }
        });
      } catch {

      }

      const nativeSend = socket.send;

      Object.defineProperty(socket, 'send', {
        configurable: true,
        value: function send(data) {
          if (typeof data === 'string' && data.includes('"ic"')) {
            try {
              if (JSON.parse(data)?.t === 'ic') {
                return undefined;
              }
            } catch {

            }
          }

          return nativeSend.call(socket, data);
        }
      });

      return socket;
    };

    PatchedWebSocket.prototype = NativeWebSocket.prototype;

    for (const key of ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED']) {
      if (key in NativeWebSocket) {
        PatchedWebSocket[key] = NativeWebSocket[key];
      }
    }

    try {
      Object.setPrototypeOf(PatchedWebSocket, NativeWebSocket);
    } catch {

    }

    Object.defineProperty(PatchedWebSocket, '__riseIcSink', { value: true });
    window.WebSocket = PatchedWebSocket;
    captureCleanXz();
    captureCleanProtoMethods();

    setInterval(() => {
      captureCleanXz();
      captureCleanProtoMethods();
    }, 5);
  }

  installAntiCheatSink();

  onConfig('rise-nametags', (data) => {
    if (!data || data.type !== 'config') {
      return;
    }

    nameTagConfig = {
      enabled: Boolean(data.enabled),
      player: data.player !== false,
      invisibles: Boolean(data.invisibles),
      animals: Boolean(data.animals),
      mobs: Boolean(data.mobs),
      teammates: data.teammates !== false
    };
  });

  window.RiseGame = bridge;
  installGameHooks();
  setInterval(installGameHooks, 250);
  window.requestAnimationFrame(runFrame);
})();
