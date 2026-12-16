(() => {
  'use strict';

  const ELEMENTS = ['Keystrokes', 'TargetInfo', 'FPSCounter', 'BPSCounter'];
  const IMGUI = new Set(['Keystrokes', 'TargetInfo', 'FPSCounter', 'BPSCounter']);
  const DEFAULTS = {
    Keystrokes: { x: 100, y: 100, w: 144, h: 144 },
    TargetInfo: { x: 200, y: 200, w: 260, h: 96 },
    FPSCounter: { x: 200, y: 200, w: 90, h: 42 },
    BPSCounter: { x: 200, y: 246, w: 120, h: 42 }
  };

  if (RISE_GAME === 'potatoepic') {
    ELEMENTS.push('TargetHUD');
  }
  let snap = 0;
  let drag = null;
  let wasDragging = false;

  function setEditorState(active) {
    if (S.hudEditor === active) {
      return;
    }

    S.hudEditor = active;

    if (active) {
      S.open = false;
      S.down = [false, false, false];
      S.clicked = [false, false, false];
    } else {
      drag = null;
      wasDragging = false;
    }

    document.dispatchEvent(new Event('rise:hud-editor'));
  }

  function ensureElements() {
    if (!HUD_ELEMENTS.Keystrokes) {
      hudElement('Keystrokes', 100, 100, 144, 144);
    }

    if (!HUD_ELEMENTS.TargetInfo) {
      hudElement('TargetInfo', 200, 200, 260, 96);
    }

    if (ELEMENTS.includes('TargetHUD') && !HUD_ELEMENTS.TargetHUD) {
      hudElement('TargetHUD', 380, 463, 240, 74);
    }

    if (!HUD_ELEMENTS.FPSCounter) {
      hudElement('FPSCounter', 200, 200, 60, 21);
    }

    if (!HUD_ELEMENTS.BPSCounter) {
      hudElement('BPSCounter', 200, 226, 70, 21);
    }
  }

  function syncImguiElements(rects) {
    const scale = K || 1;

    for (const name of ELEMENTS) {
      if (!IMGUI.has(name)) {
        continue;
      }

      const element = HUD_ELEMENTS[name];

      if (!element) {
        continue;
      }

      if (drag && drag.name === name) {
        continue;
      }

      const base = DEFAULTS[name];
      const layout = HUD_LAYOUT[name] || base;
      const rect = rects ? rects[name] : null;
      const w = rect && Number(rect.w) > 0 ? Number(rect.w) : base.w;
      const h = rect && Number(rect.h) > 0 ? Number(rect.h) : base.h;

      element.x = (Number(layout.x) || 0) / scale;
      element.y = (Number(layout.y) || 0) / scale;
      element.w = w / scale;
      element.h = h / scale;
    }
  }

  function drawBox(name, element, active) {
    const color = active ? themed(0) : [255, 255, 255];
    const alpha = active ? 0.9 : 0.55;

    ctx.strokeStyle = rgb(color, alpha);
    ctx.lineWidth = 1;
    ctx.strokeRect(element.x, element.y, element.w, element.h);

    setFont(14, false);
    ctx.fillStyle = rgb(color, alpha);
    ctx.fillText(name, element.x + 4, element.y + 4);
  }

  function draw(dt) {
    const module = getMod('HUD Editor');
    const active = Boolean(module?.on);

    if (active !== S.hudEditor) {
      setEditorState(active);
    }

    if (!active) {
      return;
    }

    ensureElements();

    const rects = window.__riseBridge?.getHudRects ? window.__riseBridge.getHudRects() : null;

    syncImguiElements(rects);

    ctx.save();
    ctx.scale(K, K);
    const AW = W / K;
    const AH = H / K;
    const mx = S.mx / K;
    const my = S.my / K;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(0, 0, AW, AH);

    if (snap > 0) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();

      for (let x = 0; x <= AW; x += snap) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, AH);
      }

      for (let y = 0; y <= AH; y += snap) {
        ctx.moveTo(0, y);
        ctx.lineTo(AW, y);
      }

      ctx.stroke();
    }

    if (S.clicked[0] && !drag) {
      for (const name of ELEMENTS) {
        const element = HUD_ELEMENTS[name];

        if (
          element &&
          mx >= element.x &&
          mx <= element.x + element.w &&
          my >= element.y &&
          my <= element.y + element.h
        ) {
          drag = {
            name,
            dx: mx - element.x,
            dy: my - element.y
          };
          wasDragging = true;
          break;
        }
      }
    }

    if (drag && S.down[0]) {
      const element = HUD_ELEMENTS[drag.name];

      if (element) {
        let x = mx - drag.dx;
        let y = my - drag.dy;

        if (snap > 0) {
          x = Math.round(x / snap) * snap;
          y = Math.round(y / snap) * snap;
        }

        element.x = clamp(x, 0, Math.max(0, AW - element.w));
        element.y = clamp(y, 0, Math.max(0, AH - element.h));

        if (IMGUI.has(drag.name)) {
          HUD_LAYOUT[drag.name] = { x: element.x * K, y: element.y * K };
        } else {
          HUD_LAYOUT[drag.name] = { x: element.x, y: element.y };
        }
      }
    } else if (drag && !S.down[0]) {
      drag = null;
    }

    if (!S.down[0] && wasDragging) {
      hudSave();
      wasDragging = false;
    }

    for (const name of ELEMENTS) {
      const element = HUD_ELEMENTS[name];

      if (element) {
        drawBox(name, element, drag?.name === name);
      }
    }

    setFont(18, true);
    ctx.textAlign = 'center';
    ctx.fillStyle = rgb([255, 255, 255], 0.9);
    ctx.fillText('HUD EDITOR', AW / 2, 24);

    setFont(13, false);
    ctx.fillStyle = rgb([255, 255, 255], 0.6);
    ctx.fillText(`Snap: ${snap}px  •  Drag elements  •  TAB snap  •  ESC exit`, AW / 2, 44);
    ctx.restore();
  }

  window.addEventListener('keydown', (event) => {
    if (!getMod('HUD Editor')?.on) {
      return;
    }

    if (event.key === 'Tab') {
      event.preventDefault();
      event.stopImmediatePropagation();

      if (event.shiftKey) {
        snap = snap <= 0 ? 100 : snap - 5;
      } else {
        snap += 5;

        if (snap > 100) {
          snap = 0;
        }
      }

      return;
    }

    if (event.key === 'Shift' && event.code === 'ShiftRight') {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      setModuleOn(getMod('HUD Editor'), false);
    }
  }, true);

  register({
    name: 'HUD Editor',
    desc: 'Shows the hud editor on screen',
    cat: 'Visual',
    nm: { l: 'hudeditor', ls: 'hud editor', n: 'HudEditor', ns: 'Hud Editor' },
    disp: '',
    settings: [],
    renderOrder: 20,
    onRender: draw,
    onEnable() {}
  });
})();
