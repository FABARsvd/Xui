// =====================================================================
// stars_engine.js — 36-цветные AMOLED звёзды, 11 ползунков, вода, музыка · v34.9
// =====================================================================
(function () {
  'use strict';

  var STEPS = new Array(
    { name: 'Малыш (60)', count: 60 },
    { name: 'Стайка (220)', count: 220 },
    { name: 'Городок (650)', count: 650 },
    { name: 'ВСЁ НЕБО (1600)', count: 1600 },
    { name: 'МЛЕЧНЫЙ ПУТЬ (3500)', count: 3500 }
  );

  var SPRITES = new Array();
  for (var sh = 0; sh < 36; sh++) {
    var c = document.createElement('canvas');
    c.width = c.height = 64;
    var g = c.getContext('2d');
    var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(0.28, 'hsla(' + (sh * 10) + ',100%,68%,1)');
    gr.addColorStop(0.6, 'hsla(' + (sh * 10) + ',100%,50%,0.45)');
    gr.addColorStop(1, 'hsla(' + (sh * 10) + ',100%,50%,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    SPRITES.push(c);
  }

  var params = {
    starsIdx: 2,
    size: 0.6,
    briIdle: 0.65,
    briPeak: 1.0,
    sensBri: 1.8,
    sensSize: 1.6,
    sensEq: 1.8,
    gravity: 1.0,
    weight: 1.2,
    touchForce: 1.5,
    scatterSpeed: 1.0,
    gyroOn: true
  };

  var stars = new Array();
  var W = 800, H = 600, DPR = 1;

  // Прямой аудиоанализатор (Микрофон + Встроенный DTS Плеер)
  var actx = null, anl = null, micStream = null, playerSrc = null;
  var audioOn = false, timeData = null, freqData = null;
  var normLvl = 0, peakHold = 0.05;
  var bandE = new Array(0, 0, 0, 0, 0, 0);

  function ensureAudio() {
    if (!actx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      actx = new AC();
      anl = actx.createAnalyser();
      anl.fftSize = 512;
      timeData = new Uint8Array(anl.fftSize);
      freqData = new Uint8Array(anl.frequencyBinCount);
    }
    if (actx.state === 'suspended') actx.resume();
    return true;
  }

  function readAudioFrame() {
    if (!anl || !audioOn) {
      normLvl *= 0.9;
      for (var b = 0; b < 6; b++) bandE[b] *= 0.9;
      return;
    }
    anl.getByteTimeDomainData(timeData);
    var sum = 0;
    for (var i = 0; i < timeData.length; i++) {
      var d = (timeData[i] - 128) / 128;
      sum += d * d;
    }
    var rms = Math.min(1, Math.sqrt(sum / timeData.length) * 6.5);
    anl.getByteFrequencyData(freqData);

    var loA = new Array(1, 5, 14, 32, 70, 140);
    var hiA = new Array(5, 14, 32, 70, 140, 240);
    for (var b = 0; b < 6; b++) {
      var e = 0;
      for (var k = loA[b]; k < hiA[b]; k++) e += freqData[k];
      bandE[b] = e / (hiA[b] - loA[b]) / 255;
    }
    var cur = Math.max(rms, bandE[0] * 1.1);
    peakHold = Math.max(cur, peakHold * 0.992);
    if (peakHold < 0.03) peakHold = 0.03;
    normLvl = Math.min(1.5, cur / peakHold);
    for (var j = 0; j < 6; j++) bandE[j] = Math.min(1.5, bandE[j] / peakHold);
  }

  function buildStars() {
    stars = new Array();
    var step = STEPS[params.starsIdx] || STEPS[2];
    for (var i = 0; i < step.count; i++) {
      var sh = Math.floor(Math.random() * 36);
      var z = 0.25 + Math.random() * 1.55; // глубина 3D-пространства
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        z: z,
        vx: 0,
        vy: 0,
        r: (0.6 + Math.random() * 1.9) * DPR * z,
        h: sh,
        bi: sh % 6,
        p: Math.random() * 6.28,
        flash: 0,
        flashScale: 1.4 + Math.random() * 1.6
      });
    }
  }

  // 6-осевой гироскоп + салют на 100% яркости каждой звезды
  var bA = null, bB = 45, bG = 0;
  var rY = 0, rP = 0, rR = 0, pY = 0, pP = 0;

  window.addEventListener('deviceorientation', function (e) {
    if (!params.gyroOn || e.alpha === null) return;
    if (bA === null) {
      bA = e.alpha;
      bB = e.beta || 45;
      bG = e.gamma || 0;
    }
    var da = e.alpha - bA;
    if (da > 180) da -= 360;
    if (da < -180) da += 360;
    rY = da;
    rP = (e.beta || 45) - bB;
    rR = (e.gamma || 0) - bG;
  });

  function triggerSalute() {
    var cx = W * (0.25 + Math.random() * 0.5);
    var cy = H * (0.25 + Math.random() * 0.45);
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var a = Math.atan2(s.y - cy, s.x - cx) + (Math.random() - 0.5) * 0.8;
      var sp = (6 + Math.random() * 18) * DPR * s.z * params.scatterSpeed;
      s.vx += Math.cos(a) * sp;
      s.vy += Math.sin(a) * sp;
      s.h = Math.floor(Math.random() * 36);
      s.flash = 0.9 + Math.random() * 0.25;
    }
  }
  // Мультитач-вода: тап и вождение пальцами по звёздному небу
  var pointers = new Map();

  function stirWater(x, y, mvx, mvy, isTap) {
    var R = (isTap ? 210 : 170) * DPR;
    var R2 = R * R;
    var forceMult = params.touchForce * params.scatterSpeed;
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var dx = s.x - x;
      var dy = s.y - y;
      var d2 = dx * dx + dy * dy;
      if (d2 < R2) {
        var d = Math.sqrt(d2) || 1;
        var falloff = 1 - d / R;
        if (isTap) {
          var f = falloff * 12 * DPR * forceMult;
          s.vx += (dx / d) * f;
          s.vy += (dy / d) * f;
          s.flash = Math.max(s.flash, falloff * 0.9);
        } else {
          var drag = falloff * 0.45 * params.touchForce;
          var ripple = falloff * 1.6 * DPR * forceMult;
          s.vx += mvx * drag + (dx / d) * ripple;
          s.vy += mvy * drag + (dy / d) * ripple;
          s.flash = Math.max(s.flash, falloff * 0.5);
        }
      }
    }
  }

  function bindCanvas(cv) {
    if (!cv) return;
    cv.addEventListener('pointerdown', function (e) {
      var x = e.clientX * DPR, y = e.clientY * DPR;
      pointers.set(e.pointerId, { x: x, y: y });
      stirWater(x, y, 0, 0, true);
    });
    cv.addEventListener('pointermove', function (e) {
      var prev = pointers.get(e.pointerId);
      var x = e.clientX * DPR, y = e.clientY * DPR;
      if (!prev) {
        pointers.set(e.pointerId, { x: x, y: y });
        return;
      }
      var mvx = x - prev.x, mvy = y - prev.y;
      prev.x = x; prev.y = y;
      if (Math.abs(mvx) + Math.abs(mvy) > 0.5) {
        stirWater(x, y, mvx, mvy, false);
      }
    });
    var clearP = function (e) { pointers.delete(e.pointerId); };
    cv.addEventListener('pointerup', clearP);
    cv.addEventListener('pointercancel', clearP);
  }

  var StarsEngine = {
    params: params,
    steps: STEPS,

    getStepName: function (idx) {
      return (STEPS[idx] || STEPS[2]).name;
    },

    getCount: function () {
      return stars.length;
    },

    init: function (cv, w, h, dpr) {
      W = w; H = h; DPR = dpr || 1;
      buildStars();
      bindCanvas(cv);
    },

    resize: function (w, h, dpr) {
      W = w; H = h; DPR = dpr || 1;
      buildStars();
    },

    rebuild: function () {
      buildStars();
    },

    calibrateGyro: function () {
      bA = null;
    },

    salute: function () {
      triggerSalute();
    },

    attachMicStream: function (stream) {
      if (!ensureAudio()) return;
      micStream = stream;
      actx.createMediaStreamSource(stream).connect(anl);
      audioOn = true;
      peakHold = 0.05;
    },

    detachMicStream: function () {
      if (micStream) {
        micStream.getTracks().forEach(function (t) { t.stop(); });
        micStream = null;
      }
      if (!playerSrc) audioOn = false;
    },

    attachPlayerElement: function (audioEl) {
      if (!audioEl || !ensureAudio()) return;
      if (!playerSrc) {
        playerSrc = actx.createMediaElementSource(audioEl);
        playerSrc.connect(anl);
        anl.connect(actx.destination);
      }
      audioOn = true;
      peakHold = 0.05;
    },

    render: function (cx, t, sleeping, relaxMode) {
      readAudioFrame();
      cx.globalCompositeOperation = 'lighter';

      var dY = (rY - pY) * 0.35, dP = (rP - pP) * 0.35;
      pY = rY; pP = rP;

      var gravMult = (relaxMode ? 2.2 : 1.0) * params.gravity;
      var damp = Math.max(0.90, Math.min(0.992, 0.985 - (params.scatterSpeed - 1) * 0.015));

      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var depthWeight = Math.pow(s.z, params.weight); // 3D-глубина по весу

        s.x -= dY * DPR * depthWeight;
        s.y -= dP * DPR * depthWeight;
        s.vx = (s.vx + (rR / 60) * 0.018 * gravMult * depthWeight) * damp;
        s.vy = (s.vy + (rP / 60) * 0.018 * gravMult * depthWeight) * damp;
        s.x += s.vx;
        s.y += s.vy;

        if (s.x < -30) s.x += W + 60; else if (s.x > W + 30) s.x -= W + 60;
        if (s.y < -30) s.y += H + 60; else if (s.y > H + 30) s.y -= H + 60;

        if (s.flash > 0.01) s.flash *= 0.92; else s.flash = 0;

        var bandBoost = bandE[s.bi] * params.sensEq;
        var musicBri = (normLvl * 0.7 + bandBoost * 1.2) * params.sensBri;
        var musicSize = (normLvl * 0.6 + bandBoost * 1.1) * params.sensSize;

        var idlePart = sleeping ? (params.briIdle * 0.3) : (params.briIdle * (0.75 + 0.25 * Math.sin(t * 2.2 + s.p)));
        var alpha = Math.min(1, idlePart + musicBri * params.briPeak);
        if (s.flash > 0.08) alpha = Math.min(1, Math.max(alpha, s.flash));
        if (alpha <= 0.01) continue;

        var sizeBoost = 1 + Math.min(2.4, musicSize * 0.85);
        var boomBoost = 1 + s.flash * s.flashScale;
        var ds = s.r * (0.35 + params.size * 1.8) * 12 * sizeBoost * boomBoost;

        cx.globalAlpha = alpha;
        cx.drawImage(SPRITES[s.h], s.x - ds / 2, s.y - ds / 2, ds, ds);
      }

      cx.globalAlpha = 1;
      cx.globalCompositeOperation = 'source-over';
    }
  };

  window.StarsEngine = StarsEngine;
})();
// END_OF_STARS_ENGINE_JS_V34_9_OK

