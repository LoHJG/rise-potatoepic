(() => {
  'use strict';

  const GAME_PREFIX = '/toy/potatoepic/';
  const GAME_ORIGIN = 'https://www.bilibilitoy.com';
  const CHANNEL = 'rise-esp';

  if (location.hostname === 'www.bilibilitoy.com' && location.pathname.startsWith(GAME_PREFIX)) {
    bootGame();
    return;
  }

  const SEND_INTERVAL_MS = 100;
  const HEARTBEAT_MS = 500;
  const INTERFACE_KEY = 'rise.interface.v2';
  const STATE_KEY = 'rise.state';
  const ESP_VERSION_KEY = 'rise.esp.version';
  const ESP_VERSION = '2';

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

  function clampNumber(value, min, max, fallback) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
      return fallback;
    }

    return Math.max(min, Math.min(max, number));
  }

  function themePrimary(fallback) {
    try {
      const list = Array.isArray(window.RISE_THEMES) && window.RISE_THEMES.length ? window.RISE_THEMES : null;
      let index = -1;

      try {
        if (typeof S !== 'undefined' && S && Number.isInteger(Number(S.riseTheme))) {
          index = Number(S.riseTheme);
        }
      } catch {

      }

      if (!Number.isInteger(index) || index < 0) {
        try {
          index = Number(localStorage.getItem('rise.theme'));
        } catch {

        }
      }

      const theme = list && Number.isInteger(index) && index >= 0 && index < list.length ? list[index] : list ? list[0] : null;
      const raw = theme && Array.isArray(theme.c) && theme.c.length && Array.isArray(theme.c[0]) ? theme.c[0] : fallback;

      if (Array.isArray(raw) && raw.length >= 3) {
        return raw.slice(0, 3).map((value) => {
          const number = Number(value);

          return Number.isFinite(number) ? Math.max(0, Math.min(255, Math.round(number))) : 0;
        });
      }
    } catch {

    }

    return fallback.slice();
  }

  function interfaceConfig() {
    let bag = {};

    try {
      bag = JSON.parse(localStorage.getItem(INTERFACE_KEY) || '{}') || {};
    } catch {

    }

    return {
      shaders: bag.aoc === undefined ? true : Boolean(Number(bag.aoc)),
      bloomRadius: Math.round(clampNumber(bag.bloomRadius, 1, 30, 14)),
      bloomCompression: clampNumber(bag.bloomCompression, 1, 10, 2)
    };
  }

  function migrateSettings() {
    try {
      if (localStorage.getItem(ESP_VERSION_KEY) === ESP_VERSION) {
        return;
      }

      const defaults = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0.5 };
      const snapshot = JSON.parse(localStorage.getItem(STATE_KEY) || 'null');

      if (snapshot && snapshot.values && snapshot.values.ESP) {
        snapshot.values.ESP = Object.assign({}, defaults);
        localStorage.setItem(STATE_KEY, JSON.stringify(snapshot));
      }

      localStorage.setItem(ESP_VERSION_KEY, ESP_VERSION);
    } catch {

    }
  }

  function targetSyncSettings() {
    const mod = typeof getMod === 'function' ? getMod('2D ESP') : null;

    if (!mod) {
      return { player: true, invisibles: false, animals: false, mobs: false, teammates: true, targets: false };
    }

    return {
      player: Boolean(setting(mod, 'Player', 1)),
      invisibles: Boolean(setting(mod, 'Invisibles', 0)),
      animals: Boolean(setting(mod, 'Animals', 0)),
      mobs: Boolean(setting(mod, 'Mobs', 0)),
      teammates: Boolean(setting(mod, 'Player Teammates', 1)),
      targets: Boolean(setting(mod, 'Targets', 0))
    };
  }

  function syncConfig() {
    const module = getMod('ESP');

    if (!module) {
      return;
    }

    const now = performance.now();

    if (now - lastSentAt < SEND_INTERVAL_MS) {
      return;
    }

    const iface = interfaceConfig();
    const target = targetSyncSettings();
    const config = {
      channel: CHANNEL,
      type: 'config',
      enabled: Boolean(module.on),
      glow: Boolean(setting(module, 'Glow', 0)),
      chams: Boolean(setting(module, 'Chams', 0)),
      staticColor: Boolean(setting(module, 'Static Color', 0)),
      skeletal: Boolean(setting(module, 'Skeletal', 0)),
      whiteColor: Boolean(setting(module, 'White Color', 0)),
      width: clampNumber(setting(module, 'Width', 0.5), 0.1, 1.5, 0.5),
      color: themePrimary([255, 80, 160]),
      shaders: iface.shaders,
      bloomRadius: iface.bloomRadius,
      bloomCompression: iface.bloomCompression,
      targetPlayer: target.player,
      targetInvisibles: target.invisibles,
      targetAnimals: target.animals,
      targetMobs: target.mobs,
      targetTeammates: target.teammates,
      targetTargets: target.targets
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

  migrateSettings();

  register({
    name: 'ESP',
    desc: 'Renders all players into a shader and displays it',
    cat: 'Visual',
    nm: { l: 'esp', ls: 'esp', n: 'ESP', ns: 'ESP' },
    disp: '',
    settings: [
      { t: 'b', n: 'Glow', d: 'Renders players with a glow.', v: 0 },
      { t: 'b', n: 'Chams', d: 'Renders players through walls.', v: 0 },
      { t: 'b', n: 'Static Color', d: 'Uses a solid color for chams.', v: 0, e: '!V("Chams")' },
      { t: 'b', n: 'Skeletal', d: 'Renders player skeletons.', v: 0 },
      { t: 'b', n: 'White Color', d: 'Uses white for the skeleton color.', v: 0, e: '!V("Skeletal")' },
      { t: 'n', n: 'Width', d: 'The width of the skeleton lines.', v: 0.5, min: 0.1, max: 1.5, step: 0.1 }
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
    const CLEAN_ENV = { day: 1, fogNear: 1e8, fogFar: 2e8, fogColor: [0, 0, 0], nightTint: [1, 1, 1] };
    const LIGHT = [1, 1];
    const BONE_SCALE = 1.0666667;

    let config = {
      enabled: false,
      glow: false,
      chams: false,
      staticColor: false,
      skeletal: false,
      whiteColor: false,
      width: 0.5,
      color: [255, 80, 160],
      shaders: true,
      bloomRadius: 14,
      bloomCompression: 2,
      targetPlayer: true,
      targetInvisibles: false,
      targetAnimals: false,
      targetMobs: false,
      targetTeammates: true,
      targetTargets: false
    };

    let pipeline = null;
    let silhouettePass = false;
    let forcedPass = null;
    let mobCtx = null;
    let hookedGame = null;
    const skeletonData = new Map();

    let overlay = null;
    let overlayCtx = null;
    let overlayW = 0;
    let overlayH = 0;
    let overlayDpr = 0;

    function glowActive() {
      return config.enabled && config.glow && config.shaders;
    }

    function chamActive() {
      return config.enabled && config.chams;
    }

    function skelActive() {
      return config.enabled && config.skeletal;
    }

    function mixWhite(color, amount) {
      return [0, 1, 2].map((index) => Math.round(color[index] + (255 - color[index]) * amount));
    }

    const ANIMALS = /^(pig|cow|sheep|chicken|rabbit|horse|donkey|mule|llama|cat|ocelot|wolf|fox|bee|turtle|frog|tadpole|axolotl|panda|polar_bear|mooshroom|parrot|bat|squid|glow_squid|dolphin|cod|salmon|pufferfish|tropical_fish|goat|camel|sniffer|allay)$/;
    let targetSet = new Set();

    function computeTargets() {
      const game = window.game;
      const next = new Set();
      const player = game && game.player;

      if (!game || !Array.isArray(game.entities) || !player || !config.targetPlayer) {
        targetSet = next;
        return;
      }

      const seen = new Set();

      for (const entity of game.entities) {
        if (!entity || entity === player || entity.dead || Number(entity.deathTime) > 0) {
          continue;
        }

        if (entity.type !== 'player' && entity.xzDummy !== true) {
          continue;
        }

        if (seen.has(entity)) {
          continue;
        }

        seen.add(entity);

        if (entity.invisible) {
          continue;
        }

        try {
          if (typeof entity.hasEffect === 'function' && entity.hasEffect('invisibility')) {
            continue;
          }
        } catch {

        }

        const type = String(entity.type || 'player');
        const isPlayer = type === 'player' || entity.xzDummy === true;
        const isAnimal = !isPlayer && ANIMALS.test(type);

        if (isPlayer && !config.targetPlayer) {
          continue;
        }

        if (isAnimal && !config.targetAnimals) {
          continue;
        }

        if (!isPlayer && !isAnimal && !config.targetMobs) {
          continue;
        }

        next.add(entity);
      }

      targetSet = next;
    }

    function isPlayerEntity(entity) {
      return Boolean(entity) && targetSet.has(entity);
    }

    function isGlowTarget(entity) {
      return isPlayerEntity(entity);
    }

    function isSkelTarget(entity) {
      return isPlayerEntity(entity);
    }

    function isChamTarget(entity) {
      return isPlayerEntity(entity);
    }

    function shaderSource(gl, type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);

      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(shader);
        gl.deleteShader(shader);
        throw new Error('esp shader compile: ' + String(log || ''));
      }

      return shader;
    }

    function programSource(gl, vsSource, fsSource) {
      const vs = shaderSource(gl, gl.VERTEX_SHADER, vsSource);
      const fs = shaderSource(gl, gl.FRAGMENT_SHADER, fsSource);
      const program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);

      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const log = gl.getProgramInfoLog(program);
        gl.deleteProgram(program);
        throw new Error('esp program link: ' + String(log || ''));
      }

      return program;
    }

    function snapshotGl(gl) {
      return {
        fb: gl.getParameter(gl.FRAMEBUFFER_BINDING),
        viewport: gl.getParameter(gl.VIEWPORT),
        program: gl.getParameter(gl.CURRENT_PROGRAM),
        vao: gl.getParameter(gl.VERTEX_ARRAY_BINDING),
        active: gl.getParameter(gl.ACTIVE_TEXTURE),
        scissor: gl.isEnabled(gl.SCISSOR_TEST),
        depth: gl.isEnabled(gl.DEPTH_TEST),
        cull: gl.isEnabled(gl.CULL_FACE),
        blend: gl.isEnabled(gl.BLEND),
        stencil: gl.isEnabled(gl.STENCIL_TEST),
        raster: gl.isEnabled(gl.RASTERIZER_DISCARD),
        blendSrc: gl.getParameter(gl.BLEND_SRC_RGB),
        blendDst: gl.getParameter(gl.BLEND_DST_RGB),
        blendSrcA: gl.getParameter(gl.BLEND_SRC_ALPHA),
        blendDstA: gl.getParameter(gl.BLEND_DST_ALPHA),
        blendEq: gl.getParameter(gl.BLEND_EQUATION_RGB),
        blendEqA: gl.getParameter(gl.BLEND_EQUATION_ALPHA),
        depthMask: gl.getParameter(gl.DEPTH_WRITEMASK),
        depthFunc: gl.getParameter(gl.DEPTH_FUNC),
        colorMask: gl.getParameter(gl.COLOR_WRITEMASK),
        clearColor: gl.getParameter(gl.COLOR_CLEAR_VALUE),
        clearDepth: gl.getParameter(gl.DEPTH_CLEAR_VALUE),
        drawBuf: gl.getParameter(gl.DRAW_BUFFER0)
      };
    }

    function restoreGl(gl, snap) {
      const setCap = (cap, enabled) => {
        if (enabled) {
          gl.enable(cap);
        } else {
          gl.disable(cap);
        }
      };

      gl.bindFramebuffer(gl.FRAMEBUFFER, snap.fb);
      gl.viewport(snap.viewport[0], snap.viewport[1], snap.viewport[2], snap.viewport[3]);
      gl.useProgram(snap.program);
      gl.bindVertexArray(snap.vao);
      setCap(gl.SCISSOR_TEST, snap.scissor);
      setCap(gl.DEPTH_TEST, snap.depth);
      setCap(gl.CULL_FACE, snap.cull);
      setCap(gl.BLEND, snap.blend);
      setCap(gl.STENCIL_TEST, snap.stencil);
      setCap(gl.RASTERIZER_DISCARD, snap.raster);
      gl.blendFuncSeparate(snap.blendSrc, snap.blendDst, snap.blendSrcA, snap.blendDstA);
      gl.blendEquationSeparate(snap.blendEq, snap.blendEqA);
      gl.depthMask(snap.depthMask);
      gl.depthFunc(snap.depthFunc);
      gl.colorMask(snap.colorMask[0], snap.colorMask[1], snap.colorMask[2], snap.colorMask[3]);
      gl.clearColor(snap.clearColor[0], snap.clearColor[1], snap.clearColor[2], snap.clearColor[3]);
      gl.clearDepth(snap.clearDepth);
      gl.activeTexture(snap.active);
      gl.drawBuffers([snap.drawBuf]);
    }

    function makeTarget(gl, w, h, withDepth) {
      const prevFb = gl.getParameter(gl.FRAMEBUFFER_BINDING);
      const prevTex = gl.getParameter(gl.TEXTURE_BINDING_2D);
      const prevRb = gl.getParameter(gl.RENDERBUFFER_BINDING);
      const fb = gl.createFramebuffer();
      const tex = gl.createTexture();
      let rb = null;
      let ok = false;

      try {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);

        if (withDepth) {
          rb = gl.createRenderbuffer();
          gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
          gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
        }

        ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      } finally {
        gl.bindFramebuffer(gl.FRAMEBUFFER, prevFb);
        gl.bindTexture(gl.TEXTURE_2D, prevTex);
        gl.bindRenderbuffer(gl.RENDERBUFFER, prevRb);
      }

      if (!ok) {
        gl.deleteFramebuffer(fb);
        gl.deleteTexture(tex);

        if (rb) {
          gl.deleteRenderbuffer(rb);
        }

        return null;
      }

      return { fb, tex, rb, w, h };
    }

    function deleteTarget(gl, target) {
      if (!target) {
        return;
      }

      if (target.fb) {
        gl.deleteFramebuffer(target.fb);
      }

      if (target.tex) {
        gl.deleteTexture(target.tex);
      }

      if (target.rb) {
        gl.deleteRenderbuffer(target.rb);
      }
    }

    function buildBase(gl, w, h) {
      const vs = '#version 300 es\n' +
        'const vec2 P[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));\n' +
        'void main(){ gl_Position = vec4(P[gl_VertexID], 0.0, 1.0); }\n';
      const blurFs = '#version 300 es\n' +
        'precision highp float;\n' +
        'uniform sampler2D u_tex;\n' +
        'uniform sampler2D u_other;\n' +
        'uniform vec2 u_texel;\n' +
        'uniform vec2 u_dir;\n' +
        'uniform float u_kernel[30];\n' +
        'uniform int u_radius;\n' +
        'uniform int u_cut;\n' +
        'out vec4 o;\n' +
        'void main(){\n' +
        '  vec2 uv = gl_FragCoord.xy * u_texel;\n' +
        '  if (u_cut == 1 && texture(u_other, uv).a > 0.0) discard;\n' +
        '  vec4 c = texture(u_tex, uv) * u_kernel[0];\n' +
        '  c.rgb *= c.a;\n' +
        '  for (int i = 1; i < 30; i++) {\n' +
        '    if (i >= u_radius) break;\n' +
        '    vec2 off = u_texel * u_dir * float(i);\n' +
        '    vec4 l = texture(u_tex, uv - off);\n' +
        '    vec4 r = texture(u_tex, uv + off);\n' +
        '    l.rgb *= l.a;\n' +
        '    r.rgb *= r.a;\n' +
        '    c += (l + r) * u_kernel[i];\n' +
        '  }\n' +
        '  if (c.a > 0.0001) c.rgb /= c.a;\n' +
        '  o = c;\n' +
        '}\n';
      const copyFs = '#version 300 es\n' +
        'precision highp float;\n' +
        'uniform sampler2D u_tex;\n' +
        'uniform vec2 u_texel;\n' +
        'out vec4 o;\n' +
        'void main(){ o = texture(u_tex, gl_FragCoord.xy * u_texel); }\n';
      const snap = snapshotGl(gl);
      const base = {
        gl,
        w,
        h,
        vao: gl.createVertexArray(),
        blurProg: null,
        copyProg: null,
        loc: {},
        glowInput: null,
        blurTarget: null,
        chamInput: null,
        kernelVec: new Float32Array(30),
        kernelSize: 0,
        glowDirty: false,
        chamDirty: false
      };

      try {
        base.blurProg = programSource(gl, vs, blurFs);
        base.copyProg = programSource(gl, vs, copyFs);
        gl.useProgram(base.blurProg);
        base.loc.blurTex = gl.getUniformLocation(base.blurProg, 'u_tex');
        base.loc.blurOther = gl.getUniformLocation(base.blurProg, 'u_other');
        base.loc.blurTexel = gl.getUniformLocation(base.blurProg, 'u_texel');
        base.loc.blurDir = gl.getUniformLocation(base.blurProg, 'u_dir');
        base.loc.blurKernel = gl.getUniformLocation(base.blurProg, 'u_kernel');
        base.loc.blurRadius = gl.getUniformLocation(base.blurProg, 'u_radius');
        base.loc.blurCut = gl.getUniformLocation(base.blurProg, 'u_cut');
        gl.uniform1i(base.loc.blurTex, 5);
        gl.uniform1i(base.loc.blurOther, 6);
        gl.useProgram(base.copyProg);
        base.loc.copyTex = gl.getUniformLocation(base.copyProg, 'u_tex');
        base.loc.copyTexel = gl.getUniformLocation(base.copyProg, 'u_texel');
        gl.uniform1i(base.loc.copyTex, 7);
      } catch (error) {
        base.error = String(error && error.message ? error.message : error);
      } finally {
        restoreGl(gl, snap);
      }

      if (base.error) {
        try {
          if (base.blurProg) gl.deleteProgram(base.blurProg);
          if (base.copyProg) gl.deleteProgram(base.copyProg);
          if (base.vao) gl.deleteVertexArray(base.vao);
        } catch {

        }

        return null;
      }

      return base;
    }

    function destroyPipeline(p) {
      if (!p) {
        return;
      }

      try {
        const gl = p.gl;

        if (!gl || gl.isContextLost()) {
          return;
        }

        deleteTarget(gl, p.glowInput);
        deleteTarget(gl, p.blurTarget);
        deleteTarget(gl, p.chamInput);

        if (p.blurProg) gl.deleteProgram(p.blurProg);
        if (p.copyProg) gl.deleteProgram(p.copyProg);
        if (p.vao) gl.deleteVertexArray(p.vao);
      } catch {

      }
    }

    function ensurePipeline(gl, w, h, wantGlow, wantCham) {
      if (pipeline && (pipeline.gl !== gl || pipeline.w !== w || pipeline.h !== h || gl.isContextLost())) {
        destroyPipeline(pipeline);
        pipeline = null;
      }

      if (!pipeline) {
        pipeline = buildBase(gl, w, h);

        if (!pipeline) {
          return false;
        }
      }

      const snap = snapshotGl(gl);

      try {
        if (wantGlow) {
          if (!pipeline.glowInput) pipeline.glowInput = makeTarget(gl, w, h, true);
          if (!pipeline.blurTarget) pipeline.blurTarget = makeTarget(gl, w, h, false);
        }

        if (wantCham && !pipeline.chamInput) {
          pipeline.chamInput = makeTarget(gl, w, h, true);
        }
      } finally {
        restoreGl(gl, snap);
      }

      return Boolean((pipeline.glowInput && pipeline.blurTarget) || pipeline.chamInput);
    }

    function buildKernel(radius) {
      const size = Math.max(1, Math.min(24, Math.round(radius)));
      const out = pipeline.kernelVec;
      out.fill(0);
      const f = size / 2;
      const tmp = new Float32Array(size);
      let sum = 0;

      for (let i = 0; i < size; i += 1) {
        const t = i / f;
        tmp[i] = (1 / (Math.abs(f) * 2.5066283)) * Math.exp(-0.5 * t * t);
        sum += i > 0 ? tmp[i] * 2 : tmp[0];
      }

      for (let i = 0; i < size; i += 1) {
        out[i] = tmp[i] / sum;
      }

      pipeline.kernelSize = size;
    }

    function unitTexture(gl, unit) {
      const prev = gl.getParameter(gl.ACTIVE_TEXTURE);
      gl.activeTexture(gl.TEXTURE0 + unit);
      const tex = gl.getParameter(gl.TEXTURE_BINDING_2D);
      gl.activeTexture(prev);
      return tex;
    }

    function bindUnit(gl, unit, tex) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
    }

    function prepFrame(game) {
      skeletonData.clear();
      computeTargets();

      if (pipeline) {
        pipeline.glowDirty = false;
        pipeline.chamDirty = false;
      }

      const wantGlow = glowActive();
      const wantCham = chamActive();

      if (!wantGlow && !wantCham) {
        return;
      }

      const r = game && game.renderer;
      const gl = r && r.gl;
      const canvas = r && r.canvas;

      if (!gl || !canvas || gl.isContextLost()) {
        return;
      }

      const w = Math.max(1, canvas.width | 0);
      const h = Math.max(1, canvas.height | 0);

      if (!ensurePipeline(gl, w, h, wantGlow, wantCham)) {
        return;
      }

      const snap = snapshotGl(gl);

      try {
        gl.disable(gl.SCISSOR_TEST);
        gl.disable(gl.RASTERIZER_DISCARD);
        gl.colorMask(true, true, true, true);
        gl.depthMask(true);
        gl.clearColor(0, 0, 0, 0);
        gl.clearDepth(1);
        const clearTarget = (target) => {
          if (!target) {
            return;
          }

          gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb);
          gl.viewport(0, 0, target.w, target.h);
          gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
          gl.clear(gl.COLOR_BUFFER_BIT | (target.rb ? gl.DEPTH_BUFFER_BIT : 0));
        };

        if (wantGlow) {
          clearTarget(pipeline.glowInput);
        }

        if (wantCham) {
          clearTarget(pipeline.chamInput);
        }
      } finally {
        restoreGl(gl, snap);
      }
    }

    function finishFrame(game) {
      const gl = pipeline && pipeline.gl;
      const r = game && game.renderer;

      if (pipeline && gl && r && r.gl === gl && !gl.isContextLost()) {
        const canvas = r.canvas;
        const w = Math.max(1, (canvas && canvas.width) | 0);
        const h = Math.max(1, (canvas && canvas.height) | 0);
        const wantGlow = glowActive() && pipeline.glowInput && pipeline.blurTarget && pipeline.glowDirty;
        const wantCham = chamActive() && pipeline.chamInput && pipeline.chamDirty;

        if ((wantGlow || wantCham) && w > 1 && h > 1) {
          const snap = snapshotGl(gl);
          const prev5 = unitTexture(gl, 5);
          const prev6 = unitTexture(gl, 6);
          const prev7 = unitTexture(gl, 7);

          try {
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.drawBuffers([gl.BACK]);
            gl.viewport(0, 0, w, h);
            gl.disable(gl.SCISSOR_TEST);
            gl.disable(gl.DEPTH_TEST);
            gl.disable(gl.CULL_FACE);
            gl.disable(gl.STENCIL_TEST);
            gl.disable(gl.RASTERIZER_DISCARD);
            gl.colorMask(true, true, true, true);
            gl.depthMask(false);
            gl.enable(gl.BLEND);
            gl.blendEquationSeparate(gl.FUNC_ADD, gl.FUNC_ADD);
            gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            gl.bindVertexArray(pipeline.vao);

            if (wantCham) {
              gl.useProgram(pipeline.copyProg);
              bindUnit(gl, 7, pipeline.chamInput.tex);
              gl.uniform2f(pipeline.loc.copyTexel, 1 / w, 1 / h);
              gl.drawArrays(gl.TRIANGLES, 0, 3);
            }

            if (wantGlow) {
              const radius = Math.max(1, Math.min(24, Math.round(Number(config.bloomRadius) || 14)));

              if (pipeline.kernelSize !== radius) {
                buildKernel(radius);
              }

              const compression = Math.max(1, Math.min(10, Number(config.bloomCompression) || 2));
              gl.useProgram(pipeline.blurProg);
              gl.uniform1fv(pipeline.loc.blurKernel, pipeline.kernelVec);
              gl.uniform1i(pipeline.loc.blurRadius, pipeline.kernelSize);
              gl.disable(gl.BLEND);
              gl.bindFramebuffer(gl.FRAMEBUFFER, pipeline.blurTarget.fb);
              gl.viewport(0, 0, pipeline.blurTarget.w, pipeline.blurTarget.h);
              bindUnit(gl, 5, pipeline.glowInput.tex);
              bindUnit(gl, 6, pipeline.glowInput.tex);
              gl.uniform2f(pipeline.loc.blurTexel, 1 / pipeline.blurTarget.w, 1 / pipeline.blurTarget.h);
              gl.uniform2f(pipeline.loc.blurDir, compression, 0);
              gl.uniform1i(pipeline.loc.blurCut, 0);
              gl.drawArrays(gl.TRIANGLES, 0, 3);
              gl.bindFramebuffer(gl.FRAMEBUFFER, null);
              gl.viewport(0, 0, w, h);
              gl.enable(gl.BLEND);
              bindUnit(gl, 5, pipeline.blurTarget.tex);
              bindUnit(gl, 6, pipeline.glowInput.tex);
              gl.uniform2f(pipeline.loc.blurTexel, 1 / w, 1 / h);
              gl.uniform2f(pipeline.loc.blurDir, 0, compression);
              gl.uniform1i(pipeline.loc.blurCut, 1);
              gl.drawArrays(gl.TRIANGLES, 0, 3);
            }
          } finally {
            gl.activeTexture(gl.TEXTURE0 + 5);
            gl.bindTexture(gl.TEXTURE_2D, prev5);
            gl.activeTexture(gl.TEXTURE0 + 6);
            gl.bindTexture(gl.TEXTURE_2D, prev6);
            gl.activeTexture(gl.TEXTURE0 + 7);
            gl.bindTexture(gl.TEXTURE_2D, prev7);
            restoreGl(gl, snap);
          }
        }

        pipeline.glowDirty = false;
        pipeline.chamDirty = false;
      }

      try {
        drawSkeleton(game);
      } catch {

      }
    }

    function forcedOptions(base, pass) {
      const out = Object.assign({}, base || {});
      out.alpha = 1;
      out.hidden = false;
      out.glint = false;
      out.glintOnly = false;
      out.attach = null;
      out.inv = false;

      if (pass && pass.overlay) {
        out.overlay = pass.overlay;
        out.bright = true;
        out.tint = null;
      }

      return out;
    }

    function capturePose(anim) {
      const out = {};
      const names = ['head', 'rarm', 'larm', 'rleg', 'lleg'];

      for (const name of names) {
        const part = anim && anim[name];
        out[name] = part
          ? { rx: Number(part.rx) || 0, ry: Number(part.ry) || 0, rz: Number(part.rz) || 0 }
          : { rx: 0, ry: 0, rz: 0 };
      }

      return out;
    }

    function drawModelHook(r, raw, model, tex, mat, anim, light, env, opts) {
      const o = opts || {};

      if (silhouettePass) {
        const pass = forcedPass;
        const clean = Boolean(pass && pass.clean);
        return raw(model, tex, mat, anim, clean ? pass.light : light, clean ? pass.env : env, forcedOptions(o, pass || {}));
      }

      const result = raw(model, tex, mat, anim, light, env, o);

      try {
        duplicateForEsp(r, raw, model, tex, mat, anim, light, env, o);
      } catch {

      }

      return result;
    }

    function duplicateForEsp(r, raw, model, tex, mat, anim, light, env, o) {
      const entity = mobCtx;
      const game = window.game || hookedGame;

      if (!entity || !config.enabled || !game || game.renderer !== r) {
        return;
      }

      if (!pipeline || pipeline.gl !== r.gl || !r.gl || r.gl.isContextLost()) {
        return;
      }

      if (r.shRecOnly || o.glintOnly) {
        return;
      }

      if (Object.prototype.hasOwnProperty.call(r, '__riseEspDrawShadow') && r.drawShadow !== r.__riseEspDrawShadow) {
        return;
      }

      const skel = skelActive() && isGlowTarget(entity);

      if (skel && !skeletonData.has(entity)) {
        skeletonData.set(entity, {
          mat: new Float32Array(mat),
          pose: capturePose(anim),
          hurt: Number(entity.hurtTime) > 0
        });
      }

      const glow = glowActive() && pipeline.glowInput && isGlowTarget(entity);
      const cham = chamActive() && pipeline.chamInput && isChamTarget(entity);

      if (!glow && !cham) {
        return;
      }

      const gl = r.gl;
      const saved = {
        fb: gl.getParameter(gl.FRAMEBUFFER_BINDING),
        viewport: gl.getParameter(gl.VIEWPORT),
        scissor: gl.isEnabled(gl.SCISSOR_TEST),
        active: gl.getParameter(gl.ACTIVE_TEXTURE),
        program: gl.getParameter(gl.CURRENT_PROGRAM),
        vao: gl.getParameter(gl.VERTEX_ARRAY_BINDING),
        mask: gl.getParameter(gl.COLOR_WRITEMASK)
      };
      const hurt = Number(entity.hurtTime) > 0;
      const previousFx = r.fxOn;
      const previousShRec = r.shRec;

      const run = (target, pass, isGlowTargetFlag) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb);
        gl.viewport(0, 0, target.w, target.h);

        if (saved.scissor) {
          gl.disable(gl.SCISSOR_TEST);
        }

        gl.colorMask(true, true, true, true);
        const prevForced = forcedPass;
        forcedPass = pass;
        silhouettePass = true;

        try {
          raw(model, tex, mat, anim, pass.clean ? pass.light : light, pass.clean ? pass.env : env, forcedOptions(o, pass));
        } finally {
          silhouettePass = false;
          forcedPass = prevForced;
        }

        if (isGlowTargetFlag) {
          pipeline.glowDirty = true;
        } else {
          pipeline.chamDirty = true;
        }
      };

      try {
        r.fxOn = false;
        r.shRec = null;

        if (glow) {
          const color = hurt
            ? [1, 0, 0, 1]
            : [config.color[0] / 255, config.color[1] / 255, config.color[2] / 255, 1];
          run(pipeline.glowInput, { overlay: color, clean: true, env: CLEAN_ENV, light: LIGHT }, true);
        }

        if (cham) {
          if (config.staticColor) {
            const base = hurt ? [255, 0, 0] : mixWhite(config.color, 0.4);
            run(pipeline.chamInput, {
              overlay: [base[0] / 255, base[1] / 255, base[2] / 255, 1],
              clean: true,
              env: CLEAN_ENV,
              light: LIGHT
            }, false);
          } else {
            run(pipeline.chamInput, { overlay: null, clean: false }, false);
          }
        }
      } finally {
        r.fxOn = previousFx;
        r.shRec = previousShRec;
        gl.bindFramebuffer(gl.FRAMEBUFFER, saved.fb);
        gl.viewport(saved.viewport[0], saved.viewport[1], saved.viewport[2], saved.viewport[3]);

        if (saved.scissor) {
          gl.enable(gl.SCISSOR_TEST);
        }

        gl.colorMask(saved.mask[0], saved.mask[1], saved.mask[2], saved.mask[3]);
        gl.useProgram(saved.program);
        gl.bindVertexArray(saved.vao);
        gl.activeTexture(saved.active);
      }
    }

    function ensureOverlay() {
      if (overlay?.isConnected) {
        return overlay;
      }

      if (!document.documentElement) {
        return null;
      }

      const canvas = document.createElement('canvas');
      canvas.id = 'rise-esp-overlay';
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
      overlay = canvas;
      overlayCtx = canvas.getContext('2d');
      resizeOverlay();
      return overlay;
    }

    function resizeOverlay() {
      if (!overlay || !overlayCtx) {
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(window.innerWidth));
      const height = Math.max(1, Math.round(window.innerHeight));
      const pixelWidth = Math.round(width * dpr);
      const pixelHeight = Math.round(height * dpr);

      if (overlay.width !== pixelWidth || overlay.height !== pixelHeight) {
        overlay.width = pixelWidth;
        overlay.height = pixelHeight;
      }

      overlay.style.width = `${width}px`;
      overlay.style.height = `${height}px`;
      overlayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      overlayW = width;
      overlayH = height;
      overlayDpr = dpr;
    }

    function clearOverlay() {
      if (overlayCtx) {
        overlayCtx.clearRect(0, 0, overlayW, overlayH);
      }
    }

    function matPoint(m, x, y, z) {
      return [
        m[0] * x + m[4] * y + m[8] * z + m[12],
        m[1] * x + m[5] * y + m[9] * z + m[13],
        m[2] * x + m[6] * y + m[10] * z + m[14]
      ];
    }

    function projectVp(vp, width, height, point) {
      const x = point[0];
      const y = point[1];
      const z = point[2];
      const cx = vp[0] * x + vp[4] * y + vp[8] * z + vp[12];
      const cy = vp[1] * x + vp[5] * y + vp[9] * z + vp[13];
      const cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];

      if (!(cw > 0.001) || !Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(cw)) {
        return null;
      }

      return [((cx / cw) * 0.5 + 0.5) * width, ((-cy / cw) * 0.5 + 0.5) * height];
    }

    function rotateVec(ang, vec) {
      let x = vec[0];
      let y = vec[1];
      let z = vec[2];
      const rx = ang && ang.rx ? ang.rx : 0;
      const ry = ang && ang.ry ? ang.ry : 0;
      const rz = ang && ang.rz ? ang.rz : 0;

      if (rx) {
        const c = Math.cos(rx);
        const s = Math.sin(rx);
        const y1 = y * c - z * s;
        const z1 = y * s + z * c;
        y = y1;
        z = z1;
      }

      if (ry) {
        const c = Math.cos(ry);
        const s = Math.sin(ry);
        const x1 = x * c + z * s;
        const z1 = -x * s + z * c;
        x = x1;
        z = z1;
      }

      if (rz) {
        const c = Math.cos(rz);
        const s = Math.sin(rz);
        const x1 = x * c - y * s;
        const y1 = x * s + y * c;
        x = x1;
        y = y1;
      }

      return [x, y, z];
    }

    function originPlus(origin, ang, vec) {
      const rotated = rotateVec(ang, vec);
      return [origin[0] + rotated[0], origin[1] + rotated[1], origin[2] + rotated[2]];
    }

    function drawSkeleton(game) {
      if (!skelActive()) {
        if (overlayCtx) {
          clearOverlay();
        }

        return;
      }

      if (!ensureOverlay() || !overlayCtx) {
        return;
      }

      if (
        window.innerWidth !== overlayW ||
        window.innerHeight !== overlayH ||
        Math.min(window.devicePixelRatio || 1, 2) !== overlayDpr
      ) {
        resizeOverlay();
      }

      clearOverlay();

      if (!config.enabled || !game || game.state !== 'play') {
        return;
      }

      const r = game.renderer;
      const vp = r && r.vp;

      if (!vp) {
        return;
      }

      const width = overlayW;
      const height = overlayH;
      const col = config.whiteColor ? [255, 255, 255] : config.color;
      overlayCtx.strokeStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, 1)`;
      overlayCtx.lineWidth = Math.max(1, Math.min(6, (Number(config.width) || 0.5) * 2));
      overlayCtx.lineCap = 'round';
      overlayCtx.lineJoin = 'round';

      for (const [entity, data] of skeletonData) {
        if (!isGlowTarget(entity)) {
          continue;
        }

        const m = data.mat;
        const pose = data.pose;
        const local = (x, y, z) => matPoint(m, x * BONE_SCALE, y * BONE_SCALE, z * BONE_SCALE);
        const segments = [];

        segments.push([local(-0.125, 0.75, 0), local(0.125, 0.75, 0)]);
        segments.push([local(0, 0.75, 0), local(0, 1.3, 0)]);
        segments.push([local(-0.375, 1.3, 0), local(0.375, 1.3, 0)]);
        const larm = originPlus([-0.375, 1.3, 0], pose.larm, [0, -0.5, 0]);
        const rarm = originPlus([0.375, 1.3, 0], pose.rarm, [0, -0.5, 0]);
        const lleg = originPlus([-0.125, 0.75, 0], pose.lleg, [0, -0.75, 0]);
        const rleg = originPlus([0.125, 0.75, 0], pose.rleg, [0, -0.75, 0]);
        const head = originPlus([0, 1.3, 0], pose.head, [0, 0.3, 0]);
        segments.push([local(-0.375, 1.3, 0), local(larm[0], larm[1], larm[2])]);
        segments.push([local(0.375, 1.3, 0), local(rarm[0], rarm[1], rarm[2])]);
        segments.push([local(-0.125, 0.75, 0), local(lleg[0], lleg[1], lleg[2])]);
        segments.push([local(0.125, 0.75, 0), local(rleg[0], rleg[1], rleg[2])]);
        segments.push([local(0, 1.3, 0), local(head[0], head[1], head[2])]);
        overlayCtx.beginPath();

        for (const seg of segments) {
          const a = projectVp(vp, width, height, seg[0]);
          const b = projectVp(vp, width, height, seg[1]);

          if (!a || !b) {
            continue;
          }

          overlayCtx.moveTo(a[0], a[1]);
          overlayCtx.lineTo(b[0], b[1]);
        }

        overlayCtx.stroke();
      }
    }

    function ensureHooks() {
      const game = window.game;

      if (!game || !game.renderer) {
        return;
      }

      const r = game.renderer;

      if (typeof r.drawModel === 'function' && !r.__riseEspDrawModelWrap) {
        if (!Object.prototype.hasOwnProperty.call(r, '__riseEspDrawShadow')) {
          r.__riseEspDrawShadow = typeof r.drawShadow === 'function' ? r.drawShadow : null;
        }

        const raw = r.drawModel.bind(r);
        const wrapped = function riseEspDrawModel(model, tex, mat, anim, light, env, opts) {
          return drawModelHook(r, raw, model, tex, mat, anim, light, env, opts);
        };
        wrapped.__riseEspDrawModelWrap = true;
        r.__riseEspDrawModelWrap = wrapped;
        r.drawModel = wrapped;
      }

      if (hookedGame === game) {
        return;
      }

      hookedGame = game;

      if (typeof game.drawMob === 'function' && !game.__riseEspDrawMobWrap) {
        const rawMob = game.drawMob;
        const wrappedMob = function riseEspDrawMob(...args) {
          const entity = args[0] || null;
          const previous = mobCtx;
          mobCtx = entity;

          try {
            return rawMob.apply(this, args);
          } finally {
            mobCtx = previous;
          }
        };
        wrappedMob.__riseEspDrawMobWrap = true;
        game.__riseEspDrawMobWrap = wrappedMob;
        game.drawMob = wrappedMob;
      }

      if (typeof game.render === 'function' && !game.__riseEspRenderWrap) {
        const rawRender = game.render;
        const wrappedRender = function riseEspRender(...args) {
          const self = this || game;

          try {
            prepFrame(self);
          } catch {

          }

          try {
            return rawRender.apply(self, args);
          } finally {
            try {
              finishFrame(self);
            } catch {

            }
          }
        };
        wrappedRender.__riseEspRenderWrap = true;
        game.__riseEspRenderWrap = wrappedRender;
        game.render = wrappedRender;
      }
    }

    bridge.onConfig('rise-esp', (data) => {
      if (!data || data.type !== 'config') {
        return;
      }

      const color = Array.isArray(data.color) && data.color.length >= 3
        ? data.color.slice(0, 3).map((value) => {
          const number = Number(value);
          return Number.isFinite(number) ? Math.max(0, Math.min(255, Math.round(number))) : 0;
        })
        : config.color;

      config = {
        enabled: Boolean(data.enabled),
        glow: Boolean(data.glow),
        chams: Boolean(data.chams),
        staticColor: Boolean(data.staticColor),
        skeletal: Boolean(data.skeletal),
        whiteColor: Boolean(data.whiteColor),
        width: clampNumber(data.width, 0.1, 1.5, 0.5),
        color,
        shaders: data.shaders !== false,
        bloomRadius: Math.round(clampNumber(data.bloomRadius, 1, 30, 14)),
        bloomCompression: clampNumber(data.bloomCompression, 1, 10, 2),
        targetPlayer: data.targetPlayer !== false,
        targetInvisibles: Boolean(data.targetInvisibles),
        targetAnimals: Boolean(data.targetAnimals),
        targetMobs: Boolean(data.targetMobs),
        targetTeammates: data.targetTeammates !== false,
        targetTargets: Boolean(data.targetTargets)
      };

      if (!config.enabled || !config.skeletal) {
        if (overlayCtx) {
          clearOverlay();
        }

        if (!config.enabled) {
          skeletonData.clear();
        }
      }

      if (!config.enabled && pipeline) {
        pipeline.glowDirty = false;
        pipeline.chamDirty = false;
      }
    });

    window.addEventListener('resize', resizeOverlay);
    ensureHooks();
    setInterval(() => {
      try {
        ensureHooks();
      } catch {

      }
    }, 300);
  }
})();
