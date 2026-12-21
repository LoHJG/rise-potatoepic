export function createInterface(H) {
  const { st, MODS, getRow, C } = H;
  const FT = H.fonts;
  const T = (key, fallback) => (H.t ? H.t(key, fallback) : fallback !== undefined ? fallback : key);
  const modName = (name, fallback) => (H.modName ? H.modName(name, fallback) : fallback !== undefined ? fallback : name);
  const IF = MODS.find((m) => m.n === "Interface");
  const CLICKGUI = MODS.find((m) => m.n === "Click GUI");
  const MCF = { f: FT.P, s: 15, h: 9 };
  const col = (c, a = 1) => C(c[0], c[1], c[2], c[3] === undefined ? a : c[3]);
  const GRAY = [204, 204, 204];
  const G170 = [170, 170, 170];

  const EM = new Map();
  function E(m) {
    let e = EM.get(m);
    if (!e) {
      e = { m, a: 0, x: 5000, y: 0, name: modName(m.n, m.n), tag: "", nw: 0, tw: 0, col: [255, 255, 255], hasTag: false };
      EM.set(m, e);
    }
    return e;
  }

  function gv(m, field) {
    const r = getRow(m);
    for (const o of r.vals) if (o.v.f === field && !H.hid(r, o)) return o.on;
    return undefined;
  }

  function tagOf(m) {
    for (const v of m.x || []) if (v.t === "m") return String(v.v || "") === "Bloxd" ? "Blocks" : String(v.v || "");
    return "";
  }

  const themeC = () => H.theme();
  const acc = (x, y) => {
    const c = themeC();
    const f = Math.sin(performance.now() / 600 + x * 0.005 + y * 0.06) * 0.5 + 0.5;
    const m = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    if (c.length >= 3) return f <= 0.5 ? m(c[1], c[0], f * 2) : m(c[2], c[1], (f - 0.5) * 2);
    return m(c[0], c[1], f);
  };
  const blend = () => Math.sin(performance.now() / 600) * 0.5 + 0.5;
  const rainbow = (o) => {
    const h = (Math.ceil((performance.now() + o) / 10) % 360) / 360;
    const s = 0.6, v = 1;
    const i = Math.floor(h * 6), fr = h * 6 - i;
    const p = v * (1 - s), q = v * (1 - fr * s), t = v * (1 - (1 - fr) * s);
    const rgb = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6];
    return rgb.map((n) => Math.round(n * 255));
  };

  const lay = { act: [], spacing: 12, edge: 10, font: 18, fontH: 10.89, W: 0, Hh: 0, mode: "Modern", bg: true, side: true, bgA: 150, drop: true, glow: 0, Align: "Right", cbg: false, cside: false };

  function frame(dt) {
    const mode = (IF && gv(IF, "mode")) || "Modern";
    const mts = (IF && gv(IF, "modulesToShow")) || "Exclude render";
    const suffix = !!(IF && gv(IF, "suffix"));
    const lower = !!(IF && gv(IF, "lowercase"));
    const rmsp = !!(IF && gv(IF, "removeSpaces"));
    const sp = mode === "Classic" ? 10 : 100;

    for (const m of MODS) {
      const e = E(m);
      if (!m._on) e.a = Math.max(e.a - dt / sp, 0);
      else e.a = Math.min(e.a + dt / sp, 10);
    }

    const act = [];
    for (const m of MODS) {
      if (m === CLICKGUI) continue;
      if (mts === "Exclude render" && m.c === "RENDER") continue;
      if (mts === "Only bound") continue;
      act.push(E(m));
    }

    let font = { f: FT.P, s: 18, h: 0.605 * 18 };
    let spacing = font.h, edge = 10;
    if (mode === "Modern") {
      const fm = (IF && gv(IF, "arrayListFontMode")) || "Apple UI";
      if (fm === "Minecraft") {
        font = MCF;
        spacing = MCF.h + 2;
      } else {
        font = { f: FT.P, s: 18, h: 0.605 * 18 };
        spacing = font.h;
      }
      edge = 10;
    } else if (mode === "Wurst") {
      font = MCF;
      spacing = MCF.h + 1;
      edge = 4;
    } else if (mode === "Classic") {
      font = MCF;
      spacing = MCF.h + 2;
      edge = 3;
    } else {
      const cf = IF && gv(IF, "cFont");
      font = cf === false ? MCF : { f: FT.P, s: 24, h: 0.605 * 24 };
      spacing = MCF.h + 3;
      edge = 3;
    }

    for (const e of act) {
      e.tag = tagOf(e.m);
      e.hasTag = e.tag !== "" && suffix;
      const baseName = modName(e.m.n, e.m.n);
      let n = lower ? baseName.toLowerCase() : baseName;
      let t = lower ? e.tag.toLowerCase() : e.tag;
      n = n.replace(rmsp ? " " : "", "");
      t = t.replace(rmsp ? " " : "", "");
      e.name = n;
      e.nw = H.tw(n, font.s, font.f);
      e.tw = e.hasTag ? H.tw(t, font.s, font.f) + 3 : 0;
      e.dtag = t;
      if (mode === "Creida") e.tw = e.hasTag ? H.tw(t, font.s, font.f) + 4 : 1;
      if (mode === "Wurst") {
        e.name = baseName;
        e.hasTag = false;
        e.dtag = "";
        e.nw = H.tw(e.name, font.s, font.f);
        e.tw = 0;
      }
    }

    act.sort((a, b) => -(a.nw + a.tw) + (b.nw + b.tw));

    const W = H.w() / st.S, Hh = H.h() / st.S;
    let ay = 0;
    for (const e of act) {
      if (e.a === 0) continue;
      let tx = W - e.nw - e.tw;
      let ty = ay;
      if (!e.m._on && e.a < 10) tx = W + e.nw + e.tw;
      else ay += spacing;
      tx -= edge;
      ty += edge;
      if (Math.abs(e.x - tx) <= 0.5 && Math.abs(e.y - ty) <= 0.5 && (e.a === 0 || e.a === 10)) {
        e.x = tx;
        e.y = ty;
      } else {
        const f = Math.min(1, 0.015 * dt);
        e.x += (tx - e.x) * f;
        e.y += (ty - e.y) * f;
      }
    }

    const shaded = !!(IF && gv(IF, "aoc"));
    const bga = (IF && gv(IF, "backgroundAlpha")) || 110;

    for (const e of act) {
      if (e.a === 0) continue;
      if (mode === "Modern") {
        const cm = (IF && gv(IF, "arrayListColorMode")) || "Fade";
        if (cm === "Static") e.col = themeC()[0];
        else if (cm === "Breathe") {
          const a = themeC()[0], b = themeC()[1];
          const f = blend();
          e.col = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
        } else e.col = acc(0, e.y);
      } else if (mode === "Classic") {
        const cm = (IF && gv(IF, "cColorMode")) || "Rainbow";
        if (cm === "Rainbow") e.col = rainbow((500 * act.indexOf(e)) / 6);
        else if (cm === "Trans") e.col = [[91, 206, 250], [245, 169, 184], [255, 255, 255], [245, 169, 184]][act.indexOf(e) % 4];
        else e.col = acc(0, e.y);
      } else if (mode === "Creida") e.col = acc(e.x, e.y / 1.5);
      else e.col = [255, 255, 255];
    }

    lay.act = act;
    lay.spacing = spacing;
    lay.edge = edge;
    lay.font = font;
    lay.fontH = font.h;
    lay.W = W;
    lay.Hh = Hh;
    lay.mode = mode;
    lay.bg = mode === "Modern" ? ((IF && gv(IF, "background")) || "Normal") === "Normal" : false;
    lay.side = mode === "Modern" ? (IF && gv(IF, "sidebar")) !== false : false;
    lay.bgA = shaded ? bga : 150;
    lay.drop = (IF && gv(IF, "dropShadow")) !== false;
    lay.glow = ((IF && gv(IF, "shaderEffect")) || "Shadow") === "Glow" ? 1 : 0;
    lay.align = (IF && gv(IF, "cAlign")) || "Right";
    lay.cbg = !!(IF && gv(IF, "arraylistBackground"));
    lay.cside = !!(IF && gv(IF, "arraylistSideBar"));
    lay.d2 = mode === "Modern" && font === MCF ? 3.5 : 2;
    lay.sh = shaded;
    lay.blurR = 0.5 * ((IF && gv(IF, "blurRadius")) || 12) * ((IF && gv(IF, "blurCompression")) || 3) * (W / 1920);
    lay.bloomR = 0.5 * ((IF && gv(IF, "bloomRadius")) || 14) * ((IF && gv(IF, "bloomCompression")) || 2) * (W / 1920);
    lay.S = st.S;
    lay.round = Math.max(0, Number((IF && gv(IF, "roundingRadius")) || 4)) * HUDK;
    lay.bloom = Math.max(2, 0.5 * ((IF && gv(IF, "bloomRadius")) || 14) * ((IF && gv(IF, "bloomCompression")) || 2));
  }

  function tx(t, x, y, size, c, f, hc) {
    if (!t) return;
    if (lay.sh) H.halo(t, x, y, size, col(hc || (lay.glow ? c : [0, 0, 0])), f, lay.bloomR);
    H.TD(t, x, y, size, col(c), f);
  }

  function frostPage(x, y, w, h, corner) {
    const cw = H.cw ? H.cw() : 0;
    const ch = H.ch ? H.ch() : 0;
    const x1 = Math.max(0, x);
    const y1 = Math.max(0, y);
    const x2 = Math.min(cw || x + w, x + w);
    const y2 = Math.min(ch || y + h, y + h);

    if (x2 <= x1 || y2 <= y1) {
      return;
    }

    H.frost(x1, y1, x2 - x1, y2 - y1, lay.blurR * (lay.S || 1), Math.max(0, Number(corner) || 0));
  }

  function frost(x, y, w, h, corner) {
    const s = lay.S, cw = H.cw(), ch = H.ch();
    const ox = H.ox ? H.ox() : 0, oy = H.oy ? H.oy() : 0;
    let x1 = Math.max(ox, ox + x * s), y1 = Math.max(oy, oy + y * s);
    let x2 = Math.min(cw, ox + (x + w) * s), y2 = Math.min(ch, oy + (y + h) * s);
    if (x2 <= x1 || y2 <= y1) return;

    
    
    if (H.frost) {
      H.frost(x1, y1, x2 - x1, y2 - y1, lay.blurR * s, Math.max(0, (Number(corner) || 0) * s));
      return;
    }

    H.IMGPX(H.blurBg(lay.blurR), x1, y1, x2 - x1, y2 - y1, x1 / cw, y1 / ch, x2 / cw, y2 / ch);
  }

  function modern() {
    const W = lay.W, Hh = lay.Hh, sp = lay.spacing, f = lay.font;
    const f3 = Hh - lay.fontH - 1;
    const bgc = C(0, 0, 0, lay.bgA / 255);
    if (lay.bg && lay.sh) {
      const hr = [];
      for (const e of lay.act) {
        if (e.a === 0) continue;
        hr.push({ x: e.x - lay.d2, y: e.y - 3, w: e.nw + e.tw + 3 + lay.d2, h: sp, c: lay.glow ? e.col : [0, 0, 0], a: lay.glow ? 1 : 190 / 255 });
      }
      H.listHalo(hr, lay.bloomR);
    }
    for (const e of lay.act) {
      if (e.a === 0) continue;
      const rw = e.nw + e.tw + 3 + lay.d2;
      if (lay.bg) {
        if (lay.sh) frost(e.x - lay.d2, e.y - 3, rw, sp);
        H.R(e.x - lay.d2, e.y - 3, rw, sp, bgc);
      }
      if (lay.sh && !lay.bg) {
        H.halo(e.name, e.x + (lay.glow ? 0.5 : 0), e.y, f.s, col(lay.glow ? e.col : [0, 0, 0]), f.f, lay.bloomR);
        if (e.hasTag) H.halo(e.dtag, e.x + e.nw + 3 + (lay.glow ? 0.5 : 0), e.y, f.s, col(lay.glow ? GRAY : [0, 0, 0]), f.f, lay.bloomR);
      }
      H.TD(e.name, e.x, e.y - 0.5, f.s, col(e.col), f.f);
      if (e.hasTag) H.TD(e.dtag, e.x + e.nw + 3, e.y - 0.5, f.s, col(GRAY), f.f);
      if (lay.side) H.R(e.x + e.nw + e.tw + 2, e.y - 1.5, 2, 9, col(e.col), 1);
    }

    let j = 0;
    const lg = "Rise";
    const c = themeC();
    for (let i = 0; i < lg.length; i++) {
      const ch = lg[i];
      const t = Math.sin(i * 0.095) * 0.5 + 0.5;
      const cc = [c[0][0] + (c[1][0] - c[0][0]) * t, c[0][1] + (c[1][1] - c[0][1]) * t, c[0][2] + (c[1][2] - c[0][2]) * t];
      tx(ch, 6 + j, 6, 36, cc, FT.M, cc);
      j += H.tw(ch, 36, FT.M) + 0.5;
    }
    const ccn = (IF && gv(IF, "customClientName")) || "";
    if (ccn) tx(ccn, 6 + H.tw(lg, 36, FT.M) + 2, 6, 18, c[1], FT.M, c[1]);

    const ver = riseVersion();
    const USER = riseUserName();
    const f5 = H.tw("Version:", 18, FT.M);
    const f6 = H.tw(ver, 18, FT.B);
    const f7 = H.tw("User:", 20, FT.P);
    const f8 = H.tw(USER, 20, FT.P);
    const f9 = W - (f5 + f6 + f7 + f8) - 6;
    tx("Version:", f9, f3, 18, GRAY, FT.P, GRAY);
    tx(ver, f9 + f5, f3, 18, GRAY, FT.B, GRAY);
    const f10 = f9 + f5 + f6 + 5;
    tx("User:", f10, f3, 20, GRAY, FT.P, GRAY);
    tx(USER, f10 + f7, f3, 18, GRAY, FT.M, GRAY);

    const pos = H.xyz ? H.xyz() : null;
    const xv = pos ? Math.round(Number(pos.x) || 0) : 0;
    const yv = pos ? Math.round(Number(pos.y) || 0) : 0;
    const zv = pos ? Math.round(Number(pos.z) || 0) : 0;
    const coord = xv + ", " + yv + ", " + zv;
    tx("XYZ:", 5, f3, 18, GRAY, FT.P, GRAY);
    const xyz = H.tw("XYZ:", 18, FT.M) + 2;
    tx(coord, 5 + xyz, f3, 18, GRAY, FT.M, GRAY);

    
    const seed = H.seed ? H.seed() : null;

    if (seed !== null && seed !== undefined && seed !== "") {
      const seedX = 5 + xyz + H.tw(coord, 18, FT.M) + 10;
      tx("Seed:", seedX, f3, 18, GRAY, FT.P, GRAY);
      tx(String(seed), seedX + H.tw("Seed:", 18, FT.M) + 2, f3, 18, GRAY, FT.M, GRAY);
    }
  }

  function classic() {
    const W = lay.W, Hh = lay.Hh, sp = lay.spacing, f = lay.font;
    const left = lay.align === "Left";
    const c0 = themeC();
    let idx = 0;
    for (const e of lay.act) {
      if (e.a === 0) continue;
      let x = e.x, y = e.y;
      if (left) {
        y = e.y + f.h + 2;
        x = 3 + e.a - (lay.cside ? 8 : 10);
      }
      const cm = (IF && gv(IF, "cColorMode")) || "Rainbow";
      const col1 = cm === "Rainbow" ? rainbow((500 * idx) / 6) : cm === "Trans" ? c0[0] : acc(0, e.y);
      if (lay.cbg) H.R(x - 2, y - 2, e.nw + e.tw + 4, sp, C(0, 0, 0, lay.bgA / 255));
      if (lay.cside) {
        if (left) H.R(x - (lay.cbg ? 2 : 3), y - 2, 1, sp, col(col1));
        else H.R(x + e.nw + e.tw + 2, y - 2, 1, sp, col(col1));
      }
      H.TD(e.name, x, y, f.s, col(e.col), f.f);
      if (e.hasTag) H.TD(e.dtag, x + e.nw + 3, y, f.s, col(GRAY), f.f);
      idx++;
    }

    const cm = (IF && gv(IF, "cColorMode")) || "Rainbow";
    const k = cm === "Rainbow" ? rainbow(1000) : c0[0];
    const name = (IF && gv(IF, "cClientName")) || "Rise";
    const parts = [[name.slice(0, 1), k], [name.slice(1), G170]];
    const t = new Date();
    const hh = t.getHours() % 12 || 12;
    const mm = String(t.getMinutes()).padStart(2, "0");
    const TIME = hh + ":" + mm + " " + (t.getHours() < 12 ? "AM" : "PM");
    if (IF && gv(IF, "showTime")) parts.push([" [", G170], [TIME, [255, 255, 255]], ["]", G170]);

    const hudData = HD();
    const fpsNow = Math.max(0, Math.round(Number(hudData.fps) || 0));
    const pingNow = Math.max(0, Math.round(Number(hudData.ping) || 0));

    if (IF && gv(IF, "showFps")) parts.push([" [", G170], [fpsNow + " FPS", [255, 255, 255]], ["]", G170]);
    if (IF && gv(IF, "showPing")) parts.push([" [", G170], [pingNow + "ms", [255, 255, 255]], ["]", G170]);
    let wx = 3;
    for (const p of parts) {
      H.TD(p[0], wx, 3, f.s, col(p[1]), f.f);
      wx += H.tw(p[0], f.s, f.f);
    }

    if ((IF && gv(IF, "showCoordinates")) !== false) {
      const y0 = Hh - 10;
      const p = H.xyz ? H.xyz() : null;
      const rows = [
        ["X:", String(p ? Math.round(Number(p.x) || 0) : 0)],
        ["Y:", String(p ? Math.round(Number(p.y) || 0) : 0)],
        ["Z:", String(p ? Math.round(Number(p.z) || 0) : 0)]
      ];
      rows.forEach((r, i) => {
        const y = y0 - f.h * (2 - i);
        H.TD(r[0], 3, y, f.s, col(k), f.f);
        H.TD(" " + r[1], 3 + H.tw(r[0], f.s, f.f), y, f.s, col(G170), f.f);
      });
    }
  }

  function wurst() {
    for (const e of lay.act) {
      if (e.a === 0) continue;
      H.TD(e.name, e.x, e.y, lay.font.s, col([255, 255, 255]), lay.font.f);
    }
    H.R(0, 10, 185, 12, C(255, 255, 255, 100 / 255));
    H.IMG(H.TEX.wurst, 2, 5.5, 89.17647, 22.588236);
    H.TD("v6 MC 1.8.9", 95, 14, MCF.s, C(0, 0, 0, 1), MCF.f);
  }

  function creida() {
    const f = lay.font;
    for (const e of lay.act) {
      if (e.a === 0) continue;
      const x = e.x - 3, y = e.y + 1;
      const w = e.nw + e.tw + 5;
      if (lay.sh) {
        frost(x - 1, y - 2, w, MCF.h + 3);
        H.haloR(x - 1, y - 2, w, MCF.h + 3, lay.bloomR, 0, col([0, 0, 0], 1));
      }
      H.R(x - 1, y - 2, w, MCF.h + 3, C(0, 0, 0, 110 / 255));
      H.R(x + e.nw + e.tw + 4, y - 2, 1, MCF.h + 3, col(e.col));
      H.TD(e.name, x + 1, y, f.s, col(e.col), f.f);
      if (e.hasTag) H.TD(e.dtag, x + 1 + e.nw + 1 + 3, y, f.s, col(GRAY), f.f);
    }
    const name = "Rise";
    const d = new Date();
    const tm = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0") + ":" + String(d.getSeconds()).padStart(2, "0");
    const s1 = name + " Client | " + riseVersion() + " | " + riseUserName() + " | " + tm;
    const w = (f.f === MCF.f && f.s === MCF.s ? 0 : 8) + H.tw(s1, f.s, f.f);
    if (lay.sh) {
      frost(2, 3, w, 15);
      H.haloR(2, 3, w, 15, lay.bloomR, 5, col([0, 0, 0], 1));
    }
    H.R(2, 3, w, 15, C(0, 0, 0, 100 / 255), 4);
    let j = 0;
    for (let i = 0; i < s1.length; i++) {
      const ch = s1[i];
      H.TD(ch, 6 + j, 8, f.s, col(acc(i, i)), f.f);
      j += H.tw(ch, f.s, f.f);
    }
  }

  function riseVersion() {
    try {
      const value = document.documentElement ? document.documentElement.getAttribute('data-rise-version') : '';
      return value ? String(value) : 'Unknown';
    } catch {
      return 'Unknown';
    }
  }

  function riseUserName() {
    try {
      if (typeof Account !== 'undefined' && Account && Account.loggedIn) {
        const name = String(Account.name || '').trim();
        if (name) return name;
      }
    } catch {

    }
    return 'None';
  }

  const HD = () => (H.hudData ? H.hudData() : null) || { fps: 0, bps: 0, nametags: [] };
  const HL = () => (H.hudLayout ? H.hudLayout() : null) || {};
  const HR = H.hudRects || {};
  const TAG_SMOOTH = new Map();
  let tagLastAt = 0;

  function smoothTags(list) {
    const now = performance.now();
    const dt = tagLastAt ? Math.min(0.1, (now - tagLastAt) / 1000) : 1 / 60;
    const a = 1 - Math.exp(-dt * 28);

    tagLastAt = now;

    const out = [];

    for (const t of list) {
      let s = TAG_SMOOTH.get(t.key || t.name);

      if (!s) {
        s = { x: t.x, y: t.y, w: t.w, h: t.h, at: now };
        TAG_SMOOTH.set(t.key || t.name, s);
      }

      s.x += (t.x - s.x) * a;
      s.y += (t.y - s.y) * a;
      s.w += (t.w - s.w) * a;
      s.h += (t.h - s.h) * a;
      s.at = now;

      out.push({ name: t.name, hp: t.hp, mate: t.mate, boost: t.boost, x: s.x, y: s.y, w: s.w, h: s.h });
    }

    for (const [key, value] of TAG_SMOOTH) {
      if (now - value.at > 1000) TAG_SMOOTH.delete(key);
    }

    return out;
  }
  const SURFACE = () => C(0, 0, 0, lay.bgA / 255);
  const HUDK = 2;
  const ROUND = 4 * HUDK;
  const LH = (size) => 0.605 * size;

  function modOn(name) {
    const m = MODS.find((x) => x.n === name);
    return Boolean(m && m._on);
  }

  function modVal(name, field, fallback) {
    const m = MODS.find((x) => x.n === name);
    if (!m) return fallback;

    const r = getRow(m);

    for (const o of r.vals) {
      if (o.v.n === field && !H.hid(r, o)) {
        return o.on === undefined ? fallback : o.on;
      }
    }

    return fallback;
  }


  function modRaw(name, field, fallback) {
    const m = MODS.find((x) => x.n === name);

    if (!m) {
      return fallback;
    }

    const r = getRow(m);

    for (const o of r.vals) {
      if (o.v.n === field) {
        return o.on === undefined ? fallback : o.on;
      }
    }

    return fallback;
  }

  function counter(name, module, title, value) {
    const pos = HL()[name] || (name === 'BPSCounter' ? { x: 200, y: 246 } : { x: 200, y: 200 });
    const x = Number(pos.x) || 0;
    const y = Number(pos.y) || 0;
    const size = 20 * HUDK;
    const label = modVal(module, 'Title', 0) ? title + ' ' : '';
    const tw = H.tw(label, size, FT.B);
    const w = tw + H.tw(value, size, FT.P) + 6 * HUDK;
    const h = 21 * HUDK;
    const ty = y + h / 2.05 - LH(size) / 4;
    const rd = lay.round;

    if (lay.sh) H.bloom(x + 0.5, y + 0.5, w - 1, h - 2, lay.bloom, rd + HUDK, C(0, 0, 0, 190 / 255));
    if (lay.sh) frostPage(x, y, w, h, name === 'FPSCounter' ? rd + HUDK : rd);
    H.R(x, y, w, h, SURFACE(), rd);
    if (label) H.TD(label, x + 3 * HUDK, ty, size, col(themeC()[0]), FT.B);
    H.TD(value, x + 3 * HUDK + tw, ty, size, col([255, 255, 255]), FT.P);

    HR[name] = { x, y, w, h };
  }

  const KS = new Map();

  const ksAnim = (id) => {
    let a = KS.get(id);

    if (!a) {
      a = riseAnim('linear', 200);
      KS.set(id, a);
    }

    return a;
  };

  function keyStrokes() {
    const lay0 = HL();
    const pos = lay0['Key Strokes'] || lay0.Keystrokes || { x: 100, y: 100 };
    const x0 = Number(pos.x) || 0;
    const y0 = Number(pos.y) || 0;
    const box = 22 * HUDK;
    const step = 25 * HUDK;
    const wide = 72 * HUDK;
    const spaceOn = !!modVal('Key Strokes', 'Space', 1);
    const keys = HD().keys || {};
    const now = performance.now();
    const bgA = Number(lay.bgA) || 150;
    const downA = Math.min(bgA * 1.4, 150);
    const shA = 190 / 255;
    const rd = lay.round;
    const font = 20 * HUDK;
    const fontH = LH(font);
    const theme = themeC();
    const list = [
      ['w', 'W', step, 0, box, box],
      ['a', 'A', 0, step, box, box],
      ['d', 'D', step * 2, step, box, box],
      ['s', 'S', step, step, box, box]
    ];

    if (spaceOn) list.push(['space', 'Space', 0, step * 2, wide, box]);

    HR['Key Strokes'] = { x: x0, y: y0, w: wide, h: wide };
    HR.Keystrokes = HR['Key Strokes'];

    const items = list.map(([id, label, ox, oy, w, h]) => {
      const held = keys[id] !== undefined ? keys[id] : keys[label] !== undefined ? keys[label] : keys[id.toUpperCase()];

      return { id, label, x: x0 + ox, y: y0 + oy, w, h, alpha: riseQ(ksAnim(id), held ? downA : bgA, now) };
    });

    if (lay.sh) {
      for (const k of items) {
        H.bloom(k.x + 0.5, k.y + 0.5, k.w - 1, k.h - 1, lay.bloom, rd, C(0, 0, 0, shA));
      }
    }

    if (lay.sh) {
      for (const k of items) {
        frostPage(k.x, k.y, k.w, k.h, rd);
      }
    }

    for (const k of items) {
      H.R(k.x, k.y, k.w, k.h, C(0, 0, 0, k.alpha / 255), rd);

      const labelW = H.tw(k.label, font, FT.P);

      H.TD(k.label, k.x + k.w * 0.5 - labelW * 0.5, k.y + (k.h - fontH) / 2 + 3 * HUDK, font, col(theme[0]), FT.P);
    }
  }

  function tags() {
    const data = HD();
    const store = data.nametags;
    const list = Array.isArray(store?.actors) ? store.actors : [];
    const vp = Array.isArray(store?.vp) ? store.vp : null;
    const mode = modVal('Name Tags', 'Mode', 'Modern');
    const ox = H.ox ? H.ox() : 0;
    const oy = H.oy ? H.oy() : 0;

    if (!list.length || !vp || vp.length < 16) {
      return;
    }

    const vw = Number(store.w) || 0;
    const vh = Number(store.h) || 0;

    if (vw <= 0 || vh <= 0) {
      return;
    }

    const sampled = [];

    const fPlayer = !!modRaw('Name Tags', 'Player', 1);
    const fInvis = !!modRaw('Name Tags', 'Invisibles', 0);
    const fAnimals = !!modRaw('Name Tags', 'Animals', 0);
    const fMobs = !!modRaw('Name Tags', 'Mobs', 0);
    const fTeam = !!modRaw('Name Tags', 'Player Teammates', 1);

    for (const t of list) {
      const box = Array.isArray(t.box) ? t.box : null;

      if (!box || t.alive === false) {
        continue;
      }

      if (t.invis === true && !fInvis) {
        continue;
      }

      if (t.kind === 'player' && !fPlayer) {
        continue;
      }

      if (t.kind === 'animal' && !fAnimals) {
        continue;
      }

      if (t.kind === 'mob' && !fMobs) {
        continue;
      }

      if (t.mate === true && !fTeam) {
        continue;
      }

      let left = Infinity;
      let top = Infinity;
      let right = -Infinity;
      let bottom = -Infinity;
      let behind = false;

      for (let index = 0; index < 8; index += 1) {
        const px = box[index & 1 ? 3 : 0];
        const py = box[index & 2 ? 4 : 1];
        const pz = box[index & 4 ? 5 : 2];
        const cw = vp[3] * px + vp[7] * py + vp[11] * pz + vp[15];

        if (!(cw > 0.0001)) {
          behind = true;
          break;
        }

        const nx = (vp[0] * px + vp[4] * py + vp[8] * pz + vp[12]) / cw;
        const ny = (vp[1] * px + vp[5] * py + vp[9] * pz + vp[13]) / cw;

        if (!Number.isFinite(nx) || !Number.isFinite(ny)) {
          behind = true;
          break;
        }

        const sx = (nx * 0.5 + 0.5) * vw + ox;
        const sy = (-ny * 0.5 + 0.5) * vh + oy;

        if (sx < left) left = sx;
        if (sx > right) right = sx;
        if (sy < top) top = sy;
        if (sy > bottom) bottom = sy;
      }

      if (behind || !Number.isFinite(left) || right - left < 1 || bottom - top < 2) {
        continue;
      }

      sampled.push({
        key: t.name,
        name: t.name,
        hp: t.hp,
        mate: t.mate,
        boost: Boolean(t.boost),
        x: left,
        y: top,
        w: right - left,
        h: bottom - top
      });
    }

    const smooth = sampled;


    if (mode === 'Modern') {
      const showHealth = !!modVal('Name Tags', 'Show Health', 1);
      const overlays = !!modVal('Name Tags', 'Overlays (Bloom/Blur)', 1);
      const nameSize = 17 * HUDK;
      const hpSize = 14 * HUDK;

      for (const t of smooth) {
        const cx = t.x + t.w / 2;
        const top = t.y - 2 * HUDK;
        const nw = H.tw(t.name, nameSize, FT.P);
        const nh = LH(nameSize);
        const hh = showHealth ? LH(hpSize) : 0;
        const pad = 2 * HUDK;
        const boxH = (nh - 2 * HUDK + hh) + 4 * HUDK;
        const boxY = top - boxH + HUDK;

        const rd = Math.max(1, lay.round);
        const bx = cx - pad - nw / 2;

        if (overlays && lay.sh) {
          const glow = t.boost ? C(255, 30, 30, 235 / 255) : C(0, 0, 0, 1);
          H.bloom(bx + 0.5, boxY + 0.5, nw + pad * 2 - 1, boxH - 1, lay.bloom, rd, glow);
        }
        if (overlays && lay.sh) frostPage(bx, boxY, nw + pad * 2, boxH, rd);

        const bsurf = t.boost
          ? C(89, 14, 14, (lay.bgA || 110) / 255)
          : SURFACE();
        H.R(bx, boxY, nw + pad * 2, boxH, bsurf, Math.max(1, rd - HUDK));
        H.TD(t.name, cx - nw / 2 - 0.5 * HUDK, boxY + 3.5 * HUDK, nameSize, col(themeC()[0]), FT.P);

        if (showHealth) {
          const hp = String(Math.round(Number(t.hp) || 0));
          H.TD(hp, cx - H.tw(hp, hpSize, FT.P) / 2, top - 6 * HUDK, hpSize, col([255, 255, 255]), FT.P);
        }
      }

      return;
    }

    const showTeam = !!modVal('Name Tags', 'Show Team Tag', 0);
    const shortened = !!modVal('Name Tags', 'Shortened Tags', 0);
    const classic = mode === 'Classic';

    for (const t of smooth) {
      let text = t.name;

      if (classic) {
        text = t.name + ' [' + Math.round(Number(t.hp) || 0) + ']';
      }

      if (showTeam && t.mate) {
        text = (shortened ? '[TM] ' : '[TEAM] ') + text;
      }

      const cx = t.x + t.w / 2;
      const size = 13 * HUDK;
      const pad = 2 * HUDK;
      const height = 8 * HUDK;
      const tw = H.tw(text, size, FT.P);
      const rx = cx - tw / 2 - pad;
      const ry = t.y - height - pad - 3 * HUDK;

      if (classic) {
        H.R(rx, ry, tw + pad * 2, height + pad * 2, SURFACE(), 0);
        H.TD(text, cx - tw / 2 + HUDK / 2, ry + 3 * HUDK, size, col([255, 255, 255]), FT.P);
      } else {
        const overlays = !!modVal('Name Tags', 'Overlays (Bloom/Blur)', 1);

        if (overlays && lay.sh) H.bloom(rx, ry, tw + pad * 2, height + pad * 2, lay.bloom, 0, C(0, 0, 0, 190 / 255));
        if (overlays && lay.sh) frostPage(rx, ry, tw + pad * 2, height + pad * 2, 0);

        H.R(rx, ry, tw + pad * 2, height + pad * 2, SURFACE(), 0);
        H.TD(text, cx - tw / 2 + 0.5 * HUDK, ry + 3 * HUDK, size, col([255, 255, 255]), FT.P);
      }
    }
  }

  const TI_S = { start: 0, from: 0, to: 0, value: 0, dur: 850, ease: 'outElastic', ready: false };
  const TI_H = { start: 0, from: 0, to: 0, value: 0, dur: 500, ease: 'outSine', ready: false };
  const TI_W = { start: 0, from: 0, to: 0, value: 0, dur: 300, ease: 'inOutSine', ready: false };
  const TI_HU = { start: 0, from: 0, to: 0, value: 0, dur: 300, ease: 'inOutCubic', ready: false };
  const TI = { data: null, at: 0, id: '', headUrl: '', hatUrl: '', portraitUrl: '', portraitBy: {}, nLastId: '', nLastWidth: 0, parts: [], partTick: 0, partRegularDrawn: false, fpX: 0, fpY: 0, fpHold: false };

  function tiEase(kind, t) {
    if (kind === 'outElastic') {
      return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * 2.0943951023931953) * 0.5 + 1;
    }
    if (kind === 'inBack') {
      return 2.70158 * t * t * t - 1.70158 * t * t;
    }
    if (kind === 'outSine') return Math.sin((t * Math.PI) / 2);
    if (kind === 'outQuint') return 1 - Math.pow(1 - t, 5);
    if (kind === 'inOutSine') return 1 - Math.cos((t * Math.PI) / 2);
    if (kind === 'inOutCubic') return t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1;
    return t;
  }

  function tiQ(anim, target, now, dur, ease) {
    if (dur !== undefined) anim.dur = dur;
    if (ease !== undefined) anim.ease = ease;
    if (!anim.ready || anim.to !== target) {
      anim.ready = true;
      anim.to = target;
      anim.from = anim.value;
      anim.start = now;
    }
    const t = (now - anim.start) / anim.dur;
    if (t >= 1) {
      anim.value = target;
      return anim.value;
    }
    anim.value = anim.from + (target - anim.from) * tiEase(anim.ease, Math.max(0, t));
    return anim.value;
  }

  function tiC(c) {
    return C(c[0], c[1], c[2], c.length > 3 ? c[3] / 255 : 1);
  }

  function tiMix(c1, c2, t) {
    const a1 = c1.length > 3 ? c1[3] : 255;
    const a2 = c2.length > 3 ? c2[3] : 255;
    return [c1[0] + (c2[0] - c1[0]) * t, c1[1] + (c2[1] - c1[1]) * t, c1[2] + (c2[2] - c1[2]) * t, a1 + (a2 - a1) * t];
  }

  function tiBox(x, y, w, h, r, c1, c2, vertical) {
    if (!(w > 0.01) || !(h > 0.01)) return;
    H.R(x, y, w, h, tiC(c1), r);
    const a1 = c1.length > 3 ? c1[3] : 255;
    const a2 = c2.length > 3 ? c2[3] : 255;
    if (Math.abs(c1[0] - c2[0]) + Math.abs(c1[1] - c2[1]) + Math.abs(c1[2] - c2[2]) + Math.abs(a1 - a2) < 1) return;
    const n = 18;
    const rr = Math.min(r, Math.min(w, h) / 2);
    if (vertical) {
      H.clip(x + rr * 0.4, y, Math.max(0, w - rr * 0.8), h);
      for (let i = 0; i < n; i += 1) {
        const t = (i + 0.5) / n;
        H.R(x, y + (h * i) / n, w, h / n + 0.6, 0, C(c1[0] + (c2[0] - c1[0]) * t, c1[1] + (c2[1] - c1[1]) * t, c1[2] + (c2[2] - c1[2]) * t, (a1 + (a2 - a1) * t) / 255));
      }
      H.unclip();
    } else {
      H.clip(x, y + rr * 0.4, w, Math.max(0, h - rr * 0.8));
      for (let i = 0; i < n; i += 1) {
        const t = (i + 0.5) / n;
        H.R(x + (w * i) / n, y, w / n + 0.6, h, 0, C(c1[0] + (c2[0] - c1[0]) * t, c1[1] + (c2[1] - c1[1]) * t, c1[2] + (c2[2] - c1[2]) * t, (a1 + (a2 - a1) * t) / 255));
      }
      H.unclip();
    }
  }

  function tiTestBox(x, y, w, h, r, c1, c2) {
    if (!(w > 0.01) || !(h > 0.01)) return;
    H.R(x, y, w, h, tiC(c1), r);
    const n = 22;
    const rr = Math.min(r, Math.min(w, h) / 2);
    const tm = performance.now() / 1000;
    H.clip(x + rr * 0.4, y, Math.max(0, w - rr * 0.8), h);
    for (let i = 0; i < n; i += 1) {
      const u = (i + 0.5) / n;
      const f = 0.5 + 0.5 * Math.sin(3 * (u + tm));
      const c = tiMix(c1, c2, f);
      H.R(x + (w * i) / n, y, w / n + 0.6, h, 0, C(c[0], c[1], c[2], (c[3] === undefined ? 255 : c[3]) / 255));
    }
    H.unclip();
  }

  function tiOutlineGrad(x, y, w, h, r, th, c1, c2) {
    if (!(w > 1) || !(h > 1)) return;
    const rad = Math.max(0, Math.min(r, w / 2, h / 2));
    const put = (px, py, bw, bh) => {
      const s = Math.max(0, Math.min(1, (px + bw / 2 - x) / w));
      const t = Math.max(0, Math.min(1, (py + bh / 2 - y) / h));
      const a = (s + t) / 2;
      const b = Math.abs(1 - a * 2);
      const c = tiMix(c1, c2, b);
      H.R(px, py, bw, bh, C(c[0], c[1], c[2], (c[3] === undefined ? 255 : c[3]) / 255), 0);
    };
    const segs = 10;
    const hx = Math.max(0, w - rad * 2);
    const vy = Math.max(0, h - rad * 2);
    for (let i = 0; i < segs; i += 1) {
      const px = x + rad + (hx * i) / segs;
      put(px, y, hx / segs + 0.6, th);
      put(px, y + h - th, hx / segs + 0.6, th);
      const py = y + rad + (vy * i) / segs;
      put(x, py, th, vy / segs + 0.6);
      put(x + w - th, py, th, vy / segs + 0.6);
    }
    const corners = [[x + rad, y + rad, Math.PI, Math.PI * 1.5], [x + w - rad, y + rad, -Math.PI / 2, 0], [x + w - rad, y + h - rad, 0, Math.PI / 2], [x + rad, y + h - rad, Math.PI / 2, Math.PI]];
    for (const [ccx, ccy, a0, a1] of corners) {
      for (let i = 0; i < 4; i += 1) {
        const a = a0 + ((a1 - a0) * (i + 0.5)) / 4;
        put(ccx + Math.cos(a) * (rad - th / 2) - th / 2, ccy + Math.sin(a) * (rad - th / 2) - th / 2, th, th);
      }
    }
  }

  function tiDropShadow(x, y, size, r, us) {
    for (let f = 0; f <= 1.5; f += 0.5) {
      const d = f * us;
      H.R(x - d / 2, y - d / 2, size + d, size + d, C(0, 0, 0, 3 / 255), r);
    }
  }

  function tiHead(x, y, size, fillR, outlineR, outlineOn, shadowOn, tint, us) {
    if (!(size > 0.5)) return;
    if (shadowOn) tiDropShadow(x, y, size, outlineR, us);
    const id = TI.headUrl && H.headTex ? H.headTex(TI.headUrl) : null;
    const red = Math.max(0, Math.min(1, Number(tint) || 0));
    const c = C(255, Math.round(255 * (1 - red)), Math.round(255 * (1 - red)), 1);
    if (id) H.imgR(id, x, y, size, size, c, fillR, 0);
    else H.R(x, y, size, size, C(0, 0, 0, 0.45), fillR);
    if (outlineOn && H.rs) {
      H.rs(x - 0.5 * us, y - 0.5 * us, size + us, size + us, C(0, 0, 0, 40 / 255), outlineR, 0.5 * us);
    }
  }

  function tiHeadHat(x, y, size) {
    const id = TI.headUrl && H.headTex ? H.headTex(TI.headUrl) : null;
    const hat = TI.hatUrl && H.headTex ? H.headTex(TI.hatUrl) : null;
    if (id) H.imgR(id, x, y, size, size, 0xffffffff, 0, 0);
    if (hat) H.imgR(hat, x, y, size, size, 0xffffffff, 0, 0);
  }

  function tiPartTick(ctx, x, y, now) {
    if (!(ctx.hurt > 0)) {
      TI.partTick = 0;
      return;
    }

    if (!TI.partTick) {
      TI.partTick = now - 50;
    }

    if (now - TI.partTick < 50) {
      return;
    }

    const steps = Math.min(4, Math.floor((now - TI.partTick) / 50));
    TI.partTick = now;
    const K = HUDK;
    const d0 = ctx.hurt;

    for (let s = 0; s < steps; s += 1) {
      for (let i = 0; i < d0 * Math.random() / 2; i += 1) {
        const c = tiMix(ctx.acA, ctx.acB, Math.random());
        const born = performance.now();
        TI.parts.push({
          x: x + 20 * K,
          y: y + 20 * K,
          vx: (Math.random() - 0.5) * 1.7 * K,
          vy: (Math.random() - 0.5) * 1.7 * K,
          s: (2 + Math.random() * 3) * K,
          r: c[0],
          g: c[1],
          b: c[2],
          alpha: Math.random() * 255,
          last: born,
          born
        });
      }
    }
  }

  function tiPartStep(now) {
    for (let k = TI.parts.length - 1; k >= 0; k -= 1) {
      const p = TI.parts[k];
      if (now - p.born > 3000) {
        TI.parts.splice(k, 1);
        continue;
      }
      const el = Math.max(0, now - p.last);
      for (let i = 0; i <= el; i += 1) {
        p.x += p.vx / 10;
        p.y += p.vy / 10;
        p.vx *= 0.999;
        p.vy *= 0.999;
      }
      p.last = now;
      p.za = Math.min(255, Math.floor(p.alpha) * 3);
      p.pa = Math.floor(p.alpha);
      p.alpha = Math.max(p.alpha - el / 18, 0);
    }
  }

  function tiPartDraw(kind) {
    for (const p of TI.parts) {
      if (p.pa === undefined) continue;
      const a = kind === 'bloom' ? p.za : p.pa;
      H.R(p.x, p.y, p.s, p.s, C(p.r, p.g, p.b, a / 255), p.s / 2);
    }
  }

  function tiBgColors(bgMode, xu, yu, hu, acA, acB, bgA) {
    let c1 = [0, 0, 0, bgA];
    let c2 = [0, 0, 0, bgA];
    let textA = acA;
    let textB = acB;
    if (bgMode === 'Tint') {
      const t1 = acc(xu, yu);
      const t2 = acc(xu, yu + hu);
      c1 = [t1[0] / 5, t1[1] / 5, t1[2] / 5, 128];
      c2 = [t2[0] / 5, t2[1] / 5, t2[2] / 5, 128];
    } else if (bgMode === 'Solid') {
      c1 = [acA[0], acA[1], acA[2], 128];
      c2 = [acB[0], acB[1], acB[2], 128];
      textA = [255, 255, 255];
      textB = [164, 164, 164];
    }
    return { c1, c2, textA, textB };
  }

  function tiMc(t, x, y, su, c, shadow) {
    const px = su * HUDK;
    const a = (c.length > 3 ? c[3] : 255) / 255;
    if (shadow) {
      H.TD(t, x + HUDK, y + HUDK, px, C(Math.floor(c[0] * 0.25), Math.floor(c[1] * 0.25), Math.floor(c[2] * 0.25), a), FT.P);
    }
    H.TD(t, x, y, px, col(c, a), FT.P);
  }

  function tiMcW(t, su) {
    return H.tw(t, su * HUDK, FT.P) / HUDK;
  }

  function tiModern(ctx, x, y, measure) {
    const K = HUDK;
    const twU = (t, s, f) => H.tw(t, s * K, f) / K;
    const S = 22;
    const b0 = 32;
    const pad = 8;
    const wName = twU(ctx.name, S, FT.M);
    const wStatus = twU(ctx.status, S, FT.L);
    const hpText = ctx.hp.toFixed(1);
    const wHp = twU(hpText, S, FT.M);
    const barW = Math.max(wStatus + wName + 35 - wHp, 65);
    const hurt = ctx.hurt;
    const w = 48 + barW + 4 + wHp + 8;
    const h = 48;
    const sc = tiQ(TI_S, ctx.fresh ? 1 : 0, ctx.now, ctx.fresh ? 850 : 400, ctx.fresh ? 'outElastic' : 'inBack');
    const hpW = measure ? 0 : tiQ(TI_H, ctx.ratio * barW, ctx.now, 250, 'outQuint');
    if (!measure && sc > 0) {
      const cx = x + (w * K) / 2;
      const cy = y + (h * K) / 2;
      const SX = (u) => cx + sc * (u - w / 2) * K;
      const SY = (v) => cy + sc * (v - h / 2) * K;
      const SS = (v) => v * K * sc;
      const us = K * sc;
      const rU = (lay.round * 2) / K;
      const cols = tiBgColors(ctx.bgMode, x / K, y / K, h, ctx.acA, ctx.acB, ctx.bgA);
      const bx = pad + b0 + 7;
      const by = pad + b0 - 4 - 7;
      if (ctx.particles) tiPartTick(ctx, x, y, ctx.now);
      if (lay.sh) {
        H.bloom(SX(0.5), SY(0.5), SS(w - 1), SS(h - 1), lay.bloom, SS(17), C(0, 0, 0, 190 / 255));
        frostPage(SX(0), SY(0), SS(w - 1), SS(h), SS(16));
      }
      tiBox(SX(0), SY(0), SS(w - 1), SS(h), SS(16), cols.c1, cols.c2, true);
      H.TD(ctx.status, SX(pad + b0 + 7), SY(pad + 4 + 2), SS(S), col([255, 255, 255]), FT.L);
      H.TD(ctx.name, SX(bx + wStatus + 3), SY(pad + 4 + 2.5), SS(S), col(cols.textA), FT.M);
      tiBox(SX(bx), SY(by), SS(barW), SS(6), SS(3), ctx.rK2, ctx.rK, true);
      tiBox(SX(bx), SY(by), SS(hpW), SS(6), SS(3), cols.textB, cols.textA, true);
      H.TD(hpText, SX(bx + barW + 4), SY(pad + b0 - 4 - 8), SS(S), col(cols.textA), FT.M);
      TI.partRegularDrawn = true;
      tiPartDraw('regular');
      tiHead(SX(pad + hurt / 2), SY(pad + hurt / 2), SS(b0 - hurt), SS(rU), SS(rU), true, true, hurt / 9, us);
    }
    return { w: w * K, h: h * K };
  }

  function tiCreida(ctx, x, y, measure) {
    const K = HUDK;
    const twU = (t, s, f) => H.tw(t, s * K, f) / K;
    const S = 22;
    const b0 = 32;
    const pad = 10;
    const wName = twU(ctx.name, S, FT.M);
    const hpText = ctx.hp.toFixed(1);
    const wHp = twU(hpText, S, FT.M);
    const label = 'Name:';
    const wLabel = twU(label, S, FT.L);
    const barW = Math.max(wName + 35 - wHp, 75);
    const hurt = ctx.hurt;
    const w = 52 + barW + 4 + wHp + 10;
    const h = 42;
    const sc = tiQ(TI_S, ctx.fresh ? 1 : 0, ctx.now, ctx.fresh ? 850 : 400, ctx.fresh ? 'outElastic' : 'inBack');
    const hpW = measure ? 0 : tiQ(TI_H, ctx.ratio * barW, ctx.now, 250, 'outQuint');
    const hAnim = measure ? 1 : tiQ(TI_HU, hurt / 2, ctx.now, 300, 'inOutCubic');
    if (!measure && sc > 0) {
      const cx = x + (w * K) / 2;
      const cy = y + (h * K) / 2;
      const SX = (u) => cx + sc * (u - w / 2) * K;
      const SY = (v) => cy + sc * (v - h / 2) * K;
      const SS = (v) => v * K * sc;
      const us = K * sc;
      const rU = (lay.round * 2) / K;
      const cols = tiBgColors(ctx.bgMode, x / K, y / K, h, ctx.acA, ctx.acB, ctx.bgA);
      const bx = pad + b0 + 6;
      const by = pad + b0 - 4 - 7;
      if (ctx.particles) tiPartTick(ctx, x, y, ctx.now);
      if (lay.sh) {
        H.bloom(SX(3.5), SY(5.5), SS(w - 2), SS(h - 1), lay.bloom, SS(12), C(0, 0, 0, 190 / 255));
        H.bloom(SX(bx), SY(by), SS(hpW), SS(6), lay.bloom, SS(3), C(ctx.acA[0], ctx.acA[1], ctx.acA[2], 1));
        frostPage(SX(3), SY(5), SS(w - 1), SS(h), SS(11));
      }
      tiBox(SX(3), SY(5), SS(w - 1), SS(h), SS(11), cols.c1, cols.c2, true);
      H.TD(label, SX(bx), SY(pad + 4 + 2), SS(S), col([255, 255, 255]), FT.L);
      H.TD(ctx.name, SX(bx + wLabel + 3), SY(pad + 4 + 2.5), SS(S), col(cols.textA), FT.M);
      tiBox(SX(bx), SY(by), SS(barW), SS(6.5), SS(3.5), ctx.rK2, ctx.rK, true);
      tiTestBox(SX(bx), SY(by), SS(hpW), SS(6.5), SS(3.5), cols.textB, cols.textA);
      H.TD(hpText, SX(bx + barW + 4), SY(pad + b0 - 4 - 8), SS(S), col(cols.textA), FT.M);
      const off = hAnim === 0 ? 1 : hAnim;
      TI.partRegularDrawn = true;
      tiPartDraw('regular');
      tiHead(SX(pad + off / 2), SY(pad + off / 2), SS(b0 - hurt / 2), SS(7), SS(rU), true, true, hurt / 9, us);
    }
    return { w: w * K, h: h * K };
  }

  function tiCompact(ctx, x, y, measure) {
    const K = HUDK;
    const twU = (t, s, f) => H.tw(t, s * K, f) / K;
    const S = 18;
    const b0 = 35;
    const pad = 6;
    const wName = twU(ctx.name, S, FT.L);
    const barW = Math.max(wName + 15, 70);
    const hurt = ctx.hurt;
    const w = 47 + barW + 4 + 6;
    const h = 47;
    const sc = tiQ(TI_S, ctx.fresh ? 1 : 0, ctx.now, ctx.fresh ? 850 : 400, ctx.fresh ? 'outElastic' : 'inBack');
    const hpW = measure ? 0 : tiQ(TI_H, ctx.ratio * barW, ctx.now, 250, 'outQuint');
    if (!measure && sc > 0) {
      const cx = x + (w * K) / 2;
      const cy = y + (h * K) / 2;
      const SX = (u) => cx + sc * (u - w / 2) * K;
      const SY = (v) => cy + sc * (v - h / 2) * K;
      const SS = (v) => v * K * sc;
      const us = K * sc;
      const rU = (lay.round * 2) / K;
      const bx = pad + b0 + 7 - 2.5;
      const by = pad + b0 - 4 - 10;
      const bw = w - 3.5;
      const bh = h - 5;
      if (lay.sh) {
        const ga = C(ctx.acA[0], ctx.acA[1], ctx.acA[2], 1);
        const gb = C(ctx.acB[0], ctx.acB[1], ctx.acB[2], 1);
        const gt = 3;
        H.bloom(SX(0), SY(0), SS(bw), SS(gt), lay.bloom, SS(7), gb);
        H.bloom(SX(0), SY(bh - gt), SS(bw), SS(gt), lay.bloom, SS(7), gb);
        H.bloom(SX(0), SY(0), SS(gt), SS(bh), lay.bloom, SS(7), ga);
        H.bloom(SX(bw - gt), SY(0), SS(gt), SS(bh), lay.bloom, SS(7), ga);
        frostPage(SX(0), SY(0), SS(bw), SS(bh), SS(8));
      } else {
        H.R(SX(0), SY(0), SS(bw), SS(bh), tiC(ctx.rK), SS(8));
      }
      tiOutlineGrad(SX(0), SY(0), SS(bw), SS(bh), SS(8), SS(0.5), [ctx.acA[0], ctx.acA[1], ctx.acA[2], 200], [ctx.acB[0], ctx.acB[1], ctx.acB[2], 200]);
      H.TD(ctx.name, SX(bx), SY(pad + 4 + 1), SS(S), col([255, 255, 255]), FT.L);
      const hpTxt = String(Math.round(ctx.hpRaw));
      const hpTw = twU(hpTxt, S, FT.L);
      H.TD(hpTxt, SX(b0 + barW + 4.5 - hpTw / 2), SY(pad + 4 + 1), SS(S), col(ctx.acB), FT.L);
      tiBox(SX(bx), SY(by), SS(barW), SS(6), SS(3), ctx.rK2, ctx.rK, true);
      tiBox(SX(bx), SY(by), SS(hpW), SS(6), SS(3), ctx.acB, ctx.acA, false);
      TI.partRegularDrawn = true;
      tiPartDraw('regular');
      tiHead(SX(pad + hurt / 2 - 2.5), SY(pad + hurt / 2 - 2.5), SS(b0 - hurt), SS(rU), SS(rU), true, true, hurt / 9, us);
    }
    return { w: w * K, h: h * K };
  }

  function tiGodly(ctx, x, y, measure) {
    const K = HUDK;
    const twU = (t, s, f) => H.tw(t, s * K, f) / K;
    const S = 18;
    const b0 = 32;
    const pad = 6;
    const wName = twU(ctx.name, S, FT.P);
    const barW = Math.max(wName + 15, 70);
    const hurt = ctx.hurt;
    const w = 44 + barW + 4 + 6;
    const h = 44;
    const sc = tiQ(TI_S, ctx.fresh ? 1 : 0, ctx.now, ctx.fresh ? 850 : 400, ctx.fresh ? 'outElastic' : 'inBack');
    const hpW = measure ? 0 : tiQ(TI_H, ctx.ratio * barW, ctx.now, 250, 'outQuint');
    if (!measure && sc > 0) {
      const cx = x + (w * K) / 2;
      const cy = y + (h * K) / 2;
      const SX = (u) => cx + sc * (u - w / 2) * K;
      const SY = (v) => cy + sc * (v - h / 2) * K;
      const SS = (v) => v * K * sc;
      const us = K * sc;
      const rU = (lay.round * 2) / K;
      const bx = pad + b0 + 7 - 2.5;
      const by = pad + b0 - 4 - 6;
      const bw = w - 3.5;
      const bh = h - 4;
      if (lay.sh) {
        frostPage(SX(0), SY(0), SS(bw), SS(bh), SS(8));
      }
      H.R(SX(0), SY(0), SS(bw), SS(bh), tiC(ctx.rK), SS(8));
      H.TD(ctx.name, SX(bx), SY(pad + 4 - 2), SS(S), col(ctx.acA), FT.P);
      H.TD(String(Math.round(ctx.hpRaw)), SX(b0 + 22), SY(pad + 4 + 8), SS(S), col([255, 255, 255]), FT.P);
      if (H.heart) {
        const hid = H.heart();
        if (hid) H.imgR(hid, SX(b0 + 11), SY(pad + 4 + 7.5), SS(9), SS(9), 0xffffffff, 0, 0);
      }
      tiBox(SX(bx), SY(by), SS(barW), SS(6), SS(3), ctx.rK2, ctx.rK, true);
      tiBox(SX(bx), SY(by), SS(hpW), SS(6), SS(3), ctx.acB, ctx.acA, false);
      TI.partRegularDrawn = true;
      tiPartDraw('regular');
      tiHead(SX(pad + hurt / 2 - 2), SY(pad + hurt / 2 - 2), SS(b0 - hurt), SS(rU), SS(rU), true, true, hurt / 9, us);
    }
    return { w: w * K, h: h * K };
  }

  function tiBms(ctx, x, y, measure) {
    const K = HUDK;
    const twU = (t, s, f) => H.tw(t, s * K, f) / K;
    const S = 22;
    const b0 = 32;
    const pad = 4;
    const barOff = 4;
    const barW = 100;
    const w = pad + b0 + pad + barW + barOff + pad;
    const h = b0 + pad * 2;
    const sc = tiQ(TI_S, ctx.fresh ? 1 : 0, ctx.now, ctx.fresh ? 850 : 400, ctx.fresh ? 'outElastic' : 'inBack');
    const hpW = measure ? 0 : tiQ(TI_H, ctx.ratio * barW, ctx.now, 250, 'outQuint');
    if (!measure && sc > 0) {
      const cx = x + (w * K) / 2;
      const cy = y + (h * K) / 2;
      const SX = (u) => cx + sc * (u - w / 2) * K;
      const SY = (v) => cy + sc * (v - h / 2) * K;
      const SS = (v) => v * K * sc;
      const us = K * sc;
      const labelW = twU('Name:', S, FT.L);
      const bx = pad + b0 + barOff;
      const by = pad + b0 - barOff - 10;
      if (lay.sh) {
        H.bloom(SX(0.5), SY(0), SS(w - 4.5), SS(h), lay.bloom, SS(7), C(0, 0, 0, 190 / 255));
        frostPage(SX(0), SY(0), SS(w - 4.5), SS(h), SS(6));
      }
      tiBox(SX(0), SY(0), SS(w - 4), SS(h), SS(6), ctx.rK, ctx.rK, true);
      H.TD(ctx.name, SX(b0 + barOff + labelW + 3 - 28), SY(pad + barOff), SS(S), col([255, 255, 255]), FT.L);
      tiHead(SX(pad), SY(pad), SS(b0), SS(3), SS(5), false, true, 0, us);
      H.R(SX(bx), SY(by), SS(barW), SS(12), C(44, 44, 44, 1), SS(2));
      H.R(SX(bx), SY(by), SS(hpW), SS(12), C(ctx.acA[0], ctx.acA[1], ctx.acA[2], 100 / 255), SS(2));
      const pct = Math.round((ctx.hp / ctx.maxHp) * 100) + '%';
      const pctW = twU(pct, S, FT.L);
      H.TD(pct, SX(bx + barW + barOff - 50 - pctW / 2), SY(pad + b0 - barOff - 8), SS(S), col([255, 255, 255]), FT.L);
    }
    return { w: w * K, h: h * K };
  }

  function tiNovoline(ctx, x, y, measure) {
    const K = HUDK;
    const TSU = 12;
    const nameW = tiMcW(ctx.name, TSU);
    const targetW = 74 + nameW;
    if (!ctx.fresh) {
      TI_W.ready = false;
      TI.nLastId = '';
      return { w: (measure ? targetW : TI.nLastWidth) * K, h: 42 * K };
    }
    if (TI.nLastId !== ctx.id) {
      TI.nLastId = ctx.id;
      TI_W.ready = false;
      TI_W.value = TI.nLastWidth;
    }
    const w = tiQ(TI_W, targetW, ctx.now, 300, 'inOutSine');
    if (measure) return { w: w * K, h: 42 * K };
    const bx = 44;
    const by = 22;
    const bw = 26 + nameW;
    const hpW = tiQ(TI_H, bw * ctx.ratio, ctx.now, 500, 'outSine');
    const brightB = [ctx.acB[0] * 0.5, ctx.acB[1] * 0.5, ctx.acB[2] * 0.5];
    const OX = (u) => x + u * K;
    const OY = (v) => y + v * K;
    H.R(OX(0), OY(0), w * K, 42 * K, tiC([40, 40, 40, 255]), 0);
    tiMc(ctx.name, OX(44), OY(10), TSU, [255, 255, 255], true);
    H.R(OX(bx), OY(by), bw * K, 11 * K, tiC([21, 21, 21, 150]), 0);
    H.R(OX(bx), OY(by), Math.max(0, hpW * K), 11 * K, tiC([brightB[0], brightB[1], brightB[2], 255]), 0);
    H.R(OX(bx), OY(by), Math.max(0, bw * ctx.ratio * K), 11 * K, col(ctx.acA), 0);
    const pct = (ctx.ratio * 100).toFixed(1) + '%';
    const pctW = tiMcW(pct, TSU);
    tiMc(pct, OX(bx + bw / 2 - pctW / 2), OY(24.5), TSU, [255, 255, 255], true);
    if (lay.sh) {
      H.bloom(OX(bx), OY(by), Math.max(1, bw * ctx.ratio * K), 11 * K, lay.bloom, 0, col(ctx.acA));
    }
    tiHeadHat(OX(1), OY(1), 40 * K);
    TI.nLastWidth = w;
    return { w: w * K, h: 42 * K };
  }

  function tiExhibition(ctx, x, y, measure) {
    const K = HUDK;
    const TSU = 12;
    const w = 140 * K;
    const h = 50 * K;
    if (measure || !ctx.fresh) return { w, h };
    H.R(x, y, w, h, tiC([0, 0, 0, 255]), 0);
    H.R(x + 0.5 * K, y + 0.5 * K, 139 * K, 49 * K, tiC([60, 60, 60, 255]), 0);
    H.R(x + 1.5 * K, y + 1.5 * K, 137 * K, 47 * K, tiC([0, 0, 0, 255]), 0);
    H.R(x + 2 * K, y + 2 * K, 136 * K, 46 * K, tiC([25, 25, 24, 255]), 0);
    tiMc(ctx.name, x + 40 * K, y + 6 * K, TSU, [255, 255, 255], false);
    const line = 'HP: ' + Math.round(ctx.hpRaw) + ' | Dist: ' + Math.round(ctx.dist);
    tiMc(line, x + 40 * K, y + 17 * K, TSU * 0.7, [255, 255, 255], false);
    let hc = [0, 165, 0];
    if (ctx.hpRaw < ctx.maxHp / 1.5) hc = [200, 200, 0];
    if (ctx.hpRaw < ctx.maxHp / 2.5) hc = [200, 155, 0];
    if (ctx.hpRaw < ctx.maxHp / 4) hc = [120, 0, 0];
    const bx = x + 40 * K;
    const by = y + 25 * K;
    H.R(bx, by, 91 * K, 5 * K, tiC([hc[0], hc[1], hc[2], 50]), 0);
    H.R(bx, by, 91 * K * ctx.ratio, 6 * K, tiC([hc[0], hc[1], hc[2], 255]), 0);
    H.R(bx, by, 91 * K, 1 * K, tiC([0, 0, 0, 255]), 0);
    H.R(bx, by + 5 * K, 91 * K, 1 * K, tiC([0, 0, 0, 255]), 0);
    for (let i = 0; i < 10; i += 1) {
      H.R(bx + 10 * K * i, by, 1 * K, 6 * K, tiC([0, 0, 0, 255]), 0);
    }
    if (H.portraitTex && TI.portraitUrl) {
      const pt = H.portraitTex(TI.portraitUrl);
      if (pt) H.imgR(pt, x, y, 30 * K, 50 * K, 0xffffffff, 0, 0);
    }
    return { w, h };
  }

  function tiWurst(ctx, x, y, measure) {
    const K = HUDK;
    const TSU = 12;
    const w = 185 * K;
    const h = 34 * K;
    if (measure || !ctx.fresh) return { w, h };
    H.R(x, y, w, h, tiC([255, 255, 255, 100]), 0);
    tiMc('Name: ' + ctx.name, x + 4 * K, y + 4 * K, TSU, [0, 0, 0], false);
    H.R(x + 4 * K, y + 16 * K, 177 * K * ctx.ratio, 10 * K, tiC([255, 200, 0, 255]), 0);
    return { w, h };
  }

  function tiRun(mode, ctx, x, y, measure) {
    if (mode === 'BMS') return tiBms(ctx, x, y, measure);
    if (mode === 'Compact') return tiCompact(ctx, x, y, measure);
    if (mode === 'Novoline') return tiNovoline(ctx, x, y, measure);
    if (mode === 'Godly') return tiGodly(ctx, x, y, measure);
    if (mode === 'Creida Modern') return tiCreida(ctx, x, y, measure);
    if (mode === 'Exhibition') return tiExhibition(ctx, x, y, measure);
    if (mode === 'Wurst') return tiWurst(ctx, x, y, measure);
    return tiModern(ctx, x, y, measure);
  }

  function targetInfo() {
    const raw = HD().targetInfo;
    const now = performance.now();
    if (raw && raw.hasTarget) {
      TI.data = raw;
      TI.at = now;
    }
    const data = TI.data;
    if (!data) return;
    const fresh = Boolean(raw && raw.hasTarget && now - TI.at < 2000);
    const mode = String(modVal('Target Info', 'Mode', 'Modern'));
    const id = String(data.id || data.name || '');
    if (id !== TI.id) {
      TI.id = id;
      TI.headUrl = '';
      TI.hatUrl = '';
      TI.portraitUrl = TI.portraitBy[id] || '';
    }
    if (typeof data.head === 'string' && data.head) {
      TI.headUrl = data.head;
    }
    if (typeof data.hat === 'string' && data.hat) {
      TI.hatUrl = data.hat;
    }
    if (typeof data.portrait === 'string' && data.portrait) {
      TI.portraitUrl = data.portrait;
      TI.portraitBy[id] = data.portrait;
      const pkeys = Object.keys(TI.portraitBy);
      if (pkeys.length > 24) {
        delete TI.portraitBy[pkeys[0]];
      }
    }
    const acA = themeC()[0];
    const acB = themeC()[1] || acA;
    const maxHp = Math.max(0.01, Number(data.maxHealth) || 20);
    let hpRaw = Number(data.health);
    if (!Number.isFinite(hpRaw)) hpRaw = maxHp;
    const hp = Math.min(Math.round(hpRaw * 10) / 10, maxHp);
    const ctx = {
      data,
      id,
      now,
      fresh,
      mode,
      bgMode: String(modVal('Target Info', 'Background Mode', 'Glass')),
      particles: !!modVal('Target Info', 'Particles', 1),
      name: String(data.name || 'Target'),
      hpRaw,
      hp,
      maxHp,
      ratio: Math.max(0, Math.min(1, hp / maxHp)),
      hurt: Math.max(0, Number.isFinite(Number(data.hurtD6)) ? Number(data.hurtD6) : (Number(data.hurtTime) || 0) * 0.5),
      status: data.status === 'Losing' ? 'Losing:' : 'Winning:',
      dist: Number(data.distance) || 0,
      acA,
      acB,
      bgA: Number(lay.bgA) || 150,
      rK: [0, 0, 0, Number(lay.bgA) || 150],
      rK2: [0, 0, 0, Math.floor((Number(lay.bgA) || 150) / 1.7)]
    };
    const lay0 = HL();
    const lp = lay0.TargetInfo || lay0['Target Info'];
    let x = lp ? Number(lp.x) || 0 : 200;
    let y = lp ? Number(lp.y) || 0 : 200;
    const partMode = mode === 'Modern' || mode === 'Compact' || mode === 'Creida Modern' || mode === 'Godly';
    TI.partRegularDrawn = false;
    if (partMode && lay.sh) {
      tiPartDraw('bloom');
    }
    const size = tiRun(mode, ctx, x, y, true);
    if (modVal('Target Info', 'Follow Player', 0)) {
      const sc = HD().targetScreen;
      const scr = sc && sc.id === id ? sc.screen : null;
      if (scr && Number.isFinite(Number(scr.x)) && Number.isFinite(Number(scr.y)) && Number(scr.w) > 0 && Number(scr.h) > 0) {
        const ox = H.ox ? H.ox() : 0;
        const oy = H.oy ? H.oy() : 0;
        TI.fpX = Number(scr.x) + Number(scr.w) + ox;
        TI.fpY = (Number(scr.y) + oy + Number(scr.y) + Number(scr.h) + oy) / 2 - size.h / 2;
        TI.fpHold = true;
      }
      if (TI.fpHold) {
        x = TI.fpX;
        y = TI.fpY;
      }
    } else {
      TI.fpHold = false;
    }
    const res = tiRun(mode, ctx, x, y, false);
    if (partMode && !TI.partRegularDrawn) {
      tiPartDraw('regular');
    }
    if (partMode) {
      tiPartStep(now);
    }
    HR.TargetInfo = { x, y, w: res.w, h: res.h };
    HR['Target Info'] = HR.TargetInfo;
  }

  let hbSelX = null;
  let hbXp = null;
  let hbLastAt = 0;
  function hbIcon(col, row, x, y, size) {
    const id = H.TEX && H.TEX.mcIcons;

    if (!id) {
      return;
    }

    const u0 = (16 + col * 9) / 256;
    const v0 = (row * 9) / 256;
    H.IMGPX(id, x, y, size, size, u0, v0, u0 + 9 / 256, v0 + 9 / 256, 0xffffffff);
  }

  function hbVitals(data, W, Hh, K) {
    if (data.creative) {
      return;
    }

    const n = W / 2 - 91 * K;
    const heartsY = Hh - 39 * K;
    const health = Number(data.health) || 0;
    const maxHealth = Math.max(Number(data.maxHealth) || 20, Math.ceil(health));
    const absorption = Math.ceil(Number(data.absorption) || 0);
    const maxHearts = Math.ceil(maxHealth / 2);
    const absHearts = Math.ceil(absorption / 2);
    const rows = Math.max(1, Math.ceil((maxHealth + absorption) / 20));
    const rowH = Math.max(10 - (rows - 2), 3) * K;
    const hardcore = Boolean(data.hardcore);
    const heartRow = hardcore ? 5 : 0;
    const effects = data.effects || {};
    const style = effects.poison ? 'poison' : effects.wither ? 'wither' : 'normal';
    const tick = Number(data.tickCount) || 0;
    const low = health + absorption <= 4;
    const regen = effects.regeneration ? tick % Math.ceil(maxHealth + 5) : -1;
    const size = 9 * K;
    let absLeft = absorption;

    for (let i = maxHearts + absHearts - 1; i >= 0; i -= 1) {
      const x = n + (i % 10) * 8 * K;
      let y = heartsY - Math.floor(i / 10) * rowH;

      if (low) {
        y += Math.round(K * Math.sin(1.7 * tick + 3.1 * i));
      }

      if (i === regen) {
        y -= 2 * K;
      }

      hbIcon(0, heartRow, x, y, size);

      if (i >= maxHearts) {
        const half = absLeft === absorption && absorption % 2 === 1;
        absLeft -= half ? 1 : 2;
        hbIcon(half ? 17 : 16, heartRow, x, y, size);
        continue;
      }

      const value = Math.ceil(health) - 2 * i;

      if (value >= 1) {
        const half = value < 2;
        let col;

        if (style === 'poison') {
          col = half ? 9 : 8;
        } else if (style === 'wither') {
          col = half ? 13 : 12;
        } else {
          col = half ? 5 : 4;
        }

        hbIcon(col, heartRow, x, y, size);
      }
    }

    const armor = Math.max(0, Number(data.armor) || 0);

    if (armor > 0) {
      const armorY = heartsY - (rows - 1) * rowH - 10 * K;

      for (let i = 0; i < 10; i += 1) {
        const value = armor - 2 * i;
        const col = value >= 2 ? 2 : value >= 1 ? 1 : 0;
        hbIcon(col, 1, n + 8 * i * K, armorY, size);
      }
    }

    const hungry = Boolean(effects.hunger);
    const foodValue = Number(data.food) || 0;
    const saturation = Number(data.saturation) || 0;

    for (let i = 0; i < 10; i += 1) {
      const x = n + 182 * K - 9 * K - 8 * i * K;
      let y = heartsY;

      if (saturation <= 0 && foodValue > 0 && tick % (3 * foodValue + 1) === 0) {
        y += Math.round((Math.random() * 2 - 1) * K);
      }

      hbIcon(hungry ? 13 : 0, 3, x, y, size);

      const value = foodValue - 2 * i;

      if (value >= 2) {
        hbIcon(hungry ? 8 : 4, 3, x, y, size);
      } else if (value >= 1) {
        hbIcon(hungry ? 9 : 5, 3, x, y, size);
      }
    }
  }

  function hotBar() {
    if (!modOn('Hot Bar')) {
      hbSelX = null;
      hbXp = null;
      hbLastAt = 0;
      return;
    }

    const data = HD().hotbar;

    if (!data || !data.visible) {
      return;
    }

    const now = performance.now();
    const dt = hbLastAt ? Math.min(100, Math.max(0, now - hbLastAt)) : 16;
    hbLastAt = now;
    const W = H.w();
    const Hh = H.h();
    const K = HUDK;
    const infoType = (IF && gv(IF, 'informationType')) || 'Rise';
    const rawRound = IF && gv(IF, 'roundingRadius');
    const roundValue = Number.isFinite(Number(rawRound)) ? Number(rawRound) : 5;
    const radius = Math.max(0, roundValue * K);
    const accent = col(acc(0, 0));
    const bg = SURFACE();
    const sel = Math.max(0, Math.min(8, Number(data.sel) || 0));
    const apX = W / 2 - 92 * K;
    const apY = Hh - 43 * K;
    const hbX = apX + K;
    const hbY = apY + 18 * K;
    const hbW = 182 * K;
    const hbH = 22 * K;
    const targetSel = apX + sel * 20 * K;

    if (hbSelX === null) {
      hbSelX = targetSel;
    }

    hbSelX += (targetSel - hbSelX) * Math.min(1, 0.03 * dt);

    const showXP = modVal('Hot Bar', 'Show XP Bar', 1) !== 0;
    const xpValue = Math.max(0, Math.min(1, Number(data.xpProgress) || 0));
    const hasXP = showXP && xpValue > 0;

    if (hbXp === null) {
      hbXp = hasXP ? xpValue : 0;
    }

    if (hasXP) {
      hbXp += (xpValue - hbXp) * 0.1;
    }

    const xpX = apX + K;
    const xpY = apY + 14 * K;
    const xpW = 181 * K;
    const xpH = 3 * K;
    const xpR = Math.min(radius, 2 * K);

    if (infoType === 'Rise') {
      if (lay.sh) {
        H.bloom(hbX + 0.5, hbY + 0.5, hbW - 1, hbH - 2, lay.bloom, radius + K, C(0, 0, 0, 190 / 255));
        H.frost(hbX, hbY, hbW, hbH, lay.blurR, radius);

        if (hasXP) {
          H.frost(xpX, xpY, 182 * K, xpH, lay.blurR, xpR);
        }
      }

      if (hasXP) {
        H.R(xpX, xpY, xpW, xpH, bg, xpR, 0);
        H.R(xpX, apY + 14.4 * K, xpW * Math.max(0, Math.min(1, hbXp)), xpH, accent, xpR, 0);
      }

      H.R(hbX, hbY, hbW, hbH, bg, radius, 0);
      H.R(hbSelX + K, hbY, 22 * K, 22 * K, bg, 8 * K, 0);
    } else {
      hbSprite('hotbar', hbX, hbY, 182 * K, 22 * K);
      hbSprite('hotbar_sel', hbSelX + K, Hh - 26 * K, 24 * K, 24 * K);

      if (hasXP) {
        const tx = W / 2 - 91 * K;
        const ty = Hh - 28.5 * K;
        hbSprite('xp_bg', tx, ty, 182 * K, 5 * K);
        const xpId = H.hudTex ? H.hudTex('xp_fg') : null;

        if (xpId) {
          H.IMGPX(xpId, tx, ty, Math.floor(Math.max(0, Math.min(1, hbXp)) * 182) * K, 5 * K, 0, 0, Math.max(0.001, Math.min(1, hbXp)), 1, 0xffffffff);
        }
      }
    }

    const slots = data.slots || [];

    for (let i = 0; i < 9; i += 1) {
      const key = slots[i];

      if (!key) {
        continue;
      }

      const id = H.hudTex ? H.hudTex(key) : null;

      if (!id) {
        continue;
      }

      const ix = W / 2 - 90 * K + i * 20 * K + 2 * K;
      const iy = Hh - 23 * K;
      H.IMG(id, ix, iy, 16 * K, 16 * K, 0xffffffff);
    }

    if (showXP && Number(data.xpLevel) > 0) {
      const text = String(data.xpLevel);

      if (infoType === 'Rise') {
        const size = 18 * K;
        const fw = H.tw(text, size, FT.M);
        const lx = (W - fw) / 2;
        const ly = apY + 17 * K - LH(size);

        if (lay.sh) {
          H.halo(text, lx, ly, size, accent, FT.M, lay.bloomR);
        }

        H.TD(text, lx, ly, size, C(255, 255, 255, 1), FT.M);
      } else {
        const size = 8 * K;
        const fw = H.tw(text, size, FT.P);
        const lx = (W - fw) / 2;
        const ly = Hh - 33.5 * K;
        H.TD(text, lx, ly, size, C(128, 255, 32, 1), FT.P);
      }
    }

    hbVitals(data, W, Hh, K);
  }

  const chatDrag = { active: null, snaps: [] };
  const CHAT_DRAG_DEFS = [
    { name: 'Keystrokes', mod: 'Key Strokes', key: 'Key Strokes', alt: 'Keystrokes', dx: 100, dy: 100, dw: 144, dh: 144 },
    { name: 'TargetInfo', mod: 'Target Info', key: 'TargetInfo', alt: 'Target Info', dx: 200, dy: 200, dw: 260, dh: 96 },
    { name: 'FPSCounter', mod: 'FPS Counter', key: 'FPSCounter', alt: '', dx: 200, dy: 200, dw: 90, dh: 42 },
    { name: 'BPSCounter', mod: 'BPS Counter', key: 'BPSCounter', alt: '', dx: 200, dy: 246, dw: 90, dh: 42 }
  ];

  function chatDragOpen() {
    if (!IF || !IF._on) return false;
    try {
      if (st && st.open) return false;
    } catch {

    }
    try {
      if (document.documentElement && document.documentElement.getAttribute('data-rise-imgui-open') === '1') return false;
    } catch {

    }
    try {
      const palette = window.__risePalette;
      if (palette && typeof palette.isOpen === 'function' && palette.isOpen()) return false;
    } catch {

    }
    try {
      if (H.chatOpen) return Boolean(H.chatOpen());
    } catch {

    }
    const data = HD();
    return Boolean(data && data.chat && data.chat.open);
  }

  function chatDragRects() {
    const list = [];
    const lay0 = HL();
    for (const def of CHAT_DRAG_DEFS) {
      if (!modOn(def.mod)) continue;
      const rect = HR[def.key] || (def.alt ? HR[def.alt] : null);
      const lp = lay0[def.name] || (def.alt ? lay0[def.alt] : null);
      const x = rect ? Number(rect.x) : lp ? Number(lp.x) : def.dx;
      const y = rect ? Number(rect.y) : lp ? Number(lp.y) : def.dy;
      const w = rect && Number(rect.w) > 0 ? Number(rect.w) : def.dw;
      const h = rect && Number(rect.h) > 0 ? Number(rect.h) : def.dh;
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(w) || !Number.isFinite(h)) continue;
      list.push({ name: def.name, x, y, w, h });
    }
    return list;
  }

  function chatDragSetPos(d, x, y, final) {
    d.x = x;
    d.y = y;
    if (H.moveHud) {
      H.moveHud(d.name, x, y, final);
      return;
    }
    try {
      const layout = HL();
      layout[d.name] = { x, y };
    } catch {

    }
  }

  function chatDragUpdate(mx, my) {
    const d = chatDrag.active;
    if (!d) return;
    const W = H.w();
    const Hh = H.h();
    const qd = 4.5;
    let x = mx - d.ox;
    let y = my - d.oy;
    const others = chatDragRects().filter((rect) => rect.name !== d.name);
    const linesX = [
      { p: W / 2, a: [0, 0.5, 1] },
      { p: qd, a: [0] },
      { p: W - qd, a: [1] }
    ];
    const linesY = [
      { p: Hh / 2, a: [0, 0.5, 1] },
      { p: qd, a: [0] },
      { p: Hh - qd, a: [1] }
    ];
    for (const o of others) {
      linesX.push({ p: o.x + o.w + qd, a: [0] });
      linesX.push({ p: o.x - qd, a: [1] });
      linesY.push({ p: o.y, a: [1] });
      linesY.push({ p: o.y + o.h, a: [0] });
    }
    let bestX = null;
    let bestXd = 5;
    for (const line of linesX) {
      for (const anchor of line.a) {
        const candidate = line.p - anchor * d.w;
        const dist = Math.abs(x - candidate);
        if (dist < bestXd) {
          bestXd = dist;
          bestX = { x: candidate, p: line.p };
        }
      }
    }
    let bestY = null;
    let bestYd = 5;
    for (const line of linesY) {
      for (const anchor of line.a) {
        const candidate = line.p - anchor * d.h;
        const dist = Math.abs(y - candidate);
        if (dist < bestYd) {
          bestYd = dist;
          bestY = { y: candidate, p: line.p };
        }
      }
    }
    if (bestX) x = bestX.x;
    if (bestY) y = bestY.y;
    x = Math.max(qd, Math.min(W - d.w - qd, x));
    y = Math.max(qd, Math.min(Hh - d.h - qd, y));
    d.snaps = [];
    if (bestX && Math.abs(x - bestX.x) < 0.01) d.snaps.push({ axis: 'v', p: bestX.p });
    if (bestY && Math.abs(y - bestY.y) < 0.01) d.snaps.push({ axis: 'h', p: bestY.p });
    chatDragSetPos(d, x, y, false);
  }

  function chatDragBegin(mx, my) {
    const list = chatDragRects();
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const rect = list[i];
      if (mx < rect.x || mx > rect.x + rect.w || my < rect.y || my > rect.y + rect.h) continue;
      chatDrag.active = {
        name: rect.name,
        x: rect.x,
        y: rect.y,
        w: rect.w,
        h: rect.h,
        ox: mx - rect.x,
        oy: my - rect.y,
        snaps: []
      };
      chatDragUpdate(mx, my);
      return true;
    }
    return false;
  }

  function chatDragEnd(save) {
    const d = chatDrag.active;
    if (!d) return;
    if (save) chatDragSetPos(d, d.x, d.y, true);
    chatDrag.active = null;
    chatDrag.snaps = [];
  }

  function drawChatDrag() {
    if (!chatDrag.active || !chatDrag.snaps.length) return;
    H.set(1, 0, 0);
    try {
      for (const snap of chatDrag.snaps) {
        if (snap.axis === 'v') {
          H.R(snap.p - 0.25, 0, 0.5, H.h(), C(255, 255, 255, 60 / 255), 0);
        } else {
          H.R(0, snap.p - 0.25, H.w(), 0.5, C(255, 255, 255, 60 / 255), 0);
        }
      }
    } finally {
      H.restore();
    }
  }

  function installChatDrag() {
    window.addEventListener('mousedown', (event) => {
      if (event.button !== 0 || !chatDragOpen()) return;
      const mx = Number(event.clientX);
      const my = Number(event.clientY);
      if (!Number.isFinite(mx) || !Number.isFinite(my)) return;
      if (!chatDragBegin(mx, my)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);
    window.addEventListener('mousemove', (event) => {
      if (!chatDrag.active) return;
      if (!chatDragOpen()) {
        chatDragEnd(true);
        return;
      }
      chatDragUpdate(Number(event.clientX), Number(event.clientY));
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);
    window.addEventListener('mouseup', (event) => {
      if (!chatDrag.active || event.button !== 0) return;
      if (chatDragOpen()) chatDragUpdate(Number(event.clientX), Number(event.clientY));
      chatDragEnd(true);
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);
    window.addEventListener('blur', () => {
      if (chatDrag.active) chatDragEnd(true);
    });
  }

  function extras() {
    H.set(1, 0, 0);

    if (modOn('Hot Bar')) hotBar();
    if (modOn('FPS Counter')) counter('FPSCounter', 'FPS Counter', 'FPS', String(Math.round(Number(HD().fps) || 0)));
    if (modOn('BPS Counter')) counter('BPSCounter', 'BPS Counter', 'BPS', String(HD().bps || '0.00'));
    if (modOn('Key Strokes')) keyStrokes();
    if (modOn('Target Info')) targetInfo();
    if (modOn('Name Tags')) tags();

    H.restore();
  }
  function chatEase(t, kind) {
    if (kind === 'expo') {
      return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
    }

    if (kind === 'inExpo') {
      return t <= 0 ? 0 : Math.pow(2, 10 * t - 10);
    }

    if (kind === 'elastic') {
      if (t <= 0) return 0;
      if (t >= 1) return 1;

      return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * 2.0943951023931953) * 0.5 + 1;
    }

    return t;
  }

  function riseAnim(kind, duration) {
    return { kind, duration, start: 0, from: 0, to: 0, value: 0, ready: false };
  }

  function riseQ(anim, target, now) {
    if (!anim.ready || anim.to !== target) {
      anim.ready = true;
      anim.to = target;
      anim.from = anim.value;
      anim.start = now;
    }

    const t = (now - anim.start) / anim.duration;

    if (t >= 1) {
      anim.value = target;
      return anim.value;
    }

    anim.value = anim.from + (target - anim.from) * chatEase(Math.max(0, t), anim.kind);

    return anim.value;
  }

  const MCFS = MCF.s;
  const MCFH = MCF.h;
  const chatAnim = {
    height: riseAnim('expo', 500),
    scroll: riseAnim('expo', 500),
    open: riseAnim('elastic', 850),
    alpha: riseAnim('linear', 400)
  };
  const chatState = { lastLineCount: 0, visibleLines: 0, timer: 0, at: 0 };
  const chatScroll = { target: 0, value: 0, span: 25, sampled: 0, pending: 0 };
  const CHAT_WORDS = ['billionaire2', 'billionaire', 'vantage'];
  const lerpC = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];


  function chatGradient(str, x, y, size) {
    const c = themeC();
    const a = c[0];
    const b = c[1] || c[0];
    const now = performance.now();
    const n = str.length;
    let cx = x;

    for (let i = 0; i < n; i += 1) {
      const f = (Math.sin(now * 0.005 + (i / n) * Math.PI * 2) + 1) * 0.5;
      const rgb = lerpC(a, b, f);

      H.TD(str[i], cx, y, size, col(rgb), FT.P);
      cx += H.tw(str[i], size, FT.P);
    }

    return cx - x;
  }

  function chatHexRgb(hex) {
    if (typeof hex !== 'string') return null;
    const text = hex.trim();
    let m = /^#?([0-9a-f]{6})$/i.exec(text);
    if (m) {
      const v = m[1];
      return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
    }
    m = /^#([0-9a-f]{8})$/i.exec(text);
    if (m) {
      const v = m[1];
      return [
        parseInt(v.slice(0, 2), 16),
        parseInt(v.slice(2, 4), 16),
        parseInt(v.slice(4, 6), 16),
        parseInt(v.slice(6, 8), 16) / 255
      ];
    }
    m = /^rgba?\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)(?:\s*,\s*([0-9.]+%?))?\s*\)$/i.exec(text);
    if (m) {
      const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
      let a = 1;
      if (m[4] !== undefined) {
        a = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
      }
      return [clamp(parseFloat(m[1]), 0, 255), clamp(parseFloat(m[2]), 0, 255), clamp(parseFloat(m[3]), 0, 255), clamp(a, 0, 1)];
    }
    if (text.toLowerCase() === 'transparent') return [0, 0, 0, 0];
    return null;
  }
  function chatRunText(body, color, x, y, size) {
    let tx = x;
    const low = body.toLowerCase();
    let hit = -1;
    let word = null;
    for (const w of CHAT_WORDS) {
      const p = low.indexOf(w);
      if (p !== -1) {
        hit = p;
        word = w;
        break;
      }
    }
    if (hit < 0) {
      H.TD(body, tx, y, size, col(color), FT.P);
      return tx + H.tw(body, size, FT.P);
    }
    const head = body.slice(0, hit);
    const mid = body.slice(hit, hit + word.length);
    const tail = body.slice(hit + word.length);
    if (head) {
      H.TD(head, tx, y, size, col(color), FT.P);
      tx += H.tw(head, size, FT.P);
    }
    tx += chatGradient(mid, tx, y, size);
    if (tail) {
      H.TD(tail, tx, y, size, col(color), FT.P);
      tx += H.tw(tail, size, FT.P);
    }
    return tx;
  }
  function chatLine(line, color, x, y, size, clientPrefix) {
    const fallback = Array.isArray(color) ? color : [255, 255, 255];
    const rawParts = line && Array.isArray(line.parts) && line.parts.length ? line.parts : null;
    const parts = rawParts || [[line && line.text !== undefined && line.text !== null ? String(line.text) : '', null]];
    let tx = x;
    let first = true;
    for (const part of parts) {
      const pText = String(part && part[0] !== undefined && part[0] !== null ? part[0] : '');
      if (!pText) continue;
      const parsed = part && part[1] !== undefined && part[1] !== null ? chatHexRgb(part[1]) : null;
      const rgb = parsed || fallback;
      let body = pText;
      if (first) {
        first = false;
        if (clientPrefix && body.startsWith(clientPrefix)) {
          tx += chatGradient(clientPrefix, tx, y, size);
          body = body.slice(clientPrefix.length);
          if (!body) continue;
        }
      }
      tx = chatRunText(body, rgb, tx, y, size);
    }
  }
  function chat() {
    const store = HD().chat;
    if (!store) return;

    const now = performance.now();
    const chatOpen = Boolean(store.open);
    const riseMode = ((IF && gv(IF, 'informationType')) || 'Rise') === 'Rise';
    const background = !!modVal('Chat', 'Background', 1);
    const width = Math.min(320, Math.max(40, Number(modVal('Chat', 'Width', 320)) || 0));
    const openHeight = Math.min(200, Math.max(0, Number(modVal('Chat', 'Open Height', 130)) || 0));
    const maxClosedHeight = Math.min(500, Math.max(0, Number(modVal('Chat', 'Max Closed Height', 130)) || 0));
    const speed = Math.min(5000, Math.max(0, Number(modVal('Chat', 'Message disappearance speed', 5000)) || 0));
    const hideSource = !!modVal('Chat', 'Hide Player Source Messages', 0);
    const lineHeight = MCFH;
    const size = MCFS;
    const clientPrefix = typeof store.prefix === 'string' && store.prefix ? store.prefix : 'Rise » ';
    const round = Math.max(0, Number((IF && gv(IF, 'roundingRadius')) || 5));
    const qd = 4.5;

    let lines = Array.isArray(store.lines) ? store.lines.filter((line) => line && line.text) : [];

    if (hideSource) lines = lines.filter((line) => !String(line.text).includes(':'));

    const n = lines.length;
    const cap = chatOpen ? openHeight : maxClosedHeight;
    const room = Math.max(0, Math.floor(cap / lineHeight));
    const stamp = Date.now();
    const alive = !chatOpen && speed > 0 ? lines.filter((line) => !line.at || stamp - line.at <= speed) : lines;
    const visible = chatOpen ? alive : alive.slice(Math.max(0, alive.length - room));
    const shown = visible.length;
    const f2 = Math.min(cap, lineHeight * Math.min(shown, room) + (shown === 0 ? 0 : 7));

    if (n > chatState.lastLineCount) {
      const added = n - chatState.lastLineCount;

      chatAnim.scroll.value += added * lineHeight;
      chatAnim.scroll.to = chatAnim.scroll.value;
    }

    chatState.lastLineCount = n;

    const target = f2;
    const height = riseQ(chatAnim.height, target, now);
    const scrollAnim = riseQ(chatAnim.scroll, 0, now);
    const x = qd;
    const y = lay.Hh - 10 - 20 - height;

    if (background && height > 0.5) {
      if (riseMode) {
        H.bloom(x, y, width, height, lay.bloom, round, C(0, 0, 0, 190 / 255));
        frost(x, y, width, height, round);
        H.R(x, y, width, height, SURFACE(), round);
      } else {
        H.R(x, y, width, height, C(0, 0, 0, 130 / 255), 0);
      }
    }

    chatScroll.span = -lineHeight * shown + height - 6;

    const notches = chatOpen && H.wheel ? Number(H.wheel()) || 0 : 0;

    if (!chatOpen) {
      chatScroll.target = 0;
      chatScroll.pending = 0;
    } else if (notches) {
      chatScroll.pending += notches;
    }

    if (chatScroll.pending) {
      const step = -chatScroll.pending * 60;

      chatScroll.pending = 0;
      chatScroll.sampled = now;
      chatScroll.target = Math.min(Math.max(chatScroll.target + step, chatScroll.span - 30), 30);
    } else if (now - chatScroll.sampled >= 50) {
      chatScroll.sampled = now;
      chatScroll.target = Math.min(Math.max(chatScroll.target, chatScroll.span), 0);
    }

    const elapsed = Math.max(0, now - chatState.at);

    chatState.at = now;
    chatScroll.value = chatScroll.target + (chatScroll.value - chatScroll.target) * Math.pow(0.99, elapsed);

    if (shown > 0 && height > 0) {
      H.clip(x, y, width, height);

      let ty = y + height - 1.5 + scrollAnim - chatScroll.value;

      for (let index = shown - 1; index >= 0; index -= 1) {
        ty -= lineHeight;

        if (ty + lineHeight < y - lineHeight + (chatOpen ? 0 : 6) || ty > y + height) continue;

        const line = visible[index];

        chatLine(line, Array.isArray(line.color) ? line.color : [255, 255, 255], x + 5, ty, size, clientPrefix);
      }

      H.unclip();
    }

    if (background && height > 10) {
      const sp = height - 10;
      const tf = chatScroll.span;
      const te = chatScroll.value;

      if (Math.abs(tf) > 0.001 && Math.abs(tf - sp) > 0.001) {
        const d0 = (tf - te) / tf;
        const d1 = sp - (tf / (tf - sp)) * sp;

        if (d1 < sp) {
          H.R(x + width - 5, y + 5 + sp * d0 - d1 * d0, 1, d1, C(255, 255, 255, 60 / 255), 0.5);
        }
      }
    }

    chatAnim.open.duration = chatOpen ? (riseMode ? 850 : 0) : riseMode ? 300 : 0;
    chatAnim.open.kind = chatOpen ? 'elastic' : 'inExpo';

    const openValue = riseQ(chatAnim.open, chatOpen ? 1 : 0, now);
    const alpha = riseQ(chatAnim.alpha, chatOpen ? 1 : 0, now);

    if (openValue <= 0) return;

    const alphaByte = Math.min(255, Math.max(0, alpha * 255));
    const scale = openValue > 1 ? 1 + (openValue - 1) * 0.4 : openValue;
    const boxH = MCFH + 7.5;
    const boxY0 = lay.Hh - qd - LH(20) - 3;
    const centerX = qd + width / 2;
    const centerY = boxY0 + boxH / 2;
    const boxW = width * scale;
    const boxHs = boxH * scale;
    const boxX = centerX - boxW / 2;
    const boxY = centerY - boxHs / 2;
    const surfaceA = Math.min(alphaByte, 110) / 255;

    if (riseMode) {
      H.bloom(boxX, boxY, boxW, boxHs, lay.bloom, round, C(0, 0, 0, 190 / 255));
      frost(boxX, boxY, boxW, boxHs, round);
      H.R(boxX, boxY, boxW, boxHs, C(0, 0, 0, surfaceA), round);
    } else {
      H.R(boxX, boxY, boxW, boxHs, C(0, 0, 0, Math.min(alphaByte, 130) / 255), 0);
    }

    if (!chatOpen) return;

    const text = String(store.input || '');
    const textX = centerX + (qd + 5 - centerX) * scale;
    const textY = centerY + (lay.Hh - MCFH - qd - centerY) * scale;

    if (text) {
      H.TD(text, textX, textY, MCFS * scale, col([255, 255, 255], alphaByte / 255), FT.P);
    }

    const caretA = alphaByte === 0 ? 0 : ((Math.sin(now / 150) + 1) / 2);

    const caretX = textX + (text ? (H.tw(text, MCFS * scale, FT.P) - 1) * scale : 0);

    H.TD('|', caretX, textY - scale, 18 * scale, col([255, 255, 255], caretA), FT.P);
  }
  function palEllipsis(text, font, fsize, maxW) {
    const str = String(text === undefined || text === null ? '' : text);

    if (maxW <= 0) {
      return '';
    }

    if (H.tw(str, fsize, font) <= maxW) {
      return str;
    }

    const dots = '…';

    if (H.tw(dots, fsize, font) > maxW) {
      return '';
    }

    let lo = 0;
    let hi = str.length;

    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;

      if (H.tw(str.slice(0, mid) + dots, fsize, font) <= maxW) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }

    return str.slice(0, lo) + dots;
  }

  const palCaret = { x: 0, last: 0, opened: 0 };

  function drawPalette() {
    const P = window.__risePalette;
    if (!P || typeof P.isOpen !== 'function' || !P.isOpen()) return;
    let s = null;
    try {
      s = P.state();
    } catch {

    }
    if (!s || !s.open) return;
    H.set(1, 0, 0);
    try {
      const PK = Math.max(1, Math.min(4, Number(s.scale) || 2));
      const F = HUDK;
      const anim = Math.max(0, Math.min(1, Number(s.anim) || 0));
      const th = themeC();
      const accA = th[0] || [255, 80, 160];
      const accB = th[1] || accA;
      const px = Number(s.panelX) || 0;
      const py = Number(s.panelY) || 0;
      const pw = Number(s.panelW) || 0;
      const ph = Number(s.panelH) || 0;
      const rd = 10 * PK;
      if (lay.sh) {
        H.frost(px, py, pw, ph, lay.blurR * (lay.S || 1), rd);
        H.bloom(px, py, pw, ph, lay.bloom, (rd / PK + 2) * PK, C(0, 0, 0, 190 / 255));
      }
      H.R(px - 3 * PK, py - 3 * PK, pw + 6 * PK, ph + 6 * PK, C(0, 0, 0, (43 / 255) * anim), (rd / PK + 2) * PK);
      H.R(px, py, pw, ph, C(0, 0, 0, 115 / 255), rd);
      if (H.gradOutline) {
        H.gradOutline(px, py, pw, ph, rd, PK, [accA, accB], (52.5 / 255) * anim);
      } else {
        H.rs(px, py, pw, ph, col([(accA[0] + accB[0]) / 2, (accA[1] + accB[1]) / 2, (accA[2] + accB[2]) / 2], (52.5 / 255) * anim), rd, PK);
      }
      const inRect = s.input || { x: px + 11.5 * PK, y: py + 6.9 * PK, w: pw + PK - 24 * PK, h: LH(20 * F) };
      const inX = Number(inRect.x) || 0;
      const inY = Number(inRect.y) || 0;
      const inW = Math.max(1, Number(inRect.w) || 1);
      const inFont = 20 * F;
      const text = String(s.text === undefined || s.text === null ? '' : s.text);
      const caret = Math.max(0, Math.min(text.length, Number(s.caret) || 0));
      if (!text) {
        H.TD(String(s.placeholder || ''), inX, inY, inFont, C(255, 255, 255, (s.focused ? 0.3 : 0.2) * anim), FT.P);
      } else {
        let start = caret;
        while (start > 0 && H.tw(text.slice(start - 1, caret), inFont, FT.P) < inW) start -= 1;
        let shown = text.slice(start);
        while (shown.length && H.tw(shown, inFont, FT.P) > inW) shown = shown.slice(0, -1);
        H.TD(shown, inX, inY, inFont, C(255, 255, 255, anim), FT.P);
        if (s.focused) {
          const target = H.tw(text.slice(start, caret), inFont, FT.P) - 2 * PK;
          const nowC = performance.now();
          if (palCaret.opened !== Number(s.openedAt) || target < 0) {
            palCaret.opened = Number(s.openedAt);
            palCaret.x = target;
            palCaret.last = nowC;
          } else {
            const el = Math.max(0, Math.min(500, nowC - palCaret.last));
            palCaret.last = nowC;
            palCaret.x += (target - palCaret.x) * (1 - Math.pow(19 / 20, el));
          }
          const blink = (Math.sin(nowC / 150) + 1) / 2;
          H.TD('|', inX + palCaret.x + 1 * PK, inY - 1 * PK, inFont, C(255, 255, 255, blink * anim), FT.P);
        }
      }
      const ghost = String(s.ghost || '');
      if (ghost) {
        H.TD(ghost, inX + H.tw(text, inFont, FT.P), inY, inFont, C(255, 255, 255, (120 / 255) * anim), FT.P);
      }
      const hintFont = 12 * F;
      H.TD(String(s.hint || ''), px + 7.5 * PK, py + 38.5 * PK, hintFont, C(255, 255, 255, (155 / 255) * anim), FT.P);
      const lx = Number(s.listX) || 0;
      const ly = Number(s.listY) || 0;
      const lw = Number(s.listW) || 0;
      const lh = Number(s.listH) || 0;
      H.R(lx, ly, lw, lh, C(0, 0, 0, (45 / 255) * anim), 8 * PK);
      H.clip(lx, ly, lw, lh);
      const rows = Array.isArray(s.rows) ? s.rows : [];
      const n = rows.length;
      const step = 30 * PK;
      const rh = 28 * PK;
      const top = ly + 5 * PK + (Number(s.scroll) || 0);
      const nameFont = 17 * F;
      const descFont = 13 * F;
      const nameH = LH(nameFont);
      const descH = LH(descFont);
      const rowInset = 6 * PK;
      const rowPad = 8 * PK;
      const gap = 10 * PK;
      const one = PK;
      for (let i = 0; i < n; i += 1) {
        const ry = top + i * step;
        if (ry + rh < ly || ry > ly + lh) continue;
        const selected = i === s.sel;
        const hovered = i === s.hover;
        const n6 = selected ? 95 : hovered ? 60 : 38;
        const d10 = n > 1 ? 1 - (i / (n - 1)) * 0.35 : 1;
        const bgA = Math.round(n6 * d10 * anim);
        H.R(lx + rowInset, ry, lw - rowInset * 2, rh, C(255, 255, 255, bgA / 255), 6 * PK);
        const row = rows[i];
        if (!row) continue;
        const rx = lx + rowInset + rowPad;
        const ty = ry + (rh - nameH) / 2;
        const dy = ty + nameH - descH - one;
        if (row.kind === 'prev') {
          if (selected) {
            if (H.gradOutline) {
              H.gradOutline(lx + rowInset, ry, lw - rowInset * 2, rh, 6 * PK, PK, [accA, accB], (70 / 255) * anim);
            } else {
              H.rs(lx + rowInset, ry, lw - rowInset * 2, rh, col(accA, (70 / 255) * anim), 6 * PK, PK);
            }
          }
          const meta = String(s.prevMeta || T('ui.command.palette.previous.meta', 'Previous command'));
          const mw = H.tw(meta, descFont, FT.P);
          const metaX = lx + lw - rowInset - rowPad - mw;
          const maxText = Math.max(0, metaX - rx - gap);
          const label = palEllipsis(row.line, FT.M, nameFont, maxText);
          H.TD(label, rx, ty, nameFont, C(255, 255, 255, anim), FT.M);
          H.TD(meta, metaX, dy, descFont, C(255, 255, 255, (165 / 255) * anim), FT.P);
          continue;
        }
        if (row.kind === 'sug') {
          const meta = String(s.suggestedMeta || T('ui.command.palette.suggested.meta', 'Suggested'));
          const mw = H.tw(meta, descFont, FT.P);
          const metaX = lx + lw - rowInset - rowPad - mw;
          const maxText = Math.max(0, metaX - rx - gap);
          const label = palEllipsis(row.line, FT.M, nameFont, maxText);
          H.TD(label, rx, ty, nameFont, C(255, 255, 255, anim), FT.M);
          H.TD(meta, metaX, dy, descFont, C(255, 255, 255, (175 / 255) * anim), FT.P);
          const reason = String(row.reason || '');
          if (reason) {
            const tx = rx + H.tw(label, nameFont, FT.M) + gap;
            const maxReason = Math.max(0, metaX - tx - gap);
            const rt = palEllipsis(reason, FT.P, descFont, maxReason);
            if (rt) {
              H.TD(rt, tx, dy, descFont, C(255, 255, 255, (160 / 255) * anim), FT.P);
            }
          }
          continue;
        }
        if (row.kind === 'cmd' && row.entry) {
          const e = row.entry;
          const label = '.' + String(e.name || '');
          H.TD(label, rx, ty, nameFont, C(255, 255, 255, anim), FT.M);
          let dx = rx + H.tw(label, nameFont, FT.M) + gap;
          let info = String(e.desc || '');
          if (e.usage) {
            info += (info ? '  ' : '') + String(e.usage);
          }
          if (info) {
            H.TD(info, dx, dy, descFont, C(255, 255, 255, (205 / 255) * anim), FT.P);
            dx += H.tw(info, descFont, FT.P);
          }
          if (e.aliasText) {
            if (info) {
              dx += H.tw('  ', descFont, FT.P);
            }
            H.TD(String(e.aliasText), dx, dy, descFont, C(255, 255, 255, (155 / 255) * anim), FT.P);
          }
          continue;
        }
        if (row.kind === 'suggestion' && row.sug) {
          const g = row.sug;
          const primary = String(g.primary || '');
          H.TD(primary, rx, ty, nameFont, C(255, 255, 255, (250 / 255) * anim), FT.M);
          let dx = rx + H.tw(primary, nameFont, FT.M) + gap;
          const sdy = ty + nameH - descH;
          const secondary = String(g.secondary || '');
          if (secondary) {
            H.TD(secondary, dx, sdy, descFont, C(255, 255, 255, (220 / 255) * anim), FT.P);
            dx += H.tw(secondary, descFont, FT.P);
          }
          if (g.meta) {
            if (secondary) {
              dx += H.tw('  ', descFont, FT.P);
            }
            H.TD(String(g.meta), dx, sdy, descFont, C(255, 255, 255, (155 / 255) * anim), FT.P);
          }
        }
      }
      if (n === 0) {
        const ef = 15 * F;
        const txt = String(s.empty || '');
        const ew = H.tw(txt, ef, FT.P);
        H.TD(txt, lx + lw / 2 - ew / 2, ly + lh / 2 - LH(ef) / 2, ef, C(255, 255, 255, (180 / 255) * anim), FT.P);
      }
      H.unclip();
      const maxScroll = Number(s.maxScroll) || 0;
      if (maxScroll > 0) {
        const hh = Math.max(1, lh - 12 * PK);
        const tF = -maxScroll;
        const tE = Number(s.scroll) || 0;
        const d0 = (tF - tE) / tF;
        const d1 = hh - tF / (tF - hh) * hh;
        if (d1 < hh) {
          H.R(lx + lw - 4 * PK, ly + 6 * PK + hh * d0 - d1 * d0, PK, d1, C(255, 255, 255, 60 / 255), 0.5 * PK);
        }
      }
      if (s.status && Number(s.statusAlpha) > 0) {
        const sf = 13 * F;
        const sc = Array.isArray(s.statusColor) ? s.statusColor : [255, 90, 90];
        const sa = Math.max(0, Math.min(1, Number(s.statusAlpha) || 0)) * anim;
        H.TD(String(s.status), px - 0.5 * PK, py + ph + 0.5 * PK - LH(sf) + 4 * PK, sf, C(sc[0], sc[1], sc[2], sa), FT.M);
      }
    } finally {
      H.restore();
    }
  }
  function draw() {
    drawPalette();
    if (chatDrag.active && !chatDragOpen()) chatDragEnd(true);
    if (!IF || !IF._on) return;
    if (H.inGame && !H.inGame()) return;
    H.set(lay.S, H.ox ? H.ox() : 0, H.oy ? H.oy() : 0);
    if (lay.mode === "Modern") modern();
    else if (lay.mode === "Wurst") wurst();
    else if (lay.mode === "Classic") classic();
    else creida();
    if (modOn("Chat")) chat();
    H.restore();
    extras();
    drawChatDrag();
  }

  installChatDrag();

  return { frame, draw };
}
