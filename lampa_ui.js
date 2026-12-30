// Lampa Apple TV UI — Версия 0 (Этап 0: диагностика Luxo)
(function () {
  'use strict';

  if (window.atv_diag_loaded) return;
  window.atv_diag_loaded = true;

  var PLUGIN_VERSION = '0';
  var STYLE_ID = 'atv-stage0-style';
  var SETTING_COMP = 'ui_new';
  var SETTING_AUTO = 'ui_diag_auto';

  // Минимальный валидный 0.05с тихий PCM WAV (8kHz, 8-bit, mono) для проверки autoplay
  var SILENT_WAV =
    'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

  // Открытый тестовый ролик Big Buck Bunny (без ограничений по возрасту и регионам)
  var YT_TEST_ID = 'aqz-KE-bpKQ';

  function safe(fn, fallback) {
    try {
      return fn();
    } catch (e) {
      return fallback;
    }
  }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function isAutoDiagEnabled() {
    var v = safe(function () {
      return Lampa.Storage.get(SETTING_AUTO, true);
    }, true);
    return v === true || v === 'true';
  }

  function injectDiagStyles() {
    if ($('#' + STYLE_ID).length) return;
    var css =
      '.atv-d-wrap{padding:0.4em 0.2em;color:#fff;font-size:0.95em;line-height:1.45}' +
      '.atv-d-banner{padding:0.75em 1em;border-radius:0.75em;background:rgba(46,204,113,0.18);border:1px solid rgba(46,204,113,0.45);margin-bottom:0.9em;font-weight:600}' +
      '.atv-d-meta{font-size:0.84em;color:#b8c2d4;margin-bottom:0.9em;word-break:break-word}' +
      '.atv-d-list{display:flex;flex-direction:column;gap:0.5em}' +
      '.atv-d-row{display:flex;align-items:center;justify-content:space-between;gap:0.9em;padding:0.6em 0.85em;border-radius:0.65em;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.1)}' +
      '.atv-d-label{font-weight:600;color:#eef2f7;flex:0 0 11.5em}' +
      '.atv-d-val{flex:1;color:#d0d8e8;font-size:0.92em}' +
      '.atv-d-ok{color:#58e68d;font-weight:700}' +
      '.atv-d-warn{color:#ffb547;font-weight:700}' +
      '.atv-d-err{color:#ff7675;font-weight:700}' +
      '.atv-d-samples{display:flex;align-items:center;gap:1em;margin-top:0.85em;flex-wrap:wrap}' +
      '.atv-d-blur-box{position:relative;width:13em;height:3.2em;border-radius:0.7em;overflow:hidden;background:linear-gradient(120deg,#ff6b6b 0%,#ffb547 50%,#4d96ff 100%);display:flex;align-items:center;justify-content:center}' +
      '.atv-d-blur-glass{position:absolute;inset:0.35em;border-radius:0.5em;background:rgba(15,20,32,0.42);border:1px solid rgba(255,255,255,0.35);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);display:flex;align-items:center;justify-content:center;font-size:0.78em;font-weight:700;color:#fff}' +
      '.atv-d-anim-box{display:flex;align-items:center;gap:0.55em;padding:0.55em 0.9em;border-radius:0.65em;background:rgba(255,255,255,0.07);font-size:0.84em}' +
      '.atv-d-pulse{width:0.85em;height:0.85em;border-radius:50%;background:#58e68d;animation:atv-d-pulse-kf 1.2s ease-in-out infinite}' +
      '@keyframes atv-d-pulse-kf{0%,100%{transform:scale(0.8);opacity:0.45}50%{transform:scale(1.25);opacity:1}}' +
      '.atv-d-yt-box{width:9.5em;height:3.2em;border-radius:0.55em;overflow:hidden;background:#000;border:1px solid rgba(255,255,255,0.18);position:relative}' +
      '.atv-d-yt-box iframe{width:100%;height:100%;border:0;display:block}' +
      '.atv-d-hint{margin-top:0.8em;font-size:0.82em;color:#9aa7bd}';
    $('head').append('<style id="' + STYLE_ID + '">' + css + '</style>');
  }

  function badge(kind, text) {
    var cls = kind === 'ok' ? 'atv-d-ok' : (kind === 'warn' ? 'atv-d-warn' : 'atv-d-err');
    var icon = kind === 'ok' ? 'OK' : (kind === 'warn' ? 'ОГРАН.' : 'НЕТ');
    return '<span class="' + cls + '">[' + icon + ']</span> ' + escHtml(text);
  }

  // ---- Проверки возможностей Luxo ----

  function checkBlur() {
    return safe(function () {
      var std = !!(window.CSS && CSS.supports && CSS.supports('backdrop-filter', 'blur(10px)'));
      var wk = !!(window.CSS && CSS.supports && CSS.supports('-webkit-backdrop-filter', 'blur(10px)'));
      var el = document.createElement('div');
      var prop = ('backdropFilter' in el.style) || ('webkitBackdropFilter' in el.style);
      if (std || wk) {
        return badge('ok', 'Поддерживается (' + (std ? 'standard' : '') + (std && wk ? ' + ' : '') + (wk ? '-webkit' : '') + ') — проверьте образец ниже');
      }
      if (prop) {
        return badge('warn', 'Свойство есть в DOM, но CSS.supports = false — проверьте образец ниже');
      }
      return badge('err', 'backdrop-filter не поддерживается (нужен полупрозрачный фон без blur)');
    }, badge('err', 'Ошибка проверки blur'));
  }

  function checkAnimations() {
    return safe(function () {
      var s = document.createElement('div').style;
      var anim = ('animationName' in s) || ('webkitAnimationName' in s);
      var trans = ('transition' in s) || ('webkitTransition' in s);
      var raf = typeof window.requestAnimationFrame === 'function';
      if (anim && trans) {
        return badge('ok', '@keyframes + transition' + (raf ? ' + rAF' : ''));
      }
      return badge('warn', 'anim=' + anim + ', transition=' + trans);
    }, badge('err', 'Ошибка проверки анимаций'));
  }

  function checkSpeech(cell) {
    safe(function () {
      if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== 'function') {
        cell.html(badge('err', 'window.speechSynthesis недоступен'));
        return;
      }
      function updateVoices() {
        var list = safe(function () { return window.speechSynthesis.getVoices() || []; }, []);
        var ru = 0;
        for (var i = 0; i < list.length; i++) {
          if (list[i] && list[i].lang && String(list[i].lang).toLowerCase().indexOf('ru') === 0) ru++;
        }
        if (list.length > 0) {
          cell.html(badge('ok', 'API есть, голосов: ' + list.length + ' (RU: ' + ru + ')'));
        } else {
          cell.html(badge('warn', 'API есть, но список голосов пуст (проверьте кнопкой «Тест звука и речи»)'));
        }
      }
      updateVoices();
      if ('onvoiceschanged' in window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = updateVoices;
      }
      setTimeout(updateVoices, 800);
    });
  }

  function checkAutoplay(cell) {
    safe(function () {
      if (typeof window.Audio !== 'function') {
        cell.html(badge('err', 'HTML5 Audio недоступен'));
        return;
      }
      var res = { muted: '...', unmuted: '...', ctx: 'нет' };
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        safe(function () {
          var ac = new AC();
          res.ctx = ac.state || 'ok';
          if (ac.close) ac.close();
        });
      }

      function render() {
        var kind = res.unmuted === 'OK' ? 'ok' : (res.muted === 'OK' ? 'warn' : 'err');
        cell.html(badge(kind, 'без звука: ' + res.muted + ' | со звуком: ' + res.unmuted + ' | AudioCtx: ' + res.ctx));
      }

      function runPlay(isMuted, key) {
        safe(function () {
          var a = new Audio(SILENT_WAV);
          a.muted = isMuted;
          a.volume = isMuted ? 0 : 0.01;
          var p = a.play();
          if (p && typeof p.then === 'function') {
            p.then(function () {
              res[key] = 'OK';
              try { a.pause(); } catch (e) {}
              render();
            }).catch(function (err) {
              res[key] = 'BLOCK (' + (err && err.name ? err.name : 'denied') + ')';
              render();
            });
          } else {
            res[key] = 'OK (sync)';
            render();
          }
        });
      }

      render();
      runPlay(true, 'muted');
      runPlay(false, 'unmuted');
    });
  }

  function checkYouTube(cell, ytBox) {
    safe(function () {
      var settled = false;
      var url = 'https://www.youtube-nocookie.com/embed/' + YT_TEST_ID + '?autoplay=1&mute=1&playsinline=1&controls=0&rel=0';
      var iframe = document.createElement('iframe');
      iframe.setAttribute('src', url);
      iframe.setAttribute('allow', 'autoplay; encrypted-media');
      iframe.setAttribute('allowfullscreen', '');

      var timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        cell.html(badge('warn', 'Таймаут 6с (YouTube не ответил или ограничен в WebView)'));
      }, 6000);

      iframe.onload = function () {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        cell.html(badge('ok', 'iframe загружен (проверьте мини-окно видео справа)'));
      };
      iframe.onerror = function () {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        cell.html(badge('err', 'Ошибка загрузки YouTube iframe'));
      };

      ytBox.empty().append(iframe);
      cell.html(badge('warn', 'Загрузка тестового YouTube iframe...'));
    });
  }

  function checkTmdbApi(cell) {
    safe(function () {
      var hasApi = !!(window.Lampa && Lampa.TMDB && typeof Lampa.TMDB.api === 'function');
      var key = safe(function () { return Lampa.TMDB.key(); }, '');
      var hasKey = !!key;
      var useKey = key || '4ef0d7355d9ffb5151e987764708ce96';
      var reqUrl = hasApi
        ? Lampa.TMDB.api('movie/popular?api_key=' + encodeURIComponent(useKey) + '&language=ru&page=1')
        : 'https://api.themoviedb.org/3/movie/popular?api_key=' + encodeURIComponent(useKey) + '&language=ru&page=1';

      cell.html(badge('warn', 'Проверка TMDB (key=' + (hasKey ? 'OK' : 'fallback') + ')...'));

      if (window.Lampa && Lampa.Reguest) {
        var net = new Lampa.Reguest();
        net.timeout(7000);
        net.silent(
          reqUrl,
          function (data) {
            var count = data && data.results ? data.results.length : 0;
            if (count > 0) {
              cell.html(badge('ok', 'TMDB отвечает (' + count + ' фильмов, img=' + (Lampa.TMDB.image ? 'OK' : 'нет') + ')'));
            } else {
              cell.html(badge('warn', 'TMDB ответил, но results пуст'));
            }
          },
          function () {
            cell.html(badge('err', 'TMDB запрос не прошёл (нужен прокси/fallback Lampa.Api)'));
          }
        );
      } else {
        cell.html(badge('err', 'Lampa.Reguest недоступен'));
      }
    });
  }

  function checkLampaApis() {
    var names = [
      ['SettingsApi', function () { return !!(Lampa.SettingsApi && Lampa.SettingsApi.addParam); }],
      ['Modal', function () { return !!(Lampa.Modal && Lampa.Modal.open); }],
      ['Noty', function () { return !!(Lampa.Noty && Lampa.Noty.show); }],
      ['Controller', function () { return !!(Lampa.Controller && Lampa.Controller.toggle); }],
      ['Favorite', function () { return !!(Lampa.Favorite && Lampa.Favorite.get); }],
      ['Timeline', function () { return !!(Lampa.Timeline && Lampa.Timeline.view); }],
      ['Head', function () { return $('.head').length > 0; }],
      ['Menu', function () { return $('.menu').length > 0; }]
    ];
    var okList = [];
    var missList = [];
    for (var i = 0; i < names.length; i++) {
      if (safe(names[i][1], false)) okList.push(names[i][0]);
      else missList.push(names[i][0]);
    }
    if (!missList.length) {
      return badge('ok', 'Все базовые API на месте (' + okList.join(', ') + ')');
    }
    return badge('warn', 'Есть: ' + okList.join(', ') + ' | Нет: ' + missList.join(', '));
  }

  function runManualAudioSpeechTest(cellAudio, cellSpeech) {
    // 1. Звуковой тест (короткий мягкий бип через WebAudio + Audio)
    safe(function () {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        var ac = new AC();
        var osc = ac.createOscillator();
        var gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.value = 523.25;
        gain.gain.value = 0.08;
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start();
        setTimeout(function () {
          try { osc.stop(); ac.close(); } catch (e) {}
        }, 180);
        cellAudio.html(badge('ok', 'После клика OK: WebAudio запущен (state=' + ac.state + ')'));
      } else {
        var a = new Audio(SILENT_WAV);
        a.play();
        cellAudio.html(badge('ok', 'После клика OK: HTML5 Audio запущен'));
      }
    });

    // 2. Тест синтеза речи
    safe(function () {
      if (window.speechSynthesis && typeof window.SpeechSynthesisUtterance === 'function') {
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance('С Новым годом!');
        u.lang = 'ru-RU';
        u.onstart = function () {
          cellSpeech.html(badge('ok', 'Речь воспроизведена после клика OK'));
        };
        u.onerror = function (ev) {
          cellSpeech.html(badge('err', 'Ошибка речи: ' + (ev && ev.error ? ev.error : 'unknown')));
        };
        window.speechSynthesis.speak(u);
      } else {
        cellSpeech.html(badge('err', 'SpeechSynthesis отсутствует — для голосов нужны mp3'));
      }
    });
  }

  function openDiagnosticModal() {
    injectDiagStyles();

    var prevCtrl = safe(function () {
      var c = Lampa.Controller.enabled();
      return c && c.name ? c.name : 'content';
    }, 'content');

    var platform = safe(function () { return Lampa.Platform.get() || 'noname'; }, '?');
    var screenType = safe(function () { return Lampa.Platform.screen('tv') ? 'tv' : 'mobile'; }, '?');
    var appVer = safe(function () { return (Lampa.Manifest && Lampa.Manifest.app_version) || '?'; }, '?');
    var winSize = window.innerWidth + 'x' + window.innerHeight + ' (DPR ' + (window.devicePixelRatio || 1) + ')';
    var ua = safe(function () { return String(navigator.userAgent || '').slice(0, 140); }, '');

    var content = $(
      '<div class="atv-d-wrap">' +
        '<div class="atv-d-banner">Плагин загружен — Версия ' + PLUGIN_VERSION + ' (Этап 0: диагностика Luxo)</div>' +
        '<div class="atv-d-meta">' +
          'Платформа: <b>' + escHtml(platform) + '</b> | Экран: <b>' + escHtml(screenType) + '</b> | ' +
          'Lampa: <b>' + escHtml(appVer) + '</b> | Окно: <b>' + escHtml(winSize) + '</b><br/>' +
          'UA: ' + escHtml(ua) +
        '</div>' +
        '<div class="atv-d-list">' +
          '<div class="atv-d-row"><div class="atv-d-label">1. Blur (стекло)</div><div class="atv-d-val" data-k="blur"></div></div>' +
          '<div class="atv-d-row"><div class="atv-d-label">2. CSS-анимации</div><div class="atv-d-val" data-k="anim"></div></div>' +
          '<div class="atv-d-row"><div class="atv-d-label">3. YouTube-трейлер</div><div class="atv-d-val" data-k="yt"></div></div>' +
          '<div class="atv-d-row"><div class="atv-d-label">4. Автозвук</div><div class="atv-d-val" data-k="audio"></div></div>' +
          '<div class="atv-d-row"><div class="atv-d-label">5. Синтез речи</div><div class="atv-d-val" data-k="speech"></div></div>' +
          '<div class="atv-d-row"><div class="atv-d-label">6. TMDB API</div><div class="atv-d-val" data-k="tmdb"></div></div>' +
          '<div class="atv-d-row"><div class="atv-d-label">7. Lampa API</div><div class="atv-d-val" data-k="lampa"></div></div>' +
        '</div>' +
        '<div class="atv-d-samples">' +
          '<div class="atv-d-blur-box"><div class="atv-d-blur-glass">Тест Blur (14px)</div></div>' +
          '<div class="atv-d-anim-box"><span class="atv-d-pulse"></span><span>Пульсация CSS</span></div>' +
          '<div class="atv-d-yt-box" data-k="ytbox"></div>' +
        '</div>' +
        '<div class="atv-d-hint">Сделайте фото этого экрана. «Назад» закрывает окно. Выключатель: Настройки → Новый интерфейс.</div>' +
      '</div>'
    );

    content.find('[data-k="blur"]').html(checkBlur());
    content.find('[data-k="anim"]').html(checkAnimations());
    content.find('[data-k="lampa"]').html(checkLampaApis());

    var cellAudio = content.find('[data-k="audio"]');
    var cellSpeech = content.find('[data-k="speech"]');
    var cellYt = content.find('[data-k="yt"]');
    var cellTmdb = content.find('[data-k="tmdb"]');
    var ytBox = content.find('[data-k="ytbox"]');

    checkAutoplay(cellAudio);
    checkSpeech(cellSpeech);
    checkYouTube(cellYt, ytBox);
    checkTmdbApi(cellTmdb);

    function closeModal() {
      safe(function () { Lampa.Modal.close(); });
      safe(function () { Lampa.Controller.toggle(prevCtrl); });
    }

    if (window.Lampa && Lampa.Modal && typeof Lampa.Modal.open === 'function') {
      Lampa.Modal.open({
        title: 'Новый интерфейс — Версия ' + PLUGIN_VERSION + ' (Диагностика)',
        size: 'large',
        html: content,
        buttons: [
          {
            name: 'Тест звука и речи',
            onSelect: function () {
              runManualAudioSpeechTest(cellAudio, cellSpeech);
            }
          },
          {
            name: 'Закрыть',
            onSelect: closeModal
          }
        ],
        onBack: closeModal
      });
    } else if (window.Lampa && Lampa.Noty && Lampa.Noty.show) {
      Lampa.Noty.show('Плагин загружен — Версия ' + PLUGIN_VERSION, { time: 5000 });
    }
  }

  function registerSettings() {
    safe(function () {
      if (!window.Lampa || !Lampa.SettingsApi) return;
      Lampa.SettingsApi.addComponent({
        component: SETTING_COMP,
        name: 'Новый интерфейс',
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M10 8l6 4-6 4z"/></svg>'
      });

      Lampa.SettingsApi.addParam({
        component: SETTING_COMP,
        param: {
          name: SETTING_AUTO,
          type: 'trigger',
          default: true
        },
        field: {
          name: 'Версия ' + PLUGIN_VERSION + ': показывать диагностику при запуске',
          description: 'Показывает окно проверки возможностей Luxo при открытии Lampa'
        }
      });

      Lampa.SettingsApi.addParam({
        component: SETTING_COMP,
        param: {
          name: 'ui_diag_open',
          type: 'button'
        },
        field: {
          name: 'Открыть диагностику Luxo сейчас',
          description: 'Версия ' + PLUGIN_VERSION + ': проверить blur, анимации, YouTube, автозвук, синтез речи и TMDB'
        },
        onChange: function () {
          openDiagnosticModal();
        }
      });
    });
  }

  function start() {
    registerSettings();

    safe(function () {
      if (window.Lampa && Lampa.Noty && typeof Lampa.Noty.show === 'function') {
        Lampa.Noty.show('Плагин загружен — Версия ' + PLUGIN_VERSION + ' (диагностика)', { time: 5000 });
      }
    });

    if (isAutoDiagEnabled()) {
      setTimeout(function () {
        safe(openDiagnosticModal);
      }, 1200);
    }
  }

  if (window.appready) {
    start();
  } else if (window.Lampa && Lampa.Listener) {
    Lampa.Listener.follow('app', function (e) {
      if (e && e.type === 'ready') start();
    });
  }
})();
