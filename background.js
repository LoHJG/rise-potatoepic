'use strict';

importScripts('/extension/protocol.js');

const Protocol = globalThis.RiseProtocol;

async function toggleForTab(tab) {
  if (!Protocol || !tab?.id) {
    return;
  }

  try {
    await chrome.tabs.sendMessage(
      tab.id,
      Protocol.extensionMessage(Protocol.MESSAGES.TOGGLE)
    );
  } catch {

  }
}

if (Protocol) {
  chrome.action.onClicked.addListener((tab) => {
    toggleForTab(tab);
  });
}

const POTATO_WS_PORT = 'rise-potato-ws';

function encodeBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunk = 32768;
  let binary = '';

  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }

  return btoa(binary);
}

function decodeBase64(text) {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return bytes.buffer;
}

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== POTATO_WS_PORT) {
    return;
  }

  let socket = null;
  let disposed = false;
  let closeSent = false;

  const send = (message) => {
    if (disposed) {
      return;
    }

    try {
      port.postMessage(message);
    } catch {

    }
  };

  const sendClose = (code, reason) => {
    if (closeSent) {
      return;
    }

    closeSent = true;
    send({ type: 'close', code: Number(code) || 1006, reason: String(reason || '') });
  };

  port.onMessage.addListener((message) => {
    if (!message || typeof message !== 'object') {
      return;
    }

    if (message.type === 'open') {
      if (socket) {
        return;
      }

      const url = String(message.url || '');

      if (!/^wss?:\/\//i.test(url)) {
        send({ type: 'error' });
        sendClose(1006, '');
        return;
      }

      try {
        const ws = new WebSocket(url);
        ws.binaryType = 'arraybuffer';
        socket = ws;

        ws.onopen = () => {
          if (socket === ws) {
            send({ type: 'open' });
          }
        };

        ws.onmessage = (event) => {
          if (socket !== ws) {
            return;
          }

          const data = event.data;

          if (typeof data === 'string') {
            send({ type: 'message', data });
            return;
          }

          if (data instanceof ArrayBuffer) {
            send({ type: 'binary', data: encodeBase64(data) });
            return;
          }

          if (data && typeof data.arrayBuffer === 'function') {
            data.arrayBuffer().then((buffer) => {
              if (socket === ws) {
                send({ type: 'binary', data: encodeBase64(buffer) });
              }
            }).catch(() => {

            });
          }
        };

        ws.onerror = () => {
          if (socket === ws) {
            send({ type: 'error' });
          }
        };

        ws.onclose = (event) => {
          if (socket === ws) {
            socket = null;
          }

          sendClose(event.code, event.reason);
        };
      } catch {
        send({ type: 'error' });
        sendClose(1006, '');
      }

      return;
    }

    if (message.type === 'send') {
      if (socket && socket.readyState === WebSocket.OPEN) {
        try {
          socket.send(String(message.data ?? ''));
        } catch {

        }
      }

      return;
    }

    if (message.type === 'send-binary') {
      if (socket && socket.readyState === WebSocket.OPEN && typeof message.data === 'string') {
        try {
          socket.send(decodeBase64(message.data));
        } catch {

        }
      }

      return;
    }

    if (message.type === 'close') {
      if (socket) {
        const ws = socket;
        socket = null;

        try {
          ws.close(Number(message.code) || 1000, String(message.reason || ''));
        } catch {
          sendClose(1006, '');
        }
      } else {
        sendClose(1000, '');
      }
    }
  });

  port.onDisconnect.addListener(() => {
    disposed = true;

    if (socket) {
      const ws = socket;
      socket = null;

      try {
        ws.close();
      } catch {

      }
    }
  });
});
