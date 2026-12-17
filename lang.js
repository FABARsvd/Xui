// =====================================================================
// lang.js — Мультиязычность (RU/EN/ZH/HI), загрузка пакетов и автоперевод Стаи
// =====================================================================
(function () {
  'use strict';

  var LANG_KEY = 'mkd_lang_pack_v34';
  var CUSTOM_DICT_KEY = 'mkd_custom_lang_dict_v34';

  var BUILTIN_LANGS = {
    ru: {
      name: '🇷🇺 Русский (Базовый)',
      ui: {
        win_mode: '🪟 Окно', cols_mode: '📊 Колонки', chat: '💬 Чат',
        hide_fox: '🦊 Скрыть Лиса', show_fox: '🦊 Показать Лиса',
        player: '🎵 Плеер', relax: '🌌 Релакс',
        placeholder: 'Спроси Лисёнка или Совет ИИ...',
        wake_msg: 'Проснулся и проверил звёзды! Готов к полёту!'
      }
    },
    en: {
      name: '🇬🇧 English (Английский)',
      ui: {
        win_mode: '🪟 Single', cols_mode: '📊 Columns', chat: '💬 Chat',
        hide_fox: '🦊 Hide Fox', show_fox: '🦊 Show Fox',
        player: '🎵 Player', relax: '🌌 Relax',
        placeholder: 'Ask Little Fox or AI Council...',
        wake_msg: 'Woke up and checked the stars! Ready for flight!'
      }
    },
    zh: {
      name: '🇨🇳 中文 (Китайский)',
      ui: {
        win_mode: '🪟 单窗口', cols_mode: '📊 多列', chat: '💬 聊天',
        hide_fox: '🦊 隐藏小狐狸', show_fox: '🦊 显示小狐狸',
        player: '🎵 播放器', relax: '🌌 放松',
        placeholder: '问问小狐狸或AI智囊团...',
        wake_msg: '醒来检查了星星！准备起飞！'
      }
    },
    hi: {
      name: '🇮🇳 हिन्दी (Индийский / Хинди)',
      ui: {
        win_mode: '🪟 एकल विंडो', cols_mode: '📊 कॉलम', chat: '💬 चैट',
        hide_fox: '🦊 लोमड़ी छिपाएं', show_fox: '🦊 लोमड़ी दिखाएं',
        player: '🎵 प्लेयर', relax: '🌌 आराम',
        placeholder: 'नन्ही लोमड़ी या AI परिषद से पूछें...',
        wake_msg: 'जाग गया और सितारों की जाँच की! उड़ान के लिए तैयार!'
      }
    }
  };

  var curLang = 'ru';
  try {
    var savedL = localStorage.getItem(LANG_KEY);
    if (savedL) curLang = savedL;
    var customRaw = localStorage.getItem(CUSTOM_DICT_KEY);
    if (customRaw) {
      var customObj = JSON.parse(customRaw);
      for (var k in customObj) {
        if (Object.prototype.hasOwnProperty.call(customObj, k)) {
          BUILTIN_LANGS[k] = customObj[k];
        }
      }
    }
  } catch (e) {}

  var LangEngine = {
    current: function () { return curLang; },

    list: function () {
      var out = new Array();
      for (var code in BUILTIN_LANGS) {
        if (Object.prototype.hasOwnProperty.call(BUILTIN_LANGS, code)) {
          out.push({ code: code, name: BUILTIN_LANGS[code].name || code });
        }
      }
      return out;
    },

    setLang: function (code) {
      if (BUILTIN_LANGS[code]) {
        curLang = code;
        try { localStorage.setItem(LANG_KEY, code); } catch (e) {}
        return true;
      }
      return false;
    },

    t: function (key) {
      var pack = BUILTIN_LANGS[curLang] || BUILTIN_LANGS.ru;
      return (pack.ui && pack.ui[key]) || (BUILTIN_LANGS.ru.ui[key]) || key;
    },

    importPackJson: function (jsonText) {
      var parsed = JSON.parse(jsonText);
      if (!parsed || !parsed.code || !parsed.ui) {
        throw new Error('Неверный формат языкового пакета (нужны поля code, name, ui)');
      }
      BUILTIN_LANGS[parsed.code] = {
        name: parsed.name || ('🌐 ' + parsed.code),
        ui: parsed.ui
      };
      var custom = {};
      try { custom = JSON.parse(localStorage.getItem(CUSTOM_DICT_KEY) || '{}'); } catch (e) {}
      custom[parsed.code] = BUILTIN_LANGS[parsed.code];
      localStorage.setItem(CUSTOM_DICT_KEY, JSON.stringify(custom));
      this.setLang(parsed.code);
      return parsed.code;
    },

    translateText: function (text, targetLang, onDone) {
      var clean = String(text || '').trim();
      var to = targetLang || curLang;
      if (!clean) {
        if (onDone) onDone('');
        return;
      }
      var url = 'https://translated.net' +
        encodeURIComponent(clean.slice(0, 480)) + '&langpair=autodetect|' + encodeURIComponent(to);
      fetch(url)
        .then(function (r) { return r.json(); })
        .then(function (d) {
          var tr = (d && d.responseData && d.responseData.translatedText) ? d.responseData.translatedText : clean;
          if (onDone) onDone(tr);
        })
        .catch(function () {
          if (onDone) onDone(clean);
        });
    }
  };

  window.LangEngine = LangEngine;
})();
// END_OF_LANG_JS_V34_9_OK
