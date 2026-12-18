export const LOCALES = ["en_US", "zh_ZH"];
export const DEFAULT_LOCALE = "en_US";
const STORAGE_KEY = "rise.lang";

const MODULE_KEYS = {
  "2D ESP": "module.render.2desp",
  "BPS Counter": "module.render.bpscounter",
  "Chat": "module.render.chat",
  "Click GUI": "module.render.clickgui",
  "ClickGui": "module.render.clickgui",
  "ESP": "module.render.esp",
  "Flight": "module.movement.flight",
  "FPS Counter": "module.render.fpscounter",
  "God Mode": "module.combat.godmode",
  "Interface": "module.render.interface",
  "Key Strokes": "module.render.keystrokes",
  "Kill Aura": "module.combat.killaura",
  "Name Tags": "module.render.nametags",
  "Speed": "module.movement.speed",
  "Target Info": "module.render.targetinfo",
  "Test": "module.other.test",
  "Aim Bot": "module.ghost.aimbot",
  "Creative Inv": "module.player.creativeinv",
  "Device Spoof": "module.other.devicespoof",
  "Fast Shot": "module.combat.fastshot",
  "Fast Stop": "module.movement.faststop",
  "HUD Editor": "module.render.hudeditor",
  "Inf Ammo": "module.combat.infammo",
  "Kill Sound": "module.other.killsound",
  "No Recoil": "module.combat.norecoil",
  "Possessed AI": "module.other.possessedai",
  "Target HUD": "module.render.targethud",
  "Toggle Sounds": "module.other.togglesounds",
  "Trigger Bot": "module.combat.triggerbot",
  "UID Spoof": "module.other.uidspoof",
  "Unlock": "module.other.unlock",
  "VL Tracker": "module.other.vltracker",
  "Cookie Login": "module.other.cookielogin"
};

const CATEGORY_KEYS = {
  SEARCH: "search",
  COMBAT: "combat",
  MOVEMENT: "movement",
  PLAYER: "player",
  RENDER: "render",
  EXPLOIT: "exploit",
  GHOST: "ghost",
  SCRIPT: "script",
  THEME: "themes",
  LANGUAGE: "language",
  VISUAL: "render",
  MISC: "other",
  OTHER: "other"
};

const LOCALE_NAMES = {
  en_US: ["English (United States)", "English (United States)"],
  zh_ZH: ["Chinese Simplified (China)", "简体中文"]
};

export function parseProperties(text) {
  const map = {};

  for (const raw of String(text || "").split(/\r?\n/)) {
    const line = raw.trim();

    if (!line || line.startsWith("#")) {
      continue;
    }

    const index = line.indexOf("=");

    if (index <= 0) {
      continue;
    }

    const key = line.slice(0, index).trim();

    if (!key) {
      continue;
    }

    let value = line.slice(index + 1);

    if (value.includes("\\u")) {
      value = value.replace(/\\u2022/g, "•");
    }

    map[key] = value;
  }

  return map;
}

export async function loadLocales(base) {
  const maps = {};

  await Promise.all(
    LOCALES.map(async (code) => {
      try {
        const response = await fetch(base + "text/" + code + ".properties");
        const text = await response.text();
        maps[code] = parseProperties(text);
      } catch {

        maps[code] = {};
      }
    })
  );

  return maps;
}

export function createLocalization(maps, initialLocale) {
  let saved = initialLocale;

  if (!LOCALES.includes(saved)) {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      saved = LOCALES.includes(stored) ? stored : DEFAULT_LOCALE;
    } catch {
      saved = DEFAULT_LOCALE;
    }
  }

  let locale = LOCALES.includes(saved) ? saved : DEFAULT_LOCALE;

  function lookup(code, key) {
    const table = maps[code];

    if (table && Object.prototype.hasOwnProperty.call(table, key)) {
      return table[key];
    }

    return null;
  }

  function t(key, fallback) {
    if (typeof key !== "string" || !key) {
      return fallback !== undefined ? fallback : key;
    }

    let value = lookup(locale, key);

    if (value === null && locale !== DEFAULT_LOCALE) {
      value = lookup(DEFAULT_LOCALE, key);
    }

    if (value === null) {
      return fallback !== undefined ? fallback : key;
    }

    return value;
  }

  function tf(key, fallback, ...args) {
    let text = t(key, fallback);
    let index = 0;

    if (typeof text !== "string") {
      text = "";
    }

    return text.replace(/%s/g, () => (index < args.length ? String(args[index++]) : "%s"));
  }

  function moduleKey(name) {
    if (!name) {
      return null;
    }

    return MODULE_KEYS[name] || MODULE_KEYS[String(name).trim()] || null;
  }

  function modName(name, fallback) {
    const base = fallback !== undefined ? fallback : name;
    const key = moduleKey(name);

    return key ? t(key + ".name", base) : base;
  }

  function modDesc(name, fallback) {
    const base = fallback !== undefined ? fallback : "";
    const key = moduleKey(name);

    return key ? t(key + ".description", base) : base;
  }

  function catName(id, fallback) {
    const base = fallback !== undefined ? fallback : id;
    const key = CATEGORY_KEYS[id] || CATEGORY_KEYS[String(id || "").toUpperCase()];

    return key ? t("category." + key, base) : base;
  }

  function localeName(code) {
    const english = lookup(code, "language_english");
    const local = lookup(code, "language_local");
    const fallback = LOCALE_NAMES[code] || [code, code];

    return [english || fallback[0], local || fallback[1]];
  }

  function langList() {
    return LOCALES.map((code) => {
      const names = localeName(code);
      return [code, names[0], names[1]];
    });
  }

  function setLocale(code) {
    if (!LOCALES.includes(code)) {
      return false;
    }

    locale = code;

    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {

    }

    return true;
  }

  return {
    t,
    tf,
    setLocale,
    modName,
    modDesc,
    catName,
    langList,
    get locale() {
      return locale;
    }
  };
}
