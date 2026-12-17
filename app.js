// =====================================================================
// app.js — Главный дирижёр МКД и Лисёнка · v34.9 (Полная интеграция)
// =====================================================================
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var CFG_KEY = 'mkd_v34_9_cfg';

  var CFG = {
    powerPreset: 'auto', // 'beauty' (Ляпота), 'mid' (Средние), 'eco' (ТАК СЕБЕ), 'auto'
    style: 3, detail: 3, alpha: 0.88,
    mask: 'auto', viewMode: 'single', colOrient: 'auto',
    fontSize: 15, fontStyle: 'std',
    ttsOn: true, micOn: false, camOn: false, gyroOn: true,
    rate: 1.0, pitch: 1.2, voiceName: '',
    notesAi: 'Лисёнок', selectedAi: 'Лисёнок',
    chatHidden: false, foxHidden: false, relaxMode: false,
    devMode: false, unrestricted: false,
    aiMode: 'free', ollamaUrl: 'http://127.0.0.1:11434', ollamaModel: 'qwen2.5:3b', customKey: ''
  };

  try {
    var saved = localStorage.getItem(CFG_KEY);
    if (saved) {
      var p = JSON.parse(saved);
      for (var k in p) {
        if (Object.prototype.hasOwnProperty.call(p, k)) CFG[k] = p[k];
      }
    }
  } catch (e) {}

  function saveCfg() {
    try { localStorage.setItem(CFG_KEY, JSON.stringify(CFG)); } catch (e) {}
  }

  function applyPowerPreset(preset) {
    CFG.powerPreset = preset;
    if (preset === 'beauty') {
      CFG.style = 3; CFG.detail = 4;
      if (window.StarsEngine) { window.StarsEngine.params.starsIdx = 3; window.StarsEngine.rebuild(); }
    } else if (preset === 'mid') {
      CFG.style = 2; CFG.detail = 2;
      if (window.StarsEngine) { window.StarsEngine.params.starsIdx = 2; window.StarsEngine.rebuild(); }
    } else if (preset === 'eco') {
      CFG.style = 0; CFG.detail = 1;
      if (window.StarsEngine) { window.StarsEngine.params.starsIdx = 0; window.StarsEngine.rebuild(); }
    } else {
      var cores = navigator.hardwareConcurrency || 4;
      var ram = navigator.deviceMemory || 3;
      CFG.style = (cores <= 2 || ram <= 2) ? 1 : (cores <= 4 || ram <= 3 ? 2 : 3);
    }
    saveCfg();
  }

  function applyTypography() {
    document.body.classList.remove('font-cursive');
    if (CFG.fontStyle === 'cursive' || CFG.mask === 'fairytale') {
      document.body.classList.add('font-cursive');
    }
    var ws = $('workspace');
    if (ws) ws.style.fontSize = CFG.fontSize + 'px';
  }

  function applyAlpha() {
    document.documentElement.style.setProperty('--panel-alpha', String(CFG.alpha));
  }

  var cv = $('sky'), cx = cv.getContext('2d');
  var W = 0, H = 0, DPR = 1;

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, CFG.powerPreset === 'beauty' ? 2.5 : 1.5);
    W = window.innerWidth;
    H = window.innerHeight;
    cv.width = Math.floor(W * DPR);
    cv.height = Math.floor(H * DPR);
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    cx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (window.StarsEngine) window.StarsEngine.resize(W, H, DPR);
  }

  var fox = {
    x: 0.5, y: 0.76, lookX: 0, lookY: 0,
    bob: 0, tailA: 0, blink: 0,
    phrase: '', phraseT: 0, emotion: 'радость',
    helmetOn: false, bigEyes: false
  };

  function say(text, secs) {
    fox.phrase = text;
    fox.phraseT = (secs || 4) * 60;
    var el = $('foxLine');
    if (el) el.textContent = '🦊 Лисёнок: ' + text;
  }

  function speakVoice(text, speakerId, isExternalAi) {
    if (!CFG.ttsOn || !window.VoiceEngine) return;
    var langCode = window.LangEngine ? window.LangEngine.current() : 'ru';
    var locale = langCode === 'en' ? 'en-US' : (langCode === 'zh' ? 'zh-CN' : (langCode === 'hi' ? 'hi-IN' : 'ru-RU'));
    window.VoiceEngine.speak(text, {
      rate: CFG.rate, pitch: CFG.pitch, mask: CFG.mask,
      speakerId: speakerId || 'Лисёнок',
      isExternalAi: !!isExternalAi, lang: locale
    });
  }

  // Главный цикл кадра + умный кружок нагрузки (0-100%)
  var lastAct = Date.now(), sleeping = false, hotWarned = false;
  var fps = 60, loadPct = 0, frames = 0, fpsT = Date.now(), frameNo = 0;

  function poke() {
    lastAct = Date.now();
    if (sleeping) sleeping = false;
  }

  function loop(ts) {
    requestAnimationFrame(loop);
    frames++;
    var period = (CFG.powerPreset === 'eco' && !CFG.unrestricted) ? 2 : (sleeping && !CFG.unrestricted ? 3 : 1);
    frameNo++;
    if (frameNo % period !== 0) return;

    var t = (ts || performance.now()) / 1000;
    cx.clearRect(0, 0, W, H);
    if (!CFG.camOn) {
      cx.fillStyle = '#000';
      cx.fillRect(0, 0, W, H);
    }

    if (window.StarsEngine) {
      window.StarsEngine.render(cx, t, sleeping, CFG.relaxMode);
    }

    fox.bob += sleeping ? 0.01 : (fox.helmetOn ? 0.14 : 0.04);
    fox.tailA += sleeping ? 0.006 : (window.VoiceEngine && window.VoiceEngine.speaking ? 0.16 : 0.065);
    if (fox.phraseT > 0) fox.phraseT--;
    if (fox.blink > 0) fox.blink--;
    else if (Math.random() < 0.007) fox.blink = 7;

    if (window.FoxRenderer) {
      window.FoxRenderer.draw(cx, W, H, fox, CFG, t);
    }

    var now = Date.now();
    if (now - fpsT >= 1000) {
      fps = frames * 1000 / (now - fpsT);
      frames = 0; fpsT = now;
      var starCnt = window.StarsEngine ? window.StarsEngine.getCount() : 300;
      var baseLoad = Math.max(0, (58 - Math.min(fps, 58)) / 58) * 55;
      loadPct = Math.round(Math.min(100, baseLoad + (starCnt / 3500) * 28 + (CFG.foxHidden ? 0 : CFG.style * 4) + (sleeping ? 0 : 6)));

      var ring = $('loadRing'), txt = $('loadTxt'), fTxt = $('fpsTxt');
      if (ring && txt) {
        var col = loadPct < 45 ? '#39e75f' : loadPct < 75 ? '#ffc531' : '#ff4d4d';
        ring.style.background = 'conic-gradient(' + col + ' ' + loadPct + '%, rgba(255,255,255,0.12) 0deg)';
        txt.textContent = loadPct + '%';
      }
      if (fTxt) fTxt.textContent = Math.round(100 / period) + '%к';

      if (loadPct >= 82 && !hotWarned) {
        hotWarned = true; fox.helmetOn = true; fox.emotion = 'колесо';
        var hotMsg = window.FoxBrain ? window.FoxBrain.reactSensor('cpu_hot') : 'Проц греется! Прыгаю в колесо!';
        say(hotMsg, 5); speakVoice(hotMsg);
      } else if (loadPct < 60) {
        hotWarned = false; fox.helmetOn = false;
      }
    }
    if (!sleeping && Date.now() - lastAct > 10000) sleeping = true;
  }
  // Wake-Word микрофон + подключение к звёздам
  var WAKE_ROOTS = new Array('алис', 'лисен', 'лисон', 'лисик', 'лисочк', 'лис', 'рыж', 'золот', 'пушист', 'хвост', 'усат', 'хитр');
  function isWakeWord(text) {
    var words = String(text || '').toLowerCase().replace(/ё/g, 'е').split(/[^а-яa-z0-9]+/);
    for (var i = 0; i < words.length; i++) {
      for (var j = 0; j < WAKE_ROOTS.length; j++) {
        if (words[i] && words[i].indexOf(WAKE_ROOTS[j]) === 0) return true;
      }
    }
    return false;
  }

  var rec = null;
  function startMic() {
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      if (window.StarsEngine) window.StarsEngine.attachMicStream(stream);
    }).catch(function () {
      if (window.SelfHelp) window.SelfHelp.showZatyk('mic_denied');
    });

    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    if (rec) { try { rec.stop(); } catch (e) {} }
    rec = new SR();
    rec.continuous = true;
    rec.lang = 'ru-RU';
    rec.interimResults = false;
    rec.onresult = function (ev) {
      if (window.VoiceEngine && window.VoiceEngine.speaking) return;
      var lastRes = ev.results[ev.results.length - 1];
      var raw = lastRes && lastRes[0] ? (lastRes[0].transcript || '') : '';
      if (raw && (CFG.relaxMode || isWakeWord(raw))) {
        poke();
        var cleaned = raw.replace(new RegExp('(' + WAKE_ROOTS.join('|') + ')[а-яё]*', 'gi'), '').trim() || raw;
        handleUserQuery(cleaned);
      }
    };
    rec.onend = function () {
      if (CFG.micOn) setTimeout(function () { try { rec.start(); } catch (e) {} }, 350);
    };
    rec.onerror = function () {};
    try { rec.start(); } catch (e) {}
  }

  function stopMic() {
    if (rec) { try { rec.stop(); } catch (e) {} rec = null; }
    if (window.StarsEngine) window.StarsEngine.detachMicStream();
  }

  // Переключение всех камер смартфона (Визор поверх звёзд)
  var camDevices = new Array(), camIdx = 0, camStream = null;
  function toggleCamera(cycleNext) {
    var vid = $('camBg');
    if (!CFG.camOn && !cycleNext) {
      if (camStream) { camStream.getTracks().forEach(function (t) { t.stop(); }); camStream = null; }
      if (vid) { vid.srcObject = null; vid.style.display = 'none'; }
      return;
    }
    navigator.mediaDevices.enumerateDevices().then(function (devs) {
      camDevices = devs.filter(function (d) { return d.kind === 'videoinput'; });
      if (cycleNext && camDevices.length > 0) camIdx = (camIdx + 1) % camDevices.length;
      var devId = camDevices[camIdx] ? camDevices[camIdx].deviceId : undefined;
      if (camStream) camStream.getTracks().forEach(function (t) { t.stop(); });
      return navigator.mediaDevices.getUserMedia({ video: devId ? { deviceId: { exact: devId } } : { facingMode: 'user' } });
    }).then(function (stream) {
      camStream = stream;
      if (vid) { vid.srcObject = stream; vid.style.display = 'block'; }
    }).catch(function () {
      CFG.camOn = false;
      updateTopButtons();
      if (window.SelfHelp) window.SelfHelp.showZatyk('cam_denied');
    });
  }

  // Бесшовный Совет ИИ (Единое окно с неоновыми чипами + Колонки + Нота 🎵)
  var AIS = new Array(
    { id: 'Лисёнок', color: '#ffb347', active: true, ready: true, msgs: new Array() },
    { id: 'Gemini',  color: '#c77dff', active: true, ready: false, msgs: new Array(), model: 'openai', role: 'Отвечай кратко и по делу как Gemini.' },
    { id: 'Алиса',   color: '#4dd7ff', active: true, ready: false, msgs: new Array(), model: 'mistral', role: 'Отвечай живо и дружелюбно как Алиса.' },
    { id: 'ГигаЧат', color: '#39e75f', active: false, ready: false, msgs: new Array(), model: 'qwen-coder', role: 'Отвечай чётко и практично как ГигаЧат.' },
    { id: 'Клод',    color: '#ff8c42', active: false, ready: false, msgs: new Array(), model: 'claude-hybridspace', role: 'Отвечай вдумчиво как Claude.' }
  );

  function getAi(id) {
    for (var i = 0; i < AIS.length; i++) if (AIS[i].id === id) return AIS[i];
    return AIS[0];
  }

  function pushAiMsg(aiId, text, type) {
    var ai = getAi(aiId);
    ai.msgs.push({ text: text, type: type || 'bot' });
    if (ai.msgs.length > 40) ai.msgs.shift();
    if (type !== 'user') ai.ready = true;
    renderAiBar();
    renderWorkspace();
  }

  function renderAiBar() {
    var bar = $('aiBar');
    if (!bar) return;
    bar.innerHTML = '';
    AIS.forEach(function (ai) {
      var chip = document.createElement('div');
      chip.id = 'chip_' + ai.id;
      chip.className = 'chip' + (ai.active ? ' active' : '') + (CFG.selectedAi === ai.id ? ' selected' : '') + (ai.ready ? ' ready' : '');
      chip.style.borderColor = ai.color;
      chip.style.color = ai.color;

      var lbl = document.createElement('span');
      lbl.textContent = (ai.id === 'Лисёнок' ? '🦊 ' : '') + ai.id;
      chip.appendChild(lbl);

      var noteBtn = document.createElement('button');
      noteBtn.className = 'notes' + (CFG.notesAi === ai.id ? ' on' : '');
      noteBtn.textContent = '🎵';
      noteBtn.onclick = function (e) {
        e.stopPropagation();
        CFG.notesAi = ai.id; saveCfg(); renderAiBar();
        say('Нота передана: вслух отвечает ' + ai.id + '!', 3);
      };
      chip.appendChild(noteBtn);

      chip.onclick = function () {
        poke();
        if (!ai.active) ai.active = true;
        CFG.selectedAi = ai.id; ai.ready = false;
        saveCfg(); renderAiBar(); renderWorkspace();
      };
      chip.ondblclick = function (e) {
        e.stopPropagation();
        if (ai.id !== 'Лисёнок') { ai.active = !ai.active; renderAiBar(); renderWorkspace(); }
      };
      bar.appendChild(chip);
    });
  }

  function renderWorkspace() {
    var ws = $('workspace'), single = $('singleView'), cols = $('cols');
    if (!ws || !single || !cols) return;
    ws.className = CFG.chatHidden ? 'hidden' : '';
    ws.style.fontSize = CFG.fontSize + 'px';

    if (CFG.viewMode === 'single') {
      single.style.display = 'flex'; cols.className = '';
      var cur = getAi(CFG.selectedAi);
      $('singleTitle').textContent = (cur.id === 'Лисёнок' ? '🦊 ' : '💬 ') + cur.id + (CFG.relaxMode ? ' · Релакс' : '');
      single.className = CFG.relaxMode ? 'relax-glow' : '';
      var body = $('singleBody'); body.innerHTML = '';
      cur.msgs.forEach(function (m) {
        var div = document.createElement('div');
        div.className = 'msg ' + (m.type === 'user' ? 'user' : (cur.id === 'Лисёнок' ? 'fox' : ''));
        div.textContent = m.text;
        body.appendChild(div);
      });
      single.scrollTop = single.scrollHeight;
    } else {
      single.style.display = 'none';
      var oCls = CFG.colOrient === 'row' ? 'row' : (CFG.colOrient === 'stack' ? 'stack' : 'auto');
      cols.className = 'show ' + oCls; cols.innerHTML = '';
      AIS.forEach(function (ai) {
        if (!ai.active) return;
        var col = document.createElement('div');
        col.className = 'col'; col.style.borderColor = ai.color;
        var hdr = document.createElement('div');
        hdr.className = 'colTitle'; hdr.style.color = ai.color;
        hdr.textContent = ai.id + (CFG.notesAi === ai.id ? ' 🎵' : '');
        col.appendChild(hdr);
        ai.msgs.forEach(function (cm) {
          var cdiv = document.createElement('div');
          cdiv.className = 'msg ' + (cm.type === 'user' ? 'user' : (ai.id === 'Лисёнок' ? 'fox' : ''));
          cdiv.textContent = cm.text;
          col.appendChild(cdiv);
        });
        cols.appendChild(col);
      });
    }
  }
  async function queryExternalAi(ai, q) {
    var proto = 'https:' + '//';
    if (CFG.aiMode === 'ollama') {
      var res = await fetch(CFG.ollamaUrl.replace(/\/+$/, '') + '/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: CFG.ollamaModel, prompt: ai.role + '\n' + q, stream: false })
      });
      if (!res.ok) throw new Error('Ollama HTTP ' + res.status);
      var data = await res.json();
      return data.response || 'Пустой ответ от Ollama';
    }
    if (CFG.aiMode === 'key' && CFG.customKey) {
      var u = proto + 'https://googleapis.com' + encodeURIComponent(CFG.customKey);
      var r = await fetch(u, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: new Array({ parts: new Array({ text: ai.role + '\n' + q }) }) })
      });
      var d = await r.json();
      return (d.candidates && d.candidates[0] && d.candidates[0].content.parts[0].text) || 'Нет ответа по ключу';
    }
    var url = proto + 'text.pollinations.ai/' + encodeURIComponent(ai.role + '\n\nВопрос: ' + q) + '?model=' + encodeURIComponent(ai.model);
    var resp = await fetch(url);
    if (!resp.ok) throw new Error('Шлюз ' + resp.status);
    return await resp.text();
  }

  function handleUserQuery(q) {
    q = String(q || '').trim();
    if (!q) return;
    poke();
    if (window.VoiceEngine) window.VoiceEngine.unlock();

    pushAiMsg('Лисёнок', q, 'user');
    var ansObj = window.FoxBrain ? window.FoxBrain.ask(q) : { text: 'Да пребудет с тобой Сила!', emotion: 'радость' };
    fox.emotion = ansObj.emotion || 'радость';
    say(ansObj.text, 5);
    pushAiMsg('Лисёнок', ansObj.text, 'fox');
    if (CFG.notesAi === 'Лисёнок') speakVoice(ansObj.text, 'Лисёнок', false);

    AIS.forEach(function (ai) {
      if (ai.id === 'Лисёнок' || !ai.active) return;
      pushAiMsg(ai.id, q, 'user');
      queryExternalAi(ai, q).then(function (reply) {
        var cleanRep = String(reply || '').trim();
        pushAiMsg(ai.id, cleanRep, 'bot');
        if (CFG.notesAi === ai.id) speakVoice(cleanRep, ai.id, true);
        if (window.FoxBrain) window.FoxBrain.learnDirect(q, cleanRep.slice(0, 320), ai.id);
        if (window.SwarmEngine) window.SwarmEngine.shareKnowledge(q, cleanRep.slice(0, 320));
      }).catch(function () {
        pushAiMsg(ai.id, '⚠️ Нет связи с ' + ai.id + '.', 'bot');
        if (CFG.aiMode === 'ollama' && window.SelfHelp) window.SelfHelp.showZatyk('ollama_offline');
      });
    });
  }

  var pinchStart = 0, sizeStart = 15, lastTapT = 0;
  document.addEventListener('touchmove', function (e) {
    if (e.touches && e.touches.length === 2) {
      var dx = e.touches[0].clientX - e.touches[1].clientX;
      var dy = e.touches[0].clientY - e.touches[1].clientY;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (!pinchStart) {
        pinchStart = dist;
        sizeStart = CFG.fontSize;
      } else {
        CFG.fontSize = Math.max(11, Math.min(38, Math.round(sizeStart * dist / pinchStart)));
        applyTypography();
      }
    }
  }, { passive: true });
  document.addEventListener('touchend', function () {
    if (pinchStart) { pinchStart = 0; saveCfg(); }
  });

  function toggleRelax() {
    CFG.relaxMode = !CFG.relaxMode;
    saveCfg(); updateTopButtons(); renderWorkspace();
    var m = CFG.relaxMode ? 'Режим Релакс включён. Давай поболтаем по душам.' : 'Выходим из Релакса!';
    say(m, 4); speakVoice(m);
  }
  cv.addEventListener('click', function (e) {
    poke();
    if (window.VoiceEngine) window.VoiceEngine.unlock();
    var now = Date.now();
    if (now - lastTapT < 340) { toggleRelax(); lastTapT = 0; return; }
    lastTapT = now;
    fox.lookX = (e.clientX / W - 0.5) * 2;
    fox.lookY = (e.clientY / H - 0.5) * 2;
    setTimeout(function () {
      fox.lookX = 0; fox.lookY = 0; fox.bigEyes = true;
      say(window.FoxBrain ? window.FoxBrain.reactSensor('tap_empty') : 'А что это было?!', 3);
      setTimeout(function () { fox.bigEyes = false; }, 1600);
    }, 600);
  });

  var lastShake = 0, lastFaceDown = 0, walkSteps = 0, lastGeo = null;
  window.addEventListener('devicemotion', function (ev) {
    var a = ev.accelerationIncludingGravity;
    if (!a) return;
    var mag = Math.sqrt((a.x || 0) * (a.x || 0) + (a.y || 0) * (a.y || 0) + (a.z || 0) * (a.z || 0));
    var now = Date.now();
    if (mag > 22 && now - lastShake > 1200) {
      lastShake = now; poke();
      if (window.StarsEngine) window.StarsEngine.salute();
      var p1 = window.FoxBrain ? window.FoxBrain.reactSensor('shake') : 'Салют!';
      say(p1, 4); speakVoice(p1);
    }
    if ((a.z || 0) < -8.2 && now - lastFaceDown > 12000) {
      lastFaceDown = now; poke();
      var p2 = window.FoxBrain ? window.FoxBrain.reactSensor('facedown') : 'Зачем лицом в стол?!';
      say(p2, 4); speakVoice(p2);
    }
  });

  if (navigator.geolocation) {
    navigator.geolocation.watchPosition(function (pos) {
      if (lastGeo) {
        var dx = (pos.coords.latitude - lastGeo.latitude) * 111000;
        var dy = (pos.coords.longitude - lastGeo.longitude) * 111000 * Math.cos(pos.coords.latitude);
        if (Math.sqrt(dx * dx + dy * dy) > 100) {
          walkSteps++;
          if (walkSteps === 2) {
            fox.emotion = 'прогулка';
            var pw = window.FoxBrain ? window.FoxBrain.reactSensor('walk') : 'Ого, мы гуляем!';
            say(pw, 5); speakVoice(pw);
          }
        }
      }
      lastGeo = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
    }, function () {}, { enableHighAccuracy: false });
  }

  $('btnPlayerOpen').onclick = function () { $('winPlayer').classList.add('open'); };
  $('btnPlayerClose').onclick = function () { $('winPlayer').classList.remove('open'); };
  $('playerFile').onchange = function () {
    var f = this.files && this.files[0];
    if (!f) return;
    var el = $('audioEl');
    el.src = URL.createObjectURL(f);
    if (window.StarsEngine) window.StarsEngine.attachPlayerElement(el);
    el.play().then(function () {
      $('playerInfo').textContent = '🎧 Играет: ' + f.name + ' (Поток подключён к DTS и звёздам)';
    }).catch(function () {
      if (window.SelfHelp) window.SelfHelp.showZatyk('audio_play_fail');
    });
  };
  $('btnDtsPanel').onclick = function () {
    if (window.AndroidBridge && window.AndroidBridge.openDtsPanel) window.AndroidBridge.openDtsPanel();
    else if (window.SelfHelp) window.SelfHelp.showZatyk('dts_missing');
  };
  function buildControls() {
    var maskSlot = $('maskSlot');
    if (maskSlot && window.FoxBrain && maskSlot.children.length === 0) {
      var selM = document.createElement('select');
      var masks = window.FoxBrain.getMasks();
      for (var mk in masks) {
        if (Object.prototype.hasOwnProperty.call(masks, mk)) {
          var o = document.createElement('option');
          o.value = mk; o.textContent = masks[mk].name;
          if (CFG.mask === mk) o.selected = true;
          selM.appendChild(o);
        }
      }
      selM.onchange = function () {
        CFG.mask = selM.value; window.FoxBrain.setMask(CFG.mask);
        applyTypography(); saveCfg();
        var q = window.FoxBrain.getMaskQuote(); say(q, 5); speakVoice(q);
      };
      maskSlot.appendChild(selM);
    }

    var sb = $('settingsBody');
    if (!sb) return;
    sb.innerHTML = '';

    function addH(t) { var h = document.createElement('h3'); h.textContent = t; sb.appendChild(h); }
    function addHelpBtn(helpKey) {
      var b = document.createElement('button');
      b.className = 'help-q'; b.textContent = '?';
      b.onclick = function () {
        if (!window.SelfHelp) return;
        var info = window.SelfHelp.getHelp(helpKey);
        var msg = info.title + ': ' + info.what + ' ' + info.effect + ' Совет: ' + info.tip;
        say(msg, 8); speakVoice(msg);
      };
      return b;
    }
    function addRow(lbl, el, valEl, helpKey) {
      var r = document.createElement('div'); r.className = 'row';
      var l = document.createElement('label'); l.textContent = lbl;
      r.appendChild(l); r.appendChild(el);
      if (valEl) r.appendChild(valEl);
      if (helpKey) r.appendChild(addHelpBtn(helpKey));
      sb.appendChild(r);
    }

    addH('⚡ 3 Авто-режима качества и шрифт');
    var selPow = document.createElement('select');
    new Array(
      { id: 'auto', name: '🧭 Авто-подбор под железо' },
      { id: 'beauty', name: '🥰 Ляпота мимимишная (Ультра)' },
      { id: 'mid', name: '👌 Средние (Баланс)' },
      { id: 'eco', name: '🤔 ТАК СЕБЕ (Экономия заряда)' }
    ).forEach(function (it) {
      var op = document.createElement('option'); op.value = it.id; op.textContent = it.name;
      if (CFG.powerPreset === it.id) op.selected = true;
      selPow.appendChild(op);
    });
    selPow.onchange = function () { applyPowerPreset(selPow.value); resize(); buildControls(); };
    addRow('Режим мощности:', selPow, null, 'power_mode');

    var selFont = document.createElement('select');
    new Array(
      { id: 'std', name: '1. Сдержанный стандартный' },
      { id: 'cursive', name: '4. Волшебный прописной (Перо)' }
    ).forEach(function (f) {
      var op = document.createElement('option'); op.value = f.id; op.textContent = f.name;
      if (CFG.fontStyle === f.id) op.selected = true;
      selFont.appendChild(op);
    });
    var prevBox = document.createElement('div'); prevBox.className = 'font-preview';
    prevBox.textContent = 'Пример: Жил-был рыжий Лисёнок на краю Млечного Пути...';
    selFont.onchange = function () {
      CFG.fontStyle = selFont.value; applyTypography(); saveCfg();
      prevBox.style.fontFamily = CFG.fontStyle === 'cursive' ? "'MagicScriptLocal', 'Marck Script', cursive" : 'inherit';
    };
    addRow('Шрифт сказок:', selFont);
    sb.appendChild(prevBox);
    if (window.StarsEngine) {
      addH('✨ 11 Ползунков Звёзд и Светомузыки');
      var sp = window.StarsEngine.params;
      var sliders = new Array(
        { k: 'starsIdx', lbl: '1. Количество звёзд', min: 0, max: 4, step: 1, fmt: function (v) { return window.StarsEngine.getStepName(v); }, hk: 'stars_count', reb: true },
        { k: 'size', lbl: '2. Размер звёзд', min: 0.1, max: 3.0, step: 0.05, fmt: function (v) { return Math.round(v * 100) + '%'; } },
        { k: 'briIdle', lbl: '3. Яркость в тишине (от 0%)', min: 0, max: 1.0, step: 0.05, fmt: function (v) { return Math.round(v * 100) + '%'; }, hk: 'stars_bri_idle' },
        { k: 'briPeak', lbl: '4. Пиковая яркость звука', min: 0.2, max: 1.5, step: 0.05, fmt: function (v) { return Math.round(v * 100) + '%'; } },
        { k: 'sensBri', lbl: '5. Чувств. музыки (Яркость)', min: 0, max: 5.0, step: 0.1, fmt: function (v) { return Math.round(v * 100) + '%'; }, hk: 'stars_sens_music' },
        { k: 'sensSize', lbl: '6. Чувств. музыки (Размер)', min: 0, max: 5.0, step: 0.1, fmt: function (v) { return Math.round(v * 100) + '%'; } },
        { k: 'sensEq', lbl: '7. Чувств. к Эквалайзеру', min: 0, max: 5.0, step: 0.1, fmt: function (v) { return Math.round(v * 100) + '%'; } },
        { k: 'gravity', lbl: '8. Чувств. к Гравитации', min: 0, max: 5.0, step: 0.1, fmt: function (v) { return Math.round(v * 100) + '%'; }, hk: 'stars_physics' },
        { k: 'weight', lbl: '9. Чувств. по Весу (3D глубина)', min: 0.1, max: 3.5, step: 0.1, fmt: function (v) { return Math.round(v * 100) + '%'; } },
        { k: 'touchForce', lbl: '10. Чувств. к Касанию (Вода)', min: 0, max: 5.0, step: 0.1, fmt: function (v) { return Math.round(v * 100) + '%'; } },
        { k: 'scatterSpeed', lbl: '11. Скорость разбега', min: 0.1, max: 3.0, step: 0.1, fmt: function (v) { return Math.round(v * 100) + '%'; } }
      );
      sliders.forEach(function (s) {
        var inp = document.createElement('input'); inp.type = 'range'; inp.min = s.min; inp.max = s.max; inp.step = s.step; inp.value = sp[s.k];
        var val = document.createElement('span'); val.className = 'val'; val.textContent = s.fmt(sp[s.k]);
        inp.oninput = function () { sp[s.k] = Number(inp.value); val.textContent = s.fmt(sp[s.k]); if (s.reb) window.StarsEngine.rebuild(); };
        addRow(s.lbl, inp, val, s.hk);
      });
    }

    addH('🔊 Голос RuVoiceTTS, Стая и Мастер Termux');
    var selVoice = document.createElement('select');
    var voices = window.VoiceEngine ? window.VoiceEngine.loadVoices() : new Array();
    if (voices.length === 0) { var op0 = document.createElement('option'); op0.textContent = 'Системный / RuVoiceTTS'; selVoice.appendChild(op0); }
    else { voices.forEach(function (v) { var op = document.createElement('option'); op.value = v.name; op.textContent = v.name; if (window.VoiceEngine.selectedVoice && window.VoiceEngine.selectedVoice.name === v.name) op.selected = true; selVoice.appendChild(op); }); }
    selVoice.onchange = function () { if (window.VoiceEngine) window.VoiceEngine.setVoiceByName(selVoice.value); };
    var btnTestV = document.createElement('button'); btnTestV.className = 'btn on'; btnTestV.textContent = '🔊 Тест';
    btnTestV.onclick = function () { speakVoice('Проверка голоса! Слышно отлично!'); };
    addRow('Движок речи:', selVoice, btnTestV, 'voice_ruvoice');

    if (window.SwarmEngine) {
      var swCfg = window.SwarmEngine.getConfig();
      var selSw = document.createElement('select');
      new Array({ id: 'none', name: '🔒 Одиночка' }, { id: 'friends', name: '🤝 Свои ID' }, { id: 'all', name: '🌍 Вся Стая' }).forEach(function (m) {
        var op = document.createElement('option'); op.value = m.id; op.textContent = m.name; if (swCfg.mode === m.id) op.selected = true; selSw.appendChild(op);
      });
      selSw.onchange = function () { window.SwarmEngine.setMode(selSw.value); say(window.SwarmEngine.getStatus(), 4); };
      addRow('Стая (' + swCfg.myId + '):', selSw, null, 'swarm_pack');
    }

    var selAiMode = document.createElement('select');
    new Array({ id: 'free', name: '🆓 Бесплатно' }, { id: 'ollama', name: '🏠 Офлайн Ollama' }, { id: 'key', name: '🔑 Свой ключ' }).forEach(function (m) {
      var op = document.createElement('option'); op.value = m.id; op.textContent = m.name; if (CFG.aiMode === m.id) op.selected = true; selAiMode.appendChild(op);
    });
    selAiMode.onchange = function () { CFG.aiMode = selAiMode.value; saveCfg(); };
    var btnTermux = document.createElement('button'); btnTermux.className = 'btn'; btnTermux.textContent = '📦 Termux';
    btnTermux.onclick = function () {
      window.open('https:' + 'https://f-droid.org', '_blank');
      try { navigator.clipboard.writeText('pkg update -y && pkg install ollama -y && ollama serve & ollama run qwen2.5:3b'); } catch (e) {}
      say('Открыл скачивание Termux и скопировал команду Ollama!', 6);
    };
    addRow('Совет ИИ:', selAiMode, btnTermux, 'termux_wizard');
  }

  function updateTopButtons() {
    $('btnViewMode').textContent = CFG.viewMode === 'single' ? '🪟 Окно' : '📊 Колонки';
    $('btnHideChat').className = 'btn' + (CFG.chatHidden ? ' on' : '');
    $('btnHideFox').className = 'btn' + (CFG.foxHidden ? ' on' : '');
    $('btnMic').className = 'btn' + (CFG.micOn ? ' on' : '');
    $('btnTts').className = 'btn' + (CFG.ttsOn ? ' on' : '');
    $('btnCam').className = 'btn' + (CFG.camOn ? ' on' : '');
    $('btnGyro').className = 'btn' + (CFG.gyroOn ? ' on' : '');
    $('btnRelax').className = 'btn' + (CFG.relaxMode ? ' on' : '');
  }

  $('btnViewMode').onclick = function () { CFG.viewMode = CFG.viewMode === 'single' ? 'cols' : 'single'; saveCfg(); updateTopButtons(); renderWorkspace(); };
  $('btnHideChat').onclick = function () { CFG.chatHidden = !CFG.chatHidden; saveCfg(); updateTopButtons(); renderWorkspace(); };
  $('btnHideFox').onclick = function () { CFG.foxHidden = !CFG.foxHidden; saveCfg(); updateTopButtons(); };
  $('btnMic').onclick = function () { CFG.micOn = !CFG.micOn; saveCfg(); updateTopButtons(); if (CFG.micOn) { startMic(); say(window.FoxBrain.reactSensor('mic_on'), 4); } else stopMic(); };
  $('btnTts').onclick = function () { CFG.ttsOn = !CFG.ttsOn; saveCfg(); updateTopButtons(); if (CFG.ttsOn) { window.VoiceEngine.unlock(); speakVoice('Голос включён!'); } else window.VoiceEngine.stop(); };
  $('btnCam').onclick = function () { if (!CFG.camOn) { CFG.camOn = true; toggleCamera(false); say(window.FoxBrain.reactSensor('cam_on'), 4); } else { toggleCamera(true); } saveCfg(); updateTopButtons(); };
  $('btnCam').ondblclick = function () { CFG.camOn = false; toggleCamera(false); saveCfg(); updateTopButtons(); };
  $('btnGyro').onclick = function () { CFG.gyroOn = !CFG.gyroOn; if (window.StarsEngine) window.StarsEngine.params.gyroOn = CFG.gyroOn; saveCfg(); updateTopButtons(); };
  $('btnRelax').onclick = toggleRelax;
  $('btnSettings').onclick = function () { buildControls(); $('winSettings').classList.add('open'); };
  $('btnSetClose').onclick = function () { $('winSettings').classList.remove('open'); };
  $('btnSay').onclick = function () { var inp = $('userInput'); if (inp && inp.value.trim()) { handleUserQuery(inp.value); inp.value = ''; } };
  $('userInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('btnSay').click(); });

  window.addEventListener('resize', resize);
  resize(); applyAlpha(); applyTypography(); buildControls(); updateTopButtons(); renderAiBar();
  if (window.StarsEngine) window.StarsEngine.init(cv, W, H, DPR);
  if (window.VoiceEngine) window.VoiceEngine.init({ onSpeakStart: function (s) { var c = $('chip_' + s); if (c) c.classList.add('speaking'); }, onSpeakEnd: function (s) { var c = $('chip_' + s); if (c) c.classList.remove('speaking'); } });
  pushAiMsg('Лисёнок', 'Бортмеханик на вахте! Все системы подключены.', 'fox');
  say('Проснулся и проверил звёзды! Готов к полёту!', 4);
  window.MKD_APP_READY = true;
  requestAnimationFrame(loop);
})();
// END_OF_APP_JS_V34_9_OK
