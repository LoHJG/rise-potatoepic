(() => {
  'use strict';

  const GAME_ORIGIN = 'https://www.bilibilitoy.com';
  const GAME_PREFIX = '/toy/potatoepic/';
  const DB_NAME = 'rise-resourcepacks';
  const DB_VERSION = 1;
  const STORE = 'packs';
  const ORDER_KEY = 'rise.resourcepacks.loaded';
  let dbPromise = null;
  let cachedPacks = [];
  const pendingPicks = new Map();
  let pickSeq = 0;

  function findGameFrame() {
    for (const frame of document.querySelectorAll('iframe')) {
      let src = '';

      try {
        src = String(frame.src || '');
      } catch {

      }

      if (src.startsWith(GAME_ORIGIN + GAME_PREFIX)) {
        return frame;
      }
    }

    return null;
  }

  function isGameSource(source) {
    const frame = findGameFrame();

    return Boolean(frame && frame.contentWindow === source);
  }

  function openDb() {
    if (dbPromise) {
      return dbPromise;
    }

    dbPromise = new Promise((resolve, reject) => {
      let request;

      try {
        request = indexedDB.open(DB_NAME, DB_VERSION);
      } catch (error) {
        reject(error);
        return;
      }

      request.onupgradeneeded = () => {
        const db = request.result;

        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: 'name' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('indexedDB'));
    });

    return dbPromise;
  }

  async function withStore(mode, work) {
    const db = await openDb();

    return new Promise((resolve, reject) => {
      let tx;

      try {
        tx = db.transaction(STORE, mode);
      } catch (error) {
        reject(error);
        return;
      }

      const store = tx.objectStore(STORE);
      let result;

      try {
        result = work(store);
      } catch (error) {
        reject(error);
        return;
      }

      tx.oncomplete = () => resolve(result && typeof result === 'object' && 'value' in result ? result.value : result);
      tx.onerror = () => reject(tx.error || new Error('transaction'));
      tx.onabort = () => reject(tx.error || new Error('aborted'));
    });
  }

  function requestValue(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('request'));
    });
  }

  function getAllPacks() {
    return withStore('readonly', (store) => ({ value: requestValue(store.getAll()) }));
  }

  function getPackExact(name) {
    return withStore('readonly', (store) => ({ value: requestValue(store.get(name)) }));
  }

  function putPack(record) {
    return withStore('readwrite', (store) => ({ value: requestValue(store.put(record)) }));
  }

  function deletePackRecord(name) {
    return withStore('readwrite', (store) => ({ value: requestValue(store.delete(name)) }));
  }

  async function findPack(name) {
    const query = String(name === undefined || name === null ? '' : name).trim().toLowerCase();

    if (!query) {
      return null;
    }

    const packs = await getAllPacks();

    if (!Array.isArray(packs)) {
      return null;
    }

    return packs.find((pack) => String(pack && pack.name || '').toLowerCase() === query) || null;
  }

  function readLoaded() {
    try {
      const raw = JSON.parse(localStorage.getItem(ORDER_KEY) || '[]');

      if (!Array.isArray(raw)) {
        return [];
      }

      const out = [];

      for (const item of raw) {
        const name = String(item === undefined || item === null ? '' : item).trim();

        if (name && !out.some((entry) => entry.toLowerCase() === name.toLowerCase())) {
          out.push(name);
        }
      }

      return out;
    } catch {
      return [];
    }
  }

  function writeLoaded(list) {
    try {
      localStorage.setItem(ORDER_KEY, JSON.stringify(list));
    } catch {

    }
  }

  function cleanName(name) {
    return String(name === undefined || name === null ? '' : name).replace(/\.zip$/i, '').trim();
  }

  function isZip(buffer) {
    if (!(buffer instanceof ArrayBuffer) || buffer.byteLength < 4) {
      return false;
    }

    const bytes = new Uint8Array(buffer);

    return bytes[0] === 0x50 && bytes[1] === 0x4b && (
      bytes[2] === 0x03 && bytes[3] === 0x04 ||
      bytes[2] === 0x05 && bytes[3] === 0x06 ||
      bytes[2] === 0x07 && bytes[3] === 0x08
    );
  }

  async function importBuffer(fileName, buffer) {
    const name = cleanName(fileName);

    if (!name) {
      return { ok: false, error: 'empty' };
    }

    if (!(buffer instanceof ArrayBuffer)) {
      return { ok: false, error: 'notzip' };
    }

    if (!isZip(buffer)) {
      return { ok: false, error: 'notzip' };
    }

    const existing = await findPack(name);
    const finalName = existing ? existing.name : name;
    const record = {
      name: finalName,
      size: buffer.byteLength,
      importedAt: Date.now(),
      data: buffer
    };

    await putPack(record);

    const loaded = readLoaded();

    if (loaded.some((entry) => entry.toLowerCase() === finalName.toLowerCase())) {
      await syncGame();
    }

    await listPacks();

    return { ok: true, name: finalName, size: record.size };
  }

  async function importFiles(files) {
    const imported = [];
    const errors = [];
    const list = Array.from(files || []);

    for (const file of list) {
      const fallbackName = cleanName(file && file.name) || String(file && file.name || '');

      try {
        const buffer = await file.arrayBuffer();
        const result = await importBuffer(file && file.name || '', buffer);

        if (result.ok) {
          imported.push(result.name);
        } else {
          errors.push({ name: fallbackName, error: result.error || 'import' });
        }
      } catch (error) {
        errors.push({ name: fallbackName, error: String(error && error.message || error) });
      }
    }

    return { imported, errors, canceled: false };
  }

  async function importBuffers(entries) {
    const imported = [];
    const errors = [];
    const list = Array.from(entries || []);

    for (const entry of list) {
      const fileName = String(entry && entry.name || '');
      const fallbackName = cleanName(fileName) || fileName;

      try {
        const result = await importBuffer(fileName, entry && entry.data);

        if (result.ok) {
          imported.push(result.name);
        } else {
          errors.push({ name: fallbackName, error: result.error || 'import' });
        }
      } catch (error) {
        errors.push({ name: fallbackName, error: String(error && error.message || error) });
      }
    }

    return { imported, errors, canceled: false };
  }

  async function loadPack(name) {
    const pack = await findPack(name);

    if (!pack) {
      return { ok: false, error: 'notfound', name: String(name || '').trim() };
    }

    const loaded = readLoaded().filter((entry) => entry.toLowerCase() !== pack.name.toLowerCase());

    loaded.push(pack.name);
    writeLoaded(loaded);
    await syncGame();
    await listPacks();

    return { ok: true, name: pack.name, order: loaded.length };
  }

  async function unloadPack(name) {
    const pack = await findPack(name);
    const target = pack ? pack.name : String(name === undefined || name === null ? '' : name).trim();
    const loaded = readLoaded();
    const next = loaded.filter((entry) => entry.toLowerCase() !== target.toLowerCase());

    if (next.length === loaded.length) {
      return { ok: false, error: 'notfound', name: target };
    }

    writeLoaded(next);
    await syncGame();
    await listPacks();

    return { ok: true, name: target };
  }

  async function deletePack(name) {
    const pack = await findPack(name);

    if (!pack) {
      return { ok: false, error: 'notfound', name: String(name || '').trim() };
    }

    await deletePackRecord(pack.name);
    const loaded = readLoaded().filter((entry) => entry.toLowerCase() !== pack.name.toLowerCase());

    writeLoaded(loaded);
    await syncGame();
    await listPacks();

    return { ok: true, name: pack.name };
  }

  async function listPacks() {
    const packs = await getAllPacks();
    const loaded = readLoaded();
    const order = loaded.map((entry) => entry.toLowerCase());

    const result = (Array.isArray(packs) ? packs : []).map((pack) => {
      const index = order.indexOf(String(pack && pack.name || '').toLowerCase());

      return {
        name: String(pack && pack.name || ''),
        size: Number(pack && pack.size) || 0,
        importedAt: Number(pack && pack.importedAt) || 0,
        loaded: index >= 0,
        order: index >= 0 ? index + 1 : 0
      };
    }).sort((a, b) => {
      if (a.loaded !== b.loaded) {
        return a.loaded ? -1 : 1;
      }

      if (a.loaded && b.loaded) {
        return a.order - b.order;
      }

      return a.name.localeCompare(b.name);
    });

    cachedPacks = result;
    return result;
  }

  async function syncGame() {
    const frame = findGameFrame();

    if (!frame || !frame.contentWindow) {
      return;
    }

    const packs = [];

    for (const name of readLoaded()) {
      const record = await findPack(name);

      if (record && record.data) {
        packs.push({ name: record.name, data: record.data });
      }
    }

    try {
      frame.contentWindow.postMessage({
        channel: 'rise-resourcepack',
        type: 'state',
        loaded: packs
      }, GAME_ORIGIN);
    } catch {

    }
  }

  function openLocalPicker(resolve) {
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

    function finish(result) {
      if (finished) {
        return;
      }

      finished = true;
      cleanup();
      resolve(result);
    }

    function onFocus() {
      if (focusTimer) {
        clearTimeout(focusTimer);
      }

      focusTimer = setTimeout(() => {
        focusTimer = 0;

        if (!finished && (!input.files || !input.files.length)) {
          finish({ imported: [], errors: [], canceled: true });
        }
      }, 500);
    }

    input.addEventListener('change', async () => {
      if (!input.files || !input.files.length) {
        return;
      }

      const result = await importFiles(input.files);

      finish(result);
    });
    input.addEventListener('cancel', () => {
      finish({ imported: [], errors: [], canceled: true });
    });
    window.addEventListener('focus', onFocus);
    document.body.appendChild(input);

    try {
      input.click();
    } catch {
      finish({ imported: [], errors: [], canceled: true });
    }
  }

  function pickAndImport() {
    return new Promise((resolve) => {
      const frame = findGameFrame();
      const active = Boolean(window.navigator && navigator.userActivation && navigator.userActivation.isActive);

      if (!active && frame && frame.contentWindow) {
        const id = ++pickSeq;
        const timer = setTimeout(() => {
          const pending = pendingPicks.get(id);

          if (pending) {
            pendingPicks.delete(id);
            pending.resolve({ imported: [], errors: [], canceled: true });
          }
        }, 120000);

        pendingPicks.set(id, {
          resolve: (result) => {
            clearTimeout(timer);
            resolve(result);
          }
        });

        try {
          frame.contentWindow.postMessage({
            channel: 'rise-resourcepack',
            type: 'pick',
            id
          }, GAME_ORIGIN);
          return;
        } catch {
          pendingPicks.delete(id);
          clearTimeout(timer);
        }
      }

      openLocalPicker(resolve);
    });
  }

  window.addEventListener('message', (event) => {
    if (event.origin !== GAME_ORIGIN || !isGameSource(event.source)) {
      return;
    }

    const data = event.data;

    if (!data || data.channel !== 'rise-resourcepack') {
      return;
    }

    if (data.type === 'hello') {
      syncGame();
      return;
    }

    if (data.type === 'picked') {
      const pending = pendingPicks.get(data.id);

      if (!pending) {
        return;
      }

      pendingPicks.delete(data.id);

      if (data.canceled) {
        pending.resolve({ imported: [], errors: [], canceled: true });
        return;
      }

      const entries = Array.isArray(data.files)
        ? data.files.filter((file) => file && file.name && file.data).map((file) => ({ name: String(file.name), data: file.data }))
        : [];

      importBuffers(entries).then((result) => {
        pending.resolve(result);
      }).catch((error) => {
        pending.resolve({
          imported: [],
          errors: [{ name: '', error: String(error && error.message || error) }],
          canceled: false
        });
      });
    }
  });

  listPacks().catch(() => {

  });

  window.__riseResourcePacks = {
    importBuffer,
    importFiles,
    pickAndImport,
    load: loadPack,
    unload: unloadPack,
    deletePack,
    list: listPacks,
    getPacks: () => cachedPacks.slice(),
    syncGame
  };
})();
