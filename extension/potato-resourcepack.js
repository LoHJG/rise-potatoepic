(() => {
  'use strict';

  const PARENT_ORIGIN = 'https://www.bilibili.com';
  const CHANNEL = 'rise-resourcepack';
  const TEXTURE_PATH = /^assets\/minecraft\/textures\/(block|item|entity)\/(.+)\.png$/i;
  let ready = false;
  let pending = null;
  let applying = false;
  let queuedPacks = null;
  let iconsDirty = false;
  let appliedTiles = new Set();
  let entityBase = new Map();
  let baseStrip = null;
  let activeUrls = [];
  let gotState = false;
  let helloTries = 0;

  function note(text) {
    try {
      const ui = window.game && window.game.ui;

      if (ui && typeof ui.message === 'function') {
        ui.message('[材质包] ' + text, '#FFAA00');
      }
    } catch {

    }
  }

  function postHello() {
    if (gotState || helloTries > 8 || !window.parent || window.parent === window) {
      return;
    }

    helloTries += 1;

    try {
      window.parent.postMessage({ channel: CHANNEL, type: 'hello' }, PARENT_ORIGIN);
    } catch {

    }

    setTimeout(postHello, 1000);
  }

  function bootReady() {
    const game = window.game;
    const renderer = game && game.renderer;

    return Boolean(
      game && game.ui &&
      renderer && renderer.texArray && renderer.stripCanvas && renderer.iconAtlas &&
      typeof renderer.setLayer === 'function' &&
      typeof renderer.buildIcons === 'function' &&
      window.ASSETS && window.ASSETS.tiles && window.ASSETS.images &&
      window.ETEX
    );
  }

  function enqueue(packs) {
    queuedPacks = packs;

    if (applying) {
      return;
    }

    applyQueued();
  }

  async function applyQueued() {
    if (applying) {
      return;
    }

    applying = true;

    while (queuedPacks !== null) {
      const packs = queuedPacks;

      queuedPacks = null;

      try {
        await applyPacks(packs);
      } catch (error) {
        console.warn('[ResourcePack] apply failed', error);
        note(String(error && error.message || error));
      }
    }

    if (iconsDirty) {
      iconsDirty = false;
      const renderer = window.game && window.game.renderer;

      if (renderer) {
        try {
          renderer.buildIcons();
        } catch (error) {
          console.warn('[ResourcePack] buildIcons failed', error);
        }

        try {
          if (renderer._tileIcons) {
            renderer._tileIcons.clear();
          }
        } catch {

        }

        try {
          if (renderer._stackIcons) {
            renderer._stackIcons.clear();
          }
        } catch {

        }
      }
    }

    applying = false;
  }

  function inflateRaw(input) {
    let pos = 0;
    let bitBuf = 0;
    let bitCnt = 0;
    let out = new Uint8Array(Math.max(256, input.length * 4));
    let outLen = 0;

    function ensure(extra) {
      if (outLen + extra <= out.length) {
        return;
      }

      let size = out.length * 2;

      while (size < outLen + extra) {
        size *= 2;
      }

      const next = new Uint8Array(size);

      next.set(out.subarray(0, outLen));
      out = next;
    }

    function getBit() {
      if (bitCnt === 0) {
        if (pos >= input.length) {
          throw new Error('deflate eof');
        }

        bitBuf = input[pos++];
        bitCnt = 8;
      }

      const bit = bitBuf & 1;

      bitBuf >>= 1;
      bitCnt--;
      return bit;
    }

    function getBits(count) {
      let value = 0;

      for (let i = 0; i < count; i++) {
        value |= getBit() << i;
      }

      return value;
    }

    function build(lengths) {
      const count = new Uint16Array(16);

      for (let i = 0; i < lengths.length; i++) {
        const len = lengths[i];

        if (len > 15) {
          throw new Error('bad huffman');
        }

        count[len]++;
      }

      count[0] = 0;
      const offs = new Uint16Array(16);
      let total = 0;

      for (let len = 1; len <= 15; len++) {
        offs[len] = total;
        total += count[len];
      }

      const symbols = new Uint16Array(total);

      for (let symbol = 0; symbol < lengths.length; symbol++) {
        const len = lengths[symbol];

        if (len) {
          symbols[offs[len]++] = symbol;
        }
      }

      return { count, symbols };
    }

    function decode(table) {
      let code = 0;
      let first = 0;
      let index = 0;

      for (let len = 1; len <= 15; len++) {
        code |= getBit();
        const count = table.count[len];

        if (code - count < first) {
          return table.symbols[index + (code - first)];
        }

        index += count;
        first += count;
        first <<= 1;
        code <<= 1;
      }

      throw new Error('bad code');
    }

    const lengthBase = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
    const lengthExtra = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
    const distBase = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
    const distExtra = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
    let final = 0;
    let fixedLit = null;
    let fixedDist = null;

    while (!final) {
      final = getBit();
      const type = getBits(2);

      if (type === 3) {
        throw new Error('bad block');
      }

      if (type === 0) {
        bitCnt = 0;
        bitBuf = 0;

        if (pos + 4 > input.length) {
          throw new Error('stored eof');
        }

        const len = input[pos] | input[pos + 1] << 8;
        const nlen = input[pos + 2] | input[pos + 3] << 8;

        pos += 4;

        if ((len ^ 0xffff) !== nlen || pos + len > input.length) {
          throw new Error('stored bad');
        }

        ensure(len);
        out.set(input.subarray(pos, pos + len), outLen);
        outLen += len;
        pos += len;
        continue;
      }

      let literals;
      let distances;

      if (type === 1) {
        if (!fixedLit) {
          const litLengths = new Uint8Array(288);

          for (let i = 0; i < 144; i++) {
            litLengths[i] = 8;
          }

          for (let i = 144; i < 256; i++) {
            litLengths[i] = 9;
          }

          for (let i = 256; i < 280; i++) {
            litLengths[i] = 7;
          }

          for (let i = 280; i < 288; i++) {
            litLengths[i] = 8;
          }

          fixedLit = build(litLengths);
          const distLengths = new Uint8Array(32);

          distLengths.fill(5);
          fixedDist = build(distLengths);
        }

        literals = fixedLit;
        distances = fixedDist;
      } else {
        const hlit = getBits(5) + 257;
        const hdist = getBits(5) + 1;
        const hclen = getBits(4) + 4;
        const order = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
        const codeLengths = new Uint8Array(19);

        for (let i = 0; i < hclen; i++) {
          codeLengths[order[i]] = getBits(3);
        }

        const codeTable = build(codeLengths);
        const lengths = new Uint8Array(hlit + hdist);
        let i = 0;

        while (i < lengths.length) {
          const symbol = decode(codeTable);

          if (symbol < 16) {
            lengths[i++] = symbol;
          } else if (symbol === 16) {
            if (i === 0) {
              throw new Error('repeat bad');
            }

            const previous = lengths[i - 1];
            const repeat = getBits(2) + 3;

            if (i + repeat > lengths.length) {
              throw new Error('repeat overflow');
            }

            for (let j = 0; j < repeat; j++) {
              lengths[i++] = previous;
            }
          } else if (symbol === 17) {
            const repeat = getBits(3) + 3;

            if (i + repeat > lengths.length) {
              throw new Error('repeat overflow');
            }

            i += repeat;
          } else {
            const repeat = getBits(7) + 11;

            if (i + repeat > lengths.length) {
              throw new Error('repeat overflow');
            }

            i += repeat;
          }
        }

        literals = build(lengths.subarray(0, hlit));
        distances = build(lengths.subarray(hlit));
      }

      for (;;) {
        const symbol = decode(literals);

        if (symbol < 256) {
          ensure(1);
          out[outLen++] = symbol;
        } else if (symbol === 256) {
          break;
        } else {
          const lengthIndex = symbol - 257;

          if (lengthIndex >= lengthBase.length) {
            throw new Error('bad length');
          }

          const length = lengthBase[lengthIndex] + getBits(lengthExtra[lengthIndex]);
          const distIndex = decode(distances);

          if (distIndex >= distBase.length) {
            throw new Error('bad distance');
          }

          const distance = distBase[distIndex] + getBits(distExtra[distIndex]);

          if (distance > outLen) {
            throw new Error('distance too far');
          }

          ensure(length);

          for (let j = 0; j < length; j++) {
            out[outLen] = out[outLen - distance];
            outLen++;
          }
        }
      }
    }

    return out.slice(0, outLen);
  }

  function tileIndexFor(kind, rel) {
    const tiles = window.ASSETS && window.ASSETS.tiles;

    if (!tiles) {
      return -1;
    }

    const flat = rel.replace(/\//g, '_');
    const candidates = kind === 'block' ? [rel, flat] : ['i_' + rel, 'i_' + flat, rel, flat];

    for (const name of candidates) {
      if (Object.prototype.hasOwnProperty.call(tiles, name)) {
        return tiles[name];
      }
    }

    return -1;
  }

  async function parsePack(data) {
    let bytes;

    if (data instanceof ArrayBuffer) {
      bytes = new Uint8Array(data);
    } else if (ArrayBuffer.isView(data)) {
      bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    } else {
      throw new Error('invalid pack data');
    }

    if (bytes.length < 22) {
      throw new Error('invalid zip');
    }

    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let eocd = -1;
    const min = Math.max(0, bytes.length - 22 - 65535);

    for (let i = bytes.length - 22; i >= min; i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocd = i;
        break;
      }
    }

    if (eocd < 0) {
      throw new Error('invalid zip');
    }

    const count = view.getUint16(eocd + 10, true);
    const cdOffset = view.getUint32(eocd + 16, true);
    const decoder = new TextDecoder('utf-8');
    const out = { tiles: new Map(), entities: new Map() };
    let pointer = cdOffset;

    for (let index = 0; index < count; index++) {
      if (pointer + 46 > bytes.length || view.getUint32(pointer, true) !== 0x02014b50) {
        break;
      }

      const flags = view.getUint16(pointer + 8, true);
      const method = view.getUint16(pointer + 10, true);
      const compressedSize = view.getUint32(pointer + 20, true);
      const uncompressedSize = view.getUint32(pointer + 24, true);
      const nameLength = view.getUint16(pointer + 28, true);
      const extraLength = view.getUint16(pointer + 30, true);
      const commentLength = view.getUint16(pointer + 32, true);
      const localOffset = view.getUint32(pointer + 42, true);
      const name = decoder.decode(bytes.subarray(pointer + 46, pointer + 46 + nameLength)).replace(/\\/g, '/').toLowerCase();

      pointer += 46 + nameLength + extraLength + commentLength;

      if (!name || name.endsWith('/') || flags & 1) {
        continue;
      }

      if (method !== 0 && method !== 8) {
        continue;
      }

      if (compressedSize === 0xffffffff || uncompressedSize === 0xffffffff || localOffset === 0xffffffff) {
        continue;
      }

      const match = name.match(TEXTURE_PATH);

      if (!match) {
        continue;
      }

      if (localOffset + 30 > bytes.length || view.getUint32(localOffset, true) !== 0x04034b50) {
        continue;
      }

      const localName = view.getUint16(localOffset + 26, true);
      const localExtra = view.getUint16(localOffset + 28, true);
      const start = localOffset + 30 + localName + localExtra;

      if (start + compressedSize > bytes.length) {
        continue;
      }

      const compressed = bytes.subarray(start, start + compressedSize);
      let png;

      try {
        png = method === 0 ? compressed.slice() : inflateRaw(compressed);
      } catch {
        continue;
      }

      if (png.length < 8 || png[0] !== 0x89 || png[1] !== 0x50 || png[2] !== 0x4e || png[3] !== 0x47) {
        continue;
      }

      const kind = match[1].toLowerCase();
      const rel = match[2];

      if (kind === 'block' || kind === 'item') {
        const tile = tileIndexFor(kind, rel);

        if (tile >= 0) {
          out.tiles.set(tile, png);
        }
      } else {
        out.entities.set('entity/' + rel, png);
      }
    }

    return out;
  }

  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('image'));
      image.src = url;
    });
  }

  async function ensureBaseStrip(renderer) {
    if (baseStrip) {
      return baseStrip;
    }

    const image = await loadImage(window.ASSETS.strip);
    const cols = renderer.stripCols || window.ASSETS.cols || 1;
    const rows = Math.ceil((window.ASSETS.count || 0) / cols);
    const canvas = document.createElement('canvas');

    canvas.width = Math.max(image.width, cols * 16);
    canvas.height = Math.max(image.height, rows * 16);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, 0, 0);
    baseStrip = { canvas };
    return baseStrip;
  }

  async function applyTileOverrides(renderer, combined) {
    const dirty = new Set(appliedTiles);

    for (const tile of combined.keys()) {
      dirty.add(tile);
    }

    if (!dirty.size) {
      return;
    }

    let base;

    try {
      base = await ensureBaseStrip(renderer);
    } catch (error) {
      console.warn('[ResourcePack] base atlas failed', error);
      return;
    }

    const canvas = document.createElement('canvas');
    const cols = renderer.stripCols || window.ASSETS.cols || 1;

    canvas.width = base.canvas.width;
    canvas.height = base.canvas.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(base.canvas, 0, 0);
    const items = [];


    for (const [tile, png] of combined) {
      const url = URL.createObjectURL(new Blob([png], { type: 'image/png' }));

      items.push({ tile, url, promise: loadImage(url).catch(() => null) });
    }

    const loadedImages = await Promise.all(items.map((item) => item.promise));


    for (let index = 0; index < items.length; index++) {
      const image = loadedImages[index];

      if (!image) {
        continue;
      }

      const tile = items[index].tile;
      const x = tile % cols * 16;
      const y = Math.floor(tile / cols) * 16;

      if (x < 0 || y < 0 || x + 16 > canvas.width || y + 16 > canvas.height) {
        continue;
      }

      ctx.clearRect(x, y, 16, 16);
      ctx.drawImage(image, 0, 0, image.naturalWidth || image.width, image.naturalHeight || image.height, x, y, 16, 16);
    }

    let changed = false;

    for (const tile of dirty) {
      const x = tile % cols * 16;
      const y = Math.floor(tile / cols) * 16;

      if (x < 0 || y < 0 || x + 16 > canvas.width || y + 16 > canvas.height) {
        continue;
      }

      const data = ctx.getImageData(x, y, 16, 16).data;

      try {
        renderer.setLayer(tile, new Uint8Array(data.buffer));
        changed = true;
      } catch (error) {
        console.warn('[ResourcePack] setLayer failed', tile, error);
      }
    }

    for (const item of items) {
      try {
        URL.revokeObjectURL(item.url);
      } catch {

      }
    }

    appliedTiles = new Set(combined.keys());

    if (changed) {
      iconsDirty = true;
    }
  }

  function aliasesFor(renderer, key, rel) {
    const out = new Set();
    const hasAsset = (name) => Boolean(window.ASSETS && window.ASSETS.images && Object.prototype.hasOwnProperty.call(window.ASSETS.images, name));
    const hasImage = (name) => Boolean(renderer && renderer.images && Object.prototype.hasOwnProperty.call(renderer.images, name));
    const add = (name) => {
      if (name && (hasAsset(name) || hasImage(name))) {
        out.add(name);
      }
    };

    add(key);
    add(rel);
    add(rel.split('/').pop());

    let match;

    if (rel === 'villager/villager' || rel === 'villager/villager_baby') {
      add('villager');
    }

    if ((match = rel.match(/^villager\/type\/([a-z_]+)$/))) {
      add('vt_' + match[1]);
    }

    if ((match = rel.match(/^villager\/profession\/([a-z_]+)$/))) {
      add('vp_' + match[1]);
    }

    if ((match = rel.match(/^zombie_villager\/type\/([a-z_]+)$/))) {
      add('zvt_' + match[1]);
    }

    if ((match = rel.match(/^zombie_villager\/profession\/([a-z_]+)$/))) {
      add('zvp_' + match[1]);
    }

    if (rel === 'zombie_villager/zombie_villager') {
      add('zombie_villager');
    }

    if (rel === 'player/wide/steve') {
      add('steve');
    }

    return [...out];
  }

  function captureEntityBase(renderer, key, aliases) {
    let base = entityBase.get(key);

    if (!base) {
      const exists = Boolean(window.ETEX && Object.prototype.hasOwnProperty.call(window.ETEX, key));

      base = {
        etexPresent: exists,
        etexValue: exists ? window.ETEX[key] : undefined,
        aliases: new Map()
      };
      entityBase.set(key, base);
    }

    for (const alias of aliases) {
      if (base.aliases.has(alias)) {
        continue;
      }

      const assetPresent = Boolean(window.ASSETS && window.ASSETS.images && Object.prototype.hasOwnProperty.call(window.ASSETS.images, alias));

      base.aliases.set(alias, {
        assetPresent,
        assetValue: assetPresent ? window.ASSETS.images[alias] : undefined,
        imagePresent: Boolean(renderer.images && Object.prototype.hasOwnProperty.call(renderer.images, alias)),
        imageValue: renderer.images ? renderer.images[alias] : undefined,
        texPresent: Boolean(renderer.entityTex && Object.prototype.hasOwnProperty.call(renderer.entityTex, alias)),
        texValue: renderer.entityTex ? renderer.entityTex[alias] : undefined
      });
    }
  }

  function clearDerivedEntityCaches(renderer) {
    const etex = renderer.entityTex || {};

    for (const key of Object.keys(etex)) {
      if (key.startsWith('@mix:') || key.startsWith('@trim:') || key.startsWith('v_') || key.startsWith('zv_')) {
        delete etex[key];
      }
    }

    const images = renderer.images || {};

    for (const key of Object.keys(images)) {
      if (key.startsWith('@mix:') || key.startsWith('@trim:')) {
        delete images[key];
      }
    }

    try {
      if (renderer._etexWait && typeof renderer._etexWait.clear === 'function') {
        renderer._etexWait.clear();
      }
    } catch {

    }
  }

  function resetEntityBase(renderer) {
    if (!entityBase.size) {
      return;
    }

    const etexMap = window.ETEX || (window.ETEX = {});
    const images = renderer.images || (renderer.images = {});
    const entityTex = renderer.entityTex || (renderer.entityTex = {});

    for (const [key, base] of entityBase) {
      if (base.etexPresent) {
        etexMap[key] = base.etexValue;
      } else {
        delete etexMap[key];
      }

      delete entityTex['@' + key];
      delete images['@' + key];

      try {
        if (renderer._etexWait && typeof renderer._etexWait.delete === 'function') {
          renderer._etexWait.delete('@' + key);
        }
      } catch {

      }

      for (const [alias, state] of base.aliases) {
        if (state.assetPresent) {
          if (window.ASSETS.images) {
            window.ASSETS.images[alias] = state.assetValue;
          }
        } else if (window.ASSETS.images) {
          delete window.ASSETS.images[alias];
        }

        if (state.imagePresent) {
          images[alias] = state.imageValue;
        } else {
          delete images[alias];
        }

        if (state.texPresent) {
          entityTex[alias] = state.texValue;
        } else {
          delete entityTex[alias];
        }
      }
    }

    clearDerivedEntityCaches(renderer);
  }

  async function applyEntityOverrides(renderer, combined) {
    resetEntityBase(renderer);

    if (!combined.size) {
      for (const url of activeUrls) {
        try {
          URL.revokeObjectURL(url);
        } catch {

        }
      }
      activeUrls = [];
      return;
    }

    const entries = [];

    for (const [key, png] of combined) {
      const rel = key.startsWith('entity/') ? key.slice(7) : key;
      const aliases = aliasesFor(renderer, key, rel);

      captureEntityBase(renderer, key, aliases);
      entries.push({ key, png, aliases });
    }

    const nextUrls = [];
    const loads = [];


    for (const entry of entries) {
      const url = URL.createObjectURL(new Blob([entry.png], { type: 'image/png' }));

      nextUrls.push(url);
      window.ETEX[entry.key] = url;

      for (const alias of entry.aliases) {
        if (window.ASSETS.images) {
          window.ASSETS.images[alias] = url;
        }

        loads.push({ alias, promise: loadImage(url).catch(() => null) });
      }
    }

    const loadedImages = await Promise.all(loads.map((load) => load.promise));


    for (let index = 0; index < loads.length; index++) {
      const image = loadedImages[index];

      if (!image) {
        continue;
      }

      const alias = loads[index].alias;

      renderer.images[alias] = image;

      if (typeof renderer.tex2D === 'function') {
        try {
          const previous = renderer.entityTex ? renderer.entityTex[alias] : null;
          const texture = renderer.tex2D(image, false);

          renderer.entityTex[alias] = texture;

          if (previous && previous !== texture) {
            try {
              renderer.gl.deleteTexture(previous);
            } catch {

            }
          }
        } catch {

        }
      }
    }

    clearDerivedEntityCaches(renderer);

    for (const url of activeUrls) {
      try {
        URL.revokeObjectURL(url);
      } catch {

      }
    }

    activeUrls = nextUrls;
  }

  async function applyPacks(packs) {
    const game = window.game;
    const renderer = game && game.renderer;

    if (!renderer || !window.ASSETS) {
      return;
    }

    const combinedTiles = new Map();
    const combinedEntities = new Map();

    for (const pack of packs) {
      try {
        const parsed = await parsePack(pack.data);

        for (const [tile, png] of parsed.tiles) {
          combinedTiles.set(tile, png);
        }

        for (const [key, png] of parsed.entities) {
          combinedEntities.set(key, png);
        }
      } catch (error) {
        console.warn('[ResourcePack] parse failed', pack && pack.name, error);
        note('导入的 ZIP 无法解析：' + String(pack && pack.name || ''));
      }
    }

    await applyTileOverrides(renderer, combinedTiles);
    await applyEntityOverrides(renderer, combinedEntities);
  }

  function pickInGame(id) {
    let finished = false;
    let focusTimer = 0;
    const input = document.createElement('input');

    input.type = 'file';
    input.accept = '.zip,application/zip';
    input.multiple = true;
    input.style.display = 'none';

    function cleanup() {
      window.removeEventListener('focus', onFocus);

      if (focusTimer) {
        clearTimeout(focusTimer);
        focusTimer = 0;
      }

      if (input.parentNode) {
        input.parentNode.removeChild(input);
      }
    }

    function finish(files, canceled) {
      if (finished) {
        return;
      }

      finished = true;
      cleanup();

      try {
        window.parent.postMessage({
          channel: CHANNEL,
          type: 'picked',
          id,
          files: files || [],
          canceled: Boolean(canceled)
        }, PARENT_ORIGIN);
      } catch {

      }
    }

    function onFocus() {
      if (focusTimer) {
        clearTimeout(focusTimer);
      }

      focusTimer = setTimeout(() => {
        focusTimer = 0;

        if (!finished && (!input.files || !input.files.length)) {
          finish([], true);
        }
      }, 500);
    }

    input.addEventListener('change', async () => {
      if (!input.files || !input.files.length) {
        return;
      }

      const files = [];

      for (const file of Array.from(input.files)) {
        try {
          files.push({ name: file.name, data: await file.arrayBuffer() });
        } catch {

        }
      }

      finish(files, false);
    });
    input.addEventListener('cancel', () => finish([], true));
    window.addEventListener('focus', onFocus);
    document.body.appendChild(input);

    try {
      input.click();
    } catch {
      finish([], true);
    }
  }

  window.addEventListener('message', (event) => {
    if (event.origin !== PARENT_ORIGIN) {
      return;
    }

    const data = event.data;

    if (!data || data.channel !== CHANNEL) {
      return;
    }

    if (data.type === 'pick') {
      pickInGame(data.id);
      return;
    }

    if (data.type !== 'state') {
      return;
    }

    gotState = true;
    const packs = Array.isArray(data.loaded)
      ? data.loaded.filter((pack) => pack && typeof pack.name === 'string' && pack.data).map((pack) => ({ name: pack.name, data: pack.data }))
      : [];

    if (ready) {
      enqueue(packs);
    } else {
      pending = packs;
    }
  });

  const bootTimer = setInterval(() => {
    if (ready || !bootReady()) {
      return;
    }

    ready = true;
    clearInterval(bootTimer);
    postHello();

    if (pending) {
      const packs = pending;

      pending = null;
      enqueue(packs);
    }
  }, 150);
})();
