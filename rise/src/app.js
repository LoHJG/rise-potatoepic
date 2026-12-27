import { ImGui, ImGuiImplWeb, ImVec2, ImVec4 } from "../vendor/imgui.js";
import { createInterface } from "./interface.js";
import { LOCALES, loadLocales, createLocalization } from "./localization.js";
import { createNextGen } from "./nextgen.js";

export async function startRiseImGui() {
if (globalThis.__RISE_IMGUI_GAME__ === true && !globalThis.__riseAssetFetchWrapped) {
  const assets = globalThis.__RISE_EMBEDDED_ASSETS__ || {};
  const nativeFetch = globalThis.fetch.bind(globalThis);
  const assetResponse = (dataUrl) => {
    const comma = dataUrl.indexOf(",");
    if (comma < 0) return new Response("", { status: 404 });
    const meta = dataUrl.slice(5, comma);
    const mime = meta.replace(";base64", "");
    const body = dataUrl.slice(comma + 1);
    if (!meta.endsWith(";base64")) {
      return new Response(decodeURIComponent(body), { status: 200, headers: { "Content-Type": mime } });
    }
    const binary = atob(body);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new Response(bytes, { status: 200, headers: { "Content-Type": mime } });
  };
  globalThis.fetch = function riseHostFetch(input, init) {
    const url = typeof input === "string" ? input : (input && input.url) || "";
    if (url.indexOf("chrome-extension://") === 0) {
      const marker = url.indexOf("/rise/");
      if (marker >= 0) {
        const dataUrl = assets[url.slice(marker + 6)];
        return Promise.resolve(dataUrl ? assetResponse(dataUrl) : new Response("", { status: 404 }));
      }
    }
    return nativeFetch(input, init);
  };
  globalThis.__riseAssetFetchWrapped = true;
}
const GAME_HOST = globalThis.__RISE_IMGUI_GAME__ === true;
const HOST_PARENT_ORIGIN = "https://www.bilibili.com";
const canvas = GAME_HOST
  ? (globalThis.__RISE_CANVAS__ || (window.game && window.game.renderer && window.game.renderer.canvas))
  : (document.getElementById("rise-direct-canvas") || document.getElementById("c"));
const RISE_BASE = globalThis.__RISE_BASE__ || "";
const LANG_MAPS = await loadLocales(RISE_BASE);
const I18N = createLocalization(LANG_MAPS);
window.__riseI18n = I18N;
const dpr = Math.min(2, window.devicePixelRatio || 1);
const mcv = document.createElement("canvas");
const mc = mcv.getContext("2d");
if (!GAME_HOST) {
  canvas.width = Math.max(1, Math.round((document.documentElement.clientWidth || window.innerWidth || 1) * dpr));
  canvas.height = Math.max(1, Math.round((document.documentElement.clientHeight || window.innerHeight || 1) * dpr));
}
await ImGuiImplWeb.Init({ canvas, backend: "webgl2" });
const gl = canvas.getContext("webgl2");

const js = async (u) => (await fetch(u)).json();
const MODS = globalThis.__RISE_MODULES__ || [];
let paletteRemote = null;
if (GAME_HOST) {
  window.__risePalette = {
    isOpen() { return Boolean(paletteRemote && paletteRemote.open); },
    state() { return paletteRemote; }
  };
  globalThis.__riseSetValue = (name, field, value) => {
    try {
      window.parent.postMessage({ channel: "rise-imgui", type: "setValue", name, field, value }, HOST_PARENT_ORIGIN);
    } catch {

    }
  };
}
const [THEMES, KC, FLAGS] = await Promise.all([
  js(RISE_BASE + "data/themes695.json"), js(RISE_BASE + "data/keycolors.json"), js(RISE_BASE + "data/flags.json"),
]);

for (const [file, fam] of [["psr.ttf", "Product400"], ["psm.ttf", "Product500"], ["psb.ttf", "Product700"], ["psl.ttf", "Product300"], ["ic1.ttf", "Icon1"], ["ic3.ttf", "Icon3"],

  ["rise-icons.woff2", "R7Icons"], ["rise-module-icons-20261101.ttf", "R7Module"], ["rise-icon4-20261102.ttf", "R7Icon4"], ["dreamscape.woff2", "Dreamscape"]]) {
  const buf = await (await fetch(RISE_BASE + "fonts/" + file)).arrayBuffer();
  const ff = new FontFace(fam, buf);
  await ff.load();
  document.fonts.add(ff);
}
const FT = { L: "Product300", P: "Product400", M: "Product500", B: "Product700", I1: "Icon1", I3: "Icon3" };
const KCL = Object.entries(KC).map(([n, c]) => ({ n, c }));

function tex(src, near) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  const f = near ? gl.NEAREST : gl.LINEAR;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texRef(t);
}
const TEXMAP = new WeakMap();
const pendingTexDeletes = [];
function texRef(t) {
  const ref = ImGuiImplWeb.RegisterTexture(t);
  if (ref && typeof ref === "object") {
    TEXMAP.set(ref, { tex: t, id: ref._TexID });
  }
  return ref;
}
function releaseTex(ref) {
  if (!ref || typeof ref !== "object") return;
  const info = TEXMAP.get(ref);
  if (!info) return;
  TEXMAP.delete(ref);
  pendingTexDeletes.push(info);
}
function flushReleasedTextures() {
  if (!pendingTexDeletes.length) return;
  let ex = null;
  try {
    ex = typeof ImGuiImplWeb.GetEmscriptenExports === "function" ? ImGuiImplWeb.GetEmscriptenExports() : null;
  } catch {

  }
  for (const info of pendingTexDeletes) {
    try {
      gl.deleteTexture(info.tex);
    } catch {

    }
    try {
      if (ex && ex.GL && ex.GL.textures && info.id !== undefined && info.id !== null) {
        ex.GL.textures[info.id] = null;
      }
    } catch {

    }
  }
  pendingTexDeletes.length = 0;
}
function releaseTexMap(map, field) {
  for (const e of map.values()) {
    if (e && e[field]) releaseTex(e[field]);
  }
  map.clear();
}
async function imgTex(url, w, h) {
  const img = await new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = url;
  });
  imgTex.last = img;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  cv.getContext("2d").drawImage(img, 0, 0, w, h);
  return tex(cv, w <= 32);
}

const TEX = {};
const WURST_URL = GAME_HOST && globalThis.__RISE_EMBEDDED_ASSETS__ && globalThis.__RISE_EMBEDDED_ASSETS__["assets/wurst.png"]
  ? globalThis.__RISE_EMBEDDED_ASSETS__["assets/wurst.png"]
  : RISE_BASE + "assets/wurst.png";
TEX.wurst = await imgTex(WURST_URL, 758, 192);
const MC_ICONS_URL = "data:image/png;base64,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";
TEX.mcIcons = await (async () => {
  const image = await new Promise((resolve, reject) => {
    const item = new Image();
    item.onload = () => resolve(item);
    item.onerror = reject;
    item.src = MC_ICONS_URL;
  });
  const cv2 = document.createElement("canvas");
  cv2.width = 256;
  cv2.height = 256;
  const cx2 = cv2.getContext("2d");
  cx2.imageSmoothingEnabled = false;
  cx2.drawImage(image, 0, 0);
  return tex(cv2, true);
})();
TEX.flag = {};
for (const k in FLAGS) TEX.flag[k] = await imgTex("data:image/png;base64," + FLAGS[k], 30, 30);



const BLANK = (() => {
  const cv = document.createElement("canvas");
  cv.width = 1;
  cv.height = 1;
  return tex(cv, false);
})();

let frostRects = null;
let frostRadius = 0;
let XYZ = null;
const HUD_RECTS = {};
let hudLayoutAt = 0;
let hudLayoutData = {};

function readHudLayout() {
  const now = performance.now();

  if (now - hudLayoutAt < 300) return hudLayoutData;

  hudLayoutAt = now;

  try {
    if (GAME_HOST) {
      hudLayoutData = globalThis.__RISE_HUD_LAYOUT__ && typeof globalThis.__RISE_HUD_LAYOUT__ === "object" ? globalThis.__RISE_HUD_LAYOUT__ : {};
    } else {
      hudLayoutData = JSON.parse(localStorage.getItem("rise.hud.layout") || "{}") || {};
    }
  } catch {
    hudLayoutData = {};
  }

  return hudLayoutData;
}

function moveHudLayout(name, x, y, final) {
  const key = String(name || "");
  const nx = Number(x);
  const ny = Number(y);
  if (!key || !Number.isFinite(nx) || !Number.isFinite(ny)) return;
  const layout = readHudLayout();
  layout[key] = { x: nx, y: ny };
  hudLayoutData = layout;
  hudLayoutAt = performance.now();
  globalThis.__RISE_HUD_LAYOUT__ = layout;
  if (GAME_HOST) {
    try {
      window.parent.postMessage({
        channel: "rise-imgui",
        type: "hudMove",
        name: key,
        x: nx,
        y: ny,
        final: Boolean(final)
      }, HOST_PARENT_ORIGIN);
    } catch {

    }
  }
}

function gameChatOpen() {
  if (!GAME_HOST) {
    try {
      return Boolean(window.__RISE_HUD__ && window.__RISE_HUD__.chat && window.__RISE_HUD__.chat.open);
    } catch {
      return false;
    }
  }
  try {
    const ui = window.game && window.game.ui;
    if (!ui) return false;
    const screen = ui.screen;
    if (screen && (screen.isChat === true || /ChatScreen$/.test(String(screen.constructor && screen.constructor.name || "")))) {
      return true;
    }
    if (ui.input && document.activeElement === ui.input) {
      return true;
    }
  } catch {

  }
  try {
    return Boolean(window.__RISE_HOST_CHAT__ && window.__RISE_HOST_CHAT__.open);
  } catch {
    return false;
  }
}
let SEED = null;
let SCREEN = false;
let SCREEN_AT = 0;
let SCREEN_SEEN = false;


function applyGameScreen(value) {
  SCREEN = Boolean(value);
  SCREEN_AT = performance.now();
  SCREEN_SEEN = true;
}

function inGameScreen() {
  if (GAME_HOST) {
    try {
      return Boolean(window.game && window.game.state === "play");
    } catch {
      return false;
    }
  }

  if (!SCREEN_SEEN) return true;
  if (!SCREEN) return false;

  return performance.now() - SCREEN_AT < 400;
}

function collectFrost(x, y, w, h, radius, corner) {
  if (!frostRects) frostRects = [];
  frostRects.push({ x, y, w, h, r: Math.max(0, Number(corner) || 0), b: Math.max(0, Number(radius) || 0) });
  frostRadius = radius;
}

let blurPending = null;
let blurGfx = null;
let espGlowPending = null;
let glowGfx = null;
const blurKernels = new Map();

function flushFrost() {
  const rects = frostRects || [];
  frostRects = null;
  blurPending = GAME_HOST && rects.length ? rects : null;
}

function interfaceNumber(name, fallback) {
  const mod = MODS.find((item) => item.n === "Interface");
  if (!mod || !Array.isArray(mod.x)) return fallback;
  const entry = mod.x.find((value) => value.n === name || value.f === name);
  if (!entry) return fallback;
  const value = Number(entry.v);
  return Number.isFinite(value) ? value : fallback;
}

function blurKernel(radius) {
  const hit = blurKernels.get(radius);
  if (hit) return hit;
  const kernel = new Float32Array(64);
  const half = radius / 2;
  let sum = 0;
  for (let i = 0; i < radius; i += 1) {
    const x = i / half;
    kernel[i] = Math.exp(-0.5 * x * x) / (Math.abs(half) * 2.5066283);
    sum += i > 0 ? kernel[i] * 2 : kernel[0];
  }
  for (let i = 0; i < radius; i += 1) kernel[i] /= sum;
  blurKernels.set(radius, kernel);
  return kernel;
}

function makeGlProgram(vsSource, fsSource, uniforms) {
  const vs = gl.createShader(gl.VERTEX_SHADER);
  gl.shaderSource(vs, vsSource);
  gl.compileShader(vs);
  if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(vs) || "vertex shader");
  const fs = gl.createShader(gl.FRAGMENT_SHADER);
  gl.shaderSource(fs, fsSource);
  gl.compileShader(fs);
  if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(fs) || "fragment shader");
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "link");
  const u = {};
  for (const name of uniforms) u[name] = gl.getUniformLocation(program, name);
  return { program, u };
}

function makeBlurTarget(w, h) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  return { tex, fbo };
}

function disposeBlurGfx() {
  if (!blurGfx) return;
  try {
    for (const target of [blurGfx.scene, blurGfx.mask, blurGfx.out]) {
      if (!target) continue;
      gl.deleteFramebuffer(target.fbo);
      gl.deleteTexture(target.tex);
    }
    if (blurGfx.blurProg) gl.deleteProgram(blurGfx.blurProg.program);
    if (blurGfx.maskProg) gl.deleteProgram(blurGfx.maskProg.program);
    if (blurGfx.blurVao) gl.deleteVertexArray(blurGfx.blurVao);
    if (blurGfx.maskVao) gl.deleteVertexArray(blurGfx.maskVao);
  } catch {

  }
  blurGfx = null;
}

function ensureBlurGfx(w, h) {
  if (!blurGfx) {
    const blurProg = makeGlProgram(
      "#version 300 es\nout vec2 vUv;\nvoid main() {\n  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));\n  vUv = p;\n  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);\n}\n",
      "#version 300 es\nprecision highp float;\nin vec2 vUv;\nout vec4 fragColor;\nuniform sampler2D u_diffuse_sampler;\nuniform sampler2D u_other_sampler;\nuniform vec2 u_texel_size;\nuniform vec2 u_direction;\nuniform float u_radius;\nuniform float u_kernel[64];\nvoid main() {\n  vec2 uv = vUv;\n  float alpha = texture(u_other_sampler, uv).a;\n  if (u_direction.x == 0.0 && alpha == 0.0) discard;\n  vec4 color = texture(u_diffuse_sampler, uv) * u_kernel[0];\n  for (int i = 1; i < 64; i++) {\n    if (float(i) >= u_radius) break;\n    float f = float(i);\n    vec2 offset = f * u_texel_size * u_direction;\n    color += texture(u_diffuse_sampler, uv - offset) * u_kernel[i];\n    color += texture(u_diffuse_sampler, uv + offset) * u_kernel[i];\n  }\n  fragColor = vec4(color.rgb, u_direction.x == 0.0 ? alpha : 1.0);\n}\n",
      ["u_diffuse_sampler", "u_other_sampler", "u_texel_size", "u_direction", "u_radius", "u_kernel"]
    );
    const maskProg = makeGlProgram(
      "#version 300 es\nuniform vec2 u_res;\nuniform vec4 u_rect;\nout vec2 vPos;\nvoid main() {\n  vec2 c = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1));\n  vec2 px = u_rect.xy + c * u_rect.zw;\n  gl_Position = vec4(px.x / u_res.x * 2.0 - 1.0, 1.0 - px.y / u_res.y * 2.0, 0.0, 1.0);\n  vPos = c * u_rect.zw;\n}\n",
      "#version 300 es\nprecision highp float;\nin vec2 vPos;\nout vec4 fragColor;\nuniform vec2 u_size;\nuniform float u_radius;\nvoid main() {\n  vec2 halfSize = u_size * 0.5;\n  float r = clamp(u_radius, 0.0, min(halfSize.x, halfSize.y));\n  vec2 q = abs(vPos - halfSize) - halfSize + r;\n  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;\n  fragColor = vec4(1.0, 1.0, 1.0, clamp(0.5 - d, 0.0, 1.0));\n}\n",
      ["u_res", "u_rect", "u_size", "u_radius"]
    );
    blurGfx = {
      w: 0,
      h: 0,
      scene: null,
      mask: null,
      out: null,
      blurProg,
      maskProg,
      blurVao: gl.createVertexArray(),
      maskVao: gl.createVertexArray()
    };
  }

  if (blurGfx.w === w && blurGfx.h === h) return blurGfx;
  if (blurGfx.scene) {
    for (const target of [blurGfx.scene, blurGfx.mask, blurGfx.out]) {
      gl.deleteFramebuffer(target.fbo);
      gl.deleteTexture(target.tex);
    }
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  blurGfx.scene = makeBlurTarget(w, h);
  blurGfx.mask = makeBlurTarget(w, h);
  blurGfx.out = makeBlurTarget(w, h);
  blurGfx.w = w;
  blurGfx.h = h;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return blurGfx;
}

function renderImGuiBlur() {
  const rects = blurPending;
  blurPending = null;
  if (!GAME_HOST || !rects || !rects.length) return;
  const w = canvas.width | 0;
  const h = canvas.height | 0;
  const cw = canvas.clientWidth || window.innerWidth || 1;
  const ch = canvas.clientHeight || window.innerHeight || 1;
  if (w < 2 || h < 2) return;
  const scaleX = w / cw;
  const scaleY = h / ch;
  const radius = Math.max(1, Math.min(30, Math.round(interfaceNumber("blurRadius", 12))));
  const compression = Math.max(0.1, Math.min(10, Number(interfaceNumber("blurCompression", 3)) || 3));
  const gfx = ensureBlurGfx(w, h);
  const kernel = blurKernel(radius);
  const valid = [];
  for (const rect of rects) {
    if (!rect) continue;
    const rw = Number(rect.w) || 0;
    const rh = Number(rect.h) || 0;
    if (!(rw > 0.5) || !(rh > 0.5)) continue;
    valid.push(rect);
  }
  if (!valid.length) return;
  const prev = {
    fb: gl.getParameter(gl.FRAMEBUFFER_BINDING),
    viewport: gl.getParameter(gl.VIEWPORT),
    program: gl.getParameter(gl.CURRENT_PROGRAM),
    vao: gl.getParameter(gl.VERTEX_ARRAY_BINDING),
    active: gl.getParameter(gl.ACTIVE_TEXTURE),
    texture: gl.getParameter(gl.TEXTURE_BINDING_2D),
    scissor: gl.isEnabled(gl.SCISSOR_TEST),
    cull: gl.isEnabled(gl.CULL_FACE),
    depth: gl.isEnabled(gl.DEPTH_TEST),
    stencil: gl.isEnabled(gl.STENCIL_TEST),
    blend: gl.isEnabled(gl.BLEND),
    raster: gl.isEnabled(gl.RASTERIZER_DISCARD),
    depthMask: gl.getParameter(gl.DEPTH_WRITEMASK),
    colorMask: gl.getParameter(gl.COLOR_WRITEMASK)
  };

  gl.disable(gl.SCISSOR_TEST);
  gl.disable(gl.CULL_FACE);
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.STENCIL_TEST);
  gl.disable(gl.RASTERIZER_DISCARD);
  gl.colorMask(true, true, true, true);
  gl.depthMask(false);

  gl.bindFramebuffer(gl.FRAMEBUFFER, gfx.mask.fbo);
  gl.viewport(0, 0, w, h);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(gfx.maskProg.program);
  gl.bindVertexArray(gfx.maskVao);
  gl.uniform2f(gfx.maskProg.u.u_res, w, h);
  for (const rect of valid) {
    const rw = rect.w * scaleX;
    const rh = rect.h * scaleY;
    gl.uniform4f(gfx.maskProg.u.u_rect, rect.x * scaleX, rect.y * scaleY, rw, rh);
    gl.uniform2f(gfx.maskProg.u.u_size, rw, rh);
    gl.uniform1f(gfx.maskProg.u.u_radius, Math.max(0, Number(rect.r) || 0) * (scaleX + scaleY) * 0.5);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, gfx.scene.fbo);
  gl.readBuffer(gl.BACK);
  gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  gl.bindFramebuffer(gl.FRAMEBUFFER, gfx.out.fbo);
  gl.viewport(0, 0, w, h);
  gl.disable(gl.BLEND);
  gl.useProgram(gfx.blurProg.program);
  gl.bindVertexArray(gfx.blurVao);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, gfx.scene.tex);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, gfx.mask.tex);
  gl.uniform1i(gfx.blurProg.u.u_diffuse_sampler, 0);
  gl.uniform1i(gfx.blurProg.u.u_other_sampler, 1);
  gl.uniform2f(gfx.blurProg.u.u_texel_size, 1 / w, 1 / h);
  gl.uniform1f(gfx.blurProg.u.u_radius, radius);
  gl.uniform1fv(gfx.blurProg.u.u_kernel, kernel);
  gl.uniform2f(gfx.blurProg.u.u_direction, compression, 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, w, h);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ZERO);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, gfx.out.tex);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, gfx.mask.tex);
  gl.uniform2f(gfx.blurProg.u.u_direction, 0, compression);
  gl.drawArrays(gl.TRIANGLES, 0, 3);

  gl.bindFramebuffer(gl.FRAMEBUFFER, prev.fb);
  gl.viewport(prev.viewport[0], prev.viewport[1], prev.viewport[2], prev.viewport[3]);
  gl.useProgram(prev.program);
  gl.bindVertexArray(prev.vao);
  gl.activeTexture(prev.active);
  gl.bindTexture(gl.TEXTURE_2D, prev.texture);
  const setCap = (cap, enabled) => {
    if (enabled) gl.enable(cap);
    else gl.disable(cap);
  };
  setCap(gl.SCISSOR_TEST, prev.scissor);
  setCap(gl.CULL_FACE, prev.cull);
  setCap(gl.DEPTH_TEST, prev.depth);
  setCap(gl.STENCIL_TEST, prev.stencil);
  setCap(gl.BLEND, prev.blend);
  setCap(gl.RASTERIZER_DISCARD, prev.raster);
  gl.depthMask(prev.depthMask);
  gl.colorMask(prev.colorMask[0], prev.colorMask[1], prev.colorMask[2], prev.colorMask[3]);
}
function captureGlState() {
  return {
    fb: gl.getParameter(gl.FRAMEBUFFER_BINDING),
    viewport: gl.getParameter(gl.VIEWPORT),
    program: gl.getParameter(gl.CURRENT_PROGRAM),
    vao: gl.getParameter(gl.VERTEX_ARRAY_BINDING),
    active: gl.getParameter(gl.ACTIVE_TEXTURE),
    texture: gl.getParameter(gl.TEXTURE_BINDING_2D),
    scissor: gl.isEnabled(gl.SCISSOR_TEST),
    cull: gl.isEnabled(gl.CULL_FACE),
    depth: gl.isEnabled(gl.DEPTH_TEST),
    stencil: gl.isEnabled(gl.STENCIL_TEST),
    blend: gl.isEnabled(gl.BLEND),
    raster: gl.isEnabled(gl.RASTERIZER_DISCARD),
    depthMask: gl.getParameter(gl.DEPTH_WRITEMASK),
    colorMask: gl.getParameter(gl.COLOR_WRITEMASK)
  };
}

function restoreGlState(prev) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, prev.fb);
  gl.viewport(prev.viewport[0], prev.viewport[1], prev.viewport[2], prev.viewport[3]);
  gl.useProgram(prev.program);
  gl.bindVertexArray(prev.vao);
  gl.activeTexture(prev.active);
  gl.bindTexture(gl.TEXTURE_2D, prev.texture);
  const setCap = (cap, enabled) => {
    if (enabled) gl.enable(cap);
    else gl.disable(cap);
  };
  setCap(gl.SCISSOR_TEST, prev.scissor);
  setCap(gl.CULL_FACE, prev.cull);
  setCap(gl.DEPTH_TEST, prev.depth);
  setCap(gl.STENCIL_TEST, prev.stencil);
  setCap(gl.BLEND, prev.blend);
  setCap(gl.RASTERIZER_DISCARD, prev.raster);
  gl.depthMask(prev.depthMask);
  gl.colorMask(prev.colorMask[0], prev.colorMask[1], prev.colorMask[2], prev.colorMask[3]);
}

function ensureGlowGfx(w, h) {
  if (!glowGfx) {
    const bloomProg = makeGlProgram(
      "#version 300 es\nout vec2 vUv;\nvoid main() {\n  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));\n  vUv = p;\n  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);\n}\n",
      "#version 300 es\nprecision highp float;\nin vec2 vUv;\nout vec4 fragColor;\nuniform sampler2D u_diffuse_sampler;\nuniform sampler2D u_other_sampler;\nuniform vec2 u_texel_size;\nuniform vec2 u_direction;\nuniform float u_radius;\nuniform float u_kernel[64];\nvoid main() {\n  vec2 uv = vUv;\n  if (u_direction.x == 0.0) {\n    if (texture(u_other_sampler, uv).a > 0.0) discard;\n  }\n  vec4 center = texture(u_diffuse_sampler, uv);\n  vec4 color = center * u_kernel[0];\n  color.rgb *= color.a;\n  for (int i = 0; i < 64; i++) {\n    if (float(i) > u_radius) break;\n    vec2 offset = (u_texel_size * u_direction) * float(i);\n    vec4 left = texture(u_diffuse_sampler, uv - offset);\n    vec4 right = texture(u_diffuse_sampler, uv + offset);\n    left.rgb *= left.a;\n    right.rgb *= right.a;\n    color += (left + right) * u_kernel[i];\n  }\n  color.rgb /= max(color.a, 1e-6);\n  fragColor = color;\n}\n",
      ["u_diffuse_sampler", "u_other_sampler", "u_texel_size", "u_direction", "u_radius", "u_kernel"]
    );
    const primProg = makeGlProgram(
      "#version 300 es\nlayout(location=0) in vec2 aPos;\nlayout(location=1) in vec4 aColor;\nout vec4 vColor;\nvoid main() {\n  gl_Position = vec4(aPos, 0.0, 1.0);\n  vColor = aColor;\n}\n",
      "#version 300 es\nprecision highp float;\nin vec4 vColor;\nout vec4 fragColor;\nvoid main() {\n  fragColor = vColor;\n}\n",
      []
    );
    const fullVao = gl.createVertexArray();
    const primVao = gl.createVertexArray();
    const primBuf = gl.createBuffer();
    gl.bindVertexArray(primVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, primBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 8);
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    glowGfx = {
      w: 0,
      h: 0,
      input: null,
      out: null,
      bloomProg,
      primProg,
      fullVao,
      primVao,
      primBuf
    };
  }

  if (glowGfx.w === w && glowGfx.h === h) return glowGfx;

  if (glowGfx.input) {
    gl.deleteFramebuffer(glowGfx.input.fbo);
    gl.deleteTexture(glowGfx.input.tex);
  }

  if (glowGfx.out) {
    gl.deleteFramebuffer(glowGfx.out.fbo);
    gl.deleteTexture(glowGfx.out.tex);
  }

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  glowGfx.input = makeBlurTarget(w, h);
  glowGfx.out = makeBlurTarget(w, h);
  glowGfx.w = w;
  glowGfx.h = h;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return glowGfx;
}

function renderImGuiGlow() {
  const prims = espGlowPending;
  espGlowPending = null;
  if (!GAME_HOST || !prims || !prims.length) return;

  const w = canvas.width | 0;
  const h = canvas.height | 0;
  const cw = canvas.clientWidth || window.innerWidth || 1;
  const ch = canvas.clientHeight || window.innerHeight || 1;
  if (w < 2 || h < 2) return;

  const radius = Math.max(1, Math.min(30, Math.round(interfaceNumber("bloomRadius", 14))));
  const compression = Math.max(0.1, Math.min(10, Number(interfaceNumber("bloomCompression", 2)) || 2));
  const gfx = ensureGlowGfx(w, h);
  const kernel = blurKernel(radius);
  const data = [];
  const pushQuad = (x, y, rw, rh, from, to, alpha) => {
    const x1 = x / cw * 2 - 1;
    const y1 = 1 - y / ch * 2;
    const x2 = (x + rw) / cw * 2 - 1;
    const y2 = 1 - (y + rh) / ch * 2;
    const a = alpha === undefined ? 1 : Math.max(0, Math.min(1, Number(alpha) || 0));
    const r1 = (Number(from[0]) || 0) / 255;
    const g1 = (Number(from[1]) || 0) / 255;
    const b1 = (Number(from[2]) || 0) / 255;
    const r2 = (Number(to[0]) || 0) / 255;
    const g2 = (Number(to[1]) || 0) / 255;
    const b2 = (Number(to[2]) || 0) / 255;
    data.push(
      x1, y1, r1, g1, b1, a,
      x2, y1, r2, g2, b2, a,
      x2, y2, r2, g2, b2, a,
      x1, y1, r1, g1, b1, a,
      x2, y2, r2, g2, b2, a,
      x1, y2, r1, g1, b1, a
    );
  };

  for (const prim of prims) {
    if (!prim) continue;
    if (prim.kind === "fill") {
      pushQuad(prim.x, prim.y, prim.w, prim.h, prim.color, prim.color, prim.alpha);
    } else if (prim.kind === "gradient") {
      pushQuad(prim.x, prim.y, prim.w, prim.h, prim.from, prim.to, 1);
    }
  }

  if (!data.length) return;

  const prev = captureGlState();
  const vertices = new Float32Array(data);

  gl.disable(gl.SCISSOR_TEST);
  gl.disable(gl.CULL_FACE);
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.STENCIL_TEST);
  gl.disable(gl.RASTERIZER_DISCARD);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.colorMask(true, true, true, true);
  gl.depthMask(false);

  gl.bindFramebuffer(gl.FRAMEBUFFER, gfx.input.fbo);
  gl.viewport(0, 0, w, h);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(gfx.primProg.program);
  gl.bindVertexArray(gfx.primVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gfx.primBuf);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW);
  gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 6);

  gl.bindFramebuffer(gl.FRAMEBUFFER, gfx.out.fbo);
  gl.viewport(0, 0, w, h);
  gl.disable(gl.BLEND);
  gl.useProgram(gfx.bloomProg.program);
  gl.bindVertexArray(gfx.fullVao);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, gfx.input.tex);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, gfx.input.tex);
  gl.uniform1i(gfx.bloomProg.u.u_diffuse_sampler, 0);
  gl.uniform1i(gfx.bloomProg.u.u_other_sampler, 1);
  gl.uniform2f(gfx.bloomProg.u.u_texel_size, 1 / w, 1 / h);
  gl.uniform2f(gfx.bloomProg.u.u_direction, compression, 0);
  gl.uniform1f(gfx.bloomProg.u.u_radius, radius);
  gl.uniform1fv(gfx.bloomProg.u.u_kernel, kernel);
  gl.drawArrays(gl.TRIANGLES, 0, 3);

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, w, h);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(gfx.bloomProg.program);
  gl.bindVertexArray(gfx.fullVao);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, gfx.out.tex);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, gfx.input.tex);
  gl.uniform2f(gfx.bloomProg.u.u_direction, 0, compression);
  gl.drawArrays(gl.TRIANGLES, 0, 3);

  restoreGlState(prev);
}

const C = (r, g, b, a = 1) => ImGui.GetColorU32ImVec4(new ImVec4(r / 255, g / 255, b / 255, a));
const W_ = (a) => C(255, 255, 255, a);
const W2 = (a) => C(255, 255, 255, (220 / 255) * a);
const CB = (c, a = 1) => C(c[0], c[1], c[2], a);

const PW = 416, PH = 338, PR = 12, SB = 100;
const BGC = [23, 26, 33], SECC = [18, 20, 25];

let S = 1, PX = 0, PY = 0, D = null;
const X = (v) => PX + v * S;
const Y = (v) => PY + v * S;
const L = (v) => v * S;

const R = (x, y, w, h, c, r = 0, f = 0) => D.AddRectFilled(new ImVec2(X(x), Y(y)), new ImVec2(X(x + w), Y(y + h)), c, L(r), f);
const RS = (x, y, w, h, c, r = 0, th = 1) => D.AddRect(new ImVec2(X(x), Y(y)), new ImVec2(X(x + w), Y(y + h)), c, L(r), Math.max(1, L(th)), 0);
const IMG = (t, x, y, w, h, c = 0xffffffff) => D.AddImage(t, new ImVec2(X(x), Y(y)), new ImVec2(X(x + w), Y(y + h)), new ImVec2(0, 0), new ImVec2(1, 1), c);
const HRC = new Map();
const RRC = new Map();

function haloRingTex(w, h, sig, rad, thick) {
  const m = Math.max(2, Math.ceil(sig * 3));
  const ww = Math.max(2, Math.round(w));
  const hh = Math.max(2, Math.round(h));
  const t = Math.max(1, Math.round(thick));
  const key = ww + "|" + hh + "|" + Math.round(sig) + "|" + Math.round(rad) + "|" + t;
  const hit = RRC.get(key);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = ww + 2 * m;
  cv.height = hh + 2 * m;
  const cx = cv.getContext("2d");
  cx.filter = "blur(" + Math.max(1, Math.round(sig)) + "px)";
  cx.strokeStyle = "#fff";
  cx.lineWidth = t;
  const rr = Math.max(0, Math.min(Math.round(rad), hh / 2));
  const x0 = m, y0 = m, x1 = m + ww, y1 = m + hh;
  cx.beginPath();
  cx.moveTo(x0 + rr, y0);
  cx.lineTo(x1 - rr, y0);
  cx.arcTo(x1, y0, x1, y0 + rr, rr);
  cx.lineTo(x1, y1 - rr);
  cx.arcTo(x1, y1, x1 - rr, y1, rr);
  cx.lineTo(x0 + rr, y1);
  cx.arcTo(x0, y1, x0, y1 - rr, rr);
  cx.lineTo(x0, y0 + rr);
  cx.arcTo(x0, y0, x0 + rr, y0, rr);
  cx.closePath();
  cx.stroke();
  cx.filter = "none";
  cx.globalCompositeOperation = "destination-out";
  const ir = Math.max(0, Math.min(Math.round(rad), hh / 2));
  cx.beginPath();
  cx.moveTo(m + ir, m);
  cx.lineTo(m + ww - ir, m);
  cx.arcTo(m + ww, m, m + ww, m + ir, ir);
  cx.lineTo(m + ww, m + hh - ir);
  cx.arcTo(m + ww, m + hh, m + ww - ir, m + hh, ir);
  cx.lineTo(m + ir, m + hh);
  cx.arcTo(m, m + hh, m, m + hh - ir, ir);
  cx.lineTo(m, m + ir);
  cx.arcTo(m, m, m + ir, m, ir);
  cx.closePath();
  cx.fill();
  cx.globalCompositeOperation = "source-over";
  const glt = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, glt);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  const e = { t: texRef(glt), m, cv };
  if (RRC.size > 24) releaseTexMap(RRC, "t");
  RRC.set(key, e);
  return e;
}

function RR(x, y, w, h, sig, rad, thick, color) {
  const wc = L(w), hc = L(h);
  if (wc <= 0 || hc <= 0) return;
  const e = haloRingTex(wc, hc, sig, L(rad), thick);
  D.AddImage(e.t, new ImVec2(X(x) - e.m, Y(y) - e.m), new ImVec2(X(x) + wc + e.m, Y(y) + hc + e.m), new ImVec2(0, 0), new ImVec2(1, 1), color);
}
function haloRectTex(w, h, sig, rad) {
  const m = Math.max(2, Math.ceil(sig * 3));
  const ww = Math.max(1, Math.round(w)), hh = Math.max(1, Math.round(h));
  const key = ww + "|" + hh + "|" + Math.round(sig) + "|" + Math.round(rad);
  const hit = HRC.get(key);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = ww + 2 * m;
  cv.height = hh + 2 * m;
  const cx = cv.getContext("2d");
  cx.filter = "blur(" + Math.max(0.5, Math.round(sig)) + "px)";
  cx.fillStyle = "#fff";
  const rr = Math.min(Math.round(rad), hh / 2);
  if (rr > 0 && cx.roundRect) {
    cx.beginPath();
    cx.roundRect(m, m, ww, hh, rr);
    cx.fill();
  } else cx.fillRect(m, m, ww, hh);
  const e = { t: tex(cv, false), m };
  if (HRC.size > 80) releaseTexMap(HRC, "t");
  HRC.set(key, e);
  return e;
}
const LHC = new Map();
function listHalo(rects, sig) {
  if (!rects || !rects.length) return;
  const m = Math.max(2, Math.ceil(sig * 3));
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const r of rects) {
    x0 = Math.min(x0, X(r.x));
    y0 = Math.min(y0, Y(r.y));
    x1 = Math.max(x1, X(r.x + r.w));
    y1 = Math.max(y1, Y(r.y + r.h));
  }
  const bw = Math.max(1, Math.round(x1 - x0));
  const bh = Math.max(1, Math.round(y1 - y0));
  const key = bw + "|" + bh + "|" + m;
  let e = LHC.get(key);
  if (!e) {
    const ca = document.createElement("canvas");
    ca.width = bw;
    ca.height = bh;
    const cb = document.createElement("canvas");
    cb.width = bw + 2 * m;
    cb.height = bh + 2 * m;
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    e = { ca, xa: ca.getContext("2d"), cb, xb: cb.getContext("2d"), m, t, id: texRef(t), sg: "" };
    if (LHC.size > 8) releaseTexMap(LHC, "id");
    LHC.set(key, e);
  }
  const sg2 = rects
    .map((r) => [Math.round(X(r.x) - x0), Math.round(Y(r.y) - y0), Math.round(X(r.x + r.w) - X(r.x)), Math.round(Y(r.y + r.h) - Y(r.y)), Math.round(r.c[0]), Math.round(r.c[1]), Math.round(r.c[2]), Math.round((r.a === undefined ? 1 : r.a) * 255)].join(";"))
    .join("|");
  if (e.sg !== sg2) {
    e.sg = sg2;
    const xa = e.xa;
    const xb = e.xb;
    xa.clearRect(0, 0, bw, bh);
    for (const r of rects) {
      xa.fillStyle = "rgba(" + r.c[0] + "," + r.c[1] + "," + r.c[2] + "," + (r.a === undefined ? 1 : r.a) + ")";
      xa.fillRect(Math.round(X(r.x) - x0), Math.round(Y(r.y) - y0), Math.round(X(r.x + r.w) - X(r.x)), Math.round(Y(r.y + r.h) - Y(r.y)));
    }
    xb.clearRect(0, 0, cbw(e), cbh(e));
    xb.filter = "blur(" + sig.toFixed(2) + "px)";
    xb.drawImage(e.ca, m, m);
    xb.filter = "none";
    xa.clearRect(0, 0, bw, bh);
    xa.fillStyle = "#000";
    for (const r of rects) xa.fillRect(Math.round(X(r.x) - x0), Math.round(Y(r.y) - y0), Math.round(X(r.x + r.w) - X(r.x)), Math.round(Y(r.y + r.h) - Y(r.y)));
    xb.globalCompositeOperation = "destination-out";
    xb.drawImage(e.ca, m, m);
    xb.globalCompositeOperation = "source-over";
    gl.bindTexture(gl.TEXTURE_2D, e.t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, e.cb);
    e.x0 = x0;
    e.y0 = y0;
  }
  D.AddImage(e.id, new ImVec2(x0 - m, y0 - m), new ImVec2(x0 + bw + m, y0 + bh + m), new ImVec2(0, 0), new ImVec2(1, 1), 0xffffffff);
}
const cbw = (e) => e.cb.width;
const cbh = (e) => e.cb.height;
function TDR(x, y, w, h, sig, rad, color) {
  const wc = L(w), hc = L(h);
  if (wc <= 0 || hc <= 0) return;
  const e = haloRectTex(wc, hc, sig, L(rad));
  D.AddImage(e.t, new ImVec2(X(x) - e.m, Y(y) - e.m), new ImVec2(X(x) + wc + e.m, Y(y) + hc + e.m), new ImVec2(0, 0), new ImVec2(1, 1), color);
}
const BLC = new Map();
const bloomKernel = (size) => {
  const f = size / 2;
  const k = new Float32Array(size);
  let sum = 0;
  for (let i = 0; i < size; i++) {
    const a = i / f;
    k[i] = (1 / (Math.abs(f) * 2.5066283)) * Math.exp(-0.5 * a * a);
    sum += i > 0 ? k[i] * 2 : k[0];
  }
  for (let i = 0; i < size; i++) k[i] /= sum;
  return k;
};
function bloomTex(wc, hc, sig, rad) {
  const key = Math.round(wc) + "|" + Math.round(hc) + "|" + Math.round(sig * 2) + "|" + Math.round(rad);
  let e = BLC.get(key);
  if (e) return e;

  const comp = 2;
  const size = Math.max(2, Math.round((sig / comp) * 2));
  const kern = bloomKernel(size);
  const m = size * comp + 1;
  const bw = Math.max(2, Math.round(wc));
  const bh = Math.max(2, Math.round(hc));
  const cw = bw + m * 2;
  const chh = bh + m * 2;
  const rr = Math.max(0, Math.min(Math.round(rad), Math.min(bw, bh) / 2));

  const cv = document.createElement("canvas");
  cv.width = cw;
  cv.height = chh;
  const cx = cv.getContext("2d");
  cx.fillStyle = "#fff";
  cx.beginPath();
  if (rr > 0 && cx.roundRect) cx.roundRect(m, m, bw, bh, rr);
  else cx.rect(m, m, bw, bh);
  cx.fill();
  const src = cx.getImageData(0, 0, cw, chh).data;

  const n = cw * chh;
  const a0 = new Float32Array(n);
  for (let i = 0; i < n; i++) a0[i] = src[i * 4 + 3] / 255;
  const a1 = new Float32Array(n);
  const a2 = new Float32Array(n);
  const step = comp;

  for (let y = 0; y < chh; y++) {
    const row = y * cw;
    for (let x = 0; x < cw; x++) {
      let acc = a0[row + x] * kern[0];
      for (let f = 1; f < size; f++) {
        const d = f * step;
        const l = x - d >= 0 ? a0[row + x - d] : 0;
        const r = x + d < cw ? a0[row + x + d] : 0;
        acc += (l + r) * kern[f];
      }
      a1[row + x] = acc;
    }
  }
  for (let x = 0; x < cw; x++) {
    for (let y = 0; y < chh; y++) {
      let acc = a1[y * cw + x] * kern[0];
      for (let f = 1; f < size; f++) {
        const d = f * step;
        const u = y - d >= 0 ? a1[(y - d) * cw + x] : 0;
        const b = y + d < chh ? a1[(y + d) * cw + x] : 0;
        acc += (u + b) * kern[f];
      }
      a2[y * cw + x] = a0[y * cw + x] > 0.02 ? 0 : acc;
    }
  }

  const out = cx.createImageData(cw, chh);
  for (let i = 0; i < n; i++) {
    const a = a2[i] <= 0 ? 0 : a2[i] >= 1 ? 255 : (a2[i] * 255) | 0;
    out.data[i * 4] = 255;
    out.data[i * 4 + 1] = 255;
    out.data[i * 4 + 2] = 255;
    out.data[i * 4 + 3] = a;
  }
  cx.putImageData(out, 0, 0);

  e = { t: tex(cv, false), m };
  if (BLC.size > 96) releaseTexMap(BLC, "t");
  BLC.set(key, e);
  return e;
}



const GRC = new Map();
function gradRound(x, y, w, h, r, ca, cb, a0, a1, rimA) {
  const wc = Math.max(1, Math.round(L(w)));
  const hc = Math.max(1, Math.round(L(h)));
  const rc = Math.max(0, Math.min(Math.round(L(r)), Math.min(wc, hc) / 2));
  const A0 = a0 == null ? 1 : a0;
  const A1 = a1 == null ? 1 : a1;
  const RA = rimA || 0;
  const key = wc + "|" + hc + "|" + rc + "|" + ca.join(",") + "|" + cb.join(",") + "|" + A0.toFixed(3) + "|" + A1.toFixed(3) + "|" + RA.toFixed(3);
  let e = GRC.get(key);
  if (!e) {
    const cv = document.createElement("canvas");
    cv.width = wc;
    cv.height = hc;
    const cx = cv.getContext("2d");
    const g = cx.createLinearGradient(0, 0, wc, 0);
    g.addColorStop(0, "rgba(" + (ca[0] | 0) + "," + (ca[1] | 0) + "," + (ca[2] | 0) + "," + A0 + ")");
    g.addColorStop(1, "rgba(" + (cb[0] | 0) + "," + (cb[1] | 0) + "," + (cb[2] | 0) + "," + A1 + ")");
    cx.fillStyle = g;
    cx.beginPath();
    if (rc > 0 && cx.roundRect) cx.roundRect(0, 0, wc, hc, rc);
    else cx.rect(0, 0, wc, hc);
    cx.fill();
    if (RA > 0) {
      cx.strokeStyle = "rgba(255,255,255," + RA + ")";
      cx.lineWidth = 1;
      cx.beginPath();
      if (rc > 0.5 && cx.roundRect) cx.roundRect(0.5, 0.5, wc - 1, hc - 1, Math.max(0, rc - 0.5));
      else cx.rect(0.5, 0.5, wc - 1, hc - 1);
      cx.stroke();
    }
    e = { t: tex(cv, false) };
    if (GRC.size > 64) releaseTexMap(GRC, "t");
    GRC.set(key, e);
  }
  D.AddImage(e.t, new ImVec2(X(x), Y(y)), new ImVec2(X(x + w), Y(y + h)), new ImVec2(0, 0), new ImVec2(1, 1), 0xffffffff);
}
function bloom(x, y, w, h, sig, rad, color, keyW, keyH) {
  const wc = L(w), hc = L(h);
  if (wc <= 0.5 || hc <= 0.5) return;
  let e = null;
  let mx = 0;
  let my = 0;

  if (Number.isFinite(keyW) && Number.isFinite(keyH) && keyW >= 2 && keyH >= 2) {
    const refScale = w > 0.5 ? keyW / w : 1;
    e = bloomTex(keyW, keyH, sig, rad * refScale);
    mx = e.m * wc / keyW;
    my = e.m * hc / keyH;
  } else {
    e = bloomTex(wc, hc, sig, L(rad));
    mx = e.m;
    my = e.m;
  }

  D.AddImage(e.t, new ImVec2(X(x) - mx, Y(y) - my), new ImVec2(X(x) + wc + mx, Y(y) + hc + my), new ImVec2(0, 0), new ImVec2(1, 1), color);
}
const IMGPX = (t, x, y, w, h, u0, v0, u1, v1, c = 0xffffffff) => D.AddImage(t, new ImVec2(x, y), new ImVec2(x + w, y + h), new ImVec2(u0, v0), new ImVec2(u1, v1), c);
const IMGR = (t, x, y, w, h, c, r, f) => D.AddImageRounded(t, new ImVec2(X(x), Y(y)), new ImVec2(X(x + w), Y(y + h)), new ImVec2(0, 0), new ImVec2(1, 1), c, L(r), f);
const AVATAR_TEX = new Map();
function avatarTexture(url) {
  const key = typeof url === "string" ? url : "";
  if (!key) return null;
  let entry = AVATAR_TEX.get(key);
  if (!entry) {
    entry = { id: null, img: new Image() };
    try {
      entry.img.crossOrigin = "anonymous";
      entry.img.referrerPolicy = "no-referrer";
    } catch {

    }
    entry.img.onload = () => {
      try {
        const cv = document.createElement("canvas");
        cv.width = 128;
        cv.height = 128;
        const ctx = cv.getContext("2d");
        if (!ctx) return;
        const iw = entry.img.naturalWidth || entry.img.width || 128;
        const ih = entry.img.naturalHeight || entry.img.height || 128;
        const size = Math.min(iw, ih);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(entry.img, (iw - size) / 2, (ih - size) / 2, size, size, 0, 0, 128, 128);
        entry.id = tex(cv, false);
      } catch {

      }
    };
    entry.img.src = key;
    if (AVATAR_TEX.size > 16) releaseTexMap(AVATAR_TEX, "id");
    AVATAR_TEX.set(key, entry);
  }
  return entry.id;
}
const CLIP = (x, y, w, h) => D.PushClipRect(new ImVec2(X(x), Y(y)), new ImVec2(X(x + w), Y(y + h)), true);
const UNCLIP = () => D.PopClipRect();

const mcache = new Map();
function tw(text, size, font = FT.P) {
  const key = font + size + "|" + text;
  let v = mcache.get(key);
  if (v !== undefined) return v;
  mc.font = `400 ${size * 0.5 * 100}px ${font}`;
  v = mc.measureText(text).width / 100;
  if (mcache.size > 30000) mcache.clear();
  mcache.set(key, v);
  return v;
}

const tcache = new Map();
function glyphs(text, font, fpx) {
  const key = font + "|" + Math.round(fpx) + "|" + text;
  const hit = tcache.get(key);
  if (hit) return hit;
  const pad = 2;
  mc.font = `400 ${fpx}px ${font}`;
  const m = mc.measureText(text);
  const asc = m.fontBoundingBoxAscent || fpx * 0.9;
  const desc = m.fontBoundingBoxDescent || fpx * 0.25;
  const w = Math.max(1, Math.ceil(m.width) + pad * 2);
  const h = Math.ceil(asc + desc) + pad * 2;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const cx = cv.getContext("2d");
  cx.font = `400 ${fpx}px ${font}`;
  cx.fillStyle = "#fff";
  cx.fillText(text, pad, pad + asc);
  const e = { t: tex(cx.getImageData(0, 0, w, h), false), w, h, pad, asc, cv };
  if (tcache.size > 600) {
    const it = tcache.keys();
    for (let i = 0; i < 200; i++) {
      const k = it.next().value;
      const old = tcache.get(k);
      if (old) releaseTex(old.t);
      tcache.delete(k);
    }
  }
  tcache.set(key, e);
  return e;
}

const hcache = new Map();
function glyphsHalo(text, font, fpx, bpx) {
  const key = font + "|" + Math.round(fpx) + "|" + Math.round(bpx) + "|" + text;
  const hit = hcache.get(key);
  if (hit) return hit;
  const b = glyphs(text, font, fpx);
  const m = Math.max(2, Math.ceil(bpx * 2));
  const cv = document.createElement("canvas");
  cv.width = b.w + m * 2;
  cv.height = b.h + m * 2;
  const cx = cv.getContext("2d");
  cx.filter = "blur(" + Math.max(0.5, bpx) + "px)";
  cx.drawImage(b.cv, m, m);
  const e = { t: tex(cv, false), w: cv.width, h: cv.height, pad: b.pad + m, asc: b.asc + m };
  if (hcache.size > 400) releaseTexMap(hcache, "t");
  hcache.set(key, e);
  return e;
}

function TD2(e, x, y, size, color) {
  const k = S / st.S;
  const by = Y(y) + L(0.4195 * size - 2);
  const w = (e.w / dpr) * k;
  const h = (e.h / dpr) * k;
  const px = Math.round((X(x) - (e.pad / dpr) * k) * dpr) / dpr;
  const py = Math.round((by - (e.asc / dpr) * k) * dpr) / dpr;
  D.AddImage(e.t, new ImVec2(px, py), new ImVec2(px + w, py + h), new ImVec2(0, 0), new ImVec2(1, 1), color);
}
function TD(text, x, y, size, color, font = FT.P) {
  if (text === "" || text === null || text === undefined) return;
  TD2(glyphs(String(text), font, size * 0.5 * st.S * dpr), x, y, size, color);
}
function TDH(text, x, y, size, color, font, bpx) {
  if (text === "" || text === null || text === undefined) return;
  TD2(glyphsHalo(String(text), font, size * 0.5 * st.S * dpr, bpx), x, y, size, color);
}
function TC(text, xc, y, size, color, font = FT.P) {
  TD(text, xc - tw(String(text), size, font) / 2, y, size, color, font);
}

const GP = (2 * Math.PI) / 3;
const G2 = GP * 2;
const SM = (x) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
const GS = new Map();
function gstrip(cols, dir) {
  const key = (cols.length >= 3 ? 3 : 2) + cols.map((c) => c.join(",")).join("|") + (dir ? "v" : "h");
  const hit = GS.get(key);
  if (hit) return hit;
  const N = 1024;
  const cv = document.createElement("canvas");
  cv.width = dir ? 1 : N;
  cv.height = dir ? N : 1;
  const cx = cv.getContext("2d");
  const im = cx.createImageData(cv.width, cv.height);
  const d = im.data;
  for (let i = 0; i < N; i++) {
    const sv = (i / (N - 1)) * G2;
    const w1 = 0.5 + 0.5 * Math.sin(3 * sv);
    let c;
    if (cols.length >= 3) {
      const a = mixc(cols[0], cols[1], w1);
      const b = mixc(cols[1], cols[2], w1);
      const k = SM(Math.sin(3 * sv));
      c = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    } else c = mixc(cols[0], cols[1], w1);
    d[i * 4] = c[0];
    d[i * 4 + 1] = c[1];
    d[i * 4 + 2] = c[2];
    d[i * 4 + 3] = 255;
  }
  cx.putImageData(im, 0, 0);
  const e = { t: tex(cv, false), cv, dir, N };
  GS.set(key, e);
  return e;
}
const gwin = () => {
  const s0 = (performance.now() / 1000) % GP;
  return [s0 / G2, (s0 + 1) / G2];
};
function gradAnim(cols, x, y, w, h, r, f, a, dir = 0) {
  const e = gstrip(cols, dir);
  const [u0, u1] = gwin();
  const p0 = dir ? new ImVec2(0, u0) : new ImVec2(u0, 0);
  const p1 = dir ? new ImVec2(1, u1) : new ImVec2(u1, 1);
  D.AddImageRounded(e.t, new ImVec2(X(x), Y(y)), new ImVec2(X(x + w), Y(y + h)), p0, p1, CB([255, 255, 255], a), L(r), f);
}
const mixAt = (cols, sv) => {
  const w1 = 0.5 + 0.5 * Math.sin(3 * sv);
  if (cols.length >= 3) {
    const a = mixc(cols[0], cols[1], w1);
    const b = mixc(cols[1], cols[2], w1);
    const k = SM(Math.sin(3 * sv));
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  }
  return mixc(cols[0], cols[1], w1);
};
const RBT = { cv: null, cx: null, t: null, id: 0 };
function rbCol(i) {
  return HSB((Math.ceil((performance.now() + i * 500) / 10) % 360) / 360, 0.6, 1);
}
function gradRb(x, y, w, h, r, f, a) {
  if (!RBT.cv) {
    RBT.cv = document.createElement("canvas");
    RBT.cv.width = 128;
    RBT.cv.height = 1;
    RBT.cx = RBT.cv.getContext("2d");
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    RBT.t = t;
    RBT.id = ImGuiImplWeb.RegisterTexture(t);
  }
  const cols = [rbCol(0), rbCol(1), rbCol(2)];
  const s0 = (performance.now() / 1000) % GP;
  const im = RBT.cx.createImageData(128, 1);
  for (let i = 0; i < 128; i++) {
    const c = mixAt(cols, s0 + i / 127);
    im.data[i * 4] = c[0];
    im.data[i * 4 + 1] = c[1];
    im.data[i * 4 + 2] = c[2];
    im.data[i * 4 + 3] = 255;
  }
  RBT.cx.putImageData(im, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, RBT.t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, RBT.cv);
  IMGR(RBT.id, x, y, w, h, CB([255, 255, 255], a), r, f);
}
const GLC = new Map();
function gradHalo(cols, x, y, w, h, r, f, a, dir = 0) {
  const sw = Math.max(2, Math.round(w * S));
  const sh = Math.max(2, Math.round(h * S));
  const sg = 0.5 * 14 * 2 * (canvas.clientWidth / 1920);
  const m = Math.max(2, Math.ceil(sg * 3));
  const key = sw + "|" + sh + "|" + Math.round(r * S) + "|" + f;
  let e = GLC.get(key);
  if (!e) {
    const ca = document.createElement("canvas");
    ca.width = sw;
    ca.height = sh;
    const cb = document.createElement("canvas");
    cb.width = sw + 2 * m;
    cb.height = sh + 2 * m;
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    e = { ca, xa: ca.getContext("2d"), cb, xb: cb.getContext("2d"), m, t, id: texRef(t), sg };
    if (GLC.size > 96) releaseTexMap(GLC, "id");
    GLC.set(key, e);
  }
  const xa = e.xa;
  xa.clearRect(0, 0, sw, sh);
  const [sA] = gwin();
  xa.save();
  const rr = Math.round(r * S);
  const rad = [f & 16 ? rr : 0, f & 32 ? rr : 0, f & 128 ? rr : 0, f & 64 ? rr : 0];
  if (rr > 0) {
    xa.beginPath();
    xa.roundRect(0, 0, sw, sh, rad);
    xa.clip();
  }
  if (!e.pt) {
    e.pt = document.createElement("canvas");
    e.pt.width = 128;
    e.pt.height = 1;
    e.px = e.pt.getContext("2d");
  }
  const im = e.px.createImageData(128, 1);
  for (let i = 0; i < 128; i++) {
    const c = mixAt(cols, sA + i / 127);
    im.data[i * 4] = c[0];
    im.data[i * 4 + 1] = c[1];
    im.data[i * 4 + 2] = c[2];
    im.data[i * 4 + 3] = 255;
  }
  e.px.putImageData(im, 0, 0);
  if (dir) xa.drawImage(e.pt, 0, 0, 128, 1, 0, sw / 2 - 1, sw, 2);
  else xa.drawImage(e.pt, 0, 0, 128, 1, 0, 0, sw, sh);
  xa.restore();
  const xb = e.xb;
  xb.clearRect(0, 0, e.cb.width, e.cb.height);
  xb.filter = "blur(" + e.sg.toFixed(2) + "px)";
  xb.drawImage(e.ca, m, m);
  xb.filter = "none";
  gl.bindTexture(gl.TEXTURE_2D, e.t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, e.cb);
  const wc = L(w), hc = L(h);
  D.AddImage(e.id, new ImVec2(X(x) - e.m, Y(y) - e.m), new ImVec2(X(x) + wc + e.m, Y(y) + hc + e.m), new ImVec2(0, 0), new ImVec2(1, 1), CB([255, 255, 255], a));
}
const GC = new Map();
function grad(cols, w) {
  const key = cols.map((c) => c.join(",")).join("|") + "|" + Math.round(w * 4);
  let e = GC.get(key);
  if (e) return e;
  const cv = document.createElement("canvas");
  cv.width = Math.max(4, Math.round(w * dpr * 2));
  cv.height = 8;
  const cx = cv.getContext("2d");
  const g = cx.createLinearGradient(0, 0, cv.width, 0);
  cols.forEach((c, i) => g.addColorStop(cols.length === 2 ? i : i / (cols.length - 1), `rgb(${c[0]},${c[1]},${c[2]})`));
  cx.fillStyle = g;
  cx.fillRect(0, 0, cv.width, 8);
  e = tex(cv, false);
  GC.set(key, e);
  return e;
}
function gradRect(x, y, w, h, cols, r, f, a) {
  const e = grad(cols, Math.max(2, w));
  D.AddImageRounded(e, new ImVec2(X(x), Y(y)), new ImVec2(X(x + w), Y(y + h)), new ImVec2(0, 0), new ImVec2(1, 1), CB([255, 255, 255], a === undefined ? 1 : a), L(r), f);
}
function roundRectPath(x, y, w, h, r, seg) {
  const pts = [];
  const rad = Math.max(0, Math.min(r, Math.min(w, h) / 2));
  const corners = [
    [x + w - rad, y + rad, -Math.PI / 2, 0],
    [x + w - rad, y + h - rad, 0, Math.PI / 2],
    [x + rad, y + h - rad, Math.PI / 2, Math.PI],
    [x + rad, y + rad, Math.PI, Math.PI * 1.5]
  ];
  for (const corner of corners) {
    for (let i = 0; i <= seg; i += 1) {
      const a = corner[2] + (corner[3] - corner[2]) * (i / seg);
      pts.push([corner[0] + Math.cos(a) * rad, corner[1] + Math.sin(a) * rad]);
    }
  }
  return pts;
}
function gradOutline(x, y, w, h, r, th, cols, alpha) {
  const seg = 6;
  const outer = roundRectPath(x, y, w, h, r, seg);
  const inner = roundRectPath(x + th, y + th, w - th * 2, h - th * 2, Math.max(0, r - th), seg);
  const n = outer.length;
  const c1 = cols[0] || [255, 255, 255];
  const c2 = cols[1] || c1;
  for (let i = 0; i < n; i += 1) {
    const j = (i + 1) % n;
    const mx = (outer[i][0] + outer[j][0]) / 2;
    const t = Math.max(0, Math.min(1, (mx - x) / Math.max(1, w)));
    const col = CB([
      c1[0] + (c2[0] - c1[0]) * t,
      c1[1] + (c2[1] - c1[1]) * t,
      c1[2] + (c2[2] - c1[2]) * t
    ], alpha);
    D.AddQuadFilled(
      new ImVec2(X(outer[i][0]), Y(outer[i][1])),
      new ImVec2(X(outer[j][0]), Y(outer[j][1])),
      new ImVec2(X(inner[j][0]), Y(inner[j][1])),
      new ImVec2(X(inner[i][0]), Y(inner[i][1])),
      col
    );
  }
}

const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
let ti = THEMES.findIndex((t) => t.id === "BLEND");
if (ti < 0) ti = 0;
if (Number.isInteger(globalThis.__RISE_THEME__) && globalThis.__RISE_THEME__ >= 0 && globalThis.__RISE_THEME__ < THEMES.length) ti = globalThis.__RISE_THEME__;
const HSB = (h, sat, v) => {
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - sat), q = v * (1 - f * sat), t = v * (1 - (1 - f) * sat);
  const r = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6];
  return [r[0] * 255, r[1] * 255, r[2] * 255];
};
function accent(yLocal) {
  const th = THEMES[ti];
  if (th.rb) return HSB((Math.ceil((performance.now() + (yLocal || 0) * 10) / 10) % 360) / 360, 0.6, 1);
  const c = th.c;
  const f = Math.sin(performance.now() / 600 + yLocal * 0.06) * 0.5 + 0.5;
  if (c.length >= 3) return f <= 0.5 ? mixc(c[1], c[0], f * 2) : mixc(c[2], c[1], (f - 0.5) * 2);
  return mixc(c[0], c[1], f);
}
const dk = (c) => [c[0] * 0.7, c[1] * 0.7, c[2] * 0.7];
const AP = (yl) => accent((PY / S + yl) / 5);

const CATS = [
  ["SEARCH", "Search", "I3", "U"], ["COMBAT", "Combat", "I1", "a"], ["MOVEMENT", "Movement", "I1", "b"],
  ["PLAYER", "Player", "I1", "c"], ["RENDER", "Render", "I1", "g"], ["EXPLOIT", "Exploit", "I1", "a"],
  ["GHOST", "Ghost", "I1", "f"], ["SCRIPT", "CaS", "I3", "m"], ["THEME", "Themes", "I3", "U"], ["LANGUAGE", "Language", "I3", "U"],
];
const CATNAME = {};
for (const c of CATS) CATNAME[c[0]] = c[1];

function categoryName(id) {
  return I18N.catName(id, CATNAME[id] || id);
}

function modNameOf(m) {
  return I18N.modName(m.n, m.n);
}

function modDescOf(m) {
  return I18N.modDesc(m.n, m.d || "");
}

function refreshModuleAliases() {
  for (const m of MODS) {
    const names = [m.n, I18N.modName(m.n, m.n)].concat(m.a || []);
    m._al = Array.from(new Set(names.filter(Boolean).map((a) => String(a).toLowerCase().replace(/ /g, ""))));
  }
}

for (const m of MODS) {
  if (m.on) m._on = true;
}
refreshModuleAliases();
const GLOBAL = MODS.slice().sort((a, b) => (a.n < b.n ? -1 : a.n > b.n ? 1 : 0));

const LANGS = I18N.langList();

const EXPO = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const LINEAR = (x) => x;
class Anim {
  constructor(v, ms, ease = LINEAR) { this.v = v; this.t = v; this.from = v; this.ms = ms; this.el = 0; this.ease = ease; }
  to(t) { if (t !== this.t) { this.from = this.v; this.t = t; this.el = 0; } return this; }
  set(t) { this.v = this.t = this.from = t; this.el = 0; return this; }
}
function step(a, dt) {
  if (a.v === a.t && a.el >= a.ms) return a.v;
  a.el = Math.min(a.ms, a.el + dt);
  const p = a.ms <= 0 ? 1 : a.el / a.ms;
  a.v = p >= 1 ? a.t : a.from + (a.t - a.from) * a.ease(p);
  return a.v;
}

const st = {
  open: false,
  openA: new Anim(0.001, 300, EXPO),
  cat: "SEARCH", query: "",
  axT: 255, aqT: 255,
  scroll: 0, scrollT: 0, maxScroll: 0,
  tScroll: 0, tScrollT: 0, tMax: 0, wl: 0,
  drag: null, mouseDown: false, hover: true, flash: 0,
  lang: Math.max(0, LOCALES.indexOf(I18N.locale)), filter: -1, edit: "search", typed: false,
  cx: 0, cy: 0, S: 1, gx: -999, gy: -999,
};
const rowMap = new Map();
const catAnim = CATS.map(() => new Anim(0, 200, LINEAR));

function pushValue(o, value) {
  if (!o || !o.mod || !o.v) return;
  o.v.v = value;
  try {
    if (typeof globalThis.__riseSetValue === "function") globalThis.__riseSetValue(o.mod.n, String(o.v.f), value);
  } catch {

  }
}

function getRow(m) {
  let r = rowMap.get(m);
  if (!r) {
    r = { m, exp: false, hs: 38, ha: new Anim(38, 300, EXPO), al: new Anim(0, 150, LINEAR), hover: new Anim(0, 50, LINEAR), vals: [], y: 0, vis: false, hoverTo: 0 };
    r.vm = new Map();
    for (const v of m.x || []) {
      const sp = (v.mx - v.mn) || 1;
      const o = { v, mod: m, on: v.v, lo: v.a, hi: v.b, dv: v.dv !== undefined ? v.dv : v.v, dlo: v.dlo !== undefined ? v.dlo : v.a, dhi: v.dhi !== undefined ? v.dhi : v.b, azA: 0, azA2: 0, tl: 0, axp: new Anim(v.v ? 5 : 0, 100, LINEAR), drag: null, hb: v.h || v.p ? 1 : 0, pm: v.p ? v.p[0] : null, pmv: v.pmv || null };
      o.az = Math.min(1, Math.max(0, ((v.v === undefined ? v.mn : v.v) - v.mn) / sp));
      o.az2 = Math.min(1, Math.max(0, ((v.b === undefined ? v.mn : v.b) - v.mn) / sp));
      if (v.e) o.fn = new Function("V", "G", "EQ", "EQ2", "INC", "return (" + v.e + ")");
      r.vals.push(o);
      if (!r.vm.has(v.n)) r.vm.set(v.n, o);
    }
    r.hs = 38;
    rowMap.set(m, r);
  }
  return r;
}

const NRM = (x) => String(x === undefined || x === null ? "" : x).toLowerCase().replace(/[^a-z0-9]/g, "");

function vctx(r) {
  if (r.ctx) return r.ctx;
  const g = (n) => r.vm.get(n);
  r.ctx = {
    V: (n) => { const o = g(n); return o ? o.on : 0; },
    G: (n) => { const o = g(n); return o ? String(o.on === undefined || o.on === null ? "" : o.on) : ""; },
    EQ: (a, b) => NRM(a) === NRM(b),
    EQ2: (a, b) => String(a) === String(b),
    INC: (a, b) => String(a).includes(String(b)),
  };
  return r.ctx;
}

function vhid(r, o) {
  if (o.pm) {
    const p = o.pmv ? r.vm.get(o.pmv) : null;
    if (!p || String(p.on) !== o.pm) return true;
  }
  if (!o.fn) return false;
  const c = vctx(r);
  return !!o.fn(c.V, c.G, c.EQ, c.EQ2, c.INC);
}

function vH(o) { return o.v.t === "s" ? 28 : 14; }

const DEC = (s) => (s >= 1 ? 0 : Math.max(1, Math.ceil(-Math.log10(s) - 1e-9)));
const FN = (x, s) => {
  const d = DEC(s || 1);
  const v = Number(x);
  return (Number.isFinite(v) ? v : 0).toFixed(d).replace(/\.0+$/, "").replace(/(\.\d*?)0+$/, "$1");
};


const DPL = (x) => String(x).replace(/\.0/g, "");
const tbOff = (raw, cur, wpx) => {
  if (tw(raw, 16) <= wpx) return 0;
  let i = cur;
  while (i > 0 && tw(raw.slice(i - 1, cur), 16) < wpx) i--;
  return i;
};
const tbView = (raw, cur, wpx, ph) => {
  const empty = raw.trim() === "";
  const src = empty ? ph : raw;
  let off = 0, s1 = src;
  if (!empty) {
    off = tbOff(src, cur, wpx);
    s1 = src.slice(off);
    while (tw(s1, 16) > wpx && s1.length) s1 = s1.slice(0, -1);
  }
  return { empty, s1, cf: empty ? 0 : tw(src.slice(off, Math.min(cur, src.length)), 16) };
};

function vlay(r, y0) {
  const out = [];
  let vy = y0 + 39;
  for (const o of r.vals) {
    if (vhid(r, o)) continue;
    const h = vH(o);
    out.push({ o, y: vy, h, ind: o.hb ? 10 : 0 });
    vy += h;
  }
  return out;
}

function rowH(r) {
  let s = 0;
  for (const o of r.vals) if (!vhid(r, o)) s += vH(o);
  return Math.max(37, 38 + s - 1);
}

function listRows() {
  if (st.cat === "SEARCH") {
    const out = [];
    const q = st.query.toLowerCase();
    const parts = q.split(" ").concat([q.replace(/ /g, "")]);
    const seen = new Set();
    for (const p of parts) {
      for (const m of GLOBAL) {
        if (seen.has(m)) continue;
        for (const a of m._al) {
          if (a.includes(p)) {
            seen.add(m);
            out.push(getRow(m));
            break;
          }
        }
      }
    }
    return out;
  }
  return GLOBAL.filter((m) => m.c === st.cat).map(getRow);
}

function setLanguage(index) {
  const next = Math.max(0, Math.min(LANGS.length - 1, Number(index) || 0));
  st.lang = next;
  I18N.setLocale(LANGS[next][0]);
  refreshModuleAliases();
  rows = listRows();
  try {
    window.dispatchEvent(new CustomEvent("rise:lang", { detail: { locale: LANGS[next][0] } }));
  } catch {

  }
}

function kind() {
  if (st.cat === "SEARCH") return "search";
  if (st.cat === "THEME") return "theme";
  if (st.cat === "LANGUAGE") return "lang";
  if (st.cat === "SCRIPT") return "script";
  return "cat";
}

let rows = [];


let RECT = null;

function applyGameRect(x, y, w, h) {
  if (GAME_HOST) return;
  const nx = Number(x);
  const ny = Number(y);
  const nw = Number(w);
  const nh = Number(h);

  if (![nx, ny, nw, nh].every(Number.isFinite) || nw < 2 || nh < 2) return;

  const prev = RECT;
  RECT = { x: nx, y: ny, w: nw, h: nh };
  st.S = Math.min(2.6, Math.max(0.7, Math.min(nw / 452, nh / 360)));

  if (!prev) {
    st.cx = nx + nw / 2;
    st.cy = ny + nh / 2;
  } else {
    st.cx += (nx + nw / 2) - (prev.x + prev.w / 2);
    st.cy += (ny + nh / 2) - (prev.y + prev.h / 2);
  }
}

const hudW = () => (RECT ? RECT.w : canvas.clientWidth);
const hudH = () => (RECT ? RECT.h : canvas.clientHeight);
const hudOX = () => (RECT ? RECT.x : 0);
const hudOY = () => (RECT ? RECT.y : 0);

function resize() {
  const w = Math.max(1, canvas.clientWidth || window.innerWidth || 1), h = Math.max(1, canvas.clientHeight || window.innerHeight || 1);
  if (!GAME_HOST) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const bw = canvas.width || Math.round(w * dpr);
  const bh = canvas.height || Math.round(h * dpr);
  const io = ImGui.GetIO();
  io.DisplaySize = new ImVec2(w, h);
  io.DisplayFramebufferScale = new ImVec2(bw / w, bh / h);

  if (RECT) st.S = Math.min(2.6, Math.max(0.7, Math.min(RECT.w / 452, RECT.h / 360)));
  else st.S = Math.min(2.6, Math.max(0.7, Math.min(w / 452, h / 360)));

  if (!st.cx) {
    st.cx = (RECT ? RECT.x + RECT.w / 2 : w / 2);
    st.cy = (RECT ? RECT.y + RECT.h / 2 : h / 2);
  }
}
window.addEventListener("resize", resize);

function setCat(id) {
  if (st.cat === id) return;
  st.prev = { cat: st.cat, rows: rows.slice(), scroll: st.scroll, tScroll: st.tScroll };
  st.flash = performance.now();
  st.cat = id;
  st.scroll = st.scrollT = 0;
  st.tScroll = st.tScrollT = 0;
  for (const sc of st.secs || []) sc.t = sc.v = 0;
  st.aqT = 255;
  if (id === "THEME") { st.filter = -1; themeSnap(); }
  if (id === "SEARCH") st.typed = false;
  st.edit = id === "SEARCH" ? "search" : null;
  rows = listRows();
}
function toggle() {
  st.open = !st.open;
  st.openA.ms = st.open ? 300 : 100;
  st.openA.ease = st.open ? EXPO : LINEAR;
  if (st.open) {
    st.openA.set(0.001);
    st.axT = 255;
    st.flash = performance.now() - 150;
    st.scroll = st.scrollT = 0;
    st.tScroll = st.tScrollT = 0;
    if (st.cat === "SEARCH") st.edit = "search";
  } else {
    st.edit = null;
    st.flash = 0;
  }
  rows = listRows();
}

function sidebar() {
  const a = st.axT / 255;
  R(0, 0, SB, PH, C(SECC[0], SECC[1], SECC[2], a), PR, 80);
  for (let l = 0; l <= 8; l++) {
    const d4 = l * 50;
    D.AddCircleFilled(new ImVec2(X(SB), Y(PH / 2)), L(d4 / 2), CB(THEMES[ti].c[0], 1 / 255), 48);
  }
  const f = 9 + 5;
  const ly = 24.75 - (0.6059 * 42) / 2;
  TD("Rise", f, ly + 2, 32, W_(Math.min(st.axT, 255) / 255), FT.P);
  TD("6.9.5", f + tw("Rise", 32) + 0.4, ly, 16, CB(THEMES[ti].c[0], Math.min(st.axT, 200) / 255), FT.P);
  const px = 10;
  CATS.forEach((c, i) => {
    const y = 45.5 + i * 19.5;
    const act = st.cat === c[0];
    const ca = step(catAnim[i].to(act ? 255 : 0), dtF);
    const catText = categoryName(c[0]);
    const lw = tw(catText, 16);
    const iw = tw(c[3], 17, FT.I1);
    const pw = lw + 8 + iw + 8;
    const pa = Math.min(ca, st.axT) / 255;
    if (pa > 0.004) {
      TDR(px, y - 5, pw, 14, 0.5 * 14 * 2 * (canvas.clientWidth / 1920) / S, 5, CB(dk(AP(y)), pa));
      R(px, y - 5.5, pw, 15, CB(dk(AP(y)), pa), 5, 0);
    }
    const ix = px + ca / 80 + 3;
    const tc = W_(Math.min(act ? 255 : 200, st.axT) / 255);
    TD(c[3], ix, y, 17, tc, FT[c[2]]);
    TD(catText, ix + 4 + iw, y, 16, tc, FT.P);
  });
}

function shadowRect(x, y, w, h) {
  for (let f = 9; f >= 0; f -= 0.5) {
    const a = Math.max(0.5, (30 - f * 1.2) / 5.5) / 255;
    R(x - f / 2, y - f / 2, w + f, h + f, C(0, 0, 0, a), PR * 1.3, 0);
  }
}

function dropShadow() {
  if (st.openA.v <= 0.993) return;
  shadowRect(0, 0, PW, PH);
}

function rowDraw(r) {
  const x = 108, y = r.y, h = r.ha.v;
  const en = r.m._on;
  R(x, y, 283, h, C(0, 0, 0, 50 / 255), 6, 0);
  if (r.hover.v > 0.01) R(x, y, 283, h, C(0, 0, 0, r.hover.v / 255), 6, 0);
  const rowName = modNameOf(r.m);
  if (kind() === "search") TD("(" + categoryName(r.m.c) + ")", x + tw(rowName, 20) + 10, y + 10, 15, W_(64 / 255), FT.P);
  TD(rowName, x + 6, y + 8, 20, en ? CB(AP(y), 1) : W_(200 / 255), FT.P);
  TD(modDescOf(r.m), x + 6, y + 25, 15, W_(70 / 255), FT.P);

  if (r.al.v <= 1) return;
  for (const it of vlay(r, y)) {
    const o = it.o, t = o.v.t, vy = it.y, vx = x + 6 + it.ind;
    const a = Math.max(r.al.v - (it.ind ? 40 : 0), 0) / 255;
    if (a <= 0) continue;
    if (t === "b") {
      TD(o.v.n, vx, vy, 16, W2(a), FT.P);
      const d0 = vx + tw(o.v.n, 16) + 3;
      R(d0 + 2.5, vy, 5, 5, C(BGC[0], BGC[1], BGC[2], a), 2.5, 0);
      const s = o.axp.v;
      if (s > 0.2) R(d0 - s / 2 + 5, vy - s / 2 + 2.5, s, s, CB(THEMES[ti].c[0], a), s / 2, 0);
    } else if (t === "m") {
      const label = o.v.n + ":";
      TD(label, vx, vy, 16, W2(a), FT.P);
      TD(String(o.on), vx + tw(label, 16) + 2, vy, 16, W2(a), FT.P);
    } else if (t === "n" || t === "r") {
      const f = tw(o.v.n, 16) + 7;
      TD(o.v.n, vx, vy, 16, W2(a), FT.P);
      R(vx + f, vy + 1.5, 100, 2, C(BGC[0], BGC[1], BGC[2], a), 1, 0);
      const ed = st.edit && st.edit.o === o && st.edit.buf !== undefined ? st.edit : null;
      const raw = ed ? ed.buf : t === "n" ? FN(o.on, o.v.s) : FN(o.lo, o.v.s) + " " + FN(o.hi, o.v.s);
      const ph = t === "n" ? DPL(o.dv) : DPL(o.dlo) + " " + DPL(o.dhi);
      const bx2 = vx + f + 105;
      const vb = tbView(raw, ed ? (ed.i ?? raw.length) : raw.length, 20, ph);
      TD(vb.s1, bx2, vy, 16, W_(a * (vb.empty ? 0.3 : 1)), FT.P);
      if (ed) R(bx2 + vb.cf - 1, vy - 1, 0.6, 9, W_(a * (Math.sin(performance.now() / 150) + 1) / 2), 0, 0);
      const bx = vx + f;
      const nw = performance.now(), dtm = Math.min(60, nw - (o.tl || nw)), ka = Math.pow(29 / 30, dtm + 1);
      o.tl = nw;
      o.azA = o.az + (o.azA - o.az) * ka;
      o.azA2 = o.az2 + (o.azA2 - o.az2) * ka;
      if (t === "n") R(bx + o.azA * 100 - 2.5, vy, 5, 5, CB(THEMES[ti].c[0], a), 2.5, 0);
      else {
        const e0 = bx + o.azA * 100, e1 = bx + o.azA2 * 100;
        if (o.lo !== o.hi) R(e0, vy + 1.5, e1 - e0, 2, CB(THEMES[ti].c[0], Math.min(70 / 255, a)), 1, 0);
        R(e0 - 2.5, vy, 5, 5, CB(THEMES[ti].c[0], a), 2.5, 0);
        if (o.lo !== o.hi) R(e1 - 2.5, vy, 5, 5, CB(THEMES[ti].c[0], a), 2.5, 0);
      }
    } else if (t === "s") {
      TD(o.v.n, vx, vy, 16, W2(a), FT.P);
      const ed2 = st.edit && st.edit.o === o && st.edit.buf !== undefined ? st.edit : null;
      const raw = ed2 ? ed2.buf : o.on ? String(o.on) : "";
      const empty = raw === "";
      const txt = empty ? String(o.v.sh || "") : raw;
      TD(txt, vx, vy + 14, 16, W_(a * (empty ? (ed2 ? 0.3 : 0.2) : 1)), FT.P);
      if (ed2) R(vx + tw(txt.slice(0, ed2.i ?? txt.length), 16) + 1, vy + 13, 0.6, 9, W_(a * (Math.sin(performance.now() / 150) + 1) / 2), 0, 0);
    }
  }
}

function screen(k) {
  if (k === "theme") themeScreen();
  else if (k === "lang") langScreen();
  else if (k === "script") scriptScreen();
  else {
    drawRows();
    if (k === "search") {
      searchBox();
      scrollbar(35, PH - 42, st.scroll, st.maxScroll);
    } else scrollbar(7, PH - 14, st.scroll, st.maxScroll);
  }
  if (k === "theme" || k === "script") scrollbar(7, PH - 14, st.tScroll, st.tMax);
}

function drawRows() {
  const k = kind();
  const top = k === "search" ? 35 : 7;
  CLIP(1, 1, PW - 2, PH - 2);
  let y = top + st.scroll;
  let total = 0;
  for (const r of rows) {
    r.vis = y + r.ha.v > 0 && y < PH;
    r.y = y;
    if (r.vis) rowDraw(r);
    y += r.ha.v + 7;
    total += r.ha.v + 7;
  }
  UNCLIP();
  st.maxScroll = Math.max(0, total - (k === "search" ? PH - 37 : PH - 7));
}

function scrollbar(y0, hh, sc, mx) {
  if (mx <= 0.5) return;
  const th = Math.max(12, (hh * hh) / (hh + mx));
  const p = Math.min(1, Math.max(0, -sc / mx));
  R(PW - 4, y0 + (hh - th) * p, 1, th, W_(60 / 255), 0.5, 0);
}

function searchBox() {
  const cx = SB + (PW - SB) / 2;
  const y = 17 + st.scroll;
  const al = st.aqT / 255;
  const fo = st.edit === "search";
  const ca = (eca) => W_(al * ((Math.sin(performance.now() / 150) + 1) / 2) * eca);
  const searchHint = I18N.t("ui.search.text", "Start typing to search...");
  if (!st.query) TC(searchHint, cx, y, 20, W_(al * (fo ? 0.3 : 0.2)), FT.P);
  else TD(st.query, cx - tw(st.query, 20) / 2, y, 20, W_(al), FT.P);
  if (fo) TD("|", st.query ? cx + tw(st.query, 20) / 2 - 1 : cx - tw(searchHint, 20) / 2 - 1, y - 1, 18, ca(1), FT.P);
}

const QINT = (x) => (x >= 1 ? 1 : 1 - Math.pow(1 - x, 5));
const THA = new Map();
function thA(t) {
  let a = THA.get(t.id);
  if (!a) {
    a = { x: new Anim(0, 500, QINT), y: new Anim(0, 500, QINT), op: new Anim(255, 500, QINT) };
    THA.set(t.id, a);
  }
  return a;
}
const CHA = KCL.map(() => new Anim(1, 500, QINT));
const BA = KCL.map(() => new Anim(0, 500, QINT));
const TWD = (PW - SB - 29) / 3;
const themeVis = () => THEMES.filter((t) => st.filter < 0 || (t.k || []).includes(KCL[st.filter].n));
const themePlace = (j) => [SB + 7 + (7 + TWD) * (j % 3), 104 + Math.floor(j / 3) * 57];

function themeSnap() {
  const vis = themeVis();
  THEMES.forEach((t) => {
    const a = thA(t);
    const j = vis.indexOf(t);
    if (j >= 0) {
      const p = themePlace(j);
      a.x.set(p[0]);
      a.y.set(p[1]);
      a.op.set(255);
    } else a.op.set(0);
  });
  CHA.forEach((d, i) => d.set(st.filter < 0 || st.filter === i ? 1 : 0));
}

const SLA = new Anim(0, 500, QINT);
function themeScreen() {
  if (st.selT === undefined) st.selT = ti;
  if (st.selT !== ti) {
    st.selT = ti;
    SLA.set(0);
  }
  SLA.to(1, 500, QINT);
  step(SLA, dtF);
  const themeHint = I18N.t("ui.themes.text", "You can click on a color to filter by it. Click again to reset.");
  TD(themeHint, PW - 20 - tw(themeHint, 16), 20 + st.tScroll, 16, W_(128 / 255), FT.P);
  const d7 = (PW - SB - 43) / 5;
  const d6 = TWD;
  const vis = themeVis();
  THEMES.forEach((t) => {
    const a = thA(t);
    const j = vis.indexOf(t);
    if (j >= 0) {
      const p = themePlace(j);
      a.x.to(p[0]);
      a.y.to(p[1]);
    }
    a.op.to(j >= 0 ? 255 : 0);
    step(a.x, dtF);
    step(a.y, dtF);
    step(a.op, dtF);
  });
  KCL.forEach((k, i) => {
    const x = SB + 7 + (7 + d7) * (i % 5);
    const y = 44 + st.tScroll + Math.floor(i / 5) * 24;
    step(CHA[i].to(st.filter < 0 || st.filter === i ? 1 : 0), dtF);
    step(BA[i].to(st.filter === i ? 1 : 0), dtF);
    if (BA[i].v > 0.004) {
      const sgm = 0.5 * 14 * 2 * (canvas.clientWidth / 1920) / S;
      TDR(x, y, d7, 17, sgm, 5, C(18, 21, 30, BA[i].v));
      TDR(x + 0.5, y + 0.5, d7 - 1, 16, sgm, 4, C(k.c[0], k.c[1], k.c[2], BA[i].v));
    }
    R(x, y, d7, 17, C(18, 21, 30), 5, 0);
    R(x + 0.5, y + 0.5, d7 - 1, 16, C(k.c[0], k.c[1], k.c[2]), 4, 0);
    const dim = 1 - CHA[i].v;
    if (dim > 0.004) R(x, y, d7, 17, C(25, 25, 25, (dim * 128) / 255), 5, 0);
  });
  THEMES.forEach((t) => {
    const a = thA(t);
    if (a.op.v <= 0.5) return;
    const al = a.op.v / 255;
    const x = a.x.v;
    const y = a.y.v + st.tScroll;
    const act = THEMES[ti] === t;
    const gl = Math.min(act ? SLA.v : 0, al);
    const cols = t.rb ? [rbCol(0), rbCol(1), rbCol(2)] : t.c.length >= 3 ? [t.c[0], t.c[1], t.c[2]] : [t.c[0], t.c[1]];
    if (gl > 0.004) gradHalo(cols, x, y, d6, 30, 10, 48, gl);
    R(x, y, d6, 50, act ? C(15, 19, 26, al) : C(18, 21, 30, al), 10, 0);
    if (t.rb) gradRb(x, y, d6, 30, 9, 48, al);
    else gradAnim(cols, x, y, d6, 30, 9, 48, al);
    R(x, y + 30, d6, 10, act ? C(15, 19, 26, al) : C(18, 21, 30, al), 0, 0);
    TC(t.n, x + d6 / 2, y + 37, 16, act ? CB(cols[0], al) : W_(al), FT.P);
  });
  st.tMax = Math.max(0, 57 * Math.max(0, Math.ceil(vis.length / 3) - 3));
}

function langScreen() {
  CLIP(SB, 40, PW - SB, PH - 40);
  LANGS.forEach((l, i) => {
    const y = (i + 1) * 46 + st.tScroll;
    R(SB + 8, y, 285, 38, C(0, 0, 0, 50 / 255), 6, 0);
    TD(l[1], SB + 18, y + 9, 20, i === st.lang ? CB(AP(0), 1) : W_(1), FT.P);
    TD(l[2], SB + 18, y + 24, 17, W_(100 / 255), FT.P);
    if (TEX.flag[l[0]]) IMG(TEX.flag[l[0]], SB + 18 + tw(l[1], 20) + 25, y + 5, 15, 15, 0xffffffff);
  });
  UNCLIP();
  R(SB, 0, PW - SB, 40, C(BGC[0], BGC[1], BGC[2], 1), PR, 48);
  const langHint = I18N.t("ui.language.text", "Select which language you want Rise to be in");
  TD(langHint, PW - 20 - tw(langHint, 16), 20, 16, W_(128 / 255), FT.P);
  st.tMax = 2000;
}

const CONFIG_KEY = "rise.configs";
const CONFIG_UI = { at: 0, list: [] };

function readConfigList() {
  const now = performance.now();

  if (now - CONFIG_UI.at < 400) return CONFIG_UI.list;

  CONFIG_UI.at = now;

  let list = [];

  try {
    const raw = GAME_HOST
      ? (globalThis.__RISE_CONFIGS__ && typeof globalThis.__RISE_CONFIGS__ === "object" ? globalThis.__RISE_CONFIGS__ : {})
      : JSON.parse(localStorage.getItem(CONFIG_KEY) || "{}");

    if (raw && typeof raw === "object") {
      list = Object.keys(raw)
        .map((name) => ({ name, at: Number(raw[name] && raw[name].savedAt) || 0 }))
        .sort((a, b) => String(a.name).localeCompare(String(b.name)));
    }
  } catch {
    list = [];
  }

  CONFIG_UI.list = list;
  return list;
}


function fitText(text, size, maxW) {
  let s = String(text);

  if (tw(s, size) <= maxW) return s;

  while (s.length > 1 && tw(s + "...", size) > maxW) s = s.slice(0, -1);

  return s + "...";
}

function capitalise(text) {
  const s = String(text || "");
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

function scriptScreen() {
  const cfgs = readConfigList();
  const sections = [
    { title: "Featured Configs", labels: [["Loading", ""], ["Loading", ""], ["Loading", ""]], cfg: false },
    { title: "Your Configs", labels: cfgs.map((c) => [fitText(capitalise(c.name), 20, 66.45), "Click to load"]), cfg: true }
  ];
  const secs = (st.secs = st.secs || []);
  const cw = 86.45, stp = 96.45;
  let y = 10 + st.tScroll;
  const hx = SB + 10;
  CLIP(1, 1, PW - 2, PH - 2);
  R(hx, y, PW - SB - 20, 110, C(0, 0, 0, 100 / 255), 10, 0);
  y += 110 + 20;
  st.secRects = [];
  st.cfgRects = [];
  for (let si = 0; si < sections.length; si++) {
    const s = sections[si];
    const count = s.labels.length;
    if (!secs[si]) secs[si] = { t: 0, v: 0, max: 0, wl: 0 };
    const sc = secs[si];
    sc.max = Math.max(0, count * stp - (PW - SB - 10));
    sc.t = Math.min(0, Math.max(-sc.max, sc.t));
    TD(s.title, hx, y, 18, W_(1), FT.P);
    TD(String(count), hx + tw(s.title, 18) + 5, y, 18, CB(THEMES[ti].c[0], 1), FT.P);
    const cy = y + 10 + 0.6059 * 18;
    const h20 = 0.6059 * 20;
    st.secRects.push({ i: si, y, h: cw + 30 });
    if (count === 0) {
      TD("No saved configs", hx, cy + 8, 16, W_(90 / 255), FT.P);
    }
    for (let i = 0; i < count; i++) {
      const cx = hx + i * stp + sc.v;
      if (cx + cw < hx - 10 || cx > hx + 306) continue;
      const label = s.labels[i] || ["", ""];
      R(cx, cy, cw, cw, C(0, 0, 0, 50 / 255), 8, 0);
      const hov = st.gx >= cx && st.gx <= cx + cw && st.gy >= cy && st.gy <= cy + cw;
      if (hov) R(cx, cy, cw, cw, C(0, 0, 0, 75 / 255), 8, 0);
      const ty = cy + 43.225 + 1 - 2.5 - h20 / 2;
      TC(label[0], cx + 43.2, ty, 20, W_(220 / 255), FT.P);
      TC(label[1], cx + 43.2, ty + h20 + 5, 16, W_(130 / 255), FT.P);
      if (s.cfg && cfgs[i]) {
        st.cfgRects.push({ name: cfgs[i].name, x: cx, y: cy, w: cw, h: cw });
      }
    }
    y += 20 + cw + 10 + 0.6059 * 18;
  }
  TD("Your Scripts", hx, y, 18, W_(1), FT.P);
  y += 10 + 0.6059 * 18;
  UNCLIP();
  st.tMax = Math.max(0, y - st.tScroll - 7 - PH + 14);
}

function drawEsp2D() {
  espGlowPending = null;
  if (!GAME_HOST) return;
  const api = globalThis.__riseEsp2D;
  if (!api || typeof api.draw !== "function") return;
  const w = canvas.clientWidth || window.innerWidth || 1;
  const h = canvas.clientHeight || window.innerHeight || 1;
  const fw = canvas.width || w;
  const fh = canvas.height || h;
  const sx = fw / w;
  const sy = fh / h;
  const minW = 1 / sx;
  const minH = 1 / sy;
  const glowPrims = [];
  let glow = false;
  const alphaOf = (alpha) => (alpha === undefined ? 1 : Math.max(0, Math.min(1, Number(alpha) || 0)));
  const u32 = (color, alpha) => C(color[0], color[1], color[2], alpha);
  const snapRect = (x, y, rw, rh) => {
    let x1 = Math.round(x * sx) / sx;
    let y1 = Math.round(y * sy) / sy;
    let x2 = Math.round((x + rw) * sx) / sx;
    let y2 = Math.round((y + rh) * sy) / sy;

    if (x2 - x1 < minW) x2 = x1 + minW;
    if (y2 - y1 < minH) y2 = y1 + minH;

    return [x1, y1, x2 - x1, y2 - y1];
  };
  const fill = (x, y, rw, rh, color, alpha) => {
    if (!Array.isArray(color) || color.length < 3) return;
    if (!Number.isFinite(x) || !Number.isFinite(y) || !(rw > 0) || !(rh > 0)) return;

    if (glow) {
      glowPrims.push({ kind: "fill", x, y, w: rw, h: rh, color: color.slice(0, 3), alpha: alphaOf(alpha) });
      return;
    }

    const r = snapRect(x, y, rw, rh);
    D.AddRectFilled(new ImVec2(r[0], r[1]), new ImVec2(r[0] + r[2], r[1] + r[3]), u32(color, alphaOf(alpha)), 0, 0);
  };
  const gradient = (x, y, rw, rh, from, to) => {
    if (!Array.isArray(from) || !Array.isArray(to) || from.length < 3 || to.length < 3) return;
    if (!Number.isFinite(x) || !Number.isFinite(y) || !(rw > 0) || !(rh > 0)) return;

    if (glow) {
      glowPrims.push({ kind: "gradient", x, y, w: rw, h: rh, from: from.slice(0, 3), to: to.slice(0, 3) });
      return;
    }

    const r = snapRect(x, y, rw, rh);
    const c1 = u32(from, 1);
    const c2 = u32(to, 1);
    D.AddRectFilledMultiColor(new ImVec2(r[0], r[1]), new ImVec2(r[0] + r[2], r[1] + r[3]), c1, c2, c2, c1);
  };
  const bloom = (layer, color) => {
    if (typeof layer !== "function") return;
    const prev = glow;
    glow = true;
    try {
      layer();
    } finally {
      glow = prev;
    }
  };
  api.draw({ width: w, height: h, fill, gradient, bloom });
  espGlowPending = glowPrims.length ? glowPrims : null;
}


let CLICKGUI = MODS.find((m) => /^click\s*gui$/i.test(String(m.n || ""))) || null;
if (!CLICKGUI) {

  CLICKGUI = { n: "Click GUI", c: "RENDER", d: "Opens the interface", x: [], on: false, b: "RSHIFT", _al: ["clickgui"], _riseAdded: true };
  MODS.push(CLICKGUI);
  let at = GLOBAL.length;
  for (let i = 0; i < GLOBAL.length; i += 1) {
    if (String(GLOBAL[i].n).localeCompare("Click GUI") > 0) { at = i; break; }
  }
  GLOBAL.splice(at, 0, CLICKGUI);
}
const NG_MODE = (() => {
  if (!CLICKGUI) return null;
  const xs = CLICKGUI.x || (CLICKGUI.x = []);
  let v = xs.find((o) => o && o.t === "m" && /mode/i.test(String(o.n || "")));
  if (!v) {
    v = { n: "Mode", f: "clickGuiMode", t: "m", o: ["Modern", "NextGen"], v: "Modern" };
    xs.push(v);
  } else {
    if (!Array.isArray(v.o)) v.o = [];
    if (!v.o.includes("Modern")) v.o.unshift("Modern");
    if (!v.o.includes("NextGen")) v.o.push("NextGen");
    if (v.v == null) v.v = "Modern";
  }
  try {
    rowMap.delete(CLICKGUI);
  } catch {

  }
  return v;
})();
const ngActive = () => Boolean(NG_MODE && /nextgen/i.test(String(NG_MODE.v || "")));

const ng = createNextGen({
  R, RS, TD, tw, CLIP, UNCLIP, bloom, RR, C, Themed: CB,
  circle: (cx, cy, r, c, seg) => D.AddCircleFilled(new ImVec2(X(cx), Y(cy)), Math.max(0.4, L(r)), c, seg || 24),
  line: (x1, y1, x2, y2, th, c) => D.AddLine(new ImVec2(X(x1), Y(y1)), new ImVec2(X(x2), Y(y2)), c, Math.max(1, L(th))),
  fonts: FT, MODS, CLICKGUI, THEMES, KCL,
  I18N,
  modName: modNameOf, modDesc: modDescOf, FN,
  themeIndex: () => ti,
  setTheme: (i) => { if (Number.isInteger(i) && i >= 0 && i < THEMES.length) ti = i; },
  exec: (line) => {
    try {
      if (GAME_HOST) window.parent.postMessage({ channel: "rise-imgui", type: "exec", line: String(line || "") }, HOST_PARENT_ORIGIN);
      else if (window.__riseCommands && typeof window.__riseCommands.run === "function") window.__riseCommands.run(String(line || ""), false);
    } catch {

    }
  },
  accent: () => accent(0),
  getRow, pushValue, vhid, st,
  Anim, step, EXPO, LINEAR,
  gradRound,
  gradAnim: (cols, x, y, w, h, r, f, alpha, dir) => gradAnim(cols, x, y, w, h, r, f, alpha, dir),
  gradHalo: (cols, x, y, w, h, r, f, alpha, dir) => gradHalo(cols, x, y, w, h, r, f, alpha, dir),
  gradRb: (x, y, w, h, r, f, alpha) => gradRb(x, y, w, h, r, f, alpha),
  rbCol: (i) => rbCol(i),
  imgR: (t, x, y, w, h, c, r, f) => IMGR(t, x, y, w, h, c, r, f),
  avatarTex: (url) => avatarTexture(url),
  frost: (x, y, w, h, radius, corner) => collectFrost(x, y, w, h, radius, corner),
});
let ngOpenStart = 0;

function draw() {
  D = ImGui.GetBackgroundDrawList();

  if (GAME_HOST && typeof window.__riseCollectNameTags === "function") {
    try {
      window.__riseCollectNameTags();
    } catch {

    }
  }

  try {
    drawEsp2D();
  } catch (error) {
    if (!drawEsp2D.reported) {
      drawEsp2D.reported = true;
      console.error("[Rise] esp2d", error);
    }
  }

  try {
    hud.draw();
  } catch (error) {
    if (!draw.hudError) {
      draw.hudError = true;
      console.error("[Rise] hud", error);
    }
  }

  if (ngActive()) {
    if (!st.open && st.openA.v <= 0.002) {
      flushFrost();
      return;
    }
    const cw = canvas.clientWidth || window.innerWidth || 900;
    const chh = canvas.clientHeight || window.innerHeight || 640;
    const base = Math.min(2.2, Math.max(0.5, Math.min(cw / (ng.W + 90), chh / (ng.H + 90)) * 0.78));
    const now = performance.now();
    const elapsed = Math.max(0, now - ngOpenStart);
    const p3 = Math.min(1, elapsed / 300);
    const p5 = Math.min(1, elapsed / 500);
    const ex = p3 >= 1 ? 1 : 1 - Math.pow(2, -10 * p3);
    const circ = Math.sqrt(Math.max(0, 1 - Math.pow(p5 - 1, 2)));
    const opening = st.open;
    const hs = opening ? 0.01 + 0.99 * ex : 1;
    const gs = opening ? 1.08 - 0.08 * circ : 1;
    const closeA = opening ? 1 : st.openA.v;
    const openA = opening ? ex * circ : closeA;
    S = base * (opening ? hs * gs : closeA);
    const shift = opening ? hs * 18 * (ng.W / 400) * base * (1 - circ) : 0;
    PX = st.cx - (ng.W / 2) * S;
    PY = st.cy + shift - (ng.H / 2) * S;
    ng.setView({ left: 0, top: 0, px: PX, py: PY, s: S, alpha: openA, base });
    if (openA > 0.001) {
      ng.draw(dtF);
    }
    flushFrost();
    return;
  }
  flushFrost();
  S = st.S * st.openA.v;
  if (st.openA.v <= 0.002) return;
  PX = st.cx - (PW / 2) * S;
  PY = st.cy - (PH / 2) * S;
  dropShadow();
  R(0, 0, PW, PH, C(BGC[0], BGC[1], BGC[2], 254 / 255), PR, 0);

  const k = kind();
  const hold = st.flash && performance.now() - st.flash < 200 && st.prev ? st.prev : null;
  CLIP(1, 1, PW - 2, PH - 2);
  if (hold) {
    const sv = { cat: st.cat, rows, sc: st.scroll, ts: st.tScroll };
    st.cat = hold.cat;
    rows = hold.rows;
    st.scroll = hold.scroll;
    st.tScroll = hold.tScroll;
    screen(kind());
    st.cat = sv.cat;
    rows = sv.rows;
    st.scroll = sv.sc;
    st.tScroll = sv.ts;
  } else screen(k);
  UNCLIP();

  if (st.flash) {
    const el = performance.now() - st.flash;
    if (el <= 400) {
      const inner = el < 200 ? 255 - el * (255 / 200) : (el - 200) * (255 / 200);
      const kf = (255 - Math.max(0, Math.min(255, inner))) / 255;
      R(0, 0, PW, PH, C(BGC[0], BGC[1], BGC[2], kf), PR, 0);
    }
  }

  CLIP(1, 1, PW - 2, PH - 2);
  sidebar();
  UNCLIP();
}

let dtF = 16, last = performance.now();



let lastPanelAttr = null;
let lastGameAttr = null;

function syncHostState() {
  const root = document.documentElement;

  if (!root) return;

  const panel = root.getAttribute("data-rise-panel");

  if ((panel === "0" || panel === "1") && panel !== lastPanelAttr) {
    lastPanelAttr = panel;
    window.__riseBridge.setOpen(panel === "1");
  }

  const game = root.getAttribute("data-rise-ingame");

  if ((game === "0" || game === "1") && game !== lastGameAttr) {
    lastGameAttr = game;
    applyGameScreen(game === "1");
  }
}

function frame(now) {
  if (GAME_HOST) {
    try {
      if (gl.isContextLost && gl.isContextLost()) return;
    } catch {
      return;
    }
    resize();
  }
  const dt = Math.min(250, Math.max(0.5, now - last));
  last = now;
  dtF = dt;
  syncHostState();
  hud.frame(dt);
  if (ngActive()) ng.tick(dt);

  step(st.openA.to(st.open ? 1 : 0), dt);
  if (st.open && st.openA.v > 0.995) st.openA.v = 1;

  for (const r of rows) {
    r.hs = rowH(r);
    const ms = Math.min(r.hs * 3, 450);
    r.ha.ms = ms;
    r.al.ms = r.exp ? ms / 2 : ms / 3;
    step(r.ha.to(r.exp ? r.hs : 38), dt);
    step(r.al.to(r.exp ? 255 : 0), dt);
    step(r.hover.to(r.hoverTo * (st.mouseDown ? 1.75 : 1)), dt);
    for (const v of r.vals) step(v.axp.to(v.on ? 5 : 0), dt);
  }

  if (st.open) {
    st.aqT = st.scroll < -0.5 ? Math.max(0, st.aqT - dt * 4) : Math.min(255, st.aqT + dt * 4);
  }

  if (performance.now() - st.wl > 50) {
    const kk = kind();
    if (kk === "search" || kk === "cat") st.scrollT = Math.min(0, Math.max(-st.maxScroll, st.scrollT));
    else st.tScrollT = Math.min(0, Math.max(-st.tMax, st.tScrollT));
  }

  const kS = 1 - Math.pow(0.99, dt);
  st.scroll += (st.scrollT - st.scroll) * kS;
  st.tScroll += (st.tScrollT - st.tScroll) * kS;
  for (const sc of st.secs || []) {
    if (performance.now() - sc.wl > 50) {
      sc.t = Math.min(0, Math.max(-sc.max, sc.t));
      sc.t = Math.round(sc.t / 96.45) * 96.45;
    }
    sc.v += (sc.t - sc.v) * kS;
  }

  for (const r of rows) {
    for (const o of r.vals) {
      if (!o.drag) continue;
      const span = o.v.mx - o.v.mn;
      const bx = 114 + (o.hb ? 10 : 0) + tw(o.v.n, 16) + 7;
      const p = Math.min(1, Math.max(0, (st.gx - bx) / 100));
      const s = o.v.s || 1;
      let val = Math.round((o.v.mn + span * p) / s) * s;
      val = Math.min(o.v.mx, Math.max(o.v.mn, Number(val.toFixed(DEC(s)))));
      if (o.v.t === "r") {
        if (o.drag.hi) {
          o.hi = val;
          if (o.hi < o.lo) o.lo = o.hi;
          o.az2 = span ? Math.min(1, Math.max(0, (o.hi - o.v.mn) / span)) : 0;
        } else {
          o.lo = val;
          if (o.lo > o.hi) o.hi = o.lo;
          o.az = span ? Math.min(1, Math.max(0, (o.lo - o.v.mn) / span)) : 0;
        }
        o.on = o.lo;
      } else {
        o.on = val;
        pushValue(o, val);
        o.az = span ? Math.min(1, Math.max(0, (val - o.v.mn) / span)) : 0;
      }
    }
  }

  ImGuiImplWeb.BeginRender();




  if (!GAME_HOST) {
    try {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    } catch {

    }
  }

  draw();
  if (GAME_HOST) {
    try {
      renderImGuiGlow();
    } catch (error) {
      if (!renderImGuiGlow.reported) {
        renderImGuiGlow.reported = true;
        console.error("[Rise] glow", error);
      }
    }
    try {
      renderImGuiBlur();
    } catch (error) {
      if (!renderImGuiBlur.reported) {
        renderImGuiBlur.reported = true;
        console.error("[Rise] blur", error);
      }
    }
  }
  ImGuiImplWeb.EndRender();
  flushReleasedTextures();

  if (GAME_HOST) {
    try {
      const renderer = window.game && window.game.renderer;
      if (renderer) {
        renderer.ufEpoch = (renderer.ufEpoch || 0) + 1;
        renderer.texEp = -1;
        renderer.tex1 = null;
        renderer.u1 = false;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.disable(gl.SCISSOR_TEST);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindVertexArray(null);
    } catch {

    }
  } else {
    requestAnimationFrame(frame);
  }
}

function toGui(clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  const s = st.S * Math.max(0.002, st.openA.v);
  return { x: (clientX - r.left - (st.cx - (PW / 2) * s)) / s, y: (clientY - r.top - (st.cy - (PH / 2) * s)) / s };
}

function rowAt(gy) {
  let y = (kind() === "search" ? 35 : 7) + st.scroll;
  for (const r of rows) {
    if (gy >= y && gy <= y + r.ha.v) return { r, y };
    y += r.ha.v + 7;
  }
  return null;
}

function hostMouseMove(e) {
  if (ngActive() && st.open) {
    const r = canvas.getBoundingClientRect();
    ng.mouseMove(e.clientX - r.left, e.clientY - r.top);
    return;
  }
  const p = toGui(e.clientX, e.clientY);
  st.gx = p.x;
  st.gy = p.y;
  if (st.drag) {
    st.cx = e.clientX - st.drag.ox;
    st.cy = e.clientY - st.drag.oy;
    return;
  }
  const k = kind();
  const inRows = p.x >= 108 && p.x <= 391;
  const hit = (k === "search" || k === "cat") && inRows ? rowAt(p.y) : null;
  for (const r of rows) r.hoverTo = hit && hit.r === r ? 20 : 0;
}

function hostMouseDown(e) {
  st.mouseDown = true;
  if (!st.open) return;
  if (ngActive()) {
    const r = canvas.getBoundingClientRect();
    ng.mouseDown(e.clientX - r.left, e.clientY - r.top, e.button, Boolean(e.shiftKey));
    return;
  }
  const p = toGui(e.clientX, e.clientY);
  st.gx = p.x;
  st.gy = p.y;
  if (p.x < 0 || p.x > PW || p.y < 0 || p.y > PH) return;
  const k = kind();

  if (p.y <= 15) {
    st.drag = { ox: e.clientX - st.cx, oy: e.clientY - st.cy };
    return;
  }

  if (p.x < SB) {
    const px = 10;
    if (e.button !== 0) return;
    CATS.forEach((c, i) => {
      const y = 45.5 + i * 19.5;
      if (p.x >= px - 11 && p.x <= px + 60 && p.y >= y - 5 && p.y <= y + 17) setCat(c[0]);
    });
    return;
  }

  if (k === "theme") {
    const d7 = (PW - SB - 43) / 5, d6 = TWD;
    if (e.button === 0) {
      KCL.forEach((kc, i) => {
        const x = SB + 7 + (7 + d7) * (i % 5), y = 44 + st.tScroll + Math.floor(i / 5) * 24;
        if (p.x >= x && p.x <= x + d7 && p.y >= y && p.y <= y + 17) st.filter = st.filter === i ? -1 : i;
      });
      THEMES.forEach((t) => {
        const a = thA(t);
        if (a.op.v <= 0.5) return;
        const x = a.x.v, y = a.y.v + st.tScroll;
        if (p.x >= x && p.x <= x + d6 && p.y >= y && p.y <= y + 50) ti = THEMES.indexOf(t);
      });
    }
    return;
  }
  if (k === "lang") {
    LANGS.forEach((l, i) => {
      const y = (i + 1) * 46 + st.tScroll;
      if (p.x >= SB + 8 && p.x <= SB + 293 && p.y >= y && p.y <= y + 38) setLanguage(i);
    });
    return;
  }
  if (k === "script") {
    if (e.button === 0) {
      const hit = (st.cfgRects || []).find(
        (r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h
      );

      if (hit) {
        try {
          if (GAME_HOST) {
            window.parent.postMessage({ channel: "rise-imgui", type: "exec", line: ".config load " + hit.name }, HOST_PARENT_ORIGIN);
          } else if (window.__riseCommands && typeof window.__riseCommands.loadConfig === "function") {
            window.__riseCommands.loadConfig(hit.name);
          }
        } catch {

        }

        rows = listRows();
      }
    }

    return;
  }

  if (k === "search" && p.x >= 183 && p.x <= 333 && p.y >= 17 + st.scroll && p.y <= 29.5 + st.scroll) {
    st.edit = "search";
    return;
  }
  st.edit = null;

  const hit = rowAt(p.y);
  if (!hit) return;
  const r = hit.r, tp = kind() === "search" ? 35 : 7, by = Math.max(hit.y, tp);
  if (p.x >= 108 && p.x <= 391 && p.y > by && p.y < hit.y + 35) {
    if (e.button === 2) {
      if (r.vals.length) r.exp = !r.exp;
    } else r.m._on = !r.m._on;
    return;
  }
  if (!r.exp) return;
  for (const it of vlay(r, hit.y)) {
    const o = it.o, t = o.v.t, vy = it.y, vx = 114 + it.ind;
    if (p.y >= vy - 4 && p.y <= vy + it.h - 4) {
      if (t === "b") { o.on = !o.on; pushValue(o, o.on ? 1 : 0); return; }
      if (t === "m") {
        const idx = o.v.o.indexOf(o.on);
        o.on = o.v.o[(idx + (e.button === 2 ? -1 : 1) + o.v.o.length) % o.v.o.length];
        pushValue(o, o.on);
        return;
      }
      if (t === "n" || t === "r") {
        const f = tw(o.v.n, 16) + 7, bx = vx + f;
        if (p.x >= bx + 105 && p.x <= bx + 125) {
          const buf = t === "n" ? FN(o.on, o.v.s) : FN(o.lo, o.v.s) + " " + FN(o.hi, o.v.s);
          st.edit = { o, t, buf, i: buf.length };
          return;
        }
        if (p.x >= bx - 5 && p.x <= bx + 105) {
          o.drag = { hi: t === "r" ? Math.abs(p.x - (bx + o.az2 * 100)) <= Math.abs(p.x - (bx + o.az * 100)) : false };
          st.edit = null;
          return;
        }
      }
      if (t === "s") { const b = o.on ? String(o.on) : ""; st.edit = { o, t: "s", buf: b, i: b.length }; return; }
    }
  }
  st.edit = null;
}

function hostMouseUp() {
  if (ngActive()) ng.mouseUp();
  st.mouseDown = false;
  st.drag = null;
  for (const r of rows) for (const o of r.vals) o.drag = null;
}

function hostContextMenu(e) {
  e.preventDefault();
}

function hostWheel(e) {
  st.wheelDelta = (st.wheelDelta || 0) + (e.deltaY < 0 ? 1 : -1);
  if (!st.open) return;
  if (ngActive()) {
    const r = canvas.getBoundingClientRect();
    const sx = e.clientX - r.left;
    const sy = e.clientY - r.top;
    const v = ng.state.view;
    if (v && sx >= v.px && sx <= v.px + ng.W * v.s && sy >= v.py && sy <= v.py + ng.H * v.s) ng.wheel(e.deltaY > 0 ? 1 : -1);
    return;
  }
  const nwx = performance.now();
  if (nwx - st.wl < 50) return;
  st.wl = nwx;
  const d = e.deltaY < 0 ? 1 : -1;
  if (kind() === "script" && st.secs) {
    const hr = (st.secRects || []).find((r) => st.gx >= SB && st.gx <= PW && st.gy >= r.y && st.gy <= r.y + r.h);
    if (hr) {
      const sc = st.secs[hr.i];
      if (nwx - sc.wl < 50) return;
      sc.wl = nwx;
      sc.t = Math.max(-(sc.max + 30), Math.min(30, sc.t + d * 60));
      return;
    }
  }
  if (kind() === "search" || kind() === "cat") st.scrollT = Math.max(-(st.maxScroll + 30), Math.min(30, st.scrollT + d * 60));
  else st.tScrollT = Math.max(-(st.tMax + 30), Math.min(30, st.tScrollT + d * 60));
}

function commitField() {
  const tgt = st.edit;
  st.edit = null;
  if (!tgt || tgt === "search" || tgt.buf === undefined) return;
  if (tgt.t === "s") { tgt.o.on = tgt.buf; pushValue(tgt.o, tgt.buf); return; }
  const o = tgt.o;
  const mn = Number.isFinite(Number(o.v.mn)) ? Number(o.v.mn) : -1e9;
  const mx = Number.isFinite(Number(o.v.mx)) ? Number(o.v.mx) : 1e9;
  const sp = (mx - mn) || 1, cl = (v) => Math.max(mn, Math.min(mx, v));
  if (tgt.t === "n") {
    const v = parseFloat(tgt.buf.trim());
    o.on = Number.isFinite(v) ? cl(v) : cl(o.dv);
    pushValue(o, o.on);
    o.az = Math.max(0, Math.min(1, (Number(o.on) - mn) / sp));
  } else {
    const ps = tgt.buf.split(" ").filter((z) => z.trim() !== "").map(Number).filter((z) => Number.isFinite(z));
    if (ps.length === 2) { o.lo = cl(Math.min(ps[0], ps[1])); o.hi = cl(Math.max(ps[0], ps[1])); }
    else { o.lo = cl(o.dlo); o.hi = cl(o.dhi); }
    o.on = o.lo;
    o.az = Math.max(0, Math.min(1, (o.lo - mn) / sp));
    o.az2 = Math.max(0, Math.min(1, (o.hi - mn) / sp));
    pushValue(o, o.lo);
  }
}

function closeHostUi() {
  if (window.__riseBridge) window.__riseBridge.setOpen(false);
  if (GAME_HOST) {
    try {
      window.parent.postMessage({ channel: "rise-imgui", type: "request-open", value: false }, HOST_PARENT_ORIGIN);
    } catch {

    }
  }
}

function hostKeyDown(e) {
  if (e.code === "ShiftRight") {
    if (GAME_HOST && st.open) closeHostUi();
    return;
  }
  if (!st.open) return;
  if (ngActive()) {
    if (ng.key(e)) { e.preventDefault(); return; }
    if (e.key === "Escape" && !ng.state.edit) { closeHostUi(); e.preventDefault(); return; }
    return;
  }
  if (e.key === "Escape" && !st.edit) {
    closeHostUi();
    e.preventDefault();
    return;
  }
  const print = e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey;
  const tgt = st.edit;
  if (tgt) {
    if (e.key === "Escape") { st.edit = null; e.preventDefault(); return; }
    if (e.key === "Enter") { commitField(); e.preventDefault(); return; }
    if (tgt !== "search") {
      const i0 = Math.max(0, Math.min(tgt.i ?? tgt.buf.length, tgt.buf.length));
      const sync = () => { if (tgt.t === "s") tgt.o.on = tgt.buf; };
      if (e.key === "Backspace") {
        if (e.ctrlKey || e.metaKey) { tgt.buf = tgt.buf.slice(i0); tgt.i = 0; }
        else if (i0 > 0) { tgt.buf = tgt.buf.slice(0, i0 - 1) + tgt.buf.slice(i0); tgt.i = i0 - 1; }
        sync(); e.preventDefault(); return;
      }
      if (e.key === "Delete") { tgt.buf = tgt.buf.slice(0, i0) + tgt.buf.slice(i0 + 1); tgt.i = i0; sync(); e.preventDefault(); return; }
      if (e.key === "ArrowLeft") { tgt.i = Math.max(0, i0 - 1); e.preventDefault(); return; }
      if (e.key === "ArrowRight") { tgt.i = Math.min(tgt.buf.length, i0 + 1); e.preventDefault(); return; }
      if (print) {
        if (tgt.t === "n" || tgt.t === "r") { if (!(tgt.t === "r" ? "1234567890. " : "1234567890.").includes(e.key)) { e.preventDefault(); return; } }
        tgt.buf = tgt.buf.slice(0, i0) + e.key + tgt.buf.slice(i0);
        tgt.i = i0 + 1;
        sync();
        e.preventDefault();
      }
      return;
    }
    if (e.key === "Backspace") { st.query = st.query.slice(0, -1); rows = listRows(); st.scrollT = 0; e.preventDefault(); return; }
    if (print) {
      if (!st.typed) { st.query = ""; st.typed = true; }
      st.query += e.key;
      rows = listRows();
      st.scrollT = 0;
      e.preventDefault();
    }
    return;
  }
  if (print && st.cat !== "SEARCH") {
    if (!"abcdefghijklmnopqrstuvwxyz1234567890 ".includes(e.key.toLowerCase())) return;
    setCat("SEARCH");
    st.typed = true;
    st.query = e.key;
    st.edit = "search";
    rows = listRows();
    st.scrollT = 0;
    e.preventDefault();
  }
}

if (GAME_HOST) {
  window.__riseUiInput = {
    mouseMove: hostMouseMove,
    mouseDown: hostMouseDown,
    mouseUp: hostMouseUp,
    wheel: hostWheel,
    contextMenu: hostContextMenu,
    keyDown: hostKeyDown
  };
  window.__riseUiCaptureActive = () => Boolean(st.open);
} else {
  canvas.addEventListener("mousemove", hostMouseMove);
  canvas.addEventListener("mousedown", hostMouseDown);
  canvas.addEventListener("mouseup", hostMouseUp);
  canvas.addEventListener("contextmenu", hostContextMenu);
  canvas.addEventListener("wheel", hostWheel, { passive: true });
  window.addEventListener("keydown", hostKeyDown);
}

const HTEX = new Map();
function headTex(url) {
  if (!url || typeof url !== "string") return null;
  let e = HTEX.get(url);
  if (!e) {
    e = { id: null, img: new Image() };
    e.img.onload = () => {
      try {
        const cv = document.createElement("canvas");
        cv.width = 8;
        cv.height = 8;
        const cx2 = cv.getContext("2d");
        cx2.imageSmoothingEnabled = false;
        cx2.drawImage(e.img, 0, 0, 8, 8);
        e.id = tex(cv, true);
      } catch {

      }
    };
    e.img.src = url;
    if (HTEX.size > 64) releaseTexMap(HTEX, "id");
    HTEX.set(url, e);
  }
  return e.id;
}
const PORTRAIT_TEX = new Map();
function portraitTex(url) {
  if (!url || typeof url !== "string") return null;
  let e = PORTRAIT_TEX.get(url);
  if (!e) {
    e = { id: null, img: new Image() };
    e.img.onload = () => {
      try {
        const cv = document.createElement("canvas");
        cv.width = 60;
        cv.height = 100;
        const cx2 = cv.getContext("2d");
        cx2.imageSmoothingEnabled = false;
        cx2.drawImage(e.img, 0, 0, 60, 100);
        e.id = tex(cv, true);
      } catch {

      }
    };
    e.img.src = url;
    if (PORTRAIT_TEX.size > 12) {
      const pk = PORTRAIT_TEX.keys().next().value;
      const old = PORTRAIT_TEX.get(pk);
      if (old) releaseTex(old.id);
      PORTRAIT_TEX.delete(pk);
    }
    PORTRAIT_TEX.set(url, e);
  }
  return e.id;
}
const HUDTEX = new Map();
function hudTex(name) {
  if (!name || typeof name !== "string") return null;
  const sprites = window.__RISE_HOST_HUD_SPRITES__;
  const icons = window.__RISE_HOST_HOTBAR_ICONS__;
  const def = (sprites && sprites[name]) || (icons && icons[name]);
  if (!def || !def.url) return null;
  let e = HUDTEX.get(def.url);
  if (!e) {
    e = { id: null, img: new Image(), w: Number(def.w) || 16, h: Number(def.h) || 16 };
    e.img.onload = () => {
      try {
        const cv = document.createElement("canvas");
        cv.width = e.w;
        cv.height = e.h;
        const cx2 = cv.getContext("2d");
        cx2.imageSmoothingEnabled = false;
        cx2.drawImage(e.img, 0, 0, e.w, e.h);
        e.id = tex(cv, true);
      } catch {

      }
    };
    e.img.src = def.url;
    if (HUDTEX.size > 300) releaseTexMap(HUDTEX, "id");
    HUDTEX.set(def.url, e);
  }
  return e.id;
}
let heartTexId = null;
function heartTex() {
  if (heartTexId !== null) return heartTexId;
  const cv = document.createElement("canvas");
  cv.width = 10;
  cv.height = 10;
  const cx2 = cv.getContext("2d");
  if (!cx2) return null;
  const rows = ["01100110", "11111111", "11111111", "11111111", "01111110", "00111100", "00011000"];
  const paint = (ox, oy, color) => {
    cx2.fillStyle = color;
    for (let yy = 0; yy < rows.length; yy += 1) {
      for (let xx = 0; xx < rows[yy].length; xx += 1) {
        if (rows[yy][xx] === "1") cx2.fillRect(xx + ox, yy + oy, 1, 1);
      }
    }
  };
  paint(1, 1, "#2a0000");
  paint(0, 0, "#aa0000");
  heartTexId = tex(cv, true);
  return heartTexId;
}
let hudS = 0, hudPX = 0, hudPY = 0;
const hud = createInterface({
  hudData: () => {
      if (!GAME_HOST) {
        return window.__RISE_HUD__ || null;
      }

      const liveLevel = window.__RISE_HOST_LEVEL__ || null;
      const liveBps = liveLevel ? Number(liveLevel.bps) : 0;

      return {
        fps: liveLevel ? Math.max(0, Math.round(Number(liveLevel.fps) || 0)) : 0,
        ping: liveLevel ? Math.max(0, Math.round(Number(liveLevel.ping) || 0)) : 0,
        bps: (Number.isFinite(liveBps) ? liveBps : 0).toFixed(2),
        keys: window.__RISE_HOST_INPUT__ || {},
        targetInfo: window.__RISE_HOST_TARGET_INFO__ || null,
        targetScreen: window.__RISE_HOST_TARGET_SCREEN__ || null,
        chat: window.__RISE_HOST_CHAT__ || null,
        nametags: window.__RISE_HOST_NAMETAGS__ || null,
        hotbar: window.__RISE_HOST_HOTBAR__ || null
      };
    },
  hudLayout: () => readHudLayout(),
  moveHud: (name, x, y, final) => moveHudLayout(name, x, y, final),
  chatOpen: () => gameChatOpen(),
  hudRects: HUD_RECTS,
  st, MODS, getRow, fonts: FT,
  R, TD, tw, IMG, TEX, C,
  imgR: (t, x, y, w, h, c, r, f) => IMGR(t, x, y, w, h, c, r, f),
  headTex: (url) => headTex(url),
  portraitTex: (url) => portraitTex(url),
  heart: () => heartTex(),
  hudTex: (name) => hudTex(name),
  halo: (t, x, y, size, c, f, r) => TDH(t, x, y, size, c, f, r),
  haloR: (x, y, w, h, sig, rad, c) => TDR(x, y, w, h, sig, rad, c),
  listHalo: (rects, sig) => listHalo(rects, sig),
  frost: (x, y, w, h, r, c) => collectFrost(x, y, w, h, r, c),
  wheel: () => { const v = st.wheelDelta || 0; st.wheelDelta = 0; return v; },
  xyz: () => {
    if (GAME_HOST) {
      const live = window.__RISE_HOST_LEVEL__;

      if (!live) {
        return null;
      }

      const x = Number(live.x);
      const y = Number(live.y);
      const z = Number(live.z);

      return Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z) ? { x, y, z } : null;
    }

    return XYZ;
  },
  seed: () => {
    if (GAME_HOST) {
      const live = window.__RISE_HOST_LEVEL__;
      return live && live.raid && live.seed != null && live.seed !== '' ? String(live.seed) : null;
    }

    return SEED;
  },
  inGame: () => inGameScreen(),
  blurBg: () => BLANK,
  rs: (x, y, w, h, c, r, th) => RS(x, y, w, h, c, r, th),
  gradR: (x, y, w, h, cols, r, f, a) => gradRect(x, y, w, h, cols, r, f, a),
  gradOutline: (x, y, w, h, r, th, cols, a) => gradOutline(x, y, w, h, r, th, cols, a),
  ringR: (x, y, w, h, sig, rad, th, c) => RR(x, y, w, h, sig, rad, th, c),
  bloom: (x, y, w, h, sig, rad, c, keyW, keyH) => bloom(x, y, w, h, sig, rad, c, keyW, keyH),
  gradRound: (x, y, w, h, r, ca, cb, a0, a1, rimA) => gradRound(x, y, w, h, r, ca, cb, a0, a1, rimA),
  clip: (x, y, w, h) => CLIP(x, y, w, h),
  unclip: () => UNCLIP(),
  IMGPX, cw: () => (RECT ? RECT.x + RECT.w : canvas.width / dpr), ch: () => (RECT ? RECT.y + RECT.h : canvas.height / dpr),
  theme: () => THEMES[ti].c,
  t: (key, fallback) => I18N.t(key, fallback),
  tf: (key, fallback, ...args) => I18N.tf(key, fallback, ...args),
  modName: (name, fallback) => I18N.modName(name, fallback),
  catName: (id, fallback) => I18N.catName(id, fallback),
  hid: (r, o) => vhid(r, o),
  w: hudW,
  h: hudH,
  ox: hudOX,
  oy: hudOY,
  set: (s, x, y) => { hudS = S; hudPX = PX; hudPY = PY; S = s; PX = x; PY = y; },
  restore: () => { S = hudS; PX = hudPX; PY = hudPY; },
});

resize();
rows = listRows();
themeSnap();
if (GAME_HOST) {
  window.__riseImguiFrame = frame;
  window.__riseImguiReady = true;
} else {
  requestAnimationFrame(frame);
}
window.__rise = { st, get rows() { return rows; }, setCat, toggle, refresh: () => (rows = listRows()), MODS, GLOBAL, getRow, vlay, rowAt, tw, toScr: (x, y) => [PX + x * S, PY + y * S] };

function snapshot() {
  const states = {};
  const values = {};
  for (const m of MODS) {
    states[m.n] = m._on ? 1 : 0;
    const bag = {};
    for (const v of m.x || []) bag[v.f] = v.t === "r" ? [v.a, v.b] : v.v;
    values[m.n] = bag;
  }
  return { states, values };
}

function applyStates(states) {
  if (!states || typeof states !== "object") return;
  for (const m of MODS) {
    if (!Object.prototype.hasOwnProperty.call(states, m.n)) continue;
    m._on = Boolean(states[m.n]);
  }
}

function applyHostMessage(data) {
  if (!data || typeof data !== "object") return;
  if (data.type === "open") {
    window.__riseBridge.setOpen(data.value);
    return;
  }
  if (data.type === "theme") {
    window.__riseBridge.setTheme(data.index);
    return;
  }
  if (data.type === "sync") {
    window.__riseBridge.sync(data.states, data.values, data.open, data.theme);
    return;
  }
  if (data.type === "rows") {
    window.__riseBridge.refreshRows();
    return;
  }
  if (data.type === "configs") {
    globalThis.__RISE_CONFIGS__ = data.configs && typeof data.configs === "object" ? data.configs : {};
    try {
      CONFIG_UI.at = 0;
    } catch {

    }
    return;
  }
  if (data.type === "hudLayout") {
    globalThis.__RISE_HUD_LAYOUT__ = data.layout && typeof data.layout === "object" ? data.layout : {};
    hudLayoutAt = 0;
    return;
  }
  if (data.type === "palette-state") {
    paletteRemote = data.state && typeof data.state === "object" ? data.state : null;
    return;
  }
  if (data.type === "hudRects") {
    return;
  }
}

function applyValues(values) {
  if (!values || typeof values !== "object") return;
  const busy = st.edit && st.edit.o ? st.edit.o : null;
  for (const name in values) {
    const m = MODS.find((x) => x.n === name);
    if (!m) continue;
    const r = getRow(m);
    const bag = values[name] || {};
    for (const o of r.vals) {
      const f = o.v.f;
      if (!Object.prototype.hasOwnProperty.call(bag, f)) continue;
      if (o === busy || o.drag) continue;
      const val = bag[f];
      const span = (o.v.mx - o.v.mn) || 1;
      if (o.v.t === "m") o.on = String(val);
      else if (o.v.t === "b") o.on = Number(val) ? 1 : 0;
      else if (o.v.t === "r") {
        const pair = Array.isArray(val) ? val : [o.v.a, o.v.b];
        o.lo = Number(pair[0]);
        o.hi = Number(pair[1]);
        o.on = o.lo;
      } else if (o.v.t === "n") o.on = Number(val);
      else o.on = val;
      o.v.v = o.on;
      if (o.v.t === "n" || o.v.t === "r") {
        o.az = Math.min(1, Math.max(0, (Number(o.on) - o.v.mn) / span));
      }
      if (o.v.t === "r") {
        o.az2 = Math.min(1, Math.max(0, (o.hi - o.v.mn) / span));
      }
    }
  }
}

window.__riseBridge = {
  nextgen: ng,
  setOpen(value) {
    value = Boolean(value);
    if (st.open === value) return;
    st.open = value;
    try {
      if (GAME_HOST) {
        if (value) document.documentElement.setAttribute("data-rise-imgui-open", "1");
        else document.documentElement.removeAttribute("data-rise-imgui-open");
      }
    } catch {

    }
    st.openA.ms = value ? 300 : 100;
    st.openA.ease = value ? EXPO : LINEAR;

    if (value) {
      ngOpenStart = performance.now();
      st.openA.set(0.001);
      last = performance.now();
      st.axT = 255;
      st.flash = performance.now() - 150;
      st.scroll = st.scrollT = 0;
      st.tScroll = st.tScrollT = 0;
      if (st.cat === "SEARCH") st.edit = "search";
    } else {
      st.edit = null;
      st.flash = 0;
      if (ng) ng.close();
    }

    rows = listRows();
  },
  setTheme(index) {
    if (Number.isInteger(index) && index >= 0 && index < THEMES.length && index !== ti) {
      ti = index;
      themeSnap();
    }
  },
  sync(states, values, open, theme) {

    if (typeof open === "boolean") window.__riseBridge.setOpen(open);
    if (Number.isInteger(theme)) window.__riseBridge.setTheme(theme);
    applyStates(states);
    applyValues(values);
  },
  setXyz(x, y, z) {
    const nx = Number(x);
    const ny = Number(y);
    const nz = Number(z);
    XYZ = Number.isFinite(nx) && Number.isFinite(ny) && Number.isFinite(nz)
      ? { x: nx, y: ny, z: nz }
      : null;
  },
  setSeed(seed, raid) {

    SEED = raid && seed != null && seed !== "" ? String(seed) : null;
  },
  setGameScreen(value) {
    applyGameScreen(value);
  },
  setGameRect(x, y, w, h) {
    if (!GAME_HOST) applyGameRect(x, y, w, h);
  },
  refreshRows() {
    rows = listRows();
  },
  getState() {
    return snapshot();
  },
  getHudRects() {
    return HUD_RECTS;
  }
};

window.addEventListener("message", (event) => {
  if (GAME_HOST) return;
  const data = event.data;
  if (!data || typeof data !== "object") return;
  if (data.type === "rise-open") window.__riseBridge.setOpen(data.value);
  if (data.type === "rise-theme") window.__riseBridge.setTheme(data.index);
  if (data.type === "rise-sync") window.__riseBridge.sync(data.states, data.values, data.open, data.theme);
  if (data.type === "rise-rows") window.__riseBridge.refreshRows();
});
window.__riseHostMessage = applyHostMessage;

let lastPublished = "";
setInterval(() => {
  const payload = {
    type: "rise-state",
    theme: ti,
    modules: MODS.map((m) => ({
      n: m.n,
      on: m._on ? 1 : 0,
      x: (m.x || []).map((v) => ({ f: v.f, v: v.t === "r" ? [v.a, v.b] : v.v }))
    }))
  };
  const key = JSON.stringify(payload);
  if (key === lastPublished) return;
  lastPublished = key;
  if (GAME_HOST) {
    try {
      window.parent.postMessage({ channel: "rise-imgui", type: "state", state: payload, hudRects: HUD_RECTS }, HOST_PARENT_ORIGIN);
    } catch {

    }
  } else {
    try {
      window.postMessage(payload, "*");
    } catch {

    }
  }
}, 120);

if (GAME_HOST) {
  setInterval(() => {
    try {
      window.parent.postMessage({ channel: "rise-imgui", type: "hudRects", rects: HUD_RECTS }, HOST_PARENT_ORIGIN);
    } catch {

    }
  }, 300);
}


}
