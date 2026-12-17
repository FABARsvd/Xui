// =====================================================================
// diag.js — Стартовая самодиагностика RU / EN · MKD v34.9
// =====================================================================
(function () {
  'use strict';

  var errors = new Array();
  var box = document.getElementById('bootDiag');
  var logEl = document.getElementById('bootLog');
  var hdrEl = document.getElementById('bootStatusHdr');
  var tmrEl = document.getElementById('bootTimer');
  var autoCloseTimer = null;

  window.addEventListener('error', function (e) {
    var src = e.filename ? e.filename.split('/').pop() : 'inline';
    errors.push('❌ ОШИБКА КОДА [' + src + ':' + (e.lineno || 0) + ']: ' + e.message);
    renderDiag(true);
  });

  window.addEventListener('unhandledrejection', function (e) {
    var reason = (e.reason && e.reason.message) ? e.reason.message : String(e.reason || 'Unknown');
    errors.push('❌ СБОЙ ПРОМИСА: ' + reason);
    renderDiag(true);
  });

  function renderDiag(forceStay) {
    if (!logEl) return false;
    var lines = new Array();
    lines.push('=== МКД & ЛИСЁНОК v34.9 · САМОДИАГНОСТИКА ===');
    lines.push('Время / Time: ' + new Date().toLocaleTimeString());
    lines.push('');

    var hasHelp = !!window.SelfHelp;
    var hasLang = !!window.LangEngine;
    var hasQuotes = !!window.MKD_QUOTES;
    var hasBrain = !!window.FoxBrain;
    var hasSwarm = !!window.SwarmEngine;
    var hasVoice = !!window.VoiceEngine;
    var hasStars = !!window.StarsEngine;
    var hasFox = !!window.FoxRenderer;
    var hasApp = !!window.MKD_APP_READY;
    var qCount = hasQuotes && window.MKD_QUOTES.totalCount ? window.MKD_QUOTES.totalCount() : 0;

    lines.push('[1] МОДУЛИ СИСТЕМЫ:');
    lines.push('  • self_help.js   : ' + (hasHelp ? '✅ OK (Гид "?" и ЗДЕСЬ ЗАТЫК)' : '❌ НЕ ЗАГРУЖЕН'));
    lines.push('  • lang.js        : ' + (hasLang ? '✅ OK (' + window.LangEngine.current().toUpperCase() + ')' : '❌ НЕ ЗАГРУЖЕН'));
    lines.push('  • quotes.js      : ' + (hasQuotes ? '✅ OK (' + qCount + ' цитат / 12 героев)' : '❌ НЕ ЗАГРУЖЕН'));
    lines.push('  • fox_brain.js   : ' + (hasBrain ? '✅ OK (Мозг 50/50 + IndexedDB)' : '❌ НЕ ЗАГРУЖЕН'));
    lines.push('  • swarm.js       : ' + (hasSwarm ? '✅ OK (Стая Лисят)' : '❌ НЕ ЗАГРУЖЕН'));
    lines.push('  • voice.js       : ' + (hasVoice ? '✅ OK (RuVoiceTTS / APK)' : '❌ НЕ ЗАГРУЖЕН'));
    lines.push('  • stars_engine.js: ' + (hasStars ? '✅ OK (36 AMOLED + 11 ползунков)' : '❌ НЕ ЗАГРУЖЕН'));
    lines.push('  • fox_renderer.js: ' + (hasFox ? '✅ OK (3D/Pixar + Маски)' : '❌ НЕ ЗАГРУЖЕН'));
    lines.push('  • app.js         : ' + (hasApp ? '✅ OK (Движок запущен)' : '❌ НЕ ЗАГРУЖЕН ИЛИ СБОЙ'));
    lines.push('');

    var cores = navigator.hardwareConcurrency || '?';
    var ram = navigator.deviceMemory ? navigator.deviceMemory + ' GB' : 'н/д';
    lines.push('[2] ЖЕЛЕЗО И ПАМЯТЬ:');
    lines.push('  • CPU Ядра: ' + cores + ' | ОЗУ: ' + ram);
    lines.push('  • Экран   : ' + window.innerWidth + 'x' + window.innerHeight + ' (DPR ' + (window.devicePixelRatio || 1) + ')');
    lines.push('  • Сеть    : ' + (navigator.onLine ? '🌐 Онлайн' : '📴 Офлайн'));

    if (hasHelp && window.SelfHelp.lastCrash) {
      lines.push('');
      lines.push('⚠️ ЧЁРНЫЙ ЯЩИК: Прошлый сеанс оборвался на шаге: ' + window.SelfHelp.lastCrash.step + ' (' + window.SelfHelp.lastCrash.time + ')');
    }

    var hasFatal = !hasHelp || !hasLang || !hasQuotes || !hasBrain || !hasSwarm || !hasVoice || !hasStars || !hasFox || !hasApp || errors.length > 0;
    if (errors.length > 0) {
      lines.push('');
      lines.push('[!] ЖУРНАЛ ОШИБОК:');
      errors.forEach(function (errItem) { lines.push('  ' + errItem); });
    }

    logEl.textContent = lines.join('\n');

    if (box && hdrEl && tmrEl) {
      if (hasFatal || forceStay) {
        box.classList.add('err');
        hdrEl.textContent = '⚠️ ОБНАРУЖЕН ЗАТЫК / ISSUE DETECTED';
        tmrEl.textContent = 'Не закрывается автоматически';
        if (autoCloseTimer) clearInterval(autoCloseTimer);
      } else {
        box.classList.remove('err');
        hdrEl.textContent = '✅ ВСЕ 9 МОДУЛЕЙ В НОРМЕ / ALL OK';
      }
    }
    return hasFatal;
  }

  window.runMkdDiagnostics = function (manual) {
    if (autoCloseTimer) clearInterval(autoCloseTimer);
    if (box) box.classList.remove('hidden');
    var hasFatal = renderDiag(!!manual);
    if (!hasFatal && !manual && box && tmrEl) {
      var sec = 3;
      tmrEl.textContent = 'Авто-скрытие: ' + sec + 'с';
      autoCloseTimer = setInterval(function () {
        sec--;
        if (sec <= 0) {
          clearInterval(autoCloseTimer);
          box.classList.add('hidden');
        } else {
          tmrEl.textContent = 'Авто-скрытие: ' + sec + 'с';
        }
      }, 1000);
    } else if (manual && tmrEl) {
      tmrEl.textContent = 'Ручной просмотр';
    }
  };

  var btnClose = document.getElementById('btnBootClose');
  if (btnClose) btnClose.onclick = function () { if (autoCloseTimer) clearInterval(autoCloseTimer); if (box) box.classList.add('hidden'); };

  var btnCopy = document.getElementById('btnBootCopy');
  if (btnCopy) btnCopy.onclick = function () { try { navigator.clipboard.writeText(logEl.textContent); if (tmrEl) tmrEl.textContent = 'Скопировано!'; } catch (e) {} };

  var btnOpen = document.getElementById('btnDiagOpen');
  if (btnOpen) btnOpen.onclick = function () { window.runMkdDiagnostics(true); };

  window.addEventListener('load', function () {
    setTimeout(function () { window.runMkdDiagnostics(false); }, 450);
  });
})();
// END_OF_DIAG_JS_V34_9_OK
