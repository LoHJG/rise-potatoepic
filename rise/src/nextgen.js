import { NG7 } from "./ng70-data.js";

export function createNextGen(H) {
  const { R, RS, CLIP, UNCLIP, circle, line, getRow, pushValue } = H;
  let XF = 1;
  let OP = 1;
  const C = (r, g, b, a) => H.C(r, g, b, (a === undefined ? 1 : a) * XF * OP);
  const bloom = (x, y, w, h, sig, rad, color) => {
    if (!(w > 0.5 && h > 0.5)) return;

    const view = S.view;
    const rawBase = view && Number.isFinite(Number(view.base))
      ? Number(view.base)
      : view && Number.isFinite(Number(view.s))
        ? Number(view.s)
        : 1;
    const base = rawBase > 0.001 ? rawBase : 1;
    const step = 32;
    const keyW = Math.max(2, Math.round((w * base) / step) * step);
    const keyH = Math.max(2, Math.round((h * base) / step) * step);
    H.bloom(x, y, w, h, sig, rad, color, keyW, keyH);
  };
  const FT = H.fonts;


  const W = 1030;
  const Hh = W * 0.75;
  const U = W / 400;
  const u = (v) => v * U;

  const TW = (t, size, f) => H.tw(String(t), u(size) * 2, f || FT.P);
  const TR = (t, x, y, size, col, f) => H.TD(String(t), x, y, u(size) * 2, col, f || FT.P);
  const TC = (t, xc, y, size, col, f) => TR(t, xc - TW(t, size, f) / 2, y, size, col, f);


  const PANEL = [23, 26, 33];
  const SECONDARY = [18, 20, 25];
  const TRACK = [23, 26, 33];
  const PILL = [32, 37, 47];
  const WHITE = [255, 255, 255];


const T7_FALLBACK = [
        { n: "Aubergine", c: [[170, 7, 107], [97, 4, 95]], k: ["PURPLE", "RED"] },
        { n: "Aqua", c: [[185, 250, 255], [79, 199, 200]], k: ["AQUA"] },
        { n: "Banana", c: [[253, 236, 177], [255, 255, 255]], k: ["YELLOW"] },
        { n: "Blend", c: [[71, 148, 253], [71, 253, 160]], k: ["AQUA", "LIME"] },
        { n: "Blossom", c: [[226, 208, 249], [49, 119, 115]], k: ["PINK", "GRAY"] },
        { n: "Bubblegum", c: [[243, 145, 216], [152, 165, 243]], k: ["PINK", "PURPLE"] },
        { n: "Candy Cane", c: [[255, 0, 0], [255, 255, 255]], k: ["RED"] },
        { n: "Cherry", c: [[187, 55, 125], [251, 211, 233]], k: ["RED", "PURPLE", "PINK"] },
        { n: "Christmas", c: [[255, 64, 64], [255, 255, 255], [64, 255, 64]], k: ["RED", "LIME"] },
        { n: "Coral", c: [[244, 168, 150], [52, 133, 151]], k: ["PINK", "ORANGE", "DARK_BLUE"] },
        { n: "Digital Horizon", c: [[95, 195, 228], [229, 93, 135]], k: ["AQUA", "RED", "PINK"] },
        { n: "Express", c: [[173, 83, 137], [60, 16, 83]], k: ["PURPLE", "PINK"] },
        { n: "Lime Water", c: [[18, 255, 247], [179, 255, 171]], k: ["AQUA", "LIME"] },
        { n: "Lush", c: [[168, 224, 99], [86, 171, 47]], k: ["LIME", "DARK_GREEN"] },
        { n: "Halogen", c: [[255, 65, 108], [255, 75, 43]], k: ["RED", "ORANGE"] },
        { n: "Hyper", c: [[236, 110, 173], [52, 148, 230]], k: ["PINK", "DARK_BLUE", "AQUA"] },
        { n: "Magic", c: [[74, 0, 224], [142, 45, 226]], k: ["DARK_BLUE", "PURPLE"] },
        { n: "May", c: [[238, 79, 238], [253, 219, 245]], k: ["PINK", "PURPLE"] },
        { n: "Orange Juice", c: [[252, 74, 26], [247, 183, 51]], k: ["ORANGE", "YELLOW"] },
        { n: "Pastel", c: [[243, 155, 178], [207, 196, 243]], k: ["PINK"] },
        { n: "Pumpkin", c: [[241, 166, 98], [255, 216, 169], [227, 139, 42]], k: ["ORANGE"] },
        { n: "Snowy Sky", c: [[1, 171, 179], [234, 234, 234], [18, 232, 232]], k: ["AQUA", "GRAY"] },
        { n: "Steel Fade", c: [[66, 134, 244], [55, 59, 68]], k: ["DARK_BLUE", "GRAY"] },
        { n: "Sundae", c: [[206, 74, 126], [122, 44, 77]], k: ["PINK", "PURPLE", "RED"] },
        { n: "Sunkist", c: [[242, 201, 76], [242, 153, 74]], k: ["YELLOW", "ORANGE"] },
        { n: "Water", c: [[12, 232, 199], [12, 163, 232]], k: ["AQUA", "DARK_BLUE"] },
        { n: "Legacy", c: [[112, 206, 255], [112, 206, 255]], k: ["AQUA", "DARK_BLUE"] },
        { n: "Winter", c: [[255, 255, 255], [255, 255, 255]], k: ["GRAY"] },
        { n: "Peony", c: [[226, 208, 249], [207, 171, 255]], k: ["PINK", "GRAY"] },
        { n: "Shadow", c: [[97, 131, 255], [206, 212, 255]], k: ["AQUA"] },
        { n: "Wood", c: [[79, 109, 81], [170, 139, 87], [240, 235, 206]], k: ["DARK_GREEN"] },
        { n: "Gothic", c: [[31, 30, 30], [196, 190, 190]], k: ["GRAY"] },
        { n: "Purple", c: [[82, 67, 145], [117, 95, 207]], k: [] }
    ];
    const T7 = (Array.isArray(H.THEMES) && H.THEMES.length ? H.THEMES : T7_FALLBACK).map((t) => {
      const raw = Array.isArray(t.c) && t.c.length
        ? t.c
        : [Array.isArray(t.a) ? t.a : [255, 255, 255], Array.isArray(t.b) ? t.b : (Array.isArray(t.a) ? t.a : [255, 255, 255])];
      const c = raw.filter((v) => Array.isArray(v) && v.length >= 3).map((v) => [Number(v[0]) || 0, Number(v[1]) || 0, Number(v[2]) || 0]);
      if (!c.length) c.push([255, 255, 255], [255, 255, 255]);
      if (c.length === 1) c.push(c[0].slice());
      return {
        n: String(t.n || t.name || ""),
        c,
        a: c[0],
        b: c[1] || c[0],
        k: Array.isArray(t.k) ? t.k : (Array.isArray(t.keys) ? t.keys : []),
        rb: Boolean(t.rb),
      };
    });

const K7 = [
        { n: "RED", c: [255, 50, 50] },
        { n: "ORANGE", c: [255, 128, 50] },
        { n: "YELLOW", c: [255, 255, 50] },
        { n: "LIME", c: [128, 255, 50] },
        { n: "DARK_GREEN", c: [50, 128, 50] },
        { n: "AQUA", c: [50, 200, 255] },
        { n: "DARK_BLUE", c: [50, 100, 200] },
        { n: "PURPLE", c: [128, 50, 255] },
        { n: "PINK", c: [255, 128, 255] },
        { n: "GRAY", c: [100, 100, 110] }
    ];

const MG7 = {
  "2D ESP": "EF23", "3D ESP": "F57B", "Active Shields": "EB22", "Aim Assist": "FA62",
  "Air Place": "FA96", "Ambience": "F4A3", "Anchor Macro": "FA96", "Animations": "EAFA",
  "Anti AFK": "EF0E", "Anti Bot": "F192", "Anti Fire Ball": "F1FD", "Anti Void": "ED7C",
  "Attack Boats": "EC83", "Attribute Swap": "EBE7", "Auto Anduril": "F030", "Auto Block-In": "EAFF",
  "Auto Buff": "EF69", "Auto Cart": "F096", "Auto Claim": "EB49", "Auto Double Hand": "F9C7",
  "Auto Eat": "EF21", "Auto Extinguish": "F56A", "Auto GG": "F96F", "Auto Head": "EF21",
  "Auto Hit Crystal": "F57B", "Auto Mace": "EF91", "Auto Pearl Clutch": "EF23", "Auto Pot": "EF69",
  "Auto Respawn": "EB13", "Auto Rod": "EB35", "Auto Shield Breaker": "EB23", "Auto Stuck": "F636",
  "Auto Tool": "EBCA", "Auto Totem": "F9C7", "Auto Trap": "EF51", "Auto Weapon": "F030",
  "Back Track": "EBEA", "Base Finder": "F341", "Bed Plates": "EACA", "Bedwars Utils": "EB5C",
  "Blink": "EA9A", "Block ESP": "EF23", "Block Hit": "EB24", "Block Reach": "EED2",
  "Boat Desync": "EC83", "Boat Flight": "EC83", "Boat Speed": "ED93", "BPS Counter": "EA5C",
  "Breaker": "F100", "Camera Clip": "F837", "Chat": "EAEF", "Chest Aura": "EAFF",
  "Chest Stealer": "F07B", "Chunk Differences": "EF23", "Click GUI": "EA03", "Click Teleport": "F9A5",
  "Client Spoofer": "F227", "Clutch": "EADD", "Combat HUD": "EB63", "Consumable Optimizer": "EF0B",
  "Cookie Switcher": "FDB1", "CPS Counter": "F1D7", "Crit Deflection": "EF9B", "Critical Assist": "F030",
  "Criticals": "F6D7", "Crosshair": "EC3E", "Crystal Aura": "F115", "Disabler": "ECF8",
  "Elytra Bounce": "EB9A", "Elytra Flight": "EB9A", "Elytra Windcharge": "EF23", "Entity Speed": "F22F",
  "Fast Break": "FAFC", "Fast Crossbow": "F096", "Fast Crystals": "F115", "Fast Use": "EF21",
  "Fire Overlay": "F1FD", "Firework Boost": "EC45", "Flight": "F1ED", "FPS Counter": "EE77",
  "Free Cam": "EA54", "Free Cursor": "F265", "Free Look": "EA9A", "Full Bright": "EA51",
  "Ghost Hand": "EB8E", "Health Bypass": "F142", "Hit Select": "EC9E", "Hit Timing": "F844",
  "Hotbar": "EF95", "Indicators": "EAC3", "Interface": "F02C", "Inventory Manager": "EF95",
  "Inventory Move": "EE17", "Item Blur": "EB8E", "Item ESP": "F2C9", "Jesus": "ED82",
  "Jump Reset": "EFEF", "Keep Eating": "EF21", "Keep Range": "F291", "Keep Sprint": "EC82",
  "Key Strokes": "EBD6", "Kill Aura": "F292", "Kill Effect": "F292", "Knockback Displacement": "FD36",
  "Lag Range": "EA75", "Left Clicker": "EAF9", "Legacy Features": "FC56", "Legit Scaffold": "FD63",
  "Light ESP": "EA51", "Lightning Tracker": "EA74", "Long Jump": "ED8F", "Lunge Macro": "ECC5",
  "Mace Killer": "EF91", "Mace Teleport Aura": "EF91", "Mod Privacy": "ECF8", "Murder Mystery": "F227",
  "Music Player": "ED03", "Name Tags": "EF23", "No Click Delay": "F0CF", "No Clip": "F43C",
  "No Cooldown": "F147", "No Fall": "FEFC", "No GUI Background": "EACA", "No Jump Delay": "EFEE",
  "No Push": "EC2E", "No Rotate": "EB16", "No Slow": "FA77", "No Web": "F293",
  "Nuker": "FAFC", "Old Scaffold": "EA4A", "Packet Mine": "FAFC", "Particles": "EE46",
  "Pathfinder": "FD36", "Pearl ESP": "F57B", "Phase": "F43C", "Piercing": "EA1C",
  "Ping Spoof": "ECCB", "Player List": "EF89", "Projectiles": "F096", "Reach": "EED2",
  "Regen": "F142", "Region Map": "EDBA", "Resource Pack Spoofer": "F2C9", "Right Clicker": "EF4F",
  "Safe Anchor": "EB24", "Scaffold": "EA4B", "Scoreboard": "EA5D", "Self Destruct": "F96F",
  "Session Stats": "EA5D", "Shader ESP": "F016", "Skin Blinker": "EC0A", "Snap Tap": "EDB0",
  "Spear Boost": "F22F", "Spear Rush": "ECC5", "Spear Teleport Aura": "ECC5", "Speed": "EAB1",
  "Sprint": "EFD2", "Staff Detector": "EF89", "Step": "EFEE", "Strafe": "F22D",
  "Streamer Mode": "EB8E", "Stuck": "EAE2", "Tab GUI": "EDBA", "Target Info": "EAC3",
  "Target Strafe": "EF85", "Targets": "EB35", "Teleport": "F2B5", "Teleport Aura": "F51A",
  "Terrain Speed": "EE0C", "Timer": "F549", "Totem Pop Size": "F9C7", "Tracers": "FD36",
  "Translator": "EBBE", "Trigger Bot": "EB35", "Twerk": "EFE9", "Velocity": "F3A4",
  "Voice Chat": "EAF0", "W-Tap": "EC66", "Wall Climb": "EFE2", "X-Ray": "FB78",
  "Zoom": "FB78", "Rank UP": "EFEE"
};

  const G7 = { module: "R7Module", icon4: "R7Icon4", icons: "R7Icons" };

  const rgba = (c, a) => C(c[0], c[1], c[2], a);
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const mixA = (c, p) => C(c[0], c[1], c[2], p / 100);



  function roles() {
    const th = T7.find((t) => t.n === S.themeName) || T7[3];
    const from = th.a;
    const to = th.b || th.a;
    const sum = (c) => c[0] + c[1] + c[2];
    const fs = 127 - Math.floor(sum(from) / 3);
    const ts = 127 - Math.floor(sum(to) / 3);
    return {
      from,
      to,
      medium: fs < ts ? from : to,
      outlier: fs > ts ? from : to,
      darkest: sum(from) > sum(to) ? to : from,
      name: th.n,
    };
  }


  const EXPO = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
  const CIRC = (t) => Math.sqrt(1 - Math.pow(t - 1, 2));
  const QUINT = (t) => 1 - Math.pow(1 - Math.min(1, t), 5);
  const LINEAR = (t) => t;
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  class Anim {
    constructor(ms, ease, v) {
      this.ms = ms;
      this.ease = ease || LINEAR;
      this.from = v || 0;
      this.to = v || 0;
      this.start = 0;
      this.v = v || 0;
    }
    run(target, now) {
      if (target !== this.to) {
        this.from = this.v;
        this.to = target;
        this.start = now;
      }
      return this;
    }
    step(now) {
      const t = this.ms <= 0 ? 1 : clamp01((now - this.start) / this.ms);
      this.v = t >= 1 ? this.to : this.from + (this.to - this.from) * this.ease(t);
      return this.v;
    }
  }


  const S = {
    page: "Home",
    tags: new Set(),
    cat: null,
    query: "",
    searching: false,
    expanded: new Set(),
    on: new Map(),
    keyColor: null,
    themeName: "Blend",
    scroll: 0,
    scrollT: 0,
    maxScroll: 0,
    drop: null,
    edit: null,
    drag: null,
    hover: null,
    view: null,
    wipe: 0,
    prev: null,
    now: 0,
    configName: "",
    themeFresh: true,
  };
  const A = {
    search: new Anim(450, EXPO, 0),
    lensL: new Anim(320, EXPO, 0),
    lensR: new Anim(320, EXPO, 0),
    pill: new Anim(100, LINEAR, 0),
    pillA: new Anim(100, LINEAR, 0),
    card: new Map(),
    hover: new Map(),
    keyDim: new Map(),
    onAnim: new Map(),
    themePos: new Map(),
  };
  let TH = roles();
  let accent = TH.medium;
  let outlier = TH.outlier;
  let darkest = TH.darkest;
  let syncedTheme = -1;
  function syncTheme() {
    if (Array.isArray(H.THEMES) && typeof H.themeIndex === "function") {
      const idx = Number(H.themeIndex());
      if (Number.isInteger(idx) && idx !== syncedTheme) {
        syncedTheme = idx;
        const ct = H.THEMES[idx];
        if (ct && ct.n && T7.some((t) => t.n === ct.n)) S.themeName = ct.n;
      }
    }
    if (TH.name === S.themeName) return;
    TH = roles();
    accent = TH.medium;
    outlier = TH.outlier;
    darkest = TH.darkest;
  }

  const hoverAnim = (key, ms, ease) => {
    let a = A.hover.get(key);
    if (!a) {
      a = new Anim(ms || 150, ease || EXPO, 0);
      A.hover.set(key, a);
    }
    return a;
  };
  const cardAnim = (m) => {
    let a = A.card.get(m);
    if (!a) {
      a = { h: new Anim(450, EXPO, u(38)), fade: new Anim(225, LINEAR, 0), open: false, x: 0, y: 0, w: 0, m, rows: [] };
      A.card.set(m, a);
    }
    return a;
  };


  const SIDE_X = u(3.5);
  const SIDE_Y = u(3.5);
  const SIDE_W = u(96);
  const PAD_Y = u(3.5);
  const ROUND_PANEL = u(12);
  const NAV_X = u(5);
  const NAV_Y = u(40.5);
  const NAV_H = u(16.5);
  const NAV_GAP = u(4.5);
  const NAV_R = u(3.9);
  const NAV_W = SIDE_W - u(10);
  const PAGE_X = u(100);
  const HEAD_TOP = u(7);
  const HEAD_H = u(20);
  const CONTENT_X = PAGE_X + u(8);
  const CONTENT_TOP = u(3) + u(32.5);
  const CONTENT_BOT = Hh - u(9);
  const CARD_WP = u(283);
  const CARD_HEAD = u(38);
  const CARD_R = u(9);
  const GAP = u(7);
  const ROW_H = u(15);
  const ROW_H_HELP = u(21);


  const PAGES = [
    ["Home", "\uF341"],
    ["Binds", "\uEAF9"],
    ["Configs", "\uEB62"],
    ["Scripts", "\uEBD0"],
    ["Friends", "\uEB49"],
    ["Themes", "\uEB01"],
    ["Client", "\uEB20"],
  ];

  const TAGS = [
    ["COMBAT", "Combat", "\uF030"],
    ["MOVEMENT", "Movement", "\uEC82"],
    ["RENDER", "Render", "\uEA9A"],
    ["UTILITY", "Utility", "\uF07B"],
    ["GHOST", "Ghost", "\uEB8E"],
  ];
  const GL = { help: "\uF91D", chevron: "\uEA5F", search: "\uFDAA", close: "\uEB55", save: "\uEB62", person: "\uEB4D", plus: "+" };
  const PROFILE = (() => {
    let name = "billionaire";
    let version = "7.0.0";
    try {
      if (typeof Account !== "undefined" && Account && Account.loggedIn && Account.name) name = String(Account.name);
    } catch {

    }
    try {
      const v = document.documentElement && document.documentElement.getAttribute("data-rise-version");
      if (v) version = String(v);
    } catch {

    }
    return { name, version };
  })();
  const AVATAR_FALLBACK = "https://i0.hdslb.com/bfs/face/member/noface.jpg";
  function profileAvatarUrl() {
    try {
      if (typeof Account !== "undefined" && Account && Account.loggedIn && Account.data) {
        let url = String(Account.data.avatar || "").trim();
        if (url) {
          if (url.startsWith("//")) url = "https:" + url;
          else if (url.startsWith("http://")) url = "https://" + url.slice(7);
          return url;
        }
      }
    } catch {

    }
    return AVATAR_FALLBACK;
  }




  function gicon(ch, cx, cy, size, col, fam) {
    if (!ch) return;
    const f = fam || G7.module;
    const s = u(size);
    H.TD(String(ch), cx - H.tw(String(ch), s * 2, f) / 2, cy - s * 0.5, s * 2, col, f);
  }
  const GLYPH_ALIASES = { ClickGui: "Click GUI", ESP: "2D ESP", "Hot Bar": "Hotbar", "Aim Bot": "Aim Assist", "Fast Shot": "Fast Crossbow", "Toggle Sounds": "Kill Effect", "VL Tracker": "Staff Detector", "Cookie Login": "Cookie Switcher", "Creative Inv": "Inventory Manager", "Device Spoof": "Client Spoofer", "Fast Stop": "No Slow", "God Mode": "No Fall", "Inf Ammo": "No Cooldown", "Kill Sound": "Kill Effect", "No Recoil": "No Push", "Possessed AI": "Free Cam", "Test": "Ambience", "UID Spoof": "Ping Spoof", "Unlock": "Free Cursor" };
  function moduleGlyph(m) {
    const code = MG7[m.name] || MG7[m.title] || MG7[GLYPH_ALIASES[m.name]] || MG7[GLYPH_ALIASES[m.title]];
    return code ? String.fromCharCode(parseInt(code, 16)) : "m";
  }
  function moduleIcon(m, cx, cy, size, col) {
    gicon(moduleGlyph(m), cx, cy, size, col, G7.module);
  }





  function sv(s) {
    if (s && typeof s.get === "function") return s.get();
    if (!s.__st) s.__st = { v: Array.isArray(s.value) ? s.value.slice() : s.value };
    return s.__st.v;
  }
  const isNum = (s) => s.type === "number" || s.type === "range";
  const depthOf = (s) => Number(s.depth || 0);
  function rowHeight(s) {
    if (s.type === "separator") return s.name ? u(12.5) : u(9);
    if (isNum(s) && s.label) return u(21);
    return ROW_H;
  }
  const moduleOn = (m) => {
    if (m && m.module) return Boolean(m.module._on ?? m.module.on);
    return S.on.has(m.name) ? S.on.get(m.name) : Boolean(m.enabled);
  };




  function classify(rows) {
    const kinds = new Array(rows.length).fill(null);
    let run = [];
    const apply = () => {
      const nested = run.length >= 2 && run.every((i) => depthOf(rows[i]) > 0);
      const set = run.length >= 3 || nested;
      run.forEach((i) => (kinds[i] = set ? "check" : "switch"));
      run = [];
    };
    rows.forEach((s, i) => {
      if (s.type !== "boolean") return apply();
      const next = rows[i + 1];
      if (next && next.type !== "separator" && depthOf(next) > depthOf(s)) {
        apply();
        kinds[i] = "switch";
        return;
      }
      if (run.length && depthOf(rows[run[0]]) !== depthOf(s)) apply();
      run.push(i);
    });
    apply();
    return kinds;
  }




  const CAT_TAGS = {
    COMBAT: ["COMBAT"],
    MOVEMENT: ["MOVEMENT"],
    RENDER: ["RENDER"],
    GHOST: ["GHOST"],
    PLAYER: ["UTILITY"],
    EXPLOIT: ["UTILITY"],
    UTILITY: ["UTILITY"],
    VISUAL: ["RENDER"]
  };
  function settingsForModel(cm) {
    if (!cm) return [];
    let row = null;
    try {
      row = H.getRow(cm);
    } catch {
      return [];
    }
    if (!row || !Array.isArray(row.vals)) return [];
    const out = [];
    for (const o of row.vals) {
      if (!o || !o.v) continue;
      let hidden = false;
      if (typeof H.vhid === "function") {
        try {
          hidden = Boolean(H.vhid(row, o));
        } catch {
          hidden = false;
        }
      }
      if (hidden) continue;
      const v = o.v;
      const t = String(v.t || "b");
      const base = { name: String(v.n ?? ""), depth: o.hb ? 1 : 0 };
      if (t === "b") {
        out.push({
          ...base,
          type: "boolean",
          get: () => Boolean(o.on),
          set: (value) => {
            o.on = value ? 1 : 0;
            H.pushValue(o, value ? 1 : 0);
          }
        });
      } else if (t === "m") {
        out.push({
          ...base,
          type: "mode",
          options: Array.isArray(v.o) ? v.o.map(String) : [],
          get: () => String(o.on),
          set: (value) => {
            o.on = String(value);
            H.pushValue(o, String(value));
          }
        });
      } else if (t === "n") {
        const min = Number.isFinite(Number(v.mn)) ? Number(v.mn) : 0;
        const max = Number.isFinite(Number(v.mx)) ? Number(v.mx) : Math.max(min + 1, Number(o.on) || 1);
        const step = Number(v.s) > 0 ? Number(v.s) : 1;
        out.push({
          ...base,
          type: "number",
          min,
          max,
          step,
          get: () => Number(o.on) || 0,
          set: (value) => {
            const x = Number(value);
            if (!Number.isFinite(x)) return;
            o.on = x;
            const span = max - min;
            o.az = span ? Math.min(1, Math.max(0, (x - min) / span)) : 0;
            H.pushValue(o, x);
          }
        });
      } else if (t === "r") {
        const min = Number.isFinite(Number(v.mn)) ? Number(v.mn) : 0;
        const max = Number.isFinite(Number(v.mx)) ? Number(v.mx) : Math.max(min + 1, Number(o.hi) || 1);
        const step = Number(v.s) > 0 ? Number(v.s) : 1;
        out.push({
          ...base,
          type: "range",
          min,
          max,
          step,
          get: () => [Number(o.lo) || 0, Number(o.hi) || 0],
          set: (value) => {
            const pair = Array.isArray(value) ? value : [value, value];
            const a = Number(pair[0]) || 0;
            const b = Number(pair[1]) || 0;
            o.lo = Math.min(a, b);
            o.hi = Math.max(a, b);
            o.on = o.lo;
            const span = max - min;
            o.az = span ? Math.min(1, Math.max(0, (o.lo - min) / span)) : 0;
            o.az2 = span ? Math.min(1, Math.max(0, (o.hi - min) / span)) : 0;
            H.pushValue(o, [o.lo, o.hi]);
          }
        });
      } else if (t === "s") {
        out.push({
          ...base,
          type: "string",
          get: () => String(o.on ?? ""),
          set: (value) => {
            const text = String(value ?? "");
            o.on = text;
            H.pushValue(o, text);
          }
        });
      }
    }
    return out;
  }
  let order = null;
  function buildModels() {
    if (order) return order;
    const list = [];
    for (const cm of H.MODS || []) {
      if (!cm || !cm.n) continue;
      const title = typeof H.modName === "function" ? String(H.modName(cm) || cm.n) : String(cm.n);
      const rawDesc = typeof H.modDesc === "function" ? String(H.modDesc(cm) || "") : String(cm.d || "");
      const meta = NG7.find((x) => x && (x.name === cm.n || x.name === title));
      const tags = new Set(CAT_TAGS[String(cm.c || "").toUpperCase()] || []);
      if (!tags.size) tags.add("UTILITY");
      list.push({
        name: String(cm.n),
        title,
        description: rawDesc || (meta && meta.description) || "",
        tags: Array.from(tags),
        module: cm
      });
    }
    list.sort((a, b) => (moduleOn(a) ? 0 : 1) - (moduleOn(b) ? 0 : 1) || a.title.localeCompare(b.title));
    order = list;
    return order;
  }
  function homeModules() {
    const list = buildModels();
    const q = S.query.trim().toLowerCase();
    if (S.searching && q) {
      const hits = list.filter((m) => {
        const hay = (m.title + " " + m.name + " " + m.description).toLowerCase();
        return hay.includes(q);
      });
      return hits.sort((a, b) => {
        const ah = a.title.toLowerCase().startsWith(q) || a.name.toLowerCase().startsWith(q) ? 0 : 1;
        const bh = b.title.toLowerCase().startsWith(q) || b.name.toLowerCase().startsWith(q) ? 0 : 1;
        return ah - bh;
      });
    }
    if (S.searching) return list;
    return list.filter((m) => {
      for (const tag of S.tags) if (!(m.tags || []).includes(String(tag))) return false;
      return true;
    });
  }


  const rrect = (x, y, w, h, r, col) => R(x, y, w, h, col, r, 0);



  function rim(x, y, w, h, r, a) {
    if (a <= 0.002) return;
    const c = C(255, 255, 255, a);
    const t = Math.max(1, u(0.5));
    R(x + r, y, Math.max(0, w - r * 2), t, c, 0, 0);
    R(x + r, y + h - t, Math.max(0, w - r * 2), t, c, 0, 0);
    R(x, y + r, t, Math.max(0, h - r * 2), c, 0, 0);
    R(x + w - t, y + r, t, Math.max(0, h - r * 2), c, 0, 0);
  }
  function topLine(x, y, w, r, a) {
    if (a <= 0.002) return;
    const t = Math.max(1, u(0.5));
    R(x + r, y, Math.max(0, w - r * 2), t, C(255, 255, 255, a), 0, 0);
  }
  function glass(x, y, w, h, r, alpha) {
    const a = alpha == null ? 1 : alpha;
    if (a <= 0.004) return;
    bloom(x, y, w, h, u(2.5), r, C(0, 0, 0, 0.22 * a));
    rrect(x, y, w, h, r, C(SECONDARY[0], SECONDARY[1], SECONDARY[2], a));
    topLine(x, y, w, r, 0.07 * a);
    rim(x, y, w, h, r, 0.07 * a);
  }
  function headerGlass(x, y, w, h, r, alpha) {
    const a = alpha == null ? 1 : alpha;
    if (a <= 0.004) return;
    bloom(x, y + u(1), w, h, u(2.5), r, C(0, 0, 0, 0.11 * a));
    rrect(x, y, w, h, r, C(SECONDARY[0], SECONDARY[1], SECONDARY[2], 0.61 * a));
    rim(x, y, w, h, r, 0.055 * a);
  }
  function cardBg(x, y, w, h) {
    bloom(x, y, w, h, u(5), CARD_R, C(0, 0, 0, 0.282));
    rrect(x, y, w, h, CARD_R, C(0, 0, 0, 0.196));
    topLine(x, y, w, CARD_R, 0.05);
    rim(x, y, w, h, CARD_R, 0.06);
  }
  function hgrad(x, y, w, h, ca, cb, a0, a1, r) {



    const rad = Math.max(0, Math.min(r || 0, h / 2, w / 2));
    const n = rad > 0 ? Math.max(64, Math.round(w / Math.max(1, rad * 0.35))) : 28;
    const sw = w / n;
    const dip = (d) => {
      if (rad <= 0 || d >= rad) return 0;
      const k = rad - d;
      return rad - Math.sqrt(Math.max(0, rad * rad - k * k));
    };
    CLIP(x, y, w, h);
    for (let i = 0; i < n; i++) {
      const x0 = x + (w * i) / n;
      const t = n === 1 ? 0 : i / (n - 1);
      const c = mix(ca, cb, t);
      const from = a0 == null ? 1 : a0;
      const a = from + ((a1 == null ? 1 : a1) - from) * t;
      const inset = Math.max(dip(x0 - x), dip(x + w - (x0 + sw)));
      R(x0, y + inset, sw, Math.max(0, h - inset * 2), C(c[0], c[1], c[2], a), 0, 0);
    }
    UNCLIP();
  }





  function panel() {
    const v = S.view;
    if (v && v.s > 0.001 && typeof H.frost === "function") {
      H.frost(v.px, v.py, W * v.s, Hh * v.s, Math.max(6, 12 * v.s), ROUND_PANEL * v.s);
    }
    bloom(0, 0, W, Hh, u(14), ROUND_PANEL, C(0, 0, 0, 0.745));
    rrect(0, 0, W, Hh, ROUND_PANEL, C(SECONDARY[0], SECONDARY[1], SECONDARY[2], 0.784));
    const x0 = u(67);
    const x1 = u(163);
    CLIP(x0, 0, W - x0, Hh);
    for (let i = 0; i < 32; i++) {
      const xa = x0 + ((x1 - x0) * i) / 32;
      const xb = x0 + ((x1 - x0) * (i + 1)) / 32;
      R(xa, 0, xb - xa, Hh, C(PANEL[0], PANEL[1], PANEL[2], 0.863 * ((i + 1) / 32)), 0, 0);
    }
    R(x1, 0, W - x1, Hh, C(PANEL[0], PANEL[1], PANEL[2], 1), ROUND_PANEL, 32 | 128);
    UNCLIP();
    rim(0, 0, W, Hh, ROUND_PANEL, 0.05);
  }


  function sidebar(now) {
    bloom(SIDE_X, SIDE_Y, SIDE_W, Hh - PAD_Y * 2, u(5), u(10.5), C(0, 0, 0, 0.282));
    topLine(SIDE_X, SIDE_Y, SIDE_W, u(10.5), 0.06);
    rim(SIDE_X, SIDE_Y, SIDE_W, Hh - PAD_Y * 2, u(10.5), 0.07);


    TR("R", SIDE_X + u(10.5), SIDE_Y + u(10.8), 20, C(255, 255, 255, 1), "Dreamscape");
    embers(now);


    const idx = Math.max(0, PAGES.findIndex((p) => p[0] === S.page));
    A.pill.run(NAV_Y + idx * (NAV_H + NAV_GAP), now);
    A.pillA.run(1, now);
    const py = A.pill.v;
    const pxa = SIDE_X + NAV_X + u(3);
    const pillW = u(28.3) + PAGES.reduce((m, p) => Math.max(m, TW(p[0], 8)), 0);

    bloom(pxa, py, pillW, NAV_H, u(2), NAV_R, C(TH.from[0], TH.from[1], TH.from[2], 0.45));
    rrect(pxa, py, pillW, NAV_H, NAV_R, C(32, 37, 47, 1));


    if (H.gradRound) H.gradRound(pxa, py, pillW, NAV_H, NAV_R, TH.from, mix(TH.to, TH.from, 0.55), 0.27, 0.16, 0.07);
    else { hgrad(pxa, py, pillW, NAV_H, TH.from, mix(TH.to, TH.from, 0.55), 0.27, 0.16, NAV_R); rim(pxa, py, pillW, NAV_H, NAV_R, 0.07); }

    let y = NAV_Y;
    const itemX = SIDE_X + NAV_X;
    for (const [name, glyph] of PAGES) {
      const active = S.page === name;
      const hv = hoverAnim("nav:" + name, 100, LINEAR);
      hv.run(S.hover === "nav:" + name ? 1 : 0, now);
      const shift = u(active ? 3 : 1.25 * hv.v);
      if (!active && hv.v > 0.004) {
        rrect(itemX + shift, y, pillW, NAV_H, NAV_R, C(PILL[0], PILL[1], PILL[2], hv.v * 0.39));
      }
      const col = active ? 1 : 0.7;
      gicon(glyph, itemX + shift + u(4.5 + 4.5), y + NAV_H / 2, 10.5, C(255, 255, 255, col));
      TR(name, itemX + shift + u(4.5 + 9 + 4.8), y + u(4.4), 8, C(255, 255, 255, col), FT.P);
      y += NAV_H + NAV_GAP;
    }


    const av = u(16);
    const ax = SIDE_X + u(10.5);
    const ay = u(267.5);
    circle(ax + av / 2, ay + av / 2, av / 2, C(29, 33, 42, 1), 28);
    const avatarUrl = profileAvatarUrl();
    let avatarTex = H.avatarTex ? H.avatarTex(avatarUrl) : null;
    if (!avatarTex && avatarUrl !== AVATAR_FALLBACK && H.avatarTex) {
      avatarTex = H.avatarTex(AVATAR_FALLBACK);
    }
    if (avatarTex && H.imgR) {
      H.imgR(avatarTex, ax, ay, av, av, C(255, 255, 255, 1), av / 2, 0);
    } else {
      TC(String(PROFILE.name[0]).toUpperCase(), ax + av / 2, ay + u(4.7), 6, C(255, 255, 255, 0.95), FT.B);
    }
    rim(ax, ay, av, av, av / 2, 0.12);
    TR(PROFILE.name, ax + av + u(4.5), ay + u(2.6), 6, C(255, 255, 255, 0.95), FT.M);
    TR(PROFILE.version, ax + av + u(4.5), ay + u(10), 5, C(255, 255, 255, 0.39), FT.M);
  }

  const EMBER_LIST = [];
  let emberLast = 0;
  let emberNext = 0;
  function spawnEmber(now) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (0.004 + Math.random() * 0.0045) * U;
    const glyphW = Math.max(u(8), TW("R", 20, "Dreamscape"));
    const glyphH = u(20);
    EMBER_LIST.push({
      x: SIDE_X + u(10.5) + Math.random() * glyphW,
      y: SIDE_Y + u(11) + glyphH * (0.2 + Math.random() * 0.6),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: Math.max(0.8, 1.1 + Math.random() * 1.2) * U,
      alpha: 0.35 + Math.random() * 0.3,
      life: 2400 + Math.random() * 1200,
      phase: Math.random() * Math.PI * 2,
      swaySpeed: 0.0016 + Math.random() * 0.0012,
      sway: (1.2 + Math.random() * 1.4) * U,
      age: 0
    });
    emberNext = now + (2700 / 7) * (0.6 + Math.random() * 0.8);
  }
  function stepEmbers(now) {
    if (!emberLast) {
      emberLast = now;
      emberNext = now;
    }
    const elapsed = Math.min(Math.max(0, now - emberLast), 100);
    emberLast = now;
    for (let i = EMBER_LIST.length - 1; i >= 0; i--) {
      const e = EMBER_LIST[i];
      e.age += elapsed;
      if (e.age >= e.life) {
        EMBER_LIST.splice(i, 1);
        continue;
      }
      e.x += e.vx * elapsed;
      e.y += e.vy * elapsed;
    }
    if (EMBER_LIST.length < 7 && now >= emberNext) spawnEmber(now);
  }
  function embers(now) {
    if (!EMBER_LIST.length) return;
    CLIP(SIDE_X - u(1.5), SIDE_Y + u(2), u(40), u(40));
    const col = TH.to;
    for (const e of EMBER_LIST) {
      const progress = e.age / e.life;
      const envelope = Math.min(e.age / 350, 1) * (1 - progress * progress);
      const a = 0.88 * e.alpha * envelope;
      if (a <= 0.002) continue;
      const x = e.x + Math.sin(e.phase + e.age * e.swaySpeed) * e.sway;
      const y = e.y;
      circle(x, y, e.size, C(col[0], col[1], col[2], a * 0.22), 14);
      circle(x, y, e.size * 0.6, C(col[0], col[1], col[2], a * 0.45), 14);
      circle(x, y, e.size * 0.28, C(col[0], col[1], col[2], a * 0.8), 12);
    }
    UNCLIP();
  }

  function header(now) {
    const y = HEAD_TOP;
    const left = PAGE_X + u(8);
    const right = W - u(8);
    if (S.page === "Home") return homeHeader(now, left, right, y);
    if (S.page === "Themes") {
      const note = "You can click on a color to filter by it. Click again to reset.";
      TR(note, right - TW(note, 7.5), y + u(6), 7.5, C(255, 255, 255, 0.86), FT.P);
      return;
    }
    if (S.page === "Configs" || S.page === "Scripts") {
      const tabs = S.page === "Configs" ? ["Installed", "Store"] : ["Installed", "Store", "Create"];
      tabBar(tabs, S.page === "Configs" ? S.cfgTab || 0 : S.scriptTab || 0, now, left, y);
      return roundButton(right - u(20), y, GL.search, now);
    }
    roundButton(right - u(20), y, S.page === "Friends" ? GL.person : S.page === "Binds" ? GL.plus : GL.save, now);
  }

  function roundButton(x, y, glyph, now, scale) {
    const s = u(20);
    const hv = hoverAnim("rb:" + glyph, 150, EXPO);
    hv.run(S.hover === "rb:" + glyph ? 1 : 0, now);
    headerGlass(x, y, s, s, s / 2, 1);
    if (hv.v > 0.004) rrect(x, y, s, s, s / 2, C(255, 255, 255, 0.055 * hv.v));
    const col = C(255, 255, 255, 0.59 + 0.23 * hv.v);
    if (glyph === "+") TC("+", x + s / 2, y + u(5), 10 * (scale || 1), col, FT.M);
    else gicon(glyph, x + s / 2, y + s / 2, 8 * (scale || 1), col);
  }



  function tabBar(tabs, selected, now, x, y) {
    const count = tabs.length;
    const w = u(96);
    const h = u(20);
    headerGlass(x, y, w, h, u(10), 1);
    A.lensL.ms = 190;
    A.lensL.run(selected / count, now);
    A.lensR.ms = 320;
    A.lensR.run((selected + 1) / count, now);
    const pad = u(2);
    const lx = x + pad + (w - pad * 2) * A.lensL.v;
    const rx = x + pad + (w - pad * 2) * A.lensR.v;
    const lw = Math.max(u(4), rx - lx);
    rrect(lx, y + pad, lw, h - pad * 2, u(8), C(255, 255, 255, 0.05));
    rrect(lx, y + pad, lw, h - pad * 2, u(8), mixA(outlier, 9));
    topLine(lx, y + pad, lw, u(8), 0.08);
    for (let i = 0; i < count; i++) {
      const tw = (w - u(4)) / count;
      const cx = x + u(2) + tw * (i + 0.5);
      const hot = i === selected;
      const c = hot ? mix(outlier, WHITE, 0.18) : WHITE;
      TC(tabs[i], cx, y + u(6.4), 6.5, C(c[0], c[1], c[2], hot ? 1 : 0.59), FT.P);
    }
  }




  const tagPills = (left, right) => {
    const size = u(20);
    const gap = u(5);
    const nat = TAGS.map(([id, name, glyph]) => ({ id, name, glyph, w: u(7 + 6.5 + 4) + TW(name, 6) + u(8), x: 0 }));
    const avail = Math.max(0, right - left - u(25));
    const total = nat.reduce((s, p) => s + p.w, 0);
    const k = total > avail && avail > 0 ? avail / total : 1;
    let cursor = 0;
    nat.forEach((p) => {
      p.w *= k;
      p.x = cursor;
      cursor += p.w + gap;
    });
    return { pills: nat, size, gap, shrink: k };
  };
  function homeHeader(now, left, right, y) {
    const open = A.search.v;
    const { pills, size, gap } = tagPills(left, right);
    const count = pills.length;
    const span = 1 - 0.08 * (count - 1);
    const tagsRight = right - u(25);
    for (let i = 0; i < count; i++) {
      const p = pills[i];
      const merge = clamp01((open - 0.08 * (count - 1 - i)) / span);
      const ga = 1 - merge;
      const labelA = Math.max(0, 1 - merge * 2.5);
      if (ga <= 0.01) continue;
      const px = left + p.x * (1 - merge);
      const pw = p.w + (size - p.w) * merge;
      const hv = hoverAnim("tag:" + p.id, 190, EXPO);
      hv.run(S.hover === "tag:" + p.id && ga > 0.5 ? 1 : 0, now);
      const isOn = S.tags.has(p.id);
      CLIP(left, y, Math.max(0, tagsRight - left), size);
      headerGlass(px, y, pw, size, size / 2, ga);
      if (isOn) rrect(px, y, pw, size, size / 2, mixA(outlier, 16.5 * ga));
      const cc = mix(outlier, WHITE, 0.18);
      const tc = isOn ? cc : WHITE;
      const baseA = isOn ? 1 : 0.59 + 0.23 * hv.v;
      const ix = px + u(7 + 3.25) + merge * u(-0.25);
      const iop = Math.min(1, baseA * ga);
      const lop = Math.min(1, baseA * labelA);
      if (iop > 0.01) gicon(p.glyph, ix, y + size / 2, 6.5, C(tc[0], tc[1], tc[2], iop));
      if (labelA > 0.01) TR(p.name, px + u(7 + 6.5 + 4), y + u(6.4), 6, C(tc[0], tc[1], tc[2], lop), FT.P);
      UNCLIP();
    }
    if (open > 0.01) {
      headerGlass(left, y, size, size, size / 2, open);
      gicon("3", left + size / 2, y + size / 2, 9, C(255, 255, 255, 0.59 * open), G7.icon4);
    }
    const closedX = right - size;
    const openX = left + u(25);
    const fx = closedX + (openX - closedX) * open;
    const fw = right - fx;
    const reveal = clamp01((fw - size * 2) / size);
    const glassA = 1 - reveal;
    if (glassA > 0.01) {
      headerGlass(fx, y, fw, size, size / 2, glassA);
      if (S.hover === "search" && open < 0.5) rrect(fx, y, fw, size, size / 2, C(255, 255, 255, 0.055 * glassA));
      gicon(GL.search, fx + Math.min(u(10.56), fw / 2), y + size / 2, 9, C(255, 255, 255, glassA * (S.edit && S.edit.search ? 0.78 : 0.39)));
    }
    if (reveal > 0.02) {
      const text = S.query || "Start typing to search...";
      const ph = !S.query;
      const tw = TW(text, 10);
      TR(text, fx + (fw - tw) / 2, y + u(5.8), 10, C(255, 255, 255, (ph ? 0.39 : 0.78) * reveal), FT.P);
      if (S.edit && S.edit.search && Math.sin(now / 220) > 0) {
        const cw = TW(S.query.slice(0, S.edit.i), 10);
        R(fx + (fw - tw) / 2 + cw + u(0.6), y + u(5), u(0.6), u(10), C(accent[0], accent[1], accent[2], reveal), 0, 0);
      }
      headerGlass(right - size, y, size, size, size / 2, reveal);
      gicon(GL.close, right - size / 2, y + size / 2, 9, C(255, 255, 255, 0.59 * reveal));
    }
  }


  function layoutCards(now) {
    const list = homeModules();
    let y = CONTENT_TOP - S.scroll;
    for (const m of list) {
      const a = cardAnim(m);
      const open = S.expanded.has(m.name);
      a.open = open;
      const rows = open ? settingsForModel(m.module) : [];
      let inner = rows.reduce((s, r) => s + rowHeight(r), 0);
      if (rows.length) inner += u(5);
      const target = open ? CARD_HEAD + inner : CARD_HEAD;

      a.h.ms = Math.min(450, Math.max(120, (Math.max(target, a.h.v) / U) * 3));
      a.h.run(target, now);
      a.fade.ms = open ? a.h.ms / 2 : a.h.ms / 3;
      a.fade.run(open ? 1 : 0, now);
      a.x = CONTENT_X;
      a.w = CARD_WP;
      a.y = y;
      a.rows = [];
      let ry = y + CARD_HEAD + u(1);
      for (const s of rows) {
        const h = rowHeight(s);
        a.rows.push({ s, y: ry, h });
        ry += h;
      }
      y += a.h.v + GAP;
    }
    S.maxScroll = Math.max(0, y - GAP - CONTENT_BOT + S.scroll);
    return list;
  }

  function drawCards(now) {
    layoutCards(now);
    CLIP(CONTENT_X - u(4), u(3), CARD_WP + u(8), Hh - u(3));
    for (const m of homeModules()) drawCard(cardAnim(m), now);
    UNCLIP();
  }

  function drawCard(a, now) {
    const m = a.m;
    const x = a.x;
    const y = a.y;
    const w = a.w;
    const h = a.h.v;
    const en = moduleOn(m);
    cardBg(x, y, w, h);



    const ic = en ? mix(accent, WHITE, 0.5) : WHITE;
    moduleIcon(m, x + u(15.5), y + u(19), 20, C(ic[0], ic[1], ic[2], 0.27));
    TR(m.title || m.name, x + u(31), y + u(5.3), 10, en ? C(accent[0], accent[1], accent[2], 1) : C(255, 255, 255, 0.78), FT.P);
    ellipsis(m.description || "", x + u(31), y + u(22.2), 7.5, C(255, 255, 255, 0.39), w - u(41));

    if (!a.open && a.fade.v <= 0.01) return;
    const kinds = classify((a.rows || []).map((r) => r.s));
    CLIP(x, y + CARD_HEAD - u(6), w, Math.max(0, h - CARD_HEAD + u(6)));
    for (let i = 0; i < a.rows.length; i++) {
      const r = a.rows[i];
      const al = r.y < y + h + u(14) ? a.fade.v : 0;
      drawRow(m, r.s, i, kinds[i], x, r.y, w, r.h, al, now);
    }
    UNCLIP();
  }

  function ellipsis(t, x, y, size, col, maxw) {
    t = String(t == null ? "" : t);
    if (TW(t, size) <= maxw) return TR(t, x, y, size, col, FT.P);
    let lo = 0;
    let hi = t.length;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (TW(t.slice(0, mid) + "\u2026", size) <= maxw) lo = mid;
      else hi = mid - 1;
    }
    TR(t.slice(0, lo) + "\u2026", x, y, size, col, FT.P);
  }





  function drawRow(m, s, index, kind, x, y, w, h, al, now) {
    if (al <= 0.01) return;
    if (s.type === "separator") {
      const gy = y + u(h / U - 5);
      R(x + u(6), gy, w - u(12), u(0.5), C(255, 255, 255, 0.08 * al), 0, 0);
      if (s.name) TR(s.name, x + u(6), y + u(1), 7, C(255, 255, 255, 0.39 * al), FT.P);
      return;
    }
    const depth = depthOf(s);
    const nameX = x + u(6 + 10 * depth);
    const right = x + w - u(19 + 10 * Math.min(depth, 1));
    const helpX = x + w - u(6.75 + 3.25);
    TR(s.name, nameX, y, 8, C(255, 255, 255, 0.86 * al), FT.P);

    if (s.type === "boolean") {
      const ka = hoverAnim("v:" + m.name + ":" + index, 220, EXPO);
      const target = sv(s) ? 1 : 0;
      ka.run(target, now);
      if (kind === "check") check(right - u(7), y + u(0.5), ka.v, al);
      else toggleSwitch(right - u(16.2), y + u(0.4), ka.v, al);
    } else if (s.type === "mode") {
      const opts = (s.options || []).map(String);
      const cur = String(sv(s));
      const available = u(258 - depth * 10) - TW(s.name, 8) - u(6);
      const optsW = opts.reduce((acc, op) => acc + TW(op, 8) + u(3 + 5), 0) + (opts.length - 1) * u(9);
      if (opts.length <= 4 && optsW <= available) {
        let rx = right;
        for (let i = opts.length - 1; i >= 0; i--) {
          const sel = opts[i] === cur;
          const lw = TW(opts[i], 8);
          radio(rx - u(2.5), y + u(4), sel, al, now, m.name + index + opts[i]);
          TR(opts[i], rx - u(5 + 3) - lw, y, 8, C(255, 255, 255, (sel ? 0.86 : 0.45) * al), FT.P);
          rx -= lw + u(3 + 5 + 9);
        }
      } else {
        const vw = TW(cur, 8);
        TR(cur, right - u(2 + 5) - vw, y, 8, C(255, 255, 255, 0.86 * al), FT.P);
        gicon(GL.chevron, right - u(5), y + u(4), 10, C(255, 255, 255, 0.52 * al));
      }
    } else if (isNum(s)) {
      const isRange = s.type === "range";
      const val = sv(s);
      const lo = Number(isRange ? val[0] : val);
      const hi = Number(isRange ? val[1] : val);
      const digits = String(s.step || "").includes(".") ? String(s.step).split(".")[1].length : 0;
      const f = (n) => Number(n).toFixed(digits);
      const shown = isRange ? f(lo) + " " + f(hi) : f(lo);
      const unit = s.unit || "";
      const sliderW = u(100);
      const sx = right - sliderW;
      const unitW = unit ? u(4.4) + TW(unit, 8) : 0;
      const valW = TW(shown, 8);
      const readRight = sx - u(6);
      if (unit) TR(unit, readRight - unitW + u(4.4), y, 8, C(255, 255, 255, 0.39 * al), FT.P);
      TR(shown, readRight - unitW - valW, y, 8, C(255, 255, 255, 0.86 * al), FT.P);
      rrect(sx, y + u(2.5), sliderW, u(2), u(1), C(TRACK[0], TRACK[1], TRACK[2], al));
      const mn = Number(s.min);
      const mx = Number(s.max);
      const ratio = (v) => (mx - mn ? clamp01((v - mn) / (mx - mn)) : 0);
      const dragging = Boolean(S.drag && S.drag.s === s);
      if (isRange) circle(sx + sliderW * ratio(hi), y + u(3.5), u(2.5), C(accent[0], accent[1], accent[2], al), 20);
      const ka = hoverAnim("k:" + m.name + ":" + index, 150, EXPO);
      ka.run(ratio(lo), now);
      const dc = dragging ? outlier : accent;
      circle(sx + sliderW * ka.v, y + u(3.5), u(2.5), C(dc[0], dc[1], dc[2], al), 20);
      if (s.label) {
        const lab = s.label;
        const st = clamp01((Number(lab.at) - mn) / (mx - mn || 1));
        const lw = TW(lab.text, 5.5);
        TR(lab.text, sx + sliderW * st - lw / 2, y + u(7.5), 5.5, C(255, 255, 255, 0.39 * al), FT.P);
      }
    } else if (s.type === "bind") {
      const keys = (s.keys || []).map(String);
      const addW = u(17);
      let kx = right - addW;
      keycap(kx, y - u(1), addW, "+");
      for (let i = keys.length - 1; i >= 0; i--) {
        const kw = Math.max(u(10), TW(keys[i], 7.5) + u(11));
        kx -= u(3) + kw;
        keycap(kx, y - u(1), kw, keys[i]);
      }
    } else if (s.type === "link") {

    } else if (s.type === "string") {
      const shown = String(sv(s) ?? "");
      TR(shown, right - TW(shown, 8), y, 8, C(255, 255, 255, 0.59 * al), FT.P);
    }
    if (s.help) gicon(GL.help, helpX, y + u(4), 6.5, C(255, 255, 255, 0.165 * al));
  }

  function toggleSwitch(x, y, t, al) {
    const w = u(16.2);
    const h = u(7.2);
    rrect(x, y, w, h, h / 2, C(TRACK[0], TRACK[1], TRACK[2], al));
    if (t > 0.002) rrect(x, y, w, h, h / 2, C(accent[0], accent[1], accent[2], al * t));
    const on_ = t > 0.5;
    rrect(x + u(1.27) + u(7.67) * t, y + u(1.27), u(6), u(4.67), u(2.33), C(on_ ? TRACK[0] : 242, on_ ? TRACK[1] : 244, on_ ? TRACK[2] : 248, al));
  }

  function check(x, y, t, al) {
    const s = u(7);
    rrect(x, y, s, s, u(1.6), C(TRACK[0], TRACK[1], TRACK[2], al));
    if (t > 0.002) rrect(x, y, s, s, u(1.6), C(accent[0], accent[1], accent[2], al * t));
    const sc = 0.6 + 0.4 * Math.min(1, t);
    const cx = x + u(3.45);
    const cy = y + u(3);
    const col = C(TRACK[0], TRACK[1], TRACK[2], al * Math.min(1, t * 2));
    line(cx - u(1.15) * sc, cy, cx, cy + u(2) * sc, u(0.9), col);
    line(cx, cy + u(2) * sc, cx + u(1.15) * sc, cy - u(2) * sc, u(0.9), col);
  }

  function radio(cx, cy, sel, al, now, key) {
    circle(cx, cy, u(2.5), C(TRACK[0], TRACK[1], TRACK[2], al), 18);
    const ka = hoverAnim("r:" + key, 100, LINEAR);
    ka.run(sel ? 1 : 0, now);
    if (ka.v > 0.01) {
      const r = u(2.5) * ka.v;
      circle(cx, cy, r, C(accent[0], accent[1], accent[2], al), 20);
      circle(cx, cy, u(0.45) * ka.v, C(TRACK[0], TRACK[1], TRACK[2], al), 12);
    }
  }

  function keycap(x, y, w, label) {
    rrect(x, y, w, u(10), u(3), C(TH.to[0], TH.to[1], TH.to[2], 1));
    TC(label, x + w / 2, y + u(2.6), 7.5, C(16, 19, 24, 1), FT.M);
  }








  function drawPopup(now) {
    const d = S.drop;
    if (!d) return;
    const e = EXPO(clamp01((now - d.t) / 250));
    const items = (d.s.options || []).map(String);
    const w = u(104);
    const rh = u(10);
    const pad = u(3);
    const listH = Math.min(items.length * rh, u(96)) + pad * 2;
    const w2 = w * (0.92 + 0.08 * e);
    const x = d.x + (w - w2) / 2;
    bloom(x, d.y, w2, listH, u(14), u(6), C(0, 0, 0, 0.282 * e));
    bloom(x, d.y, w2, listH, u(5), u(6), C(0, 0, 0, 0.282 * e));
    rrect(x, d.y, w2, listH, u(6), C(SECONDARY[0], SECONDARY[1], SECONDARY[2], e));
    rim(x, d.y, w2, listH, u(6), 0.08 * e);
    CLIP(x, d.y + pad, w2, listH - pad * 2);
    for (let i = 0; i < items.length; i++) {
      const ry = d.y + pad + i * rh;
      if (S.hover === "pop:" + i) rrect(x + pad, ry, w2 - pad * 2, rh, u(5), C(0, 0, 0, 0.33 * e));
      const sel = items[i] === String(sv(d.s));
      const c = sel ? darkest : WHITE;
      TC(items[i], x + w2 / 2, ry + u(3.5), 6.5, C(c[0], c[1], c[2], (sel ? 1 : 0.86) * e), FT.P);
    }
    UNCLIP();
  }




  function themePosAnim(i) {
    let e = A.themePos.get(i);
    if (!e) {
      e = { x: new Anim(500, QUINT), y: new Anim(500, QUINT), op: new Anim(500, QUINT), vis: false };
      A.themePos.set(i, e);
    }
    return e;
  }
  function snapThemeCard(e, x, y, op, now) {
    e.x.v = e.x.from = e.x.to = x;
    e.y.v = e.y.from = e.y.to = y;
    e.op.v = e.op.from = e.op.to = op;
    e.x.start = e.y.start = e.op.start = now;
  }
  function themesPage(now) {
    const cols = 5;
    const gap = u(7);
    const keyW = (CARD_WP - gap * (cols - 1)) / cols;
    const keysTop = CONTENT_TOP + u(2);
    const rowsY = keysTop - S.scroll;
    const keyH = u(17);
    for (let i = 0; i < Math.min(10, K7.length); i++) {
      const x = CONTENT_X + (i % cols) * (keyW + gap);
      const y = rowsY + Math.floor(i / cols) * (keyH + gap);
      const c = K7[i].c;
      const sel = S.keyColor === i;
      let dim = A.keyDim.get(i);
      if (!dim) {
        dim = new Anim(500, QUINT, 1);
        A.keyDim.set(i, dim);
      }
      dim.run(S.keyColor != null && !sel ? 0 : 1, now);
      dim.step(now);
      bloom(x, y, keyW, keyH, u(5), u(5), C(0, 0, 0, 0.282));
      rrect(x, y, keyW, keyH, u(5), C(18, 21, 30, 1));
      rrect(x + u(0.5), y + u(0.5), keyW - u(1), keyH - u(1), u(4), C(c[0], c[1], c[2], 1));
      rim(x + u(0.5), y + u(0.5), keyW - u(1), keyH - u(1), u(4), 0.18);
      rim(x, y, keyW, keyH, u(5), 0.04);
      if (dim.v < 0.995) rrect(x, y, keyW, keyH, u(5), C(25, 25, 25, (1 - dim.v) * 0.5));
      const ba = hoverAnim("keyb:" + i, 500, QUINT);
      ba.run(sel ? 1 : 0, now);
      ba.step(now);
      if (ba.v > 0.004) bloom(x, y, keyW, keyH, u(9), u(5), C(c[0], c[1], c[2], ba.v));
      K7[i].__r = { x, y, w: keyW, h: keyH };
    }

    const gapT = u(7);
    const colW = (CARD_WP - gapT * 2) / 3;
    const cardH = u(50);
    const tag = S.keyColor != null && K7[S.keyColor] ? String(K7[S.keyColor].n || "") : null;
    const list = [];
    T7.forEach((t, i) => {
      if (tag && !(t.k || []).includes(tag)) return;
      list.push([t, i]);
    });
    const top = keysTop + u(17) * 2 + gap + u(19);
    const targets = new Map();
    for (let j = 0; j < list.length; j++) {
      targets.set(list[j][1], {
        x: CONTENT_X + (j % 3) * (colW + gapT),
        y: top + Math.floor(j / 3) * (cardH + gapT),
      });
    }
    const fresh = S.themeFresh;
    for (let i = 0; i < T7.length; i++) {
      const t = T7[i];
      const e = themePosAnim(i);
      const target = targets.get(i);
      if (fresh) {
        if (target) {
          snapThemeCard(e, target.x, target.y, 1, now);
          e.vis = true;
        } else {
          e.vis = false;
          e.op.v = e.op.from = e.op.to = 0;
        }
        t.__r = null;
        continue;
      }
      if (target) {
        if (!e.vis) {
          snapThemeCard(e, target.x, target.y, 0, now);
          e.op.run(1, now);
          e.vis = true;
        } else {
          e.x.run(target.x, now);
          e.y.run(target.y, now);
          e.op.run(1, now);
        }
      } else {
        e.vis = false;
        e.op.v = e.op.from = e.op.to = 0;
        t.__r = null;
      }
    }
    S.themeFresh = false;
    for (let j = 0; j < list.length; j++) {
      const [t, idx] = list[j];
      const e = themePosAnim(idx);
      e.x.step(now);
      e.y.step(now);
      e.op.step(now);
      const al = e.op.v;
      const x = e.x.v;
      const y = e.y.v - S.scroll;
      t.__r = { x, y, w: colW, h: cardH };
      if (al <= 0.002 || y + cardH < CONTENT_TOP || y > CONTENT_BOT) continue;
      const sel = t.n === S.themeName;
      const sa = hoverAnim("tsel:" + idx, 500, QUINT);
      sa.run(sel ? 1 : 0, now);
      const fade = al * XF * OP;
      const cols = t.rb ? [H.rbCol(0), H.rbCol(1), H.rbCol(2)] : (t.c && t.c.length ? t.c : [t.a, t.b || t.a]);
      const gl = Math.min(sa.v, al) * XF * OP;
      bloom(x, y, colW, cardH, u(5), u(10), C(0, 0, 0, 0.282 * al));
      if (gl > 0.004 && typeof H.gradHalo === "function") H.gradHalo(cols, x, y, colW, u(30), u(10), 48, gl);
      const bg = sel ? [15, 19, 26] : [18, 21, 30];
      rrect(x, y, colW, cardH, u(10), C(bg[0], bg[1], bg[2], al));
      rim(x, y, colW, cardH, u(10), 0.04 * al);
      if (t.rb && typeof H.gradRb === "function") H.gradRb(x, y, colW, u(30), u(9), 48, fade);
      else if (typeof H.gradAnim === "function") H.gradAnim(cols, x, y, colW, u(30), u(9), 48, fade);
      const nc = sel ? cols[0] : [255, 255, 255];
      TC(String(t.n), x + colW / 2, y + u(35), 8, C(nc[0], nc[1], nc[2], al), FT.P);
    }
    const rows = Math.ceil(list.length / 3);
    S.maxScroll = Math.max(0, top + rows * (cardH + gapT) - CONTENT_BOT);
  }

  function listCard(y, glyph, title, desc, trailing, scale) {
    cardBg(CONTENT_X, y, CARD_WP, CARD_HEAD);
    gicon(glyph, CONTENT_X + u(15.5), y + u(19), 20 * (scale || 1), C(255, 255, 255, 0.27));
    TR(title, CONTENT_X + u(31), y + u(5.3), 10, C(255, 255, 255, 0.78), FT.P);
    ellipsis(desc, CONTENT_X + u(31), y + u(22.2), 7.5, C(255, 255, 255, 0.39), CARD_WP - u(41));
    if (trailing) trailing(y);
  }

  const BINDS = [
    ["Kill Aura", "R"],
    ["Scaffold", "G"],
    ["Flight", "F"],
    ["Blink", "B"],
    ["Speed", "V"],
    ["Chest Stealer", "X"],
  ];
  function bindsPage() {
    let y = CONTENT_TOP - S.scroll;
    for (const [name, key] of BINDS) {
      const m = NG7.find((x) => x.name === name) || { name, description: "" };
      const h = CARD_HEAD + u(20);
      cardBg(CONTENT_X, y, CARD_WP, h);
      const en = m.enabled !== false;
      const ic = en ? mix(accent, WHITE, 0.5) : WHITE;
      moduleIcon(m, CONTENT_X + u(15.5), y + u(19), 20, C(ic[0], ic[1], ic[2], 0.27));
      TR(name, CONTENT_X + u(31), y + u(5.3), 10, en ? C(accent[0], accent[1], accent[2], 1) : C(255, 255, 255, 0.78), FT.P);
      ellipsis(m.description || "", CONTENT_X + u(31), y + u(22.2), 7.5, C(255, 255, 255, 0.39), CARD_WP - u(41));
      const ry = y + CARD_HEAD + u(1);
      TR("Keybind", CONTENT_X + u(6), ry, 8, C(255, 255, 255, 0.86), FT.P);
      const addW = u(17);
      let kx = CONTENT_X + CARD_WP - u(19) - addW;
      keycap(kx, ry - u(1), addW, "+");
      const kw = Math.max(u(10), TW(key, 7.5) + u(11));
      kx -= u(3) + kw;
      keycap(kx, ry - u(1), kw, key);
      y += h + GAP;
    }
    S.maxScroll = Math.max(0, y - CONTENT_BOT);
  }

  function readConfigList() {
    let raw = null;
    try {
      raw = globalThis.__RISE_CONFIGS__ && typeof globalThis.__RISE_CONFIGS__ === "object"
        ? globalThis.__RISE_CONFIGS__
        : JSON.parse(localStorage.getItem("rise.configs") || "{}");
    } catch {
      raw = {};
    }
    if (!raw || typeof raw !== "object") raw = {};
    return Object.keys(raw)
      .map((name) => ({ name, at: Number(raw[name] && raw[name].savedAt) || 0 }))
      .sort((a, b) => String(a.name).localeCompare(String(b.name)));
  }
  function configEditedText(at) {
    if (!at) return "Saved config";
    const diff = Math.max(0, Date.now() - at);
    const day = 86400000;
    if (diff < day) return "Edited today";
    if (diff < day * 2) return "Edited yesterday";
    const days = Math.floor(diff / day);
    if (days < 7) return "Edited " + days + " days ago";
    if (days < 14) return "Edited last week";
    if (days < 30) return "Edited " + Math.floor(days / 7) + " weeks ago";
    return "Edited " + new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }
  function saveConfigName() {
    const name = String(S.configName || "").trim();
    if (!name) return false;
    if (typeof H.exec === "function") H.exec(".config save " + name);
    S.configName = "";
    S.edit = null;
    return true;
  }
  function loadConfigName(name) {
    if (!name) return;
    if (typeof H.exec === "function") H.exec(".config load " + name);
  }
  function configFieldBox() {
    const rowH = u(22);
    const saveW = u(44);
    const fieldW = CARD_WP - u(7) - saveW;
    const y = CONTENT_TOP - S.scroll;
    return {
      field: { x: CONTENT_X, y, w: fieldW, h: rowH },
      save: { x: CONTENT_X + fieldW + u(7), y, w: saveW, h: rowH },
    };
  }
  function configsPage(now) {
    S.cfgField = null;
    S.cfgSave = null;
    S.cfgRows = [];
    const tab = S.cfgTab || 0;
    if (tab !== 0) {
      S.maxScroll = 0;
      return;
    }
    let y = CONTENT_TOP - S.scroll;
    const rowH = u(22);
    const saveW = u(44);
    const fieldW = CARD_WP - u(7) - saveW;
    const editing = Boolean(S.edit && S.edit.config);
    rrect(CONTENT_X, y, fieldW, rowH, u(11), C(0, 0, 0, 0.196));
    rim(CONTENT_X, y, fieldW, rowH, u(11), 0.05);
    const name = String(S.configName || "");
    const shown = name || (editing ? "" : "Config name");
    const tx = CONTENT_X + u(9);
    const avail = fieldW - u(18);
    const textW = TW(name || "Config name", 7);
    let offset = 0;
    if (name && textW > avail) {
      const cursor = editing && S.edit ? S.edit.i : name.length;
      const cursorW = TW(name.slice(0, cursor), 7);
      offset = Math.max(0, Math.min(textW - avail, cursorW - avail + u(4)));
    }
    CLIP(tx, y, avail, rowH);
    if (shown) TR(shown, tx - offset, y + u(7), 7, C(255, 255, 255, name ? 1 : 0.39), FT.P);
    if (editing && S.edit) {
      const focusAt = Number.isFinite(Number(S.edit.at)) ? Number(S.edit.at) : now;
      const blink = ((Math.max(0, now - focusAt) % 1000) < 720);
      if (blink) {
        const cursorW = TW(name.slice(0, S.edit.i), 7);
        R(tx - offset + cursorW + u(0.6), y + u(5.5), u(0.7), u(11), C(accent[0], accent[1], accent[2], 1), 0, 0);
      }
    }
    UNCLIP();
    const sx = CONTENT_X + fieldW + u(7);
    const sh = hoverAnim("cfgsave", 150, EXPO);
    sh.run(S.hover === "cfg:save" ? 1 : 0, now);
    glass(sx, y, saveW, rowH, u(11), 1);
    TC("Save", sx + saveW / 2, y + u(7), 7, C(255, 255, 255, 0.78 + 0.14 * sh.v), FT.P);
    S.cfgField = { x: CONTENT_X, y, w: fieldW, h: rowH };
    S.cfgSave = { x: sx, y, w: saveW, h: rowH };
    y += rowH + GAP;
    const cfgs = readConfigList();
    for (const c of cfgs) {
      listCard(y, "\uEB62", c.name, configEditedText(c.at), null);
      S.cfgRows.push({ name: c.name, x: CONTENT_X, y, w: CARD_WP, h: CARD_HEAD });
      y += CARD_HEAD + GAP;
    }
    if (!cfgs.length) {
      TC("No saved configs", CONTENT_X + CARD_WP / 2, y + u(7), 7, C(255, 255, 255, 0.39), FT.P);
      y += u(20);
    }
    S.maxScroll = Math.max(0, y - CONTENT_BOT);
  }
  function scriptsPage() {
    S.maxScroll = 0;
  }
  function friendsPage() {
    S.maxScroll = 0;
  }
  const CLIENT_PAGES = [
    ["Language", "Change the language used throughout Rise", "\uEB01"],
    ["Voice Chat", "Talk to nearby Rise users and your party", "\uEB49"],
    ["Record Studio", "0 Performance gameplay recording and clipping", "\uEBD0"],
    ["Click GUI", "Choose how this menu looks", "\uEA03"],
  ];
  function clientPage() {
    let y = CONTENT_TOP - S.scroll;
    for (const [n, d, g] of CLIENT_PAGES) {
      listCard(y, g, n, d, null, 0.9);
      y += CARD_HEAD + GAP;
    }
    S.maxScroll = Math.max(0, y - CONTENT_BOT);
  }


  function drawPage(now) {
    if (S.page === "Home") return drawCards(now);
    CLIP(CONTENT_X - u(4), u(3), CARD_WP + u(8), Hh - u(3));
    if (S.page === "Themes") themesPage(now);
    else if (S.page === "Binds") bindsPage();
    else if (S.page === "Configs") configsPage(now);
    else if (S.page === "Scripts") scriptsPage();
    else if (S.page === "Friends") friendsPage();
    else clientPage();
    UNCLIP();
  }

  function frame(now) {
    panel();
    sidebar(now);
    const el = S.wipe ? now - S.wipe : 1e9;
    if (el < 200 && S.prev) {
      const here = S.page;
      const hereScroll = S.scroll;
      const t = clamp01(el / 200);
      const s = t * t * (3 - 2 * t);
      XF = 1 - s;
      S.page = S.prev.page;
      S.scroll = Number.isFinite(S.prev.scroll) ? S.prev.scroll : hereScroll;
      drawPage(now);
      header(now);
      S.page = here;
      S.scroll = hereScroll;
      XF = s;
      drawPage(now);
      header(now);
      XF = 1;
    } else {
      drawPage(now);
      header(now);
    }
    drawPopup(now);
  }

  function draw() {
    syncTheme();
    const now = performance.now();
    S.now = now;
    const view = S.view;
    OP = view && Number.isFinite(Number(view.alpha)) ? Math.max(0, Math.min(1, Number(view.alpha))) : 1;
    if (OP <= 0.001) return;
    if (S.cat && !S.tags.size) {
      const hit = TAGS.find((t) => t[0] === String(S.cat).toUpperCase());
      if (hit) S.tags.add(hit[0]);
      S.cat = null;
    }
    if (!(S.expanded instanceof Set)) {
      const m = S.expanded;
      S.expanded = new Set(m && m.name ? [m.name] : []);
    }

    frame(now);
  }

  function tick(dt) {
    const now = performance.now();
    S.now = now;
    if (S.view && Number(S.view.alpha) > 0.01) stepEmbers(now);
    else emberLast = 0;
    A.search.step(now);
    A.lensL.step(now);
    A.lensR.step(now);
    A.pill.step(now);
    A.pillA.step(now);
    for (const a of A.hover.values()) a.step(now);
    for (const a of A.card.values()) {
      a.h.step(now);
      a.fade.step(now);
    }
    for (const a of A.keyDim.values()) a.step(now);
    const k = 1 - Math.pow(0.84, (dt || 16) / 16);
    S.scroll += (S.scrollT - S.scroll) * k;
  }


  const inRect = (px, py, x, y, w, h) => px >= x && px <= x + w && py >= y && py <= y + h;
  const pt = (cx, cy) => {
    const v = S.view;
    if (!v || v.s <= 0.001) return null;
    return { x: (cx - v.px) / v.s, y: (cy - v.py) / v.s };
  };
  const headGeom = () => ({ left: PAGE_X + u(8), right: W - u(8), y: HEAD_TOP, size: u(20) });
  function searchFieldX() {
    const f = headGeom();
    const open = A.search.v;
    return f.right - f.size + (f.left + u(25) - (f.right - f.size)) * open;
  }

  function mouseMove(cx, cy) {
    const p = pt(cx, cy);
    if (!p) return;
    S.p = p;
    if (S.drag) return sliderTo(p.x);
    S.hover = null;
    let ny = NAV_Y;
    for (const [name] of PAGES) {
      if (inRect(p.x, p.y, SIDE_X + NAV_X, ny, NAV_W, NAV_H)) S.hover = "nav:" + name;
      ny += NAV_H + NAV_GAP;
    }
    if (S.page === "Home") {
      const f = headGeom();
      if (A.search.v < 0.5) {
        const { pills } = tagPills(f.left, f.right);
        for (const pill of pills) {
          if (inRect(p.x, p.y, f.left + pill.x, f.y, pill.w, f.size)) S.hover = "tag:" + pill.id;
        }
      }
      const fx = searchFieldX();
      if (inRect(p.x, p.y, fx, f.y, f.right - fx, f.size)) S.hover = "search";
      for (const m of homeModules()) {
        const a = cardAnim(m);
        if (!inRect(p.x, p.y, a.x, a.y, a.w, a.h.v)) continue;
        S.hover = "card:" + m.name;
        for (let i = 0; i < (a.rows || []).length; i++) {
          const r = a.rows[i];
          if (inRect(p.x, p.y, a.x, r.y, a.w, r.h)) S.hover = "row:" + m.name + ":" + i;
        }
      }
    }
    if (S.page === "Configs" && (S.cfgTab || 0) === 0) {
      if (S.cfgSave && inRect(p.x, p.y, S.cfgSave.x, S.cfgSave.y, S.cfgSave.w, S.cfgSave.h)) S.hover = "cfg:save";
      else if (S.cfgField && inRect(p.x, p.y, S.cfgField.x, S.cfgField.y, S.cfgField.w, S.cfgField.h)) S.hover = "cfg:field";
    }
    if (S.drop) {
      const items = (S.drop.s.options || []).length;
      for (let i = 0; i < items; i++) {
        if (inRect(p.x, p.y, S.drop.x, S.drop.y + u(3) + i * u(10), u(104), u(10))) S.hover = "pop:" + i;
      }
    }
  }

  function setValue(s, value) {
    if (s && typeof s.set === "function") {
      s.set(value);
      return;
    }
    s.__st.v = value;
  }

  function sliderTo(px) {
    const d = S.drag;
    if (!d) return;
    const s = d.s;
    const mn = Number(s.min);
    const mx = Number(s.max);
    const step = Number(s.step) || (mx - mn) / 100;
    const f = clamp01((px - d.x0) / (d.x1 - d.x0));
    let val = mn + f * (mx - mn);
    val = Math.round(val / step) * step;
    val = Number(Math.min(mx, Math.max(mn, val)).toFixed(6));
    if (s.type === "range") {
      const cur = sv(s).slice();
      if (d.hi) {
        cur[1] = val;
        if (cur[1] < cur[0]) cur[0] = cur[1];
      } else {
        cur[0] = val;
        if (cur[0] > cur[1]) cur[1] = cur[0];
      }
      setValue(s, cur);
    } else {
      setValue(s, val);
    }
  }

  function toggleModule(m) {
    const next = !moduleOn(m);
    S.on.set(m.name, next);
    try {
      const cm = m.module || H.MODS.find((x) => String(x.n) === m.name);
      if (cm) {
        cm._on = next;
        cm.on = next;
      }
    } catch {

    }
  }

  function closeSearch() {
    A.search.run(0, S.now);
    S.searching = false;
    S.query = "";
    S.edit = null;
  }

  function mouseDown(cx, cy, button, shift) {
    const p = pt(cx, cy);
    if (!p) return;
    if (!inRect(p.x, p.y, 0, 0, W, Hh)) {
      S.drop = null;
      return;
    }
    if (S.edit && S.edit.config) {
      const f = S.cfgField || (S.page === "Configs" ? configFieldBox().field : null);
      if (!(f && inRect(p.x, p.y, f.x, f.y, f.w, f.h))) S.edit = null;
    }
    if (S.drop) {
      const d = S.drop;
      const items = (d.s.options || []).map(String);
      if (inRect(p.x, p.y, d.x, d.y, u(104), Math.min(items.length * u(10), u(96)) + u(6))) {
        const i = Math.floor((p.y - d.y - u(3)) / u(10));
        if (i >= 0 && i < items.length) setValue(d.s, items[i]);
      }
      S.drop = null;
      return;
    }

    if (p.x < SIDE_X + SIDE_W && p.y > SIDE_Y) {
      let ny = NAV_Y;
      for (const [name] of PAGES) {
        if (inRect(p.x, p.y, SIDE_X + NAV_X, ny, NAV_W, NAV_H)) return go(name);
        ny += NAV_H + NAV_GAP;
      }
      return;
    }

    if (p.y < HEAD_TOP + HEAD_H + u(8)) {
      if (S.page === "Home") {
        const f = headGeom();
        const { pills } = tagPills(f.left, f.right);
        for (const pill of pills) {
          if (A.search.v < 0.5 && inRect(p.x, p.y, f.left + pill.x, f.y, pill.w, f.size)) {
            if (S.tags.has(pill.id)) S.tags.delete(pill.id);
            else {
              if (!shift) S.tags.clear();
              S.tags.add(pill.id);
            }
            S.scroll = S.scrollT = 0;
            return;
          }
        }
        const fx = searchFieldX();
        if (A.search.v >= 0.5) {
          if (inRect(p.x, p.y, f.left, f.y, f.size, f.size) || inRect(p.x, p.y, f.right - f.size, f.y, f.size, f.size)) {
            closeSearch();
            return;
          }
          if (inRect(p.x, p.y, fx, f.y, f.right - fx, f.size)) {
            S.edit = { search: true, i: S.query.length };
            return;
          }
        } else if (inRect(p.x, p.y, fx, f.y, f.right - fx, f.size)) {
          S.searching = true;
          A.search.run(1, S.now);
          S.scroll = S.scrollT = 0;
          S.edit = { search: true, i: S.query.length };
          return;
        }
      }
      if (S.page === "Configs" || S.page === "Scripts") {
        const tabs = S.page === "Configs" ? 2 : 3;
        const tw = u(96) / tabs;
        const i = Math.floor((p.x - (PAGE_X + u(8))) / tw);
        if (i >= 0 && i < tabs) {
          if (S.page === "Configs") {
            if ((S.cfgTab || 0) !== i) {
              S.cfgTab = i;
              S.edit = null;
              S.scroll = S.scrollT = 0;
            }
          } else {
            if ((S.scriptTab || 0) !== i) {
              S.scriptTab = i;
              S.edit = null;
              S.scroll = S.scrollT = 0;
            }
          }
          return;
        }
      }
      return;
    }
    if (S.page === "Themes") {
      for (let i = 0; i < K7.length; i++) {
        const r = K7[i].__r;
        if (r && inRect(p.x, p.y, r.x, r.y, r.w, r.h)) {
          S.keyColor = S.keyColor === i ? null : i;
          S.scroll = S.scrollT = 0;
          return;
        }
      }
      for (let i = 0; i < T7.length; i++) {
        const r = T7[i].__r;
        if (r && inRect(p.x, p.y, r.x, r.y, r.w, r.h)) {
          S.themeName = T7[i].n;
          if (Array.isArray(H.THEMES) && typeof H.setTheme === "function") {
            const idx = H.THEMES.findIndex((t) => t && t.n === T7[i].n);
            if (idx >= 0) {
              H.setTheme(idx);
              syncedTheme = idx;
            }
          }
          return;
        }
      }
      return;
    }
    if (S.page === "Configs") {
      const boxes = S.cfgField && S.cfgSave ? { field: S.cfgField, save: S.cfgSave } : configFieldBox();
      if (inRect(p.x, p.y, boxes.field.x, boxes.field.y, boxes.field.w, boxes.field.h)) {
        const name = String(S.configName || "");
        const rel = p.x - (boxes.field.x + u(9));
        let idx = name.length;
        if (name) {
          let best = Infinity;
          for (let i = 0; i <= name.length; i++) {
            const d = Math.abs(TW(name.slice(0, i), 7) - rel);
            if (d < best) {
              best = d;
              idx = i;
            }
          }
        }
        S.edit = { config: true, i: idx, at: performance.now() };
        return;
      }
      if (inRect(p.x, p.y, boxes.save.x, boxes.save.y, boxes.save.w, boxes.save.h)) {
        saveConfigName();
        return;
      }
      const hit = (S.cfgRows || []).find((r) => inRect(p.x, p.y, r.x, r.y, r.w, r.h));
      if (hit) {
        loadConfigName(hit.name);
        return;
      }
      return;
    }
    if (S.page !== "Home") return;



    for (const m of homeModules()) {
      const a = cardAnim(m);
      if (!inRect(p.x, p.y, a.x, a.y, a.w, a.h.v)) continue;
      if (p.y < a.y + CARD_HEAD) {
        if (button === 2) {
          if (S.expanded.has(m.name)) S.expanded.delete(m.name);
          else S.expanded.add(m.name);
        } else toggleModule(m);
        return;
      }
      const kinds = classify((a.rows || []).map((r) => r.s));
      for (let i = 0; i < (a.rows || []).length; i++) {
        const r = a.rows[i];
        if (!inRect(p.x, p.y, a.x, r.y, a.w, r.h)) continue;
        const s = r.s;
        const depth = depthOf(s);
        const right = a.x + a.w - u(19 + 10 * Math.min(depth, 1));
        if (s.type === "boolean") {
          const hitBox = kinds[i] === "check"
            ? inRect(p.x, p.y, right - u(7), r.y + u(0.5), u(7), u(7))
            : inRect(p.x, p.y, right - u(16.2), r.y + u(0.4), u(16.2), u(7.2));
          if (hitBox) setValue(s, !sv(s));
          return;
        }
        if (s.type === "mode") {
          const opts = (s.options || []).map(String);
          const available = u(258 - depth * 10) - TW(s.name, 8) - u(6);
          const optsW = opts.reduce((acc, op) => acc + TW(op, 8) + u(8), 0) + (opts.length - 1) * u(9);
          if (opts.length <= 4 && optsW <= available) {
            let rx = right;
            for (let k = opts.length - 1; k >= 0; k--) {
              const lw = TW(opts[k], 8);
              if (inRect(p.x, p.y, rx - lw - u(8), r.y, lw + u(8), r.h)) {
                setValue(s, opts[k]);
                return;
              }
              rx -= lw + u(17);
            }
          } else {
            const dh = Math.min(opts.length * u(10), u(96)) + u(6);
            S.drop = { s, x: right - u(104), y: Math.min(r.y + r.h, CONTENT_BOT - dh), t: S.now };
            return;
          }
        }
        if (isNum(s)) {
          const sliderW = u(100);
          const x0 = right - sliderW;
          const x1 = right;
          if (p.x >= x0 - u(2.5) && p.x <= x1 + u(2.5)) {
            const first = Number(s.min) + clamp01((p.x - x0) / sliderW) * (Number(s.max) - Number(s.min));
            const cur = sv(s);
            const hi = s.type === "range" ? Math.abs(first - Number(cur[1])) < Math.abs(first - Number(cur[0])) : false;
            S.drag = { s, x0, x1, hi };
            sliderTo(p.x);
            return;
          }
        }
        return;
      }
      return;
    }
  }

  function go(page) {
    if (page === S.page) return;
    S.prev = { page: S.page, scroll: S.scroll };
    S.wipe = S.now;
    S.page = page;
    S.scroll = S.scrollT = 0;
    S.maxScroll = 0;
    S.drop = null;
    S.edit = null;
    S.keyColor = null;
    if (page === "Themes") S.themeFresh = true;
  }

  function mouseUp() {
    S.drag = null;
  }

  function wheel(dy) {
    S.scrollT = Math.max(0, Math.min(S.maxScroll, S.scrollT + dy * 56));
  }

  function key(e) {
    if (!S.edit && S.page === "Configs" && (S.cfgTab || 0) === 0 && e.key && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !/\s/.test(e.key)) {
      S.configName = e.key;
      S.edit = { config: true, i: 1, at: performance.now() };
      return true;
    }
    const ed = S.edit;
    if (ed && ed.config) {
      const val = String(S.configName || "");
      if (e.key === "Escape") {
        S.edit = null;
        return true;
      }
      if (e.key === "Enter") {
        saveConfigName();
        return true;
      }
      if (e.key === "Backspace") {
        if (ed.i > 0) {
          S.configName = val.slice(0, ed.i - 1) + val.slice(ed.i);
          ed.i -= 1;
        }
        return true;
      }
      if (e.key === "Delete") {
        if (ed.i < val.length) S.configName = val.slice(0, ed.i) + val.slice(ed.i + 1);
        return true;
      }
      if (e.key === "ArrowLeft") {
        ed.i = Math.max(0, ed.i - 1);
        return true;
      }
      if (e.key === "ArrowRight") {
        ed.i = Math.min(val.length, ed.i + 1);
        return true;
      }
      if (e.key === "Home") {
        ed.i = 0;
        return true;
      }
      if (e.key === "End") {
        ed.i = val.length;
        return true;
      }
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !/\s/.test(e.key)) {
        if (val.length < 24) {
          S.configName = val.slice(0, ed.i) + e.key + val.slice(ed.i);
          ed.i += 1;
        }
        return true;
      }
      return true;
    }
    if (ed && ed.search) {
      if (e.key === "Escape") {
        closeSearch();
        return true;
      }
      if (e.key === "Enter") {
        S.edit = null;
        return true;
      }
      if (e.key === "Backspace") {
        S.query = S.query.slice(0, Math.max(0, ed.i - 1)) + S.query.slice(ed.i);
        ed.i = Math.max(0, ed.i - 1);
        return true;
      }
      if (e.key === "ArrowLeft") {
        ed.i = Math.max(0, ed.i - 1);
        return true;
      }
      if (e.key === "ArrowRight") {
        ed.i = Math.min(S.query.length, ed.i + 1);
        return true;
      }
      if (e.key.length === 1) {
        S.query = S.query.slice(0, ed.i) + e.key + S.query.slice(ed.i);
        ed.i += 1;
        return true;
      }
      return false;
    }
    if (e.key === "Escape") {
      if (S.drop) {
        S.drop = null;
        return true;
      }
      if (S.expanded.size) {
        S.expanded.clear();
        return true;
      }
    }
    return false;
  }

  return {
    W,
    H: Hh,
    draw,
    tick,
    mouseMove,
    mouseDown,
    mouseUp,
    wheel,
    key,
    state: S,
    debugCards() {
      return Array.from(A.card.values()).map((a) => ({ n: a.m.name, x: a.x, y: a.y, w: a.w, h: a.h.v }));
    },
    setView(v) {
      S.view = v;
    },
    close() {
      S.drop = null;
      S.edit = null;
      S.drag = null;
    },
    openDropFor(modName, settingName) {
      const m = buildModels().find((x) => x.name === modName || x.title === modName);
      if (!m) return false;
      S.expanded.add(m.name);
      const a = cardAnim(m);
      const r = (a.rows || []).find((row) => row.s.name === settingName);
      if (!r) return false;
      S.drop = { s: r.s, x: a.x + a.w - u(19) - u(104), y: r.y, t: performance.now() };
      return true;
    },
  };
}
