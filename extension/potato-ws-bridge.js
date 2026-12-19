(() => {
  'use strict';

  const CHANNEL = 'rise-potato-ws';
  const ORIGIN = window.location.origin;
  const sockets = new Map();

  function post(id, message) {
    try {
      window.postMessage(
        Object.assign({ channel: CHANNEL, dir: 'to-page', id }, message),
        ORIGIN
      );
    } catch {

    }
  }

  function decodeBase64(text) {
    const binary = atob(String(text || ''));
    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    return bytes.buffer;
  }

  function forwardBinary(id, base64) {
    const buffer = decodeBase64(base64);

    try {
      window.postMessage(
        { channel: CHANNEL, dir: 'to-page', id, op: 'message', binary: true, data: buffer },
        ORIGIN,
        [buffer]
      );
    } catch {
      try {
        const copy = decodeBase64(base64);
        window.postMessage(
          { channel: CHANNEL, dir: 'to-page', id, op: 'message', binary: true, data: copy },
          ORIGIN
        );
      } catch {

      }
    }
  }

  window.addEventListener('message', (event) => {
    if (event.source !== window || event.origin !== ORIGIN) {
      return;
    }

    const data = event.data;

    if (!data || typeof data !== 'object' || data.channel !== CHANNEL || data.dir !== 'to-ext') {
      return;
    }

    const id = String(data.id || '');

    if (!id) {
      return;
    }

    if (data.op === 'open') {
      if (sockets.has(id)) {
        return;
      }

      let port;

      try {
        port = chrome.runtime.connect({ name: CHANNEL });
      } catch {
        post(id, { op: 'error' });
        post(id, { op: 'close', code: 1006, reason: '' });
        return;
      }

      const entry = { port, closed: false, disconnected: false };
      sockets.set(id, entry);

      const finish = (message) => {
        if (entry.closed) {
          return;
        }

        entry.closed = true;
        sockets.delete(id);
        post(id, message);

        if (!entry.disconnected) {
          entry.disconnected = true;

          try {
            port.disconnect();
          } catch {

          }
        }
      };

      port.onMessage.addListener((message) => {
        if (!message || typeof message !== 'object') {
          return;
        }

        if (message.type === 'open') {
          post(id, { op: 'open' });
          return;
        }

        if (message.type === 'message') {
          post(id, { op: 'message', binary: false, data: String(message.data ?? '') });
          return;
        }

        if (message.type === 'binary') {
          forwardBinary(id, message.data);
          return;
        }

        if (message.type === 'error') {
          post(id, { op: 'error' });
          return;
        }

        if (message.type === 'close') {
          finish({
            op: 'close',
            code: Number(message.code) || 1006,
            reason: String(message.reason || '')
          });
        }
      });

      port.onDisconnect.addListener(() => {
        entry.disconnected = true;

        if (!entry.closed) {
          entry.closed = true;
          sockets.delete(id);
          post(id, { op: 'close', code: 1006, reason: '' });
        }
      });

      port.postMessage({ type: 'open', url: String(data.url || '') });
      return;
    }

    const entry = sockets.get(id);

    if (!entry || entry.closed) {
      return;
    }

    if (data.op === 'send') {
      entry.port.postMessage({ type: 'send', data: String(data.data ?? '') });
      return;
    }

    if (data.op === 'send-binary') {
      entry.port.postMessage({ type: 'send-binary', data: String(data.data || '') });
      return;
    }

    if (data.op === 'close') {
      entry.port.postMessage({
        type: 'close',
        code: Number(data.code) || 1000,
        reason: String(data.reason || '')
      });
    }
  });

})();
