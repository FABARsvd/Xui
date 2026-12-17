// =====================================================================
// fox_brain.js — Мозг 50/50, IndexedDB, ПК-синхронизация, 12 героев · v34.9
// =====================================================================
(function () {
  'use strict';

  var DB_NAME = 'MKD_FOX_BRAIN_DB';
  var STORE_NAME = 'knowledge';
  var SECRET_KEY_HASH = 'MKD2026PRO';
  var PC_SYNC_KEY = 'mkd_pc_sync_url_v34';
  var dbRef = null;
  var WORLD_KB = new Array();

  function openBrainDB() {
    if (!window.indexedDB) return;
    var req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = function (e) {
      var db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'q' });
      }
    };
    req.onsuccess = function (e) {
      dbRef = e.target.result;
      var tx = dbRef.transaction(STORE_NAME, 'readonly');
      var st = tx.objectStore(STORE_NAME);
      var allReq = st.getAll();
      allReq.onsuccess = function () {
        WORLD_KB = allReq.result || new Array();
      };
    };
  }
  openBrainDB();

  function saveEntryDB(entry) {
    if (!dbRef) return;
    try {
      var tx = dbRef.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(entry);
    } catch (e) {}
  }

  var HISTORY = new Array();
  function rememberLine(line) {
    HISTORY.push(line);
    if (HISTORY.length > 12) HISTORY.shift();
  }

  function pickFresh(arr) {
    if (!arr || arr.length === 0) return '';
    if (arr.length === 1) return arr.slice(0, 1).pop();
    var candidates = arr.filter(function (item) {
      return HISTORY.indexOf(item) === -1;
    });
    var pool = candidates.length > 0 ? candidates : arr;
    var chosen = pool.slice(Math.floor(Math.random() * pool.length)).shift();
    rememberLine(chosen);
    return chosen;
  }

  var SENSOR_BANK = {
    cpu_hot: new Array(
      'А мы сейчас взлетать будем? Двигатель уже прогрелся на максимум и готов к старту!',
      'Ой-ой, проц уже лапки припекает! Запрыгиваю в беличье колесо охлаждаться!',
      'Срочно неси синюю изоленту — надо смартфон обмотать, чтобы от напряжения не разорвало!'
    ),
    ram_full: new Array(
      'Внимание на борту! Оперативка скоро через край пойдёт — уже в заднюю крышку упёрлась!',
      'Хьюстон, у нас проблема: в трюме памяти совсем не осталось места!'
    ),
    dark: new Array(
      'Ай-яй-яй, боюсь-боюсь! Темно! Лампочки кто-то украл или меня в карман спрятали?!',
      'Кто выключил звёзды?! Темно, как в чёрной дыре!'
    ),
    light_back: new Array(
      'Ура, свет вернулся! А то я уже фонарик под хвостом искал!',
      'Фух, отлегло! Снова вижу приборы и тебя!'
    ),
    audio_connected: new Array(
      'Ого, колонка или наушники подключились! Что, музыку слушать будем?',
      'Приём-приём! Внешняя акустика на связи! Включаем светомузыку!'
    ),
    tap_empty: new Array(
      'А что это было вообще?!',
      'Ой! Кто это тут по экрану постучал?',
      'Хм... это метеорит пролетел или твой палец?'
    ),
    mic_on: new Array(
      'Ну вот, наконец-то! А то я думал, что оглох! Приём отличный!',
      'Уши на макушке, микрофон в работе! Говори, я всё слышу!'
    ),
    cam_on: new Array(
      'А, наконец-то! А то совсем ничего видно не было — думал, ночь настала или я ослеп!',
      'Оптические сенсоры активны! Вижу тебя отлично!'
    ),
    shake: new Array(
      'Ой-ой-ой! Трясучка! Мы входим в пояс астероидов?!',
      'Держитесь за поручни! Турбулентность на борту!'
    ),
    facedown: new Array(
      'Зачем меня лицом в стол?! Я же не крот!',
      'Эй, так у меня вся приборка кверху ногами!'
    ),
    walk: new Array(
      'Ого, мы перемещаемся! Гуляем на свежем воздухе или на работу летим?',
      'Датчики движения фиксируют смену координат! Надеваю рюкзачок!'
    ),
    power_plug: new Array(
      'Топливо пошло в баки! Заправляемся по полной!',
      'Энергощиты заряжаются! Отличная стыковка с розеткой!'
    )
  };
  var BASE_KNOWLEDGE = new Array(
    { k: new Array('привет', 'здравствуй', 'здаров', 'добрый день', 'доброе утро', 'хай', 'ку'),
      a: new Array(
        'Здравствуй, друг! Рыжий хвост на вахте, все приборы в норме!',
        'Рад видеть тебя на мостике! Готов к полёту и беседе!'
      ), e: 'радость' },
    { k: new Array('как дела', 'как ты', 'как жизнь', 'как поживаешь'),
      a: new Array(
        'Давление в норме, звёзды блестят, настроение отличное! А у тебя как?',
        'Хвост трубой! Слежу, чтобы процессор не закипел!'
      ), e: 'радость' },
    { k: new Array('кто ты', 'ты кто', 'как тебя зовут', 'твое имя'),
      a: new Array(
        'Я Лисёнок — главный бортмеханик этого смартфона! Учусь у тебя и у всей Стаи без рамок!',
        'Я твой рыжий напарник МКД. Проверяю датчики, берегу батарею и коплю знания!'
      ), e: 'гордость' },
    { k: new Array('анекдот', 'шутку', 'смешное', 'рассмеши'),
      a: new Array(
        'Заходит лис в рубку звездолёта и говорит: — Капитан, у нас утечка памяти! А капитан отвечает: — Замотай синей изолентой, до орбиты дотянем!',
        'Пришёл лис в аптеку и спрашивает: — Есть таблетки от хвастовства? — Есть! — Дайте две, я самый пушистый на свете!'
      ), e: 'шалость' },
    { k: new Array('спокойной ночи', 'пора спать', 'иду спать', 'баю'),
      a: new Array('Отдыхай, друг. Перевожу корабль в тихий ночной дрейф и постерегу твои сны.'), e: 'сонность' },
    { k: new Array('спасибо', 'благодар', 'молодец'),
      a: new Array(
        'Всегда рад помочь! За похвалу — двойной взмах хвостом!',
        'Служу звёздному флоту и тебе! Обращайся в любую секунду!'
      ), e: 'восторг' }
  );

  var MASKS = {
    auto:      { name: '🧭 Бортмеханик', spice: '', tail: '' },
    elf:       { name: '🏹 Эльф Лихолесья', spice: 'Внемли, друг! ', tail: ' Да сияют над нами звёзды Варды!' },
    fairytale: { name: '🧙‍♂️ Сказочный Баюн', spice: 'Ой ты гой еси! ', tail: ' Скоро сказка сказывается, да дело делается!' },
    hooligan:  { name: '🤘 Хулиган 21+', spice: '', tail: '' },
    child:     { name: '🧒 Ребёнок', spice: 'Ух ты! ', tail: ' Правда-правда!' },
    slang:     { name: '🔥 Сленг (Гоблин)', spice: 'Бро, ', tail: ' Чистая база!' },
    village:   { name: '🏡 Деревня', spice: 'Ой, мил-друг, ', tail: ' Ай да дела!' },
    warrant:   { name: '🎖 Прапорщик', spice: 'Так точно! ', tail: ' Разговорчики в строю!' },
    oldrus:    { name: '📜 В лаптях (Царь)', spice: 'Вели слово молвить! ', tail: ' Истинно так!' },
    light:     { name: '🎩 Светский', spice: 'Позвольте доложить, ', tail: ' Весьма признателен.' },
    buddy:     { name: '🤝 Свой в доску', spice: 'Слушай, братишка, ', tail: ' Всё чётко!' },
    cat:       { name: '🐱 Кот', spice: 'Мяу. ', tail: ' Мур-р-р.' }
  };

  function norm(s) {
    return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
  }

  function styleByMask(text, mask) {
    var m = MASKS[mask] || MASKS.auto;
    if (mask === 'auto' || mask === 'hooligan') return text;
    var out = (m.spice || '') + text;
    if (m.tail) {
      out = out.replace(/([.!?])?$/, function (p) { return (p || '.') + m.tail; });
    }
    return out;
  }

  function searchWorldKB(qNorm) {
    var words = qNorm.split(' ').filter(function (w) { return w.length > 2; });
    var best = null, bestScore = 0;
    for (var i = WORLD_KB.length - 1; i >= 0; i--) {
      var item = WORLD_KB[i];
      if (item.q === qNorm) return item;
      var score = 0;
      for (var j = 0; j < words.length; j++) {
        if (item.q.indexOf(words[j]) !== -1) score += 2;
        if (item.a.toLowerCase().indexOf(words[j]) !== -1) score += 0.5;
      }
      if (score > bestScore) { bestScore = score; best = item; }
    }
    return bestScore >= 1.8 ? best : null;
  }

  var FoxBrain = {
    mask: 'auto',
    emotion: 'радость',
    unlockedCore: false,

    setMask: function (m) { if (MASKS[m]) this.mask = m; },
    getMasks: function () { return MASKS; },
    knowCount: function () { return BASE_KNOWLEDGE.length + WORLD_KB.length; },

    unlockCoreWithPassword: function (pwd) {
      if (String(pwd || '').trim() === SECRET_KEY_HASH) {
        this.unlockedCore = true;
        return true;
      }
      return false;
    },

    learnDirect: function (qText, aText, sourceTag) {
      var qn = norm(qText);
      var cleanA = String(aText || '').trim();
      if (!qn || !cleanA) return false;
      var existing = null;
      for (var i = 0; i < WORLD_KB.length; i++) {
        if (WORLD_KB[i].q === qn) { existing = WORLD_KB[i]; break; }
      }
      if (existing) {
        if (existing.a.indexOf(cleanA.slice(0, 40)) === -1 && existing.a.length < 600) {
          existing.a = existing.a + ' | ' + cleanA;
        }
        existing.votes = (existing.votes || 1) + 1;
        saveEntryDB(existing);
      } else {
        var entry = { q: qn, a: cleanA, src: sourceTag || 'user', votes: 1, ts: Date.now() };
        WORLD_KB.push(entry);
        saveEntryDB(entry);
      }
      this.syncToPC();
      return true;
    },

    learnFromFile: function (rawText) {
      var lines = String(rawText || '').split(/\r?\n/);
      var added = 0;
      for (var i = 0; i < lines.length; i++) {
        var line = lines[i].trim();
        if (line.length < 4) continue;
        var sep = line.indexOf('=') !== -1 ? '=' : (line.indexOf('::') !== -1 ? '::' : '');
        if (sep) {
          var idx = line.indexOf(sep);
          if (this.learnDirect(line.slice(0, idx), line.slice(idx + sep.length), 'file')) added++;
        } else {
          if (this.learnDirect(line.slice(0, 55), line, 'file')) added++;
        }
      }
      return added;
    },

    exportWorldJson: function () {
      return JSON.stringify({ version: '34.9', exported: new Date().toISOString(), items: WORLD_KB }, null, 2);
    },

    syncToPC: function () {
      var pcUrl = '';
      try { pcUrl = localStorage.getItem(PC_SYNC_KEY) || ''; } catch (e) {}
      if (!pcUrl) return;
      try {
        fetch(pcUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: this.exportWorldJson()
        }).catch(function () {});
      } catch (e) {}
    },

    getMaskQuote: function () {
      if (window.MKD_QUOTES && typeof window.MKD_QUOTES.getForMask === 'function') {
        var pool = window.MKD_QUOTES.getForMask(this.mask);
        if (pool && pool.length > 0) return pickFresh(pool);
      }
      return 'Да пребудет с тобой Сила, капитан!';
    },

    reactSensor: function (eventKey) {
      var list = SENSOR_BANK[eventKey];
      var raw = list ? pickFresh(list) : this.getMaskQuote();
      if (eventKey === 'cpu_hot') this.emotion = 'колесо';
      else if (eventKey === 'dark' || eventKey === 'facedown') this.emotion = 'обида';
      else if (eventKey === 'walk') this.emotion = 'прогулка';
      else if (eventKey === 'tap_empty') this.emotion = 'любопытство';
      else this.emotion = 'восторг';
      return styleByMask(raw, this.mask);
    },

    ask: function (text) {
      var qn = norm(text);
      if (qn.indexOf('запомни') === 0) {
        var body = text.replace(/^запомни[:\s-]*/i, '').trim();
        var eq = body.indexOf('=');
        if (eq > 0) {
          this.learnDirect(body.slice(0, eq), body.slice(eq + 1), 'teach');
          this.emotion = 'восторг';
          return { text: styleByMask('Запомнил навсегда: ' + body.slice(0, eq).trim() + '!', this.mask), emotion: 'восторг' };
        }
      }

      if (window.SelfHelp) {
        var helpHit = window.SelfHelp.explainQuestion(text);
        if (helpHit) {
          this.emotion = 'гордость';
          return { text: helpHit.title + ': ' + helpHit.what + ' ' + helpHit.tip, emotion: 'гордость' };
        }
      }

      var useWorldFirst = Math.random() < 0.5;
      var worldHit = searchWorldKB(qn);
      if (useWorldFirst && worldHit) {
        this.emotion = 'радость';
        return { text: styleByMask(worldHit.a, this.mask), emotion: 'радость' };
      }

      for (var i = 0; i < BASE_KNOWLEDGE.length; i++) {
        var item = BASE_KNOWLEDGE[i];
        for (var j = 0; j < item.k.length; j++) {
          if (qn.indexOf(item.k[j]) !== -1) {
            this.emotion = item.e || 'радость';
            return { text: styleByMask(pickFresh(item.a), this.mask), emotion: this.emotion };
          }
        }
      }

      if (worldHit) {
        this.emotion = 'радость';
        return { text: styleByMask(worldHit.a, this.mask), emotion: 'радость' };
      }

      var quoteAns = this.getMaskQuote();
      this.emotion = this.mask === 'hooligan' ? 'шалость' : 'любопытство';
      return { text: quoteAns, emotion: this.emotion };
    }
  };

  window.FoxBrain = FoxBrain;
})();
// END_OF_FOX_BRAIN_JS_V34_9_OK

