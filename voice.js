// =====================================================================
// voice.js — Прямой голосовой движок с мгновенным подхватом RuVoiceTTS
// =====================================================================
(function () {
  'use strict';

  var VoiceEngine = {
    voices: new Array(),
    ruVoices: new Array(),
    selectedVoice: null,
    speaking: false,
    onSpeakStart: null,
    onSpeakEnd: null,
    onStatusMsg: null,

    maskTone: {
      auto:      { rate: 1.00, pitch: 1.20 },
      elf:       { rate: 0.96, pitch: 1.15 },
      fairytale: { rate: 0.90, pitch: 1.02 },
      hooligan:  { rate: 1.16, pitch: 1.08 },
      child:     { rate: 1.12, pitch: 1.45 },
      slang:     { rate: 1.15, pitch: 1.15 },
      village:   { rate: 0.92, pitch: 1.10 },
      warrant:   { rate: 1.08, pitch: 0.85 },
      oldrus:    { rate: 0.88, pitch: 0.95 },
      light:     { rate: 0.96, pitch: 1.05 },
      buddy:     { rate: 1.05, pitch: 1.10 },
      cat:       { rate: 0.90, pitch: 1.35 }
    },

    init: function (callbacks) {
      var self = this;
      if (callbacks) {
        this.onSpeakStart = callbacks.onSpeakStart || null;
        this.onSpeakEnd = callbacks.onSpeakEnd || null;
        this.onStatusMsg = callbacks.onStatusMsg || null;
      }

      if (window.speechSynthesis) {
        this.loadVoices();
        window.speechSynthesis.onvoiceschanged = function () {
          self.loadVoices();
        };
      }

      window.addEventListener('online', function () {
        var msg = 'О, сеть вернулась! Снова вижу большой мир!';
        if (self.onStatusMsg) self.onStatusMsg(msg);
      });

      window.addEventListener('offline', function () {
        var msg = 'Сеть пропала... Перехожу на свой внутренний голос!';
        if (self.onStatusMsg) self.onStatusMsg(msg);
      });
    },

    loadVoices: function () {
      if (!window.speechSynthesis) return new Array();
      var all = window.speechSynthesis.getVoices() || new Array();
      this.voices = all;
      this.ruVoices = all.filter(function (v) {
        return /ru/i.test(v.lang) || /рус/i.test(v.name) || /ruvoice/i.test(v.name);
      });

      var best = null;
      for (var i = 0; i < this.ruVoices.length; i++) {
        var v = this.ruVoices[i];
        var n = (v.name || '').toLowerCase();
        if (n.indexOf('ruvoice') !== -1 || n.indexOf('silero') !== -1) {
          best = v;
          break;
        }
      }
      if (!best && this.ruVoices.length > 0) {
        best = this.ruVoices[0];
      }
      if (!this.selectedVoice && best) {
        this.selectedVoice = best;
      }
      return this.ruVoices;
    },

    setVoiceByName: function (name) {
      this.loadVoices();
      for (var i = 0; i < this.ruVoices.length; i++) {
        if (this.ruVoices[i].name === name) {
          this.selectedVoice = this.ruVoices[i];
          return true;
        }
      }
      return false;
    },

    unlock: function () {
      if (!window.speechSynthesis) return;
      try {
        var u = new SpeechSynthesisUtterance('');
        u.volume = 0;
        window.speechSynthesis.speak(u);
      } catch (e) {}
    },

    cleanForSpeech: function (text) {
      return String(text || '')
        .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, ' ')
        .replace(/[\u2600-\u27BF]/g, ' ')
        .replace(/[*#_~`<>]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    },

    speak: function (text, opts) {
      var self = this;
      opts = opts || {};
      if (!text || opts.muted) return;

      var cleanText = this.cleanForSpeech(text);
      if (!cleanText) return;

      var baseRate = opts.rate || 1.0;
      var basePitch = opts.pitch || 1.2;
      var mask = opts.mask || 'auto';
      var mod = this.maskTone[mask] || this.maskTone.auto;

      var finalRate = opts.isExternalAi ? baseRate : Math.max(0.6, Math.min(1.8, baseRate * mod.rate));
      var finalPitch = opts.isExternalAi ? 1.0 : Math.max(0.6, Math.min(1.9, basePitch * (mod.pitch / 1.2)));
      var speaker = opts.speakerId || 'Лисёнок';

      // 1. Прямой вызов нативного Capacitor TTS (если установлен в APK — использует RuVoiceTTS по умолчанию)
      var capTts = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.TextToSpeech;
      if (capTts && typeof capTts.speak === 'function') {
        self.speaking = true;
        if (self.onSpeakStart) self.onSpeakStart(speaker);
        capTts.speak({
          text: cleanText,
          lang: opts.lang || 'ru-RU',
          rate: finalRate,
          pitch: finalPitch,
          volume: 1.0,
          category: 'ambient'
        }).then(function () {
          self.speaking = false;
          if (self.onSpeakEnd) self.onSpeakEnd(speaker);
        }).catch(function () {
          self.speaking = false;
          if (self.onSpeakEnd) self.onSpeakEnd(speaker);
          self.speakWebFallback(cleanText, finalRate, finalPitch, speaker, opts.lang);
        });
        return;
      }

      // 2. Прямой системный синтезатор WebView / Браузера (на лету с выбранным RuVoiceTTS)
      this.speakWebFallback(cleanText, finalRate, finalPitch, speaker, opts.lang);
    },

    speakWebFallback: function (cleanText, finalRate, finalPitch, speaker, langCode) {
      var self = this;
      if (!window.speechSynthesis) {
        if (window.SelfHelp) window.SelfHelp.showZatyk('tts_silent');
        return;
      }
      if (this.ruVoices.length === 0) {
        this.loadVoices();
      }
      try { window.speechSynthesis.cancel(); } catch (e) {}

      var u = new SpeechSynthesisUtterance(cleanText);
      u.lang = langCode || 'ru-RU';
      if (this.selectedVoice) u.voice = this.selectedVoice;
      u.rate = finalRate;
      u.pitch = finalPitch;

      u.onstart = function () {
        self.speaking = true;
        if (self.onSpeakStart) self.onSpeakStart(speaker);
      };
      u.onend = function () {
        self.speaking = false;
        if (self.onSpeakEnd) self.onSpeakEnd(speaker);
      };
      u.onerror = function () {
        self.speaking = false;
        if (self.onSpeakEnd) self.onSpeakEnd(speaker);
        if (window.SelfHelp) window.SelfHelp.showZatyk('tts_silent');
      };

      try {
        window.speechSynthesis.speak(u);
      } catch (e) {
        self.speaking = false;
        if (window.SelfHelp) window.SelfHelp.showZatyk('tts_silent');
      }
    },

    stop: function () {
      this.speaking = false;
      var capTts = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.TextToSpeech;
      if (capTts && typeof capTts.stop === 'function') {
        try { capTts.stop(); } catch (e) {}
      }
      try {
        if (window.speechSynthesis) window.speechSynthesis.cancel();
      } catch (e) {}
    }
  };

  window.VoiceEngine = VoiceEngine;
})();
// END_OF_VOICE_JS_V34_9_OK
