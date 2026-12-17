// =====================================================================
// swarm.js — "Стая Лисят": P2P-торрент знаний ("одна дверь и один ключ")
// =====================================================================
(function () {
  'use strict';

  var SWARM_CFG_KEY = 'mkd_swarm_cfg_v34';
  var DEFAULT_DOOR_KEY = 'MKD_PACK_V1';

  var cfg = {
    mode: 'none', // 'none' (Одиночка), 'friends' (Только свои), 'all' (Вся Стая)
    doorKey: DEFAULT_DOOR_KEY,
    myId: 'Лис-#' + (1000 + Math.floor(Math.random() * 9000)),
    friends: new Array()
  };

  try {
    var saved = localStorage.getItem(SWARM_CFG_KEY);
    if (saved) {
      var parsed = JSON.parse(saved);
      if (parsed.mode) cfg.mode = parsed.mode;
      if (parsed.doorKey) cfg.doorKey = parsed.doorKey;
      if (parsed.myId) cfg.myId = parsed.myId;
      if (Array.isArray(parsed.friends)) cfg.friends = parsed.friends;
    } else {
      localStorage.setItem(SWARM_CFG_KEY, JSON.stringify(cfg));
    }
  } catch (e) {}

  function saveSwarmCfg() {
    try { localStorage.setItem(SWARM_CFG_KEY, JSON.stringify(cfg)); } catch (e) {}
  }

  var seenHashes = {};
  var outboxQueue = new Array();
  var receivedCount = 0;
  var lastStatus = 'Ожидание решения хозяина (Одиночка)';
  var onPacketCallback = null;

  function quickHash(str) {
    var h = 0, s = String(str || '');
    for (var i = 0; i < s.length; i++) {
      h = ((h << 5) - h) + s.charCodeAt(i);
      h |= 0;
    }
    return String(h);
  }

  function handleIncomingPacket(pkt) {
    if (!pkt || pkt.door !== cfg.doorKey || pkt.from === cfg.myId) return;
    if (cfg.mode === 'none') return;
    if (cfg.mode === 'friends' && cfg.friends.indexOf(pkt.from) === -1) return;

    var h = quickHash(pkt.q + '|' + pkt.a);
    if (seenHashes[h]) return;
    seenHashes[h] = true;

    var myLang = window.LangEngine ? window.LangEngine.current() : 'ru';
    var storeLearned = function (finalQ, finalA) {
      if (window.FoxBrain && typeof window.FoxBrain.learnDirect === 'function') {
        window.FoxBrain.learnDirect(finalQ, finalA, 'swarm:' + pkt.from);
        receivedCount++;
        lastStatus = 'Стая активна · Получено знаний: ' + receivedCount;
        if (onPacketCallback) onPacketCallback(pkt.from, finalQ, receivedCount);
      }
    };

    if (pkt.lang && pkt.lang !== myLang && window.LangEngine) {
      window.LangEngine.translateText(pkt.q, myLang, function (trQ) {
        window.LangEngine.translateText(pkt.a, myLang, function (trA) {
          storeLearned(trQ, trA);
        });
      });
    } else {
      storeLearned(pkt.q, pkt.a);
    }
  }

  var bc = null;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      bc = new BroadcastChannel('mkd_fox_local_swarm');
      bc.onmessage = function (ev) { handleIncomingPacket(ev.data); };
    } catch (e) {}
  }

  function flushOutbox() {
    if (cfg.mode === 'none' || outboxQueue.length === 0) return;
    if (!navigator.onLine) {
      lastStatus = 'Нет сети (ожидание интернета для Стаи)';
      return;
    }
    var batch = outboxQueue.splice(0, 5);
    var roomTopic = 'mkd_swarm_' + quickHash(cfg.doorKey).replace('-', 'n');
    batch.forEach(function (pkt) {
      if (bc) { try { bc.postMessage(pkt); } catch (e) {} }
      try {
        fetch('https://ntfy.sh' + roomTopic, {
          method: 'POST',
          body: JSON.stringify(pkt)
        }).catch(function () {});
      } catch (e) {}
    });
  }

  var pollTimer = null;
  function startSwarmLoop() {
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(function () {
      if (cfg.mode === 'none') return;
      flushOutbox();
      if (!navigator.onLine) return;
      var roomTopic = 'mkd_swarm_' + quickHash(cfg.doorKey).replace('-', 'n');
      fetch('https://ntfy.sh' + roomTopic + '/json?poll=1&since=60s')
        .then(function (r) { return r.text(); })
        .then(function (txt) {
          var lines = txt.split('\n');
          for (var i = 0; i < lines.length; i++) {
            var line = lines[i].trim();
            if (!line) continue;
            try {
              var wrapper = JSON.parse(line);
              if (wrapper && wrapper.message) {
                var pkt = JSON.parse(wrapper.message);
                handleIncomingPacket(pkt);
              }
            } catch (e) {}
          }
          lastStatus = 'Стая на связи (' + cfg.mode + ') · Получено: ' + receivedCount;
        })
        .catch(function () {
          if (window.SelfHelp) window.SelfHelp.showZatyk('swarm_offline');
        });
    }, 15000);
  }
  startSwarmLoop();

  var SwarmEngine = {
    getConfig: function () { return cfg; },
    getStatus: function () { return lastStatus; },
    onReceive: function (cb) { onPacketCallback = cb; },

    setMode: function (mode) {
      cfg.mode = mode;
      saveSwarmCfg();
      lastStatus = mode === 'none' ? 'Одиночка (обмен выключен)' : 'Подключение к Стае (' + mode + ')...';
    },

    setDoorKey: function (key) {
      cfg.doorKey = String(key || '').trim() || DEFAULT_DOOR_KEY;
      saveSwarmCfg();
    },

    resetDefaultDoor: function () {
      cfg.doorKey = DEFAULT_DOOR_KEY;
      saveSwarmCfg();
    },

    addFriendId: function (friendId) {
      var clean = String(friendId || '').trim();
      if (clean && cfg.friends.indexOf(clean) === -1) {
        cfg.friends.push(clean);
        saveSwarmCfg();
      }
    },

    shareKnowledge: function (qText, aText) {
      if (cfg.mode === 'none') return;
      var q = String(qText || '').trim();
      var a = String(aText || '').trim();
      if (q.length < 3 || a.length < 3) return;
      var h = quickHash(q + '|' + a);
      if (seenHashes[h]) return;
      seenHashes[h] = true;
      outboxQueue.push({
        door: cfg.doorKey,
        from: cfg.myId,
        lang: window.LangEngine ? window.LangEngine.current() : 'ru',
        q: q.slice(0, 220),
        a: a.slice(0, 480),
        ts: Date.now()
      });
    }
  };

  window.SwarmEngine = SwarmEngine;
})();
// END_OF_SWARM_JS_V34_9_OK
