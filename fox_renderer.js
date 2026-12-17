// =====================================================================
// fox_renderer.js — Объёмный пушистый рендер Лисёнка (Pixar-стиль + 12 масок)
// =====================================================================
(function () {
  'use strict';

  var CUSTOM_SKIN_KEY = 'mkd_fox_custom_skin_v34';
  var customImg = null;
  var customDataUrl = '';

  try {
    customDataUrl = localStorage.getItem(CUSTOM_SKIN_KEY) || '';
    if (customDataUrl) {
      customImg = new Image();
      customImg.src = customDataUrl;
    }
  } catch (e) {}

  function drawFluffyPuff(cx, x, y, r, colorMain, colorLight) {
    var gr = cx.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.1, x, y, r);
    gr.addColorStop(0, colorLight);
    gr.addColorStop(0.7, colorMain);
    gr.addColorStop(1, 'rgba(160, 60, 12, 0)');
    cx.fillStyle = gr;
    cx.beginPath();
    cx.arc(x, y, r, 0, Math.PI * 2);
    cx.fill();
  }

  function drawWheel(cx, S, t) {
    cx.save();
    cx.strokeStyle = 'rgba(180, 210, 240, 0.75)';
    cx.lineWidth = Math.max(2.5, S * 0.055);
    var R = S * 1.38;
    cx.beginPath();
    cx.arc(0, 0, R, 0, Math.PI * 2);
    cx.stroke();
    cx.beginPath();
    cx.arc(0, 0, R * 0.88, 0, Math.PI * 2);
    cx.stroke();
    for (var i = 0; i < 10; i++) {
      var a = t * 6 + (i * Math.PI * 2) / 10;
      cx.beginPath();
      cx.moveTo(Math.cos(a) * R * 0.88, Math.sin(a) * R * 0.88);
      cx.lineTo(Math.cos(a) * R, Math.sin(a) * R);
      cx.stroke();
    }
    cx.restore();
  }

  function drawBackpack(cx, S) {
    cx.save();
    cx.fillStyle = '#3b6e52';
    cx.strokeStyle = '#1e3d2b';
    cx.lineWidth = Math.max(1.5, S * 0.03);
    cx.beginPath();
    if (cx.roundRect) cx.roundRect(-S * 0.68, -S * 0.08, S * 0.34, S * 0.56, S * 0.12);
    else cx.rect(-S * 0.68, -S * 0.08, S * 0.34, S * 0.56);
    cx.fill();
    cx.stroke();
    cx.fillStyle = '#c89b54';
    cx.fillRect(-S * 0.64, S * 0.12, S * 0.26, S * 0.08);
    cx.restore();
  }

  function drawVolumeTail(cx, S, tailSwing, detail) {
    cx.save();
    cx.translate(S * 0.38, S * 0.32);
    cx.rotate(tailSwing * 0.45);
    var puffs = detail >= 3 ? 6 : 3;
    for (var i = 0; i < puffs; i++) {
      var k = i / (puffs - 1 || 1);
      var px = k * S * 1.05;
      var py = -k * k * S * 0.65;
      var pr = S * (0.24 + Math.sin(k * Math.PI) * 0.22);
      if (k > 0.72) {
        drawFluffyPuff(cx, px, py, pr, '#fff3e0', '#ffffff');
      } else {
        drawFluffyPuff(cx, px, py, pr, '#e26a1e', '#ff9b42');
      }
    }
    cx.restore();
  }

  function drawHeroCostume(cx, S, mask, helmetOn, t) {
    if (helmetOn) {
      cx.strokeStyle = '#ffd24d';
      cx.lineWidth = Math.max(2.5, S * 0.05);
      cx.beginPath();
      cx.arc(0, -S * 0.52, S * 0.74, Math.PI, 0);
      cx.stroke();
      cx.fillStyle = 'rgba(255, 210, 77, 0.28)';
      cx.fill();
      return;
    }
    if (mask === 'elf') {
      // Длинные светлые локоны Леголаса + серебристый венец + лук за спиной
      cx.strokeStyle = '#6b4226';
      cx.lineWidth = Math.max(2, S * 0.045);
      cx.beginPath();
      cx.arc(-S * 0.45, 0, S * 0.85, -0.7, 0.8);
      cx.stroke();
      cx.fillStyle = '#f7e596';
      cx.beginPath();
      cx.ellipse(-S * 0.48, -S * 0.35, S * 0.14, S * 0.55, 0.18, 0, Math.PI * 2);
      cx.ellipse(S * 0.48, -S * 0.35, S * 0.14, S * 0.55, -0.18, 0, Math.PI * 2);
      cx.fill();
      cx.strokeStyle = '#d8f3ff';
      cx.lineWidth = Math.max(2, S * 0.04);
      cx.beginPath();
      cx.moveTo(-S * 0.45, -S * 0.78);
      cx.quadraticCurveTo(0, -S * 0.66, S * 0.45, -S * 0.78);
      cx.stroke();
    } else if (mask === 'fairytale') {
      // Волшебный колпак Баюна со звёздочками
      cx.fillStyle = '#3b2885';
      cx.beginPath();
      cx.moveTo(-S * 0.48, -S * 0.85);
      cx.quadraticCurveTo(S * 0.1, -S * 1.55, S * 0.45, -S * 1.35);
      cx.lineTo(S * 0.48, -S * 0.85);
      cx.closePath();
      cx.fill();
      cx.fillStyle = '#ffd24d';
      cx.beginPath();
      cx.arc(S * 0.45, -S * 1.35, S * 0.09, 0, Math.PI * 2);
      cx.fill();
    } else if (mask === 'hooligan') {
      // Тёмные очки набок + косуха
      cx.fillStyle = '#14141c';
      cx.beginPath();
      cx.roundRect ? cx.roundRect(-S * 0.44, -S * 0.66, S * 0.38, S * 0.17, 5) : cx.rect(-S * 0.44, -S * 0.66, S * 0.38, S * 0.17);
      cx.roundRect ? cx.roundRect(S * 0.06, -S * 0.66, S * 0.38, S * 0.17, 5) : cx.rect(S * 0.06, -S * 0.66, S * 0.38, S * 0.17);
      cx.fill();
      cx.strokeStyle = '#ff4d6d';
      cx.lineWidth = 1.5;
      cx.stroke();
    } else if (mask === 'oldrus') {
      // Объёмная шапка Мономаха с меховой опушкой
      drawFluffyPuff(cx, 0, -S * 0.94, S * 0.36, '#8a1c1c', '#c92a2a');
      drawFluffyPuff(cx, -S * 0.25, -S * 0.84, S * 0.16, '#5c3a21', '#8c5a32');
      drawFluffyPuff(cx, S * 0.25, -S * 0.84, S * 0.16, '#5c3a21', '#8c5a32');
      drawFluffyPuff(cx, 0, -S * 0.84, S * 0.18, '#5c3a21', '#8c5a32');
    } else if (mask === 'warrant') {
      cx.fillStyle = '#2d5a27';
      cx.beginPath();
      cx.ellipse(0, -S * 0.94, S * 0.52, S * 0.18, -0.1, 0, Math.PI * 2);
      cx.fill();
    } else if (mask === 'light') {
      cx.fillStyle = '#181828';
      cx.fillRect(-S * 0.3, -S * 1.28, S * 0.6, S * 0.36);
      cx.fillRect(-S * 0.48, -S * 0.94, S * 0.96, S * 0.07);
    } else if (mask === 'village') {
      cx.fillStyle = '#e6c15c';
      cx.beginPath();
      cx.ellipse(0, -S * 0.92, S * 0.68, S * 0.14, 0, 0, Math.PI * 2);
      cx.fill();
      cx.beginPath();
      cx.arc(0, -S * 0.94, S * 0.32, Math.PI, 0);
      cx.fill();
    }
  }
  function drawStickman(cx, S, bobY, tailSwing) {
    cx.strokeStyle = '#ff9838';
    cx.lineWidth = Math.max(2, S * 0.07);
    cx.lineCap = 'round';
    cx.beginPath();
    cx.moveTo(0, -S * 0.1 + bobY); cx.lineTo(0, S * 0.45 + bobY);
    cx.moveTo(0, S * 0.45 + bobY); cx.lineTo(-S * 0.25, S * 0.75 + bobY);
    cx.moveTo(0, S * 0.45 + bobY); cx.lineTo(S * 0.25, S * 0.75 + bobY);
    cx.moveTo(0, S * 0.1 + bobY); cx.lineTo(-S * 0.3, S * 0.3 + bobY);
    cx.moveTo(0, S * 0.1 + bobY); cx.lineTo(S * 0.3, S * 0.3 + bobY);
    cx.moveTo(0, S * 0.4 + bobY);
    cx.quadraticCurveTo(S * 0.6, S * 0.2 + tailSwing, S * 0.9, -S * 0.2 + tailSwing);
    cx.stroke();
    cx.beginPath();
    cx.arc(0, -S * 0.45 + bobY, S * 0.35, 0, Math.PI * 2);
    cx.moveTo(-S * 0.25, -S * 0.7 + bobY); cx.lineTo(-S * 0.35, -S * 1.05 + bobY); cx.lineTo(-S * 0.05, -S * 0.78 + bobY);
    cx.moveTo(S * 0.25, -S * 0.7 + bobY); cx.lineTo(S * 0.35, -S * 1.05 + bobY); cx.lineTo(S * 0.05, -S * 0.78 + bobY);
    cx.stroke();
  }

  function drawPixelFox(cx, S, bobY, tailSwing, fox) {
    var p = Math.max(4, Math.round(S * 0.11));
    function px(gx, gy, w, h, col) {
      cx.fillStyle = col;
      cx.fillRect(Math.round(gx * p), Math.round(gy * p + bobY), Math.round(w * p), Math.round(h * p));
    }
    var ty = Math.round(tailSwing / p);
    px(3, -1 + ty, 3, 3, '#e2702a');
    px(5, -2 + ty, 2, 2, '#fff3e0');
    px(-3, 0, 6, 4, '#e2702a');
    px(-2, 1, 4, 3, '#ffe9d2');
    px(-3, 4, 2, 2, '#4a1f08');
    px(1, 4, 2, 2, '#4a1f08');
    px(-4, -5, 8, 5, '#e2702a');
    px(-4, -8, 2, 3, '#e2702a');
    px(2, -8, 2, 3, '#e2702a');
    px(-3, -2, 6, 2, '#ffe9d2');
    var ex = Math.round(fox.lookX);
    px(-2 + ex, -4, 1, 1, '#1a0d02');
    px(1 + ex, -4, 1, 1, '#1a0d02');
    px(0 + ex, -2, 1, 1, '#1a0d02');
  }

  function drawVolumePixarFox(cx, S, bobY, tailSwing, fox, cfg, t) {
    var detail = cfg.detail || 3;
    var emo = fox.emotion || 'радость';
    var isSad = emo === 'обида';
    var isWalk = emo === 'прогулка';
    var isWheel = emo === 'колесо' || fox.helmetOn;
    var isPrank = emo === 'шалость' || cfg.mask === 'hooligan';
    var isHappy = emo === 'восторг' || emo === 'радость';

    if (isWheel) drawWheel(cx, S, t);

    cx.save();
    cx.translate(0, bobY);

    if (isWalk) drawBackpack(cx, S);
    drawVolumeTail(cx, S, tailSwing, detail);

    // Объёмное туловище со светотенью
    var bodyGr = cx.createRadialGradient(-S * 0.15, S * 0.05, S * 0.05, 0, S * 0.18, S * 0.65);
    bodyGr.addColorStop(0, '#ff9e44');
    bodyGr.addColorStop(0.65, '#e26a1e');
    bodyGr.addColorStop(1, '#9e3d08');
    cx.fillStyle = bodyGr;
    cx.beginPath();
    cx.ellipse(0, S * 0.18, S * 0.56, S * 0.46, 0, 0, Math.PI * 2);
    cx.fill();

    // Пушистая грудка
    drawFluffyPuff(cx, 0, S * 0.25, S * 0.34, '#ffecd6', '#ffffff');

    // Лапки (в колесе быстро бегут!)
    var legRun = isWheel ? Math.sin(t * 22) * S * 0.14 : 0;
    cx.fillStyle = '#3b1906';
    cx.beginPath();
    cx.ellipse(-S * 0.23, S * 0.58 + legRun, S * 0.14, S * 0.09, 0, 0, Math.PI * 2);
    cx.ellipse(S * 0.23, S * 0.58 - legRun, S * 0.14, S * 0.09, 0, 0, Math.PI * 2);
    cx.fill();

    // Уши (опускаются при обиде, длиннее у Эльфа)
    var earDrop = isSad ? 0.32 : 0;
    var earLen = cfg.mask === 'elf' ? S * 1.48 : S * 1.32;
    [-1, 1].forEach(function (side) {
      cx.save();
      cx.translate(side * S * 0.35, -S * 0.72);
      cx.rotate(side * earDrop);
      cx.fillStyle = '#e26a1e';
      cx.beginPath();
      cx.moveTo(-side * S * 0.16, 0);
      cx.lineTo(side * S * 0.48, -earLen * 0.52);
      cx.lineTo(side * S * 0.26, S * 0.1);
      cx.closePath();
      cx.fill();
      cx.fillStyle = '#3d1906';
      cx.beginPath();
      cx.moveTo(-side * S * 0.06, -S * 0.04);
      cx.lineTo(side * S * 0.36, -earLen * 0.42);
      cx.lineTo(side * S * 0.2, S * 0.04);
      cx.closePath();
      cx.fill();
      cx.restore();
    });

    // Объёмная голова + пушистые щёчки
    var headGr = cx.createRadialGradient(-S * 0.18, -S * 0.68, S * 0.08, 0, -S * 0.52, S * 0.68);
    headGr.addColorStop(0, '#ffa852');
    headGr.addColorStop(0.65, '#e26a1e');
    headGr.addColorStop(1, '#9e3d08');
    cx.fillStyle = headGr;
    cx.beginPath();
    cx.ellipse(0, -S * 0.52, S * 0.62, S * 0.48, 0, 0, Math.PI * 2);
    cx.fill();

    // Белые пушистые щёчки и мордочка
    drawFluffyPuff(cx, -S * 0.28, -S * 0.38, S * 0.24, '#ffe9d2', '#ffffff');
    drawFluffyPuff(cx, S * 0.28, -S * 0.38, S * 0.24, '#ffe9d2', '#ffffff');
    drawFluffyPuff(cx, 0, -S * 0.34, S * 0.28, '#ffe9d2', '#ffffff');

    // Стеклянные глаза-линзы + брови
    var ex = fox.lookX * S * 0.08, ey = fox.lookY * S * 0.05;
    var eyeY = -S * 0.56, eyeDX = S * 0.23;
    var eyeR = fox.bigEyes ? S * 0.14 : S * 0.105;

    [-1, 1].forEach(function (side) {
      var bx = side * eyeDX + ex;
      // Бровь (хмурится при обиде)
      cx.strokeStyle = '#5c2406';
      cx.lineWidth = Math.max(2, S * 0.04);
      cx.beginPath();
      var browTilt = isSad ? -side * S * 0.06 : side * S * 0.03;
      cx.moveTo(bx - S * 0.11, eyeY - S * 0.16 - browTilt);
      cx.lineTo(bx + S * 0.11, eyeY - S * 0.16 + browTilt);
      cx.stroke();

      if (fox.blink > 0 || isWalk) {
        cx.strokeStyle = '#2b1104';
        cx.lineWidth = Math.max(2, S * 0.045);
        cx.beginPath();
        cx.arc(bx, eyeY + ey, eyeR * 0.85, isWalk ? Math.PI : 0.1, isWalk ? 0 : Math.PI - 0.1);
        cx.stroke();
      } else {
        // Радужка + зрачок + двойной блик
        cx.fillStyle = '#3b1c08';
        cx.beginPath();
        cx.arc(bx, eyeY + ey, eyeR, 0, Math.PI * 2);
        cx.fill();
        cx.fillStyle = '#d97724';
        cx.beginPath();
        cx.arc(bx, eyeY + ey + eyeR * 0.15, eyeR * 0.65, 0, Math.PI * 2);
        cx.fill();
        cx.fillStyle = '#110702';
        cx.beginPath();
        cx.arc(bx, eyeY + ey, eyeR * 0.48, 0, Math.PI * 2);
        cx.fill();
        cx.fillStyle = '#ffffff';
        cx.beginPath();
        cx.arc(bx - eyeR * 0.32, eyeY + ey - eyeR * 0.32, eyeR * 0.32, 0, Math.PI * 2);
        cx.arc(bx + eyeR * 0.25, eyeY + ey + eyeR * 0.25, eyeR * 0.14, 0, Math.PI * 2);
        cx.fill();
      }
    });

    // Блестящий носик
    cx.fillStyle = '#1a0d02';
    cx.beginPath();
    cx.ellipse(ex, -S * 0.40, S * 0.08, S * 0.055, 0, 0, Math.PI * 2);
    cx.fill();
    cx.fillStyle = 'rgba(255,255,255,0.65)';
    cx.beginPath();
    cx.arc(ex - S * 0.025, -S * 0.415, S * 0.022, 0, Math.PI * 2);
    cx.fill();

    // Живой рот: улыбка с зубками / высунутый язык / грустная дуга
    var mouthY = -S * 0.26;
    if (isPrank || isWheel) {
      // Высунутый розовый язычок
      cx.fillStyle = '#ff5c8a';
      cx.beginPath();
      cx.ellipse(ex + S * 0.03, mouthY + S * 0.06, S * 0.085, S * 0.11, 0.15, 0, Math.PI * 2);
      cx.fill();
      cx.strokeStyle = '#c92a58';
      cx.lineWidth = 1.2;
      cx.beginPath();
      cx.moveTo(ex + S * 0.03, mouthY);
      cx.lineTo(ex + S * 0.04, mouthY + S * 0.12);
      cx.stroke();
    } else if (isHappy && detail >= 2) {
      // Широкая улыбка с белыми зубками
      cx.fillStyle = '#6e1423';
      cx.beginPath();
      cx.arc(ex, mouthY - S * 0.02, S * 0.16, 0, Math.PI);
      cx.fill();
      cx.fillStyle = '#ffffff';
      cx.fillRect(ex - S * 0.11, mouthY - S * 0.02, S * 0.22, S * 0.045);
    } else if (isSad) {
      cx.strokeStyle = '#4a1f08';
      cx.lineWidth = Math.max(1.8, S * 0.035);
      cx.beginPath();
      cx.arc(ex, mouthY + S * 0.08, S * 0.12, Math.PI + 0.3, -0.3);
      cx.stroke();
    }

    drawHeroCostume(cx, S, cfg.mask, fox.helmetOn, t);
    cx.restore();
  }

  var FoxRenderer = {
    setCustomSkinDataUrl: function (dataUrl) {
      customDataUrl = dataUrl || '';
      try { localStorage.setItem(CUSTOM_SKIN_KEY, customDataUrl); } catch (e) {}
      if (customDataUrl) {
        customImg = new Image();
        customImg.src = customDataUrl;
      } else {
        customImg = null;
      }
    },

    hasCustomSkin: function () {
      return !!customImg;
    },

    draw: function (cx, W, H, fox, cfg, t) {
      if (cfg.foxHidden) return;
      var fx = fox.x * W, fy = fox.y * H;
      var S = Math.min(W, H) / 8.2;
      var bobY = Math.sin(fox.bob) * S * 0.045;
      var tailSwing = Math.sin(fox.tailA) * S * 0.35;

      cx.save();
      cx.translate(fx, fy);

      if (customImg && customImg.complete && customImg.naturalWidth > 0) {
        cx.translate(0, bobY);
        var imgS = S * 2.5;
        cx.drawImage(customImg, -imgS / 2, -imgS * 0.72, imgS, imgS);
      } else if (cfg.style === 0) {
        drawStickman(cx, S, bobY, tailSwing);
      } else if (cfg.style === 1) {
        drawPixelFox(cx, S, bobY, tailSwing, fox);
      } else {
        drawVolumePixarFox(cx, S, bobY, tailSwing, fox, cfg, t);
      }
      cx.restore();

      if (fox.phraseT > 0 && fox.phrase) {
        cx.save();
        var fSize = Math.max(12, Math.round(S * 0.25));
        cx.font = fSize + 'px system-ui, sans-serif';
        var text = fox.phrase.length > 54 ? fox.phrase.slice(0, 52) + '…' : fox.phrase;
        var tw = cx.measureText(text).width + 20;
        var px = Math.min(Math.max(fx - tw / 2, 8), W - tw - 8);
        var py = Math.max(fy - S * 1.98, 118);
        cx.fillStyle = 'rgba(18, 16, 38, 0.92)';
        cx.strokeStyle = '#ffb347';
        cx.lineWidth = 1.5;
        cx.beginPath();
        if (cx.roundRect) cx.roundRect(px, py, tw, 28, 9);
        else cx.rect(px, py, tw, 28);
        cx.fill();
        cx.stroke();
        cx.fillStyle = '#ffe9d2';
        cx.fillText(text, px + 10, py + 19);
        cx.restore();
      }
    }
  };

  window.FoxRenderer = FoxRenderer;
})();
// END_OF_FOX_RENDERER_JS_V34_9_OK
