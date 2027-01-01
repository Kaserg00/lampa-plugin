// Lampa Apple TV UI — Версия 11 (трейлер без sandbox + живые кадры из фильма без чёрного экрана)
(function () {
  'use strict';

  if (window.atv_ui_v11_loaded) return;
  window.atv_ui_v11_loaded = true;

  var PLUGIN_VERSION = '11';
  var THEME_STYLE_ID = 'atv-ui-style';
  var DIAG_STYLE_ID = 'atv-diag-style';
  var TOPBAR_CLASS = 'atv-head-bar';
  var SETTING_COMP = 'ui_new';
  var SNOW_AMBIENT_ID = 'atv-snow-ambient';
  var HOLIDAY_BURST_ID = 'atv-holiday-burst';
  var TRAILER_STAGE_ID = 'atv-trailer-stage';
  var TRAILER_PILL_ID = 'atv-trailer-pill';
  var FALLBACK_TMDB_KEY = '4ef0d7355d9ffb5151e987764708ce96';

  var SCRIPT_SRC = (document.currentScript && document.currentScript.src) || '';
  var BASE_URL = SCRIPT_SRC
    ? SCRIPT_SRC.slice(0, SCRIPT_SRC.lastIndexOf('/') + 1)
    : 'https://kaserg00.github.io/lampa-plugin/';

  // Минимальный валидный 0.05с тихий PCM WAV (8kHz, 8-bit, mono) для ручной диагностики
  var SILENT_WAV =
    'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
  var YT_TEST_ID = 'aqz-KE-bpKQ';

  var CITIES = {
    tbilisi: ['Тбилиси', 41.72, 44.79],
    batumi: ['Батуми', 41.65, 41.64],
    kutaisi: ['Кутаиси', 42.27, 42.70],
    yerevan: ['Ереван', 40.18, 44.51],
    moscow: ['Москва', 55.75, 37.62],
    spb: ['Санкт-Петербург', 59.93, 30.36],
    krasnodar: ['Краснодар', 45.04, 38.98],
    almaty: ['Алматы', 43.24, 76.95],
    astana: ['Астана', 51.16, 71.47],
    minsk: ['Минск', 53.90, 27.57],
    kyiv: ['Киев', 50.45, 30.52],
    istanbul: ['Стамбул', 41.01, 28.98],
    dubai: ['Дубай', 25.20, 55.27],
    warsaw: ['Варшава', 52.23, 21.01],
    berlin: ['Берлин', 52.52, 13.40]
  };

  var TOP_TABS = [
    { id: 'main', title: 'Главная' },
    { id: 'movie', title: 'Фильмы' },
    { id: 'tv', title: 'Сериалы' },
    { id: 'cartoon', title: 'Мультфильмы' },
    { id: 'iptv', title: 'TV' },
    { id: 'my', title: 'Моё' },
    { id: 'search', title: 'Поиск' }
  ];

  var GLASS_VALUES = {
    '0': '0% (плотный фон)',
    '10': '10%',
    '20': '20%',
    '30': '30%',
    '40': '40%',
    '50': '50% (рекомендуется)',
    '60': '60%',
    '70': '70%',
    '80': '80%',
    '90': '90%',
    '100': '100% (прозрачно)'
  };

  var NEWYEAR_MODES = {
    holidays: '15 дек – 14 янв (авто)',
    always: 'Всегда для новогодних фильмов'
  };

  var HOLIDAY_KW_IDS = {
    65: 1,
    1991: 1,
    2902: 1,
    10085: 1,
    159315: 1,
    160384: 1,
    179430: 1,
    207317: 1,
    207318: 1,
    207319: 1,
    207320: 1,
    207321: 1,
    269254: 1
  };

  var HOLIDAY_TEXT_RE =
    /(рождеств|новый год|новогод|ёлка|ёлки|елки|дед мороз|снегурочк|санта|гринч|один дома|ирония судьбы|с л[её]гким паром|карнавальная ночь|чародеи|морозко|щелкунчик|снеговик|полярный экспресс|клаус|сочельник|отпуск по обмену|реальная любовь|снежная королева|двенадцать месяцев|кошмар перед рождеством|подарок на рождество|плохой санта|крепкий орешек|хранители снов|святой николай|christmas|xmas|x-mas|santa|grinch|home alone|new year|nutcracker|scrooge|polar express|frosty|krampus|\bklaus\b|jingle|\bnoel\b|mistletoe|reindeer|north pole|snow globe|love actually|the holiday|die hard|bad santa|the holdovers|arthur christmas|\belf\b)/i;

  var HOLIDAY_KW_NAME_RE =
    /(christmas|santa|holiday|new year|xmas|reindeer|grinch|snowman|north pole|nutcracker|scrooge|krampus)/i;

  var TMDB_GENRES_RU = {
    28: 'Боевик', 12: 'Приключения', 16: 'Мультфильм', 35: 'Комедия',
    80: 'Криминал', 99: 'Документальный', 18: 'Драма', 10751: 'Семейный',
    14: 'Фэнтези', 36: 'История', 27: 'Ужасы', 10402: 'Музыка',
    9648: 'Детектив', 10749: 'Мелодрама', 878: 'Фантастика', 10770: 'ТВ-фильм',
    53: 'Триллер', 10752: 'Военный', 37: 'Вестерн',
    10759: 'Боевик', 10762: 'Детский', 10763: 'Новости',
    10764: 'Реалити', 10765: 'Фантастика', 10766: 'Мыльная опера',
    10767: 'Ток-шоу', 10768: 'Война и политика'
  };

  var CARD_EXPAND_DELAY = 300;
  var CARD_FAST_SCROLL_DELAY = 380;

  var TRAILER_DELAY_VALUES = {
    '1.5': '1,5 секунды',
    '2': '2 секунды',
    '3': '3 секунды'
  };

  var TRAILER_SOUND_VALUES = {
    '5': 'Через 5 секунд',
    '6': 'Через 6 секунд',
    '7': 'Через 7 секунд',
    'off': 'Не скрывать карточки'
  };

  var TRAILER_SOURCE_VALUES = {
    video: 'Видео-трейлер (внутри приложения)',
    backdrop: 'Только кадры из фильма (без YouTube)'
  };

  var clockTimer = null;
  var weatherTimer = null;
  var lastWeatherCity = '';
  var lastWeatherText = '';
  var activeTab = 'main';
  var overlayTab = '';
  var playerActive = false;
  var sharedAudioCtx = null;
  var holidayCache = {};
  var lastHolidayTriggeredKey = '';
  var lastHolidayTriggeredAt = 0;
  var holidayBurstTimer = null;
  var activeHolidayAudio = null;
  var cardExpandTimer = null;
  var focusedCardEl = null;
  var expandedCardEl = null;
  var lastCardFocusAt = 0;
  var cardDetailsCache = {};
  var cardDetailsPending = {};
  var trailerCache = {};
  var trailerStartTimer = null;
  var trailerCinemaTimer = null;
  var trailerFallbackTimer = null;
  var trailerStillProgressTimer = null;
  var trailerActiveCardEl = null;
  var trailerActiveData = null;
  var trailerCinemaActive = false;
  var trailerPrevController = 'content';
  var trailerBridgeId = '';
  var trailerFrameWindow = null;
  var trailerVideoPlaying = false;
  var trailerSessionSeq = 0;
  var backdropGalleryCache = {};
  var trailerSlideTimer = null;
  var trailerActiveLayer = 0;
  var lastTrailerDiag = 'Ожидание запуска';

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

  function getParam(name, def) {
    var v = safe(function () {
      return Lampa.Storage.get(name, def);
    }, def);
    if (v === '' || v === null || typeof v === 'undefined') return def;
    return v;
  }

  function isOn(name, def) {
    var v = getParam(name, def === false ? false : true);
    return v === true || v === 'true';
  }

  function tr(key, fallback) {
    var val = safe(function () {
      if (window.Lampa && Lampa.Lang && typeof Lampa.Lang.translate === 'function') {
        return Lampa.Lang.translate(key);
      }
      return '';
    }, '');
    if (!val || val === key) return fallback;
    return val;
  }

  function activeSource() {
    return safe(function () {
      if (window.Lampa && Lampa.Storage && typeof Lampa.Storage.field === 'function') {
        return Lampa.Storage.field('source') || 'tmdb';
      }
      return 'tmdb';
    }, 'tmdb');
  }

  function clampInt(val, min, max, def) {
    var n = parseInt(val, 10);
    if (isNaN(n)) return def;
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }

  function formatTime() {
    var d = new Date();
    var h = d.getHours();
    var m = d.getMinutes();
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }

  function isHolidaySeason() {
    var d = new Date();
    var m = d.getMonth();
    var day = d.getDate();
    return (m === 11 && day >= 15) || (m === 0 && day <= 14);
  }

  function isNewYearActive() {
    if (!isOn('ui_enabled', true)) return false;
    if (!isOn('ui_newyear', true)) return false;
    var mode = String(getParam('ui_newyear_mode', 'holidays'));
    return mode === 'always' || isHolidaySeason();
  }

  function weatherDesc(code) {
    code = parseInt(code, 10);
    if (isNaN(code)) return '';
    if (code === 0) return 'ясно';
    if (code === 1 || code === 2) return 'малооблачно';
    if (code === 3) return 'облачно';
    if (code === 45 || code === 48) return 'туман';
    if (code >= 51 && code <= 57) return 'морось';
    if (code >= 61 && code <= 67) return 'дождь';
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'снег';
    if (code >= 80 && code <= 82) return 'ливень';
    if (code >= 95) return 'гроза';
    return '';
  }

  // =========================================================================
  // 0. TMDB API & IMAGE HELPERS (VERIFIED WITH api_key + FALLBACK)
  // =========================================================================

  function buildTmdbUrl(endpoint) {
    var key = safe(function () {
      return window.Lampa && Lampa.TMDB && typeof Lampa.TMDB.key === 'function' ? Lampa.TMDB.key() : '';
    }, '') || FALLBACK_TMDB_KEY;

    var lang = safe(function () {
      return window.Lampa && Lampa.Storage && typeof Lampa.Storage.field === 'function'
        ? (Lampa.Storage.field('tmdb_lang') || 'ru')
        : 'ru';
    }, 'ru');

    var u = endpoint;
    if (u.indexOf('api_key=') === -1) {
      u += (u.indexOf('?') >= 0 ? '&' : '?') + 'api_key=' + encodeURIComponent(key);
    }
    if (u.indexOf('language=') === -1) {
      u += '&language=' + encodeURIComponent(lang);
    }

    var full = safe(function () {
      if (window.Lampa && Lampa.TMDB && typeof Lampa.TMDB.api === 'function') {
        return Lampa.TMDB.api(u);
      }
      return '';
    }, '');
    return full || ('https://api.themoviedb.org/3/' + u);
  }

  function tmdbGet(endpoint, onOk, onErr) {
    var url = buildTmdbUrl(endpoint);

    function fallbackViaSource() {
      var called = safe(function () {
        if (
          window.Lampa &&
          Lampa.Api &&
          Lampa.Api.sources &&
          Lampa.Api.sources.tmdb &&
          typeof Lampa.Api.sources.tmdb.get === 'function'
        ) {
          Lampa.Api.sources.tmdb.get(
            endpoint,
            {},
            function (data) { if (onOk) onOk(data); },
            function () { if (onErr) onErr(); }
          );
          return true;
        }
        return false;
      }, false);
      if (!called && onErr) onErr();
    }

    if (window.Lampa && Lampa.Reguest) {
      var net = new Lampa.Reguest();
      net.timeout(9000);
      net.silent(
        url,
        function (data) {
          if (typeof data === 'string') {
            try { data = JSON.parse(data); } catch (e) {}
          }
          if (data && typeof data === 'object' && !data.status_code) {
            if (onOk) onOk(data);
          } else {
            fallbackViaSource();
          }
        },
        fallbackViaSource
      );
      return net;
    }

    if ($ && typeof $.ajax === 'function') {
      $.ajax({
        url: url,
        dataType: 'json',
        timeout: 9000,
        success: function (data) { if (onOk) onOk(data); },
        error: fallbackViaSource
      });
    } else if (onErr) {
      onErr();
    }
    return null;
  }

  function getImgUrl(path, size) {
    if (!path) return '';
    var str = String(path);
    if (/^https?:\/\//i.test(str)) return str;
    if (str.charAt(0) !== '/') str = '/' + str;
    var s = size || 'w342';
    var res = safe(function () {
      if (window.Lampa && Lampa.TMDB && typeof Lampa.TMDB.image === 'function') {
        return Lampa.TMDB.image('t/p/' + s + str);
      }
      return '';
    }, '');
    return res || ('https://image.tmdb.org/t/p/' + s + str);
  }

  function cardColorFallback(card) {
    var palette = ['#27506b', '#6b3540', '#3d5a3a', '#4d3d73', '#73542c', '#285c5c'];
    var id = parseInt((card && card.id) || 0, 10) || 1;
    return palette[Math.abs(id) % palette.length];
  }

  // =========================================================================
  // 1. GLASS THEME, TOPBAR, APPLE TV SEARCH, TV HUB & HOLIDAY STYLES
  // =========================================================================

  function buildCss(themeOn, topbarOn, pct) {
    var t = pct / 100;
    var panelAlpha = (0.97 - t * 0.89).toFixed(2);
    var cardAlpha = (0.30 - t * 0.22).toFixed(2);
    var modalAlpha = (0.96 - t * 0.82).toFixed(2);
    var borderAlpha = (0.24 - t * 0.06).toFixed(2);
    var blurPx = 0;
    if (pct > 0 && pct <= 50) {
      blurPx = Math.round(4 + (pct / 50) * 6);
    } else if (pct > 50) {
      blurPx = Math.round(10 - ((pct - 50) / 50) * 7);
    }
    var blurCss = blurPx > 0
      ? '-webkit-backdrop-filter:blur(' + blurPx + 'px)!important;backdrop-filter:blur(' + blurPx + 'px)!important;'
      : '-webkit-backdrop-filter:none!important;backdrop-filter:none!important;';

    var panelBg =
      'linear-gradient(155deg,rgba(24,52,86,' + panelAlpha + ') 0%,rgba(42,32,74,' + panelAlpha + ') 55%,rgba(14,21,38,' + panelAlpha + ') 100%)';
    var modalBg =
      'linear-gradient(155deg,rgba(24,52,86,' + modalAlpha + ') 0%,rgba(42,32,74,' + modalAlpha + ') 55%,rgba(14,21,38,' + modalAlpha + ') 100%)';

    var css = '';

    // Базовые стили .atv-head-bar скрыты, когда верхняя строка выключена
    css += '.' + TOPBAR_CLASS + '{display:none}';

    if (themeOn) {
      // Фон и шрифт (не трогаем .player*)
      css +=
        'html body.atv-theme-on{' +
          'background:linear-gradient(135deg,#214057 0%,#2c203d 55%,#0c0e13 100%) fixed!important;' +
          'font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","SegoeUI",sans-serif' +
        '}' +
        'html body.atv-theme-on .background{opacity:0.35;transition:opacity .35s ease}' +

        // Прозрачный фон подложек настроек и списков, чтобы не гасить постеры сзади
        'html body.atv-theme-on .settings__layer,' +
        'html body.atv-theme-on .selectbox__layer{' +
          'background:transparent!important;' +
          '-webkit-backdrop-filter:none!important;backdrop-filter:none!important' +
        '}' +

        // Стеклянные панели Lampa
        'html body.atv-theme-on .settings__content,' +
        'html body.atv-theme-on .selectbox__content,' +
        'html body.atv-theme-on .settings-input__content,' +
        'html body.atv-theme-on .settings-input--free,' +
        'html body.atv-theme-on .navigation-bar__body,' +
        'html body.atv-theme-on .discuss-rules,' +
        'html body.atv-theme-on .bell__item,' +
        'html body.atv-theme-on .media-loading__status,' +
        'html body.atv-theme-on .noty__body,' +
        'html body.atv-theme-on.menu--open .wrap__left{' +
          'background:' + panelBg + '!important;' +
          blurCss +
          'border:1px solid rgba(176,208,255,' + borderAlpha + ')!important' +
        '}' +
        // Нативный экран поиска (если включён штатный поиск) — плотный фон без рамки
        'html body.atv-theme-on .search,' +
        'html body.atv-theme-on .search-box{' +
          'background:linear-gradient(155deg,rgba(20,42,70,0.93) 0%,rgba(34,26,62,0.93) 55%,rgba(11,16,30,0.96) 100%)!important;' +
          '-webkit-backdrop-filter:blur(12px)!important;backdrop-filter:blur(12px)!important;' +
          'border:0!important' +
        '}' +
        '@media screen and (min-width:960px){' +
          'html body.atv-theme-on .settings__content{width:38%!important}' +
        '}' +
        'html body.atv-theme-on .settings__content,' +
        'html body.atv-theme-on .selectbox__content{' +
          'border-left:1px solid rgba(176,208,255,0.24)!important;' +
          'border-top:0!important;border-right:0!important;border-bottom:0!important;' +
          'box-shadow:-14px 0 42px rgba(6,10,22,0.45)' +
        '}' +
        'html body.atv-theme-on .settings__head,' +
        'html body.atv-theme-on .selectbox__head{' +
          'padding:1.45em 1.45em 0.7em!important' +
        '}' +
        'html body.atv-theme-on .settings__title,' +
        'html body.atv-theme-on .selectbox__title{' +
          'font-size:1.9em!important;font-weight:700!important' +
        '}' +
        'html body.atv-theme-on .settings__body .scroll__body,' +
        'html body.atv-theme-on .selectbox__body .scroll__body{' +
          'padding:0.25em 1.35em 1.8em!important;box-sizing:border-box!important' +
        '}' +
        'html body.atv-theme-on .modal__content{' +
          'background:' + modalBg + '!important;' +
          blurCss +
          'border-radius:1.3em!important;' +
          'border:1px solid rgba(176,208,255,0.22)!important;' +
          'box-shadow:0 24px 64px rgba(6,10,22,0.55)' +
        '}' +
        'html body.atv-theme-on .noty__body{' +
          'border-radius:0.9em!important;' +
          'border:1px solid rgba(176,208,255,0.22)!important' +
        '}' +

        // Элементы настроек и списков (как на странице 10 макета PDF)
        'html body.atv-theme-on .settings-folder,' +
        'html body.atv-theme-on .settings-param,' +
        'html body.atv-theme-on .selectbox-item{' +
          'width:100%!important;' +
          'box-sizing:border-box!important;' +
          'margin:0 0 0.52em 0!important;' +
          'border-radius:0.85em!important;' +
          'background:rgba(76,108,160,' + cardAlpha + ')!important;' +
          'border:1px solid rgba(176,208,255,' + borderAlpha + ')!important;' +
          'transition:background-color .16s ease,color .16s ease,border-color .16s ease,box-shadow .16s ease' +
        '}' +
        'html body.atv-theme-on .settings-folder{' +
          'display:flex!important;' +
          'align-items:center!important;' +
          'padding:0.82em 1.15em!important' +
        '}' +
        'html body.atv-theme-on .settings-folder__icon{' +
          'width:1.55em!important;height:1.55em!important;margin-right:0.95em!important;flex-shrink:0' +
        '}' +
        'html body.atv-theme-on .settings-folder__icon>*{' +
          'width:1.55em!important;height:1.55em!important' +
        '}' +
        'html body.atv-theme-on .settings-folder__name{' +
          'font-size:1.16em!important;font-weight:600!important;line-height:1.25!important' +
        '}' +
        'html body.atv-theme-on .settings-param{' +
          'display:flex!important;' +
          'flex-wrap:wrap!important;' +
          'align-items:center!important;' +
          'justify-content:space-between!important;' +
          'padding:0.88em 1.2em!important' +
        '}' +
        'html body.atv-theme-on .settings-param__name{' +
          'font-size:1.12em!important;font-weight:500!important;margin:0!important;flex:1 1 auto' +
        '}' +
        'html body.atv-theme-on .settings-param__value{' +
          'font-size:1.04em!important;font-weight:600!important;color:#ffb547!important;margin-left:0.8em!important;flex-shrink:0' +
        '}' +
        'html body.atv-theme-on .settings-param__descr{' +
          'flex-basis:100%!important;font-size:0.82em!important;margin-top:0.35em!important;opacity:0.72!important;line-height:1.3!important' +
        '}' +
        'html body.atv-theme-on .selectbox-item{' +
          'padding:0.85em 1.15em!important' +
        '}' +
        'html body.atv-theme-on .settings-folder.focus,' +
        'html body.atv-theme-on .settings-param.focus,' +
        'html body.atv-theme-on .selectbox-item.focus,' +
        'html body.atv-theme-on .settings-folder.hover,' +
        'html body.atv-theme-on .settings-param.hover,' +
        'html body.atv-theme-on .selectbox-item.hover{' +
          'background:#fff!important;' +
          'color:#0d1321!important;' +
          'border-color:#fff!important;' +
          'box-shadow:0 6px 20px rgba(8,14,28,0.35)!important' +
        '}' +
        'html body.atv-theme-on .settings-folder.focus *,' +
        'html body.atv-theme-on .settings-param.focus *,' +
        'html body.atv-theme-on .selectbox-item.focus *,' +
        'html body.atv-theme-on .settings-folder.hover *,' +
        'html body.atv-theme-on .settings-param.hover *,' +
        'html body.atv-theme-on .selectbox-item.hover *{' +
          'color:#0d1321!important' +
        '}' +
        'html body.atv-theme-on .settings-folder.focus .settings-folder__icon,' +
        'html body.atv-theme-on .selectbox-item.focus .selectbox-item__checkbox,' +
        'html body.atv-theme-on .settings-folder.hover .settings-folder__icon,' +
        'html body.atv-theme-on .selectbox-item.hover .selectbox-item__checkbox{' +
          '-webkit-filter:invert(1);filter:invert(1)' +
        '}' +
        'html body.atv-theme-on .selectbox-item.focus::after{' +
          'border-color:#0d1321!important' +
        '}' +
        'html body.atv-theme-on .settings-param.focus .settings-param__value,' +
        'html body.atv-theme-on .settings-param.hover .settings-param__value{' +
          'color:#9a5800!important' +
        '}' +

        // Кнопки модалок и боковое меню
        'html body.atv-theme-on .modal__button,' +
        'html body.atv-theme-on .simple-button{' +
          'border-radius:0.75em!important;' +
          'transition:background-color .16s ease,color .16s ease,transform .16s ease' +
        '}' +
        'html body.atv-theme-on .modal__button.focus,' +
        'html body.atv-theme-on .simple-button.focus{' +
          'background:#fff!important;color:#0d1321!important' +
        '}' +
        'html body.atv-theme-on .menu__item{' +
          'border-radius:0.85em!important;' +
          'transition:background-color .16s ease,color .16s ease' +
        '}' +
        'html body.atv-theme-on .menu__item.focus,' +
        'html body.atv-theme-on .menu__item.hover{' +
          'background:#fff!important;color:#0d1321!important' +
        '}' +
        'html body.atv-theme-on .card-more__box,' +
        'html body.atv-theme-on .bookmarks-folder__layer{' +
          'background:rgba(76,108,160,' + cardAlpha + ')!important;' +
          'border:1px solid rgba(176,208,255,' + borderAlpha + ')!important' +
        '}';
    }

    if (topbarOn) {
      css +=
        'body.atv-topbar-on .head{' +
          'background:linear-gradient(180deg,rgba(10,16,30,0.88) 0%,rgba(10,16,30,0.48) 68%,rgba(10,16,30,0) 100%)' +
        '}' +
        'body.atv-topbar-on .head__body{' +
          'padding:0.65em 2.2em!important;' +
          'min-height:5em;' +
          'box-sizing:border-box' +
        '}' +
        'body.atv-topbar-on .head__logo-icon,' +
        'body.atv-topbar-on .head__menu-icon,' +
        'body.atv-topbar-on .head__title,' +
        'body.atv-topbar-on .head__actions,' +
        'body.atv-topbar-on .head__markers,' +
        'body.atv-topbar-on .head__time,' +
        'body.atv-topbar-on .head__backward{' +
          'display:none!important' +
        '}' +
        'body.atv-topbar-on .' + TOPBAR_CLASS + '{' +
          'display:flex;' +
          'align-items:center;' +
          'justify-content:space-between;' +
          'width:100%;' +
          'min-height:3.7em;' +
          'gap:0.8em;' +
          'transition:opacity .2s ease' +
        '}' +
        'body.atv-topbar-on.settings--open .' + TOPBAR_CLASS + ',' +
        'body.atv-topbar-on.selectbox--open .' + TOPBAR_CLASS + ',' +
        'body.atv-topbar-on.modal--open .' + TOPBAR_CLASS + ',' +
        'body.atv-topbar-on.search--open .' + TOPBAR_CLASS + '{' +
          'opacity:0.35' +
        '}' +
        'body.atv-topbar-on .wrap__content{' +
          'padding-top:5.4em!important' +
        '}' +
        'body.atv-topbar-on:not(.menu--open) .wrap__left{' +
          'width:15em!important;' +
          'margin-left:-15em!important;' +
          'visibility:hidden!important' +
        '}' +

        // Левый блок: крупные и чёткие время, город и погода (не .selector)
        '.atv-head-info{' +
          'display:flex;align-items:center;gap:0.95em;white-space:nowrap;min-width:16em;flex-shrink:0' +
        '}' +
        '.atv-head-time{' +
          'font-size:2.45em;font-weight:700;color:#fff;letter-spacing:-0.02em;line-height:1;text-shadow:0 2px 8px rgba(0,0,0,0.65)' +
        '}' +
        '.atv-head-weather{' +
          'display:flex;flex-direction:column;gap:0.14em;line-height:1.18' +
        '}' +
        '.atv-head-city{font-size:1.16em;font-weight:700;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,0.72)}' +
        '.atv-head-temp{font-size:1.16em;font-weight:600;color:#f4f8ff;text-shadow:0 1px 6px rgba(0,0,0,0.78)}' +

        // Центральное меню (7 разделов, включая TV) и правая кнопка «Настройки»
        '.atv-head-nav{display:flex;align-items:center;justify-content:center;gap:0.28em;flex:1;min-width:0}' +
        '.atv-head-right{display:flex;align-items:center;justify-content:flex-end;min-width:7.8em;flex-shrink:0}' +
        '.atv-head-btn{' +
          'color:rgba(255,255,255,0.84);' +
          'background:transparent;' +
          'font-size:1.08em;' +
          'font-weight:600;' +
          'padding:0.5em 0.95em;' +
          'border-radius:0.75em;' +
          'white-space:nowrap;' +
          'cursor:pointer;' +
          'line-height:1.2;' +
          'transition:background-color .16s ease,color .16s ease,transform .16s ease,box-shadow .16s ease' +
        '}' +
        '.atv-head-btn.atv-active{' +
          'background:#fff;color:#0d1321' +
        '}' +
        '.' + TOPBAR_CLASS + '.atv-focused .atv-head-btn.atv-active:not(.focus):not(.hover){' +
          'background:rgba(255,255,255,0.22);color:#fff' +
        '}' +
        '.atv-head-btn.focus,' +
        '.atv-head-btn.hover{' +
          'background:#fff!important;' +
          'color:#0d1321!important;' +
          'transform:scale(1.06);' +
          'box-shadow:0 0 0 3px #ffb547,0 8px 24px rgba(0,0,0,0.45)' +
        '}';
    }

    // === APPLE TV SEARCH SCREEN (ЖИДКОЕ СТЕКЛО, ИСТОРИЯ ВНИЗУ, БЕЗ ЭКРАННОЙ КЛАВИАТУРЫ) & TV/IPTV HUB ===
    var lgTopA = (0.24 - t * 0.12).toFixed(2);
    var lgMidA = (0.18 - t * 0.08).toFixed(2);
    var lgBotA = (0.44 - t * 0.28).toFixed(2);
    var lgBorderA = (0.34 - t * 0.12).toFixed(2);
    var lgSurface =
      'linear-gradient(145deg,rgba(255,255,255,' + lgTopA + ') 0%,rgba(130,180,242,' + lgMidA + ') 42%,rgba(22,38,70,' + lgBotA + ') 100%)';
    var lgFocusSurface =
      'linear-gradient(145deg,rgba(255,255,255,' + (0.34 - t * 0.08).toFixed(2) + ') 0%,rgba(164,208,255,' + (0.24 - t * 0.06).toFixed(2) + ') 45%,rgba(34,58,104,' + (0.48 - t * 0.22).toFixed(2) + ') 100%)';
    var lgChipSurface =
      'linear-gradient(145deg,rgba(255,255,255,' + (0.20 - t * 0.10).toFixed(2) + ') 0%,rgba(116,166,232,' + (0.14 - t * 0.06).toFixed(2) + ') 48%,rgba(18,32,60,' + (0.38 - t * 0.24).toFixed(2) + ') 100%)';
    var lgShadow =
      'inset 0 1px 1px rgba(255,255,255,0.34),inset 0 -1px 0 rgba(140,188,255,0.14),0 10px 28px rgba(6,10,22,0.34)';
    var lgFocusShadow =
      '0 0 0 3px #ffb547,inset 0 1px 2px rgba(255,255,255,0.62),inset 0 -1px 1px rgba(170,212,255,0.28),0 14px 36px rgba(6,10,22,0.48)';

    css +=
      '.atv-search-page,.atv-tv-page{' +
        'width:100%;height:calc(100vh - 5.4em);box-sizing:border-box;overflow-y:auto;overflow-x:hidden;' +
        'padding:1.1em 2.4em 2.6em;color:#fff;scroll-behavior:smooth;' +
        'font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","Helvetica Neue",Arial,sans-serif;' +
        '-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility' +
      '}' +
      '.atv-search-page::-webkit-scrollbar,.atv-tv-page::-webkit-scrollbar{display:none}' +
      '.atv-s-top{display:flex;align-items:stretch;height:4.1em;gap:0.9em;margin-bottom:1.25em}' +
      '.atv-s-input{' +
        'flex:1;min-width:0;height:100%;padding:0 1.35em;border-radius:1.15em;box-sizing:border-box;' +
        'display:flex;align-items:center;gap:0.75em;color:#ffffff;' +
        'background:' + lgSurface + ';' +
        blurCss +
        'border:1px solid rgba(220,236,255,' + lgBorderA + ');' +
        'box-shadow:' + lgShadow + ';cursor:pointer;' +
        'transition:background .16s ease,color .16s ease,border-color .16s ease,box-shadow .16s ease' +
      '}' +
      '.atv-s-input-icon{width:1.45em;height:1.45em;flex:0 0 auto;opacity:0.9;display:flex;align-items:center;justify-content:center}' +
      '.atv-s-input-icon svg{width:100%;height:100%;display:block}' +
      '.atv-s-input-el{' +
        'flex:1;min-width:0;width:100%;height:100%;border:0;outline:none;background:transparent;' +
        'color:#ffffff;font-family:inherit;font-size:1.42em;font-weight:600;letter-spacing:0.01em;' +
        'text-shadow:0 1px 4px rgba(6,10,22,0.45);caret-color:#ffb547;-webkit-appearance:none;appearance:none' +
      '}' +
      '.atv-s-input-el::placeholder{color:rgba(232,242,255,0.78);font-weight:500}' +
      '.atv-s-input.atv-focus{' +
        'background:' + lgFocusSurface + '!important;color:#ffffff!important;border-color:rgba(255,255,255,0.88)!important;' +
        'box-shadow:' + lgFocusShadow + '!important' +
      '}' +
      '.atv-s-input.atv-focus .atv-s-input-el::placeholder{color:rgba(244,249,255,0.92)}' +
      '.atv-s-voice,.atv-s-clear{' +
        'height:100%;padding:0 1.45em;border-radius:1.15em;box-sizing:border-box;' +
        'display:flex;align-items:center;justify-content:center;gap:0.55em;' +
        'font-size:1.14em;font-weight:600;color:#ffffff;white-space:nowrap;cursor:pointer;' +
        'text-shadow:0 1px 4px rgba(6,10,22,0.4);' +
        'background:' + lgSurface + ';' +
        blurCss +
        'border:1px solid rgba(220,236,255,' + lgBorderA + ');' +
        'box-shadow:' + lgShadow + ';' +
        'transition:background .16s ease,color .16s ease,border-color .16s ease,box-shadow .16s ease' +
      '}' +
      '.atv-s-clear{padding:0 1.15em}' +
      '.atv-s-voice svg,.atv-s-clear svg{width:1.25em;height:1.25em;flex:0 0 auto;display:block}' +
      '.atv-s-voice.atv-focus,.atv-s-clear.atv-focus{' +
        'background:' + lgFocusSurface + '!important;color:#ffffff!important;border-color:rgba(255,255,255,0.88)!important;' +
        'box-shadow:' + lgFocusShadow + '!important' +
      '}' +

      // История поиска (сразу под полем ввода — в стиле жидкого стекла)
      '.atv-s-recent{display:flex;align-items:center;gap:0.68em;flex-wrap:wrap;margin-bottom:1.45em;min-height:2.7em}' +
      '.atv-s-recent-label{font-size:1.08em;font-weight:600;color:rgba(226,238,255,0.9);margin-right:0.3em}' +
      '.atv-s-recent-empty{font-size:1.02em;color:rgba(218,232,250,0.68);font-weight:500}' +
      '.atv-s-chip{' +
        'padding:0.56em 1.2em;border-radius:999px;background:' + lgChipSurface + ';' +
        blurCss +
        'border:1px solid rgba(220,236,255,' + lgBorderA + ');' +
        'box-shadow:inset 0 1px 1px rgba(255,255,255,0.30),0 6px 18px rgba(6,10,22,0.28);' +
        'color:#ffffff;font-size:1.04em;font-weight:600;cursor:pointer;white-space:nowrap;' +
        'text-shadow:0 1px 3px rgba(6,10,22,0.38);' +
        'transition:background .14s ease,color .14s ease,border-color .14s ease,box-shadow .14s ease' +
      '}' +
      '.atv-s-chip.atv-s-chip--muted{color:rgba(224,236,252,0.84)}' +
      '.atv-s-chip.atv-focus{' +
        'background:' + lgFocusSurface + '!important;color:#ffffff!important;border-color:rgba(255,255,255,0.88)!important;' +
        'box-shadow:' + lgFocusShadow + '!important' +
      '}' +

      // Результаты поиска (карточки постеров)
      '.atv-s-status{font-size:1.08em;color:rgba(224,236,252,0.88);margin-bottom:0.95em;font-weight:600}' +
      '.atv-s-results{display:flex;flex-direction:column;gap:1.1em}' +
      '.atv-s-card-row{display:flex;gap:1.15em;align-items:flex-start}' +
      '.atv-s-card{' +
        'width:11.6em;flex:0 0 auto;cursor:pointer;position:relative;border-radius:0.95em;' +
        'transition:transform .18s ease,box-shadow .18s ease' +
      '}' +
      '.atv-s-card__box{' +
        'position:relative;width:100%;height:16.8em;border-radius:0.95em;overflow:hidden;' +
        'padding:0.75em;box-sizing:border-box;display:flex;flex-direction:column;justify-content:flex-end;gap:0.2em;' +
        'border:2px solid rgba(255,255,255,0.08);transition:border-color .18s ease,box-shadow .18s ease' +
      '}' +
      '.atv-s-card__box::before{' +
        'content:"";position:absolute;inset:0;z-index:1;' +
        'background:linear-gradient(180deg,rgba(10,14,24,0) 42%,rgba(10,14,24,0.92) 100%)' +
      '}' +
      '.atv-s-card__img{position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;z-index:0;display:block;pointer-events:none}' +
      '.atv-s-card__rate{' +
        'position:absolute;top:0.55em;right:0.55em;z-index:2;padding:0.18em 0.48em;border-radius:0.45em;' +
        'background:rgba(10,14,24,0.78);color:#ffb547;font-size:0.82em;font-weight:700' +
      '}' +
      '.atv-s-card__title{' +
        'position:relative;z-index:2;font-size:0.98em;font-weight:700;color:#fff;line-height:1.22;' +
        'display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden' +
      '}' +
      '.atv-s-card__meta{position:relative;z-index:2;font-size:0.8em;color:rgba(218,228,245,0.86)}' +
      '.atv-s-card.atv-focus{transform:scale(1.06);z-index:4}' +
      '.atv-s-card.atv-focus .atv-s-card__box{border-color:#fff;box-shadow:0 0 0 3px #ffb547,0 14px 34px rgba(0,0,0,0.6)}' +

      // Экран TV / IPTV (когда IPTV плагин ещё не подключён)
      '.atv-tv-card{' +
        'max-width:44em;margin:2.5em auto;padding:2.2em 2.4em;border-radius:1.4em;' +
        'background:linear-gradient(155deg,rgba(24,52,86,0.65) 0%,rgba(42,32,74,0.65) 55%,rgba(14,21,38,0.82) 100%);' +
        'border:1px solid rgba(176,208,255,0.24);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)' +
      '}' +
      '.atv-tv-title{font-size:2em;font-weight:800;margin:0 0 0.4em}' +
      '.atv-tv-desc{font-size:1.08em;color:rgba(220,230,245,0.88);line-height:1.45;margin:0 0 1.4em}' +
      '.atv-tv-actions{display:flex;gap:0.8em;flex-wrap:wrap}' +
      '.atv-tv-btn{' +
        'padding:0.75em 1.45em;border-radius:0.8em;background:rgba(255,255,255,0.14);border:1px solid rgba(176,208,255,0.22);' +
        'color:#fff;font-size:1.05em;font-weight:600;cursor:pointer;transition:background-color .15s ease,color .15s ease,transform .15s ease' +
      '}' +
      '.atv-tv-btn.atv-focus{background:#fff;color:#0d1321;border-color:#fff;transform:scale(1.04);box-shadow:0 0 0 3px #ffb547}' +

      // === НОВОГОДНЯЯ АНИМАЦИЯ (ФОНОВЫЙ СНЕГ НИЖЕ КОНТЕНТА, ВСПЫШКА ПРИ ВЫБОРЕ ФИЛЬМА ПОВЕРХ, СКРЫТО В ПЛЕЕРЕ) ===
      '#' + SNOW_AMBIENT_ID + '{' +
        'position:fixed;top:0;left:0;right:0;bottom:0;pointer-events:none;z-index:2;overflow:hidden' +
      '}' +
      '#' + HOLIDAY_BURST_ID + '{' +
        'position:fixed;top:0;left:0;right:0;bottom:0;pointer-events:none;z-index:12;overflow:hidden' +
      '}' +
      'body.player--open #' + SNOW_AMBIENT_ID + ',body.player--open #' + HOLIDAY_BURST_ID + '{display:none!important}' +
      '.atv-snow-flake{' +
        'position:absolute;top:-14px;border-radius:50%;background:#fff;pointer-events:none;' +
        'box-shadow:0 0 6px rgba(255,255,255,0.75);will-change:transform;animation:atv-snow-fall linear infinite' +
      '}' +
      '@keyframes atv-snow-fall{0%{transform:translate3d(0,0,0)}100%{transform:translate3d(42px,108vh,0)}}' +
      '.atv-holiday-glow{' +
        'position:absolute;top:0;left:0;right:0;height:28vh;' +
        'background:radial-gradient(ellipse at 50% 0%,rgba(255,214,130,0.24) 0%,rgba(140,206,255,0.12) 45%,rgba(0,0,0,0) 78%);' +
        'animation:atv-glow-fade 6s ease-out forwards' +
      '}' +
      '@keyframes atv-glow-fade{0%{opacity:0}18%{opacity:1}80%{opacity:0.85}100%{opacity:0}}' +
      '.atv-sparkle{' +
        'position:absolute;border-radius:50%;pointer-events:none;will-change:transform,opacity;' +
        'animation:atv-sparkle-twinkle ease-in-out infinite' +
      '}' +
      '@keyframes atv-sparkle-twinkle{0%,100%{transform:scale(0.5);opacity:0.15}50%{transform:scale(1.35);opacity:0.95}}' +
      '.atv-holiday-badge{' +
        'position:fixed;top:5.6em;right:2.4em;z-index:14;padding:0.55em 1.1em;border-radius:0.85em;' +
        'background:linear-gradient(135deg,rgba(26,58,96,0.88),rgba(48,34,82,0.88));' +
        'border:1px solid rgba(255,215,130,0.55);color:#ffe4a8;font-size:1.02em;font-weight:700;' +
        'box-shadow:0 10px 28px rgba(0,0,0,0.45);pointer-events:none;animation:atv-badge-pop 4.5s ease forwards' +
      '}' +
      '@keyframes atv-badge-pop{0%{opacity:0;transform:translateY(-10px)}12%{opacity:1;transform:translateY(0)}82%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(-8px)}}' +

      // === ЭТАП 2: КАРТОЧКИ И РАСКРЫТИЕ ПО ФОКУСУ (0,3 С, БЕЗ ДЁРГАНЬЯ ПРИ ЛИСТАНИИ) ===
      // Убираем штатный подскок animation-card-focus (translate3d(0,-1em,0)), включённый по умолчанию на Apple TV
      'html body.atv-card-expand-on .card.focus .card__view,' +
      'html body.atv-card-expand-on .card.hover .card__view{' +
        'animation:none!important;-webkit-animation:none!important;transform:none!important' +
      '}' +
      'html body.atv-card-expand-on .mapping--line>.card:not(.card--wide):not(.card--collection):not(.card--small):not(.card--category),' +
      'html body.atv-card-expand-on .items-cards>.card:not(.card--wide):not(.card--collection):not(.card--small):not(.card--category){' +
        'transition:none!important' +
      '}' +
      'html body.atv-card-expand-on .mapping--line>.card:not(.card--wide):not(.card--collection):not(.card--small):not(.card--category) .card__view,' +
      'html body.atv-card-expand-on .items-cards>.card:not(.card--wide):not(.card--collection):not(.card--small):not(.card--category) .card__view{' +
        'height:19.125em!important;padding-bottom:0!important;overflow:visible!important;border-radius:1em' +
      '}' +
      'html body.atv-card-expand-on .card .card__img{' +
        'object-fit:cover!important;object-position:center 22%!important;border-radius:1em!important' +
      '}' +
      'html body.atv-card-expand-on .card .card__title,' +
      'html body.atv-card-expand-on .card .card__age,' +
      'html body.atv-card-expand-on .card .card__vote{' +
        'transition:opacity .16s ease' +
      '}' +
      // Быстрое листание: только чёткая белая обводка (0 скачков, 0 подпрыгивания)
      'html body.atv-card-expand-on .card.focus .card__view::after{' +
        'content:"";position:absolute;top:-0.32em;left:-0.32em;right:-0.32em;bottom:-0.32em;' +
        'border:0.24em solid #ffffff!important;border-radius:1.24em!important;z-index:4;' +
        'pointer-events:none;transition:none!important;box-shadow:0 10px 28px rgba(0,0,0,0.48)!important' +
      '}' +
      // Остановка 0,3 с: плавное раскрытие (при уходе — мгновенный возврат ширины до scroll.update Lampa)
      'html body.atv-card-expand-on .mapping--line>.card.atv-card--expanded,' +
      'html body.atv-card-expand-on .items-cards>.card.atv-card--expanded{' +
        'width:26.5em!important;z-index:3;' +
        'transition:width .28s cubic-bezier(0.22,1,0.36,1)!important' +
      '}' +
      'html body.atv-card-expand-on .card.atv-card--expanded .card__title,' +
      'html body.atv-card-expand-on .card.atv-card--expanded .card__age,' +
      'html body.atv-card-expand-on .card.atv-card--expanded .card__vote,' +
      'html body.atv-card-expand-on .card.atv-card--info .card__title,' +
      'html body.atv-card-expand-on .card.atv-card--info .card__age,' +
      'html body.atv-card-expand-on .card.atv-card--info .card__vote{' +
        'opacity:0!important' +
      '}' +
      '.atv-card-clip{' +
        'position:absolute;top:0;left:0;right:0;bottom:0;border-radius:1em;overflow:hidden;pointer-events:none;z-index:2' +
      '}' +
      '.atv-card-backdrop{' +
        'position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;object-position:center 25%;' +
        'opacity:0;transition:opacity .28s ease;pointer-events:none;display:block' +
      '}' +
      '.atv-card-backdrop.is-loaded{opacity:1}' +
      '.atv-card-ov{' +
        'position:absolute;top:0;left:0;right:0;bottom:0;display:flex;flex-direction:column;justify-content:flex-end;' +
        'padding:1.05em 1.2em;box-sizing:border-box;pointer-events:none;opacity:0;transition:opacity .22s ease;' +
        'background:linear-gradient(180deg,rgba(8,12,24,0) 24%,rgba(8,12,24,0.62) 64%,rgba(8,12,24,0.95) 100%);' +
        'font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","Helvetica Neue",Arial,sans-serif' +
      '}' +
      '.card.atv-card--expanded .atv-card-ov,.card.atv-card--info .atv-card-ov{opacity:1}' +
      '.atv-card-ov-title{' +
        'font-size:1.34em;font-weight:700;color:#ffffff;line-height:1.18;margin-bottom:0.34em;' +
        'text-shadow:0 2px 8px rgba(0,0,0,0.65);' +
        'display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden' +
      '}' +
      '.atv-card-ov-meta{' +
        'display:flex;align-items:center;flex-wrap:wrap;gap:0.42em;' +
        'font-size:0.94em;font-weight:500;color:rgba(232,242,255,0.94);line-height:1.3;' +
        'text-shadow:0 1px 4px rgba(0,0,0,0.55)' +
      '}' +
      '.atv-card-ov-dot{opacity:0.6}' +
      '.atv-card-ov-rate{' +
        'display:inline-flex;align-items:center;gap:0.2em;padding:0.12em 0.52em;border-radius:999px;' +
        'background:rgba(255,181,71,0.24);border:1px solid rgba(255,181,71,0.62);' +
        'color:#ffd27d;font-weight:700;font-size:0.92em' +
      '}' +

      // === ЭТАП 3: ТРЕЙЛЕР НА ФОНЕ (1,5 С) И МЯГКИЙ ПОЛНОЭКРАННЫЙ КИНО-РЕЖИМ (5–7 С) ===
      '#' + TRAILER_STAGE_ID + '{' +
        'position:fixed;top:0;left:0;right:0;bottom:0;z-index:1;pointer-events:none;' +
        'opacity:0;overflow:hidden;background:rgba(9,13,24,0.38);transition:opacity 1.1s cubic-bezier(0.22,1,0.36,1)' +
      '}' +
      '#' + TRAILER_STAGE_ID + '.is-active{opacity:1}' +
      '.atv-tr-backdrop{' +
        'position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;object-position:center 22%;' +
        'opacity:0;transition:opacity 1.25s ease-in-out;pointer-events:none;display:block;will-change:transform,opacity' +
      '}' +
      '.atv-tr-backdrop.is-loaded{opacity:1;animation:atv-tr-kenburns 26s ease-out forwards}' +
      '@keyframes atv-tr-kenburns{0%{transform:scale(1)}100%{transform:scale(1.07)}}' +
      '.atv-tr-frame{' +
        'position:absolute;top:0;left:0;width:100%;height:100%;border:0;opacity:0;' +
        'transition:opacity 1.2s ease-in-out;pointer-events:none;z-index:2;display:block' +
      '}' +
      '.atv-tr-frame.is-playing{opacity:1}' +
      '.atv-tr-vignette{' +
        'position:absolute;top:0;left:0;right:0;bottom:0;z-index:3;pointer-events:none;' +
        'background:linear-gradient(180deg,rgba(10,16,30,0.68) 0%,rgba(10,16,30,0.34) 38%,rgba(10,16,30,0.72) 78%,rgba(10,16,30,0.92) 100%);' +
        'transition:opacity 1.45s cubic-bezier(0.22,1,0.36,1)' +
      '}' +
      '.atv-tr-cinema-vignette{' +
        'position:absolute;top:0;left:0;right:0;bottom:0;z-index:3;pointer-events:none;opacity:0;' +
        'background:linear-gradient(180deg,rgba(8,12,22,0.16) 0%,rgba(8,12,22,0.03) 48%,rgba(8,12,22,0.56) 80%,rgba(8,12,22,0.88) 100%);' +
        'transition:opacity 1.45s cubic-bezier(0.22,1,0.36,1)' +
      '}' +
      '#' + TRAILER_PILL_ID + '{' +
        'position:fixed;top:5.0em;right:2.4em;z-index:13;padding:0.44em 1.08em;border-radius:999px;pointer-events:none;' +
        'opacity:0;transform:translateY(-6px);transition:opacity .7s ease,transform .7s ease;' +
        'background:linear-gradient(145deg,rgba(255,255,255,0.18),rgba(20,34,62,0.62));' +
        '-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);' +
        'border:1px solid rgba(215,232,255,0.28);color:rgba(242,248,255,0.95);' +
        'font-size:0.94em;font-weight:600;box-shadow:0 8px 24px rgba(6,10,22,0.36);' +
        'font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","Helvetica Neue",Arial,sans-serif' +
      '}' +
      '#' + TRAILER_PILL_ID + '.is-visible{opacity:1;transform:translateY(0)}' +
      '.atv-tr-cinema-bar{' +
        'position:absolute;left:3.2em;right:3.2em;bottom:2.8em;z-index:4;pointer-events:none;' +
        'opacity:0;transform:translateY(18px);' +
        'transition:opacity 1.15s cubic-bezier(0.22,1,0.36,1) .25s,transform 1.15s cubic-bezier(0.22,1,0.36,1) .25s;' +
        'font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","Helvetica Neue",Arial,sans-serif' +
      '}' +
      '.atv-tr-cinema-title{' +
        'font-size:2.55em;font-weight:800;color:#ffffff;margin:0 0 0.45em 0;letter-spacing:-0.01em;' +
        'text-shadow:0 4px 20px rgba(0,0,0,0.68)' +
      '}' +
      '.atv-tr-progress{' +
        'width:100%;height:5px;border-radius:999px;background:rgba(255,255,255,0.24);overflow:hidden;margin-bottom:0.85em' +
      '}' +
      '.atv-tr-progress-fill{' +
        'width:0%;height:100%;border-radius:999px;background:#ffb547;transition:width .35s linear' +
      '}' +
      '.atv-tr-cinema-hint{' +
        'font-size:1.08em;font-weight:500;color:rgba(232,240,255,0.88);text-shadow:0 2px 10px rgba(0,0,0,0.68)' +
      '}' +
      'body .head,body .wrap,body #' + SNOW_AMBIENT_ID + '{' +
        'transition:opacity 1.4s cubic-bezier(0.22,1,0.36,1),transform 1.4s cubic-bezier(0.22,1,0.36,1)' +
      '}' +
      'body.atv-trailer-cinema .head{' +
        'opacity:0!important;transform:translateY(-10px);pointer-events:none!important' +
      '}' +
      'body.atv-trailer-cinema .wrap{' +
        'opacity:0!important;transform:scale(0.988);pointer-events:none!important' +
      '}' +
      'body.atv-trailer-cinema #' + SNOW_AMBIENT_ID + ',' +
      'body.atv-trailer-cinema #' + TRAILER_PILL_ID + '{' +
        'opacity:0!important;pointer-events:none!important' +
      '}' +
      // Важно: z-index остаётся 1, чтобы .head и .wrap реально плавно растворялись поверх видео без резкого скачка
      'body.atv-trailer-cinema #' + TRAILER_STAGE_ID + '{pointer-events:auto}' +
      'body.atv-trailer-cinema .atv-tr-vignette{opacity:0}' +
      'body.atv-trailer-cinema .atv-tr-cinema-vignette{opacity:1}' +
      'body.atv-trailer-cinema .atv-tr-cinema-bar{opacity:1;transform:translateY(0)}' +
      'body.player--open #' + TRAILER_STAGE_ID + ',body.player--open #' + TRAILER_PILL_ID + '{display:none!important}';

    return css;
  }

  function applyThemeStyles(overrideGlass) {
    safe(function () {
      var designOn = isOn('ui_enabled', true);
      var themeOn = designOn && isOn('ui_theme_on', true);
      var topbarOn = designOn && isOn('ui_topbar_on', true);
      var cardExpandOn = designOn && isOn('ui_card_expand', true);
      var trailersOn = designOn && isOn('ui_trailers_on', true);
      var rawGlass = (typeof overrideGlass !== 'undefined' && overrideGlass !== null && overrideGlass !== '')
        ? overrideGlass
        : getParam('ui_glass', '50');
      var pct = clampInt(rawGlass, 0, 100, 50);

      $('body').toggleClass('atv-theme-on', themeOn);
      $('body').toggleClass('atv-topbar-on', topbarOn);
      $('body').toggleClass('atv-card-expand-on', cardExpandOn);
      if (!cardExpandOn && typeof collapseExpandedCard === 'function') {
        collapseExpandedCard();
      }
      if (!trailersOn && typeof stopBackgroundTrailer === 'function') {
        stopBackgroundTrailer(false);
      }

      $('#' + THEME_STYLE_ID).remove();
      var css = buildCss(themeOn, topbarOn, pct);
      if (css) {
        $('head').append('<style id="' + THEME_STYLE_ID + '">' + css + '</style>');
      }
    });
  }

  // =========================================================================
  // 2. CLOCK & OPEN-METEO WEATHER
  // =========================================================================

  function fetchWeather(cityKey, cityData, done) {
    var url =
      'https://api.open-meteo.com/v1/forecast?latitude=' +
      cityData[1] +
      '&longitude=' +
      cityData[2] +
      '&current=temperature_2m,weather_code&timezone=auto';

    function handle(res) {
      if (typeof res === 'string') {
        try { res = JSON.parse(res); } catch (e) {}
      }
      if (res && res.current && typeof res.current.temperature_2m === 'number') {
        var t = Math.round(res.current.temperature_2m);
        var sign = t > 0 ? '+' : '';
        var desc = weatherDesc(res.current.weather_code);
        var text = sign + t + '°' + (desc ? ', ' + desc : '');
        lastWeatherCity = cityKey;
        lastWeatherText = text;
        done(text);
      }
    }

    safe(function () {
      if (window.Lampa && Lampa.Reguest) {
        var net = new Lampa.Reguest();
        net.timeout(8000);
        net.silent(url, handle, function () {});
        return;
      }
      if ($ && typeof $.ajax === 'function') {
        $.ajax({ url: url, dataType: 'json', timeout: 8000, success: handle });
      }
    });
  }

  function updateClockAndWeather(forceWeather) {
    var bar = $('.' + TOPBAR_CLASS);
    if (!bar.length) return;

    bar.find('.atv-head-time').text(formatTime());

    var cityKey = String(getParam('ui_city', 'tbilisi'));
    var cityData = CITIES[cityKey] || CITIES.tbilisi;
    bar.find('.atv-head-city').text(cityData[0]);

    if (forceWeather || cityKey !== lastWeatherCity || !lastWeatherText) {
      if (cityKey !== lastWeatherCity) {
        bar.find('.atv-head-temp').text('…');
      }
      fetchWeather(cityKey, cityData, function (txt) {
        if (String(getParam('ui_city', 'tbilisi')) === cityKey) {
          $('.' + TOPBAR_CLASS).find('.atv-head-temp').text(txt);
        }
      });
    } else {
      bar.find('.atv-head-temp').text(lastWeatherText);
    }
  }

  function startTimers() {
    stopTimers();
    updateClockAndWeather(true);
    clockTimer = setInterval(function () {
      safe(function () {
        $('.' + TOPBAR_CLASS).find('.atv-head-time').text(formatTime());
      });
    }, 10000);
    weatherTimer = setInterval(function () {
      safe(function () {
        updateClockAndWeather(true);
      });
    }, 1800000);
  }

  function stopTimers() {
    if (clockTimer) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
    if (weatherTimer) {
      clearInterval(weatherTimer);
      weatherTimer = null;
    }
  }

  // =========================================================================
  // 3. HOLIDAY DETECTION, ANIMATION & FESTIVE CHIME / CUSTOM AUDIO
  // =========================================================================

  function unlockAudio() {
    safe(function () {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!sharedAudioCtx) sharedAudioCtx = new AC();
      if (sharedAudioCtx.state === 'suspended' && typeof sharedAudioCtx.resume === 'function') {
        sharedAudioCtx.resume();
      }
    });
  }

  function playFestiveChime() {
    safe(function () {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!sharedAudioCtx) sharedAudioCtx = new AC();
      var ac = sharedAudioCtx;
      if (ac.state === 'suspended' && typeof ac.resume === 'function') {
        ac.resume();
      }

      // Нежный хрустальный рождественский перезвон (glockenspiel, 1.7с, без робот-речи)
      var notes = [
        [659.25, 0.00, 0.22, 0.11], // E5
        [659.25, 0.20, 0.22, 0.11], // E5
        [659.25, 0.40, 0.36, 0.12], // E5
        [659.25, 0.72, 0.18, 0.10], // E5
        [783.99, 0.90, 0.22, 0.11], // G5
        [523.25, 1.10, 0.24, 0.10], // C5
        [587.33, 1.30, 0.20, 0.10], // D5
        [659.25, 1.48, 0.55, 0.13], // E5
        [1046.5, 1.48, 0.65, 0.05]  // C6 shimmer
      ];

      var now = ac.currentTime + 0.03;
      for (var i = 0; i < notes.length; i++) {
        var freq = notes[i][0];
        var startOff = notes[i][1];
        var dur = notes[i][2];
        var vol = notes[i][3];

        var osc = ac.createOscillator();
        var osc2 = ac.createOscillator();
        var gain = ac.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + startOff);
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(freq * 2, now + startOff);

        var gain2 = ac.createGain();
        gain2.gain.setValueAtTime(0.18, now + startOff);

        gain.gain.setValueAtTime(0.0001, now + startOff);
        gain.gain.linearRampToValueAtTime(vol, now + startOff + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + startOff + dur);

        osc.connect(gain);
        osc2.connect(gain2);
        gain2.connect(gain);
        gain.connect(ac.destination);

        osc.start(now + startOff);
        osc2.start(now + startOff);
        osc.stop(now + startOff + dur + 0.04);
        osc2.stop(now + startOff + dur + 0.04);
      }
    });
  }

  function stopHolidaySound() {
    safe(function () {
      if (activeHolidayAudio) {
        activeHolidayAudio.pause();
        activeHolidayAudio = null;
      }
    });
  }

  function playHolidaySound() {
    if (playerActive) return;
    stopHolidaySound();

    var playedCustom = false;
    safe(function () {
      if (typeof window.Audio === 'function' && BASE_URL) {
        var audio = new Audio(BASE_URL + 'holiday.mp3');
        audio.volume = 0.85;
        activeHolidayAudio = audio;
        var fellBack = false;
        function fallback() {
          if (fellBack) return;
          fellBack = true;
          if (activeHolidayAudio === audio) activeHolidayAudio = null;
          playFestiveChime();
        }
        audio.onerror = fallback;
        var p = audio.play();
        playedCustom = true;
        if (p && typeof p.catch === 'function') {
          p.catch(fallback);
        }
      }
    });
    if (!playedCustom) playFestiveChime();
  }

  function applyAmbientSnow() {
    safe(function () {
      $('#' + SNOW_AMBIENT_ID).remove();
      if (playerActive || !isNewYearActive()) return;
      var layer = $('<div id="' + SNOW_AMBIENT_ID + '" aria-hidden="true"></div>');
      for (var i = 0; i < 18; i++) {
        var size = 3 + (i % 3);
        $('<i class="atv-snow-flake"></i>')
          .css({
            left: ((i * 53 + 7) % 100) + '%',
            width: size + 'px',
            height: size + 'px',
            opacity: (0.25 + (i % 4) * 0.1).toFixed(2),
            animationDuration: (10 + ((i * 3) % 7)) + 's',
            animationDelay: (-((i * 5) % 11)) + 's'
          })
          .appendTo(layer);
      }
      $('body').append(layer);
    });
  }

  function clearHolidayBurst() {
    if (holidayBurstTimer) {
      clearTimeout(holidayBurstTimer);
      holidayBurstTimer = null;
    }
    $('#' + HOLIDAY_BURST_ID).remove();
    $('.atv-holiday-badge').remove();
    stopHolidaySound();
  }

  function triggerHolidayCelebration(movieTitle) {
    safe(function () {
      if (playerActive) return;
      clearHolidayBurst();

      var layer = $('<div id="' + HOLIDAY_BURST_ID + '" aria-hidden="true"></div>');
      layer.append('<div class="atv-holiday-glow"></div>');

      for (var i = 0; i < 42; i++) {
        var size = 4 + (i % 5);
        $('<i class="atv-snow-flake"></i>')
          .css({
            left: ((i * 29 + 3) % 100) + '%',
            width: size + 'px',
            height: size + 'px',
            opacity: (0.45 + (i % 5) * 0.11).toFixed(2),
            animationDuration: (5.2 + ((i * 2.3) % 6.5)).toFixed(1) + 's',
            animationDelay: (-((i * 0.9) % 5)).toFixed(1) + 's'
          })
          .appendTo(layer);
      }

      for (var s = 0; s < 16; s++) {
        var spSize = 4 + (s % 4);
        var isGold = s % 2 === 0;
        $('<i class="atv-sparkle"></i>')
          .css({
            left: ((s * 37 + 6) % 94 + 3) + '%',
            top: ((s * 23 + 8) % 55 + 6) + '%',
            width: spSize + 'px',
            height: spSize + 'px',
            background: isGold ? '#ffd875' : '#bce6ff',
            boxShadow: isGold ? '0 0 12px #ffcf5c' : '0 0 12px #9ad8ff',
            animationDuration: (1.5 + (s % 4) * 0.45).toFixed(2) + 's',
            animationDelay: ((s % 5) * 0.25).toFixed(2) + 's'
          })
          .appendTo(layer);
      }

      $('body').append(layer);

      var badgeText = movieTitle ? '❄ Новогоднее настроение' : '❄ Новогодний эффект работает!';
      $('body').append('<div class="atv-holiday-badge">' + escHtml(badgeText) + '</div>');

      playHolidaySound();

      // Автоматически убираем вспышку через 12с, чтобы не мешать чтению карточки
      holidayBurstTimer = setTimeout(function () {
        $('#' + HOLIDAY_BURST_ID).remove();
        $('.atv-holiday-badge').remove();
        holidayBurstTimer = null;
      }, 12000);
    });
  }

  function hasHolidayKeywords(kwObj) {
    if (!kwObj) return false;
    var list = [];
    if (Array.isArray(kwObj)) list = kwObj;
    else if (Array.isArray(kwObj.keywords)) list = kwObj.keywords;
    else if (Array.isArray(kwObj.results)) list = kwObj.results;
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item) continue;
      if (item.id && HOLIDAY_KW_IDS[item.id]) return true;
      if (item.name && HOLIDAY_KW_NAME_RE.test(String(item.name))) return true;
    }
    return false;
  }

  function isHolidayCardSync(movie, data) {
    if (!movie) return false;
    var text = [
      movie.title || '',
      movie.name || '',
      movie.original_title || '',
      movie.original_name || '',
      movie.tagline || '',
      movie.overview || ''
    ].join(' ');
    if (HOLIDAY_TEXT_RE.test(text)) return true;
    if (hasHolidayKeywords(movie.keywords)) return true;
    if (data && hasHolidayKeywords(data.keywords)) return true;
    return false;
  }

  function checkAndCelebrateMovie(movie, data, methodHint) {
    if (!movie || !isNewYearActive()) return;
    var movieId = movie.id || movie.title || movie.name || '';
    var dedupKey = String(movieId);
    var now = Date.now();
    if (dedupKey && dedupKey === lastHolidayTriggeredKey && now - lastHolidayTriggeredAt < 4000) {
      return;
    }

    function fire() {
      var t = Date.now();
      if (dedupKey && dedupKey === lastHolidayTriggeredKey && t - lastHolidayTriggeredAt < 4000) return;
      lastHolidayTriggeredKey = dedupKey;
      lastHolidayTriggeredAt = t;
      triggerHolidayCelebration(movie.title || movie.name || '');
    }

    if (isHolidayCardSync(movie, data)) {
      if (movie.id) holidayCache[String(movie.id)] = true;
      fire();
      return;
    }

    if (movie.id) {
      var cacheKey = String(movie.id);
      if (typeof holidayCache[cacheKey] === 'boolean') {
        if (holidayCache[cacheKey]) fire();
        return;
      }
      var method = methodHint || (movie.first_air_date || movie.original_name ? 'tv' : 'movie');
      tmdbGet(method + '/' + movie.id + '/keywords', function (kwRes) {
        var matched = hasHolidayKeywords(kwRes);
        holidayCache[cacheKey] = matched;
        if (matched) fire();
      });
    }
  }

  // =========================================================================
  // 4. SHARED ROW NAVIGATOR FOR CUSTOM APPLE TV SCREENS (SEARCH & TV HUB)
  // =========================================================================

  function createRowNavigator(root, opts) {
    opts = opts || {};
    var rowIdx = 0;
    var colIdx = 0;

    function getRows() {
      var rows = [];
      root.find('[data-atv-row]').each(function () {
        var items = $(this).find('[data-atv-focusable]');
        if (items.length) rows.push({ el: $(this), items: items });
      });
      return rows;
    }

    function focusCurrent() {
      root.find('.atv-focus').removeClass('atv-focus');
      var rows = getRows();
      if (!rows.length) return null;
      if (rowIdx < 0) rowIdx = 0;
      if (rowIdx >= rows.length) rowIdx = rows.length - 1;
      var items = rows[rowIdx].items;
      if (colIdx < 0) colIdx = 0;
      if (colIdx >= items.length) colIdx = items.length - 1;
      var target = items.eq(colIdx);
      target.addClass('atv-focus');

      safe(function () {
        var node = target[0];
        if (node && typeof node.scrollIntoView === 'function') {
          node.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
        }
      });
      return target;
    }

    function bind() {
      Lampa.Controller.add('content', {
        toggle: function () {
          focusCurrent();
        },
        left: function () {
          var rows = getRows();
          if (!rows.length) return;
          if (colIdx > 0) {
            colIdx--;
            focusCurrent();
          } else {
            root.find('.atv-focus').removeClass('atv-focus');
            Lampa.Controller.toggle('menu');
          }
        },
        right: function () {
          var rows = getRows();
          if (!rows.length) return;
          if (colIdx < rows[rowIdx].items.length - 1) {
            colIdx++;
            focusCurrent();
          }
        },
        up: function () {
          if (rowIdx > 0) {
            rowIdx--;
            focusCurrent();
          } else {
            root.find('.atv-focus').removeClass('atv-focus');
            Lampa.Controller.toggle('head');
          }
        },
        down: function () {
          var rows = getRows();
          if (rowIdx < rows.length - 1) {
            rowIdx++;
            focusCurrent();
          }
        },
        enter: function () {
          unlockAudio();
          var cur = root.find('.atv-focus').first();
          if (cur.length) cur.trigger('atv:enter');
        },
        back: function () {
          if (opts.onBack) opts.onBack();
          else Lampa.Activity.backward();
        }
      });
      Lampa.Controller.toggle('content');
    }

    root.on('click', '[data-atv-focusable]', function (e) {
      if (e && e.stopPropagation) e.stopPropagation();
      unlockAudio();
      var clicked = $(this);
      var rows = getRows();
      for (var r = 0; r < rows.length; r++) {
        var idx = rows[r].items.index(clicked);
        if (idx >= 0) {
          rowIdx = r;
          colIdx = idx;
          break;
        }
      }
      focusCurrent();
      clicked.trigger('atv:enter');
    });

    return {
      bind: bind,
      focus: focusCurrent,
      setPos: function (r, c) { rowIdx = r; colIdx = c; }
    };
  }

  // =========================================================================
  // 5. APPLE TV SEARCH COMPONENT (atv_search — EXACTLY LIKE PHOTO MOCKUP)
  // =========================================================================

  function getSearchHistory() {
    var list = safe(function () {
      var raw = Lampa.Storage.get('search_history', []);
      return Array.isArray(raw) ? raw : [];
    }, []);
    // В Lampa свежие запросы лежат в конце массива — показываем их первыми
    var clean = [];
    for (var i = list.length - 1; i >= 0; i--) {
      var q = String(list[i] || '').trim();
      if (q && clean.indexOf(q) === -1) clean.push(q);
      if (clean.length >= 8) break;
    }
    return clean;
  }

  function saveSearchQuery(q) {
    var text = String(q || '').trim();
    if (!text) return;
    safe(function () {
      var raw = Lampa.Storage.get('search_history', []);
      if (!Array.isArray(raw)) raw = [];
      var filtered = [];
      for (var i = 0; i < raw.length; i++) {
        if (String(raw[i] || '').trim().toLowerCase() !== text.toLowerCase()) {
          filtered.push(raw[i]);
        }
      }
      filtered.push(text);
      if (filtered.length > 30) filtered = filtered.slice(filtered.length - 30);
      Lampa.Storage.set('search_history', filtered);
    });
  }

  function clearSearchHistory() {
    safe(function () {
      Lampa.Storage.set('search_history', []);
    });
  }

  function AtvSearchComponent() {
    var root = $('<div class="atv-search-page"></div>');
    var query = '';
    var searchTimer = null;
    var lastReqId = 0;
    var lastBlurAt = 0;
    var inputEl = null;
    var clearBtn = null;
    var nav = null;

    var ICON_SEARCH =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
        '<circle cx="11" cy="11" r="7.5"></circle><line x1="20" y1="20" x2="16.4" y2="16.4"></line>' +
      '</svg>';
    var ICON_MIC =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' +
        '<rect x="9" y="2.5" width="6" height="11" rx="3"></rect>' +
        '<path d="M5 10.5a7 7 0 0 0 14 0"></path><line x1="12" y1="17.5" x2="12" y2="21.5"></line>' +
      '</svg>';
    var ICON_CLEAR =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round">' +
        '<line x1="6" y1="6" x2="18" y2="18"></line><line x1="18" y1="6" x2="6" y2="18"></line>' +
      '</svg>';

    function isAppleTv() {
      return Boolean(
        window.Lampa && Lampa.Platform && typeof Lampa.Platform.is === 'function' && Lampa.Platform.is('apple_tv')
      );
    }

    function isTvNonApple() {
      return Boolean(
        window.Lampa && Lampa.Platform && typeof Lampa.Platform.is === 'function' &&
        (Lampa.Platform.is('android') || Lampa.Platform.is('tizen') || Lampa.Platform.is('webos'))
      );
    }

    function syncClearBtn() {
      if (!clearBtn || !clearBtn.length) return;
      if (query && query.length > 0) {
        clearBtn.css('display', 'flex').attr('data-atv-focusable', '1');
      } else {
        clearBtn.css('display', 'none').removeAttr('data-atv-focusable');
      }
    }

    function setQuery(val, doImmediate) {
      query = String(val || '');
      if (inputEl && inputEl.length && inputEl.val() !== query) {
        inputEl.val(query);
      }
      syncClearBtn();
      scheduleSearch(!!doImmediate);
    }

    function openCard(card) {
      if (!card) return;
      if (query.trim()) saveSearchQuery(query.trim());
      var method = card.media_type === 'tv' || card.first_air_date || card.original_name ? 'tv' : 'movie';
      Lampa.Activity.push({
        url: '',
        component: 'full',
        id: card.id,
        method: method,
        card: card,
        source: 'tmdb'
      });
    }

    function openNativeInput() {
      safe(function () {
        if (Date.now() - lastBlurAt < 700) return;
        if (isAppleTv()) {
          if (inputEl && inputEl[0]) inputEl[0].focus();
          window.location.assign('lampa://openkeyboard');
          return;
        }
        if (isTvNonApple() && window.Lampa && Lampa.Input && typeof Lampa.Input.edit === 'function') {
          Lampa.Input.edit(
            {
              title: 'Поиск фильмов и сериалов',
              value: query,
              free: true,
              nosave: true
            },
            function (val) {
              setQuery(val, true);
              if (query.trim().length >= 2) {
                saveSearchQuery(query.trim());
                renderRecent();
              }
              if (nav) nav.bind();
            }
          );
          return;
        }
        if (inputEl && inputEl[0]) inputEl[0].focus();
      });
    }

    function renderRecent() {
      var wrap = root.find('.atv-s-recent');
      wrap.empty();
      var list = getSearchHistory();
      wrap.append('<span class="atv-s-recent-label">История поиска:</span>');
      if (!list.length) {
        wrap.append('<span class="atv-s-recent-empty">Пока пусто — нажмите на поле выше для ввода</span>');
        return;
      }
      for (var i = 0; i < list.length; i++) {
        var term = list[i];
        var chip = $('<div class="atv-s-chip" data-atv-focusable="1">' + escHtml(term) + '</div>');
        (function (t) {
          chip.on('atv:enter', function () {
            setQuery(t, true);
          });
        })(term);
        wrap.append(chip);
      }
      var clr = $('<div class="atv-s-chip atv-s-chip--muted" data-atv-focusable="1">Очистить историю</div>');
      clr.on('atv:enter', function () {
        clearSearchHistory();
        renderRecent();
        if (nav) {
          nav.setPos(0, 0);
          nav.focus();
        }
      });
      wrap.append(clr);
    }

    function buildResultCard(card) {
      var title = card.title || card.name || card.original_title || card.original_name || 'Без названия';
      var date = card.release_date || card.first_air_date || '';
      var year = date ? String(date).slice(0, 4) : '';
      var typeLbl = card.media_type === 'tv' || card.first_air_date ? 'Сериал' : 'Фильм';
      var meta = [year, typeLbl].filter(Boolean).join(' • ');
      var rate = card.vote_average ? Number(card.vote_average).toFixed(1) : '';
      var imgUrl = getImgUrl(card.poster_path || card.backdrop_path, 'w342');

      var el = $(
        '<div class="atv-s-card" data-atv-focusable="1">' +
          '<div class="atv-s-card__box">' +
            (rate && rate !== '0.0' ? '<span class="atv-s-card__rate">' + escHtml(rate) + '</span>' : '') +
            '<div class="atv-s-card__title">' + escHtml(title) + '</div>' +
            (meta ? '<div class="atv-s-card__meta">' + escHtml(meta) + '</div>' : '') +
          '</div>' +
        '</div>'
      );

      var box = el.find('.atv-s-card__box');
      box.css('background-color', cardColorFallback(card));
      if (imgUrl) {
        var img = $('<img class="atv-s-card__img" alt="" />');
        img.on('error', function () { $(this).remove(); });
        img.attr('src', imgUrl);
        box.prepend(img);
      }

      el.on('atv:enter', function () { openCard(card); });
      return el;
    }

    function renderResults(items, statusText) {
      root.find('.atv-s-status').text(statusText || '');
      var box = root.find('.atv-s-results');
      box.empty();
      if (!items || !items.length) return;

      var perRow = 7;
      for (var i = 0; i < items.length; i += perRow) {
        var rowEl = $('<div class="atv-s-card-row" data-atv-row="results"></div>');
        var end = Math.min(i + perRow, items.length);
        for (var j = i; j < end; j++) {
          rowEl.append(buildResultCard(items[j]));
        }
        box.append(rowEl);
      }
    }

    function runSearch(qText) {
      var trimmed = String(qText || '').trim();
      if (trimmed.length < 2) {
        renderResults([], 'Нажмите на поле поиска или выберите запрос из истории');
        return;
      }
      var reqId = ++lastReqId;
      root.find('.atv-s-status').text('Поиск «' + trimmed + '»...');

      tmdbGet(
        'search/multi?query=' + encodeURIComponent(trimmed) + '&include_adult=false&page=1',
        function (res) {
          if (reqId !== lastReqId) return;
          var raw = (res && res.results) || [];
          var filtered = [];
          for (var i = 0; i < raw.length; i++) {
            var it = raw[i];
            if (!it) continue;
            if (it.media_type === 'person') continue;
            filtered.push(it);
          }
          if (!filtered.length) {
            renderResults([], 'По запросу «' + trimmed + '» ничего не найдено');
          } else {
            renderResults(filtered.slice(0, 21), 'Найдено: ' + filtered.length);
          }
        },
        function () {
          if (reqId !== lastReqId) return;
          renderResults([], 'Не удалось выполнить поиск (проверьте интернет или TMDB)');
        }
      );
    }

    function scheduleSearch(immediate) {
      if (searchTimer) {
        clearTimeout(searchTimer);
        searchTimer = null;
      }
      if (immediate) {
        runSearch(query);
      } else {
        searchTimer = setTimeout(function () {
          runSearch(query);
        }, 320);
      }
    }

    this.create = function () {
      if (this.activity && this.activity.loader) this.activity.loader(false);
      root.html(
        '<div class="atv-s-top" data-atv-row="top">' +
          '<div class="atv-s-input" data-atv-focusable="1">' +
            '<span class="atv-s-input-icon">' + ICON_SEARCH + '</span>' +
            '<input type="text" class="atv-s-input-el" autocomplete="off" spellcheck="false" placeholder="Введите название фильма или сериала..." />' +
          '</div>' +
          '<div class="atv-s-clear" style="display:none" title="Очистить">' + ICON_CLEAR + '</div>' +
          '<div class="atv-s-voice" data-atv-focusable="1">' + ICON_MIC + '<span>Голосовой поиск</span></div>' +
        '</div>' +
        '<div class="atv-s-recent" data-atv-row="recent"></div>' +
        '<div class="atv-s-status"></div>' +
        '<div class="atv-s-results"></div>'
      );

      inputEl = root.find('.atv-s-input-el');
      clearBtn = root.find('.atv-s-clear');

      root.find('.atv-s-input').on('atv:enter', openNativeInput);
      root.find('.atv-s-voice').on('atv:enter', openNativeInput);
      clearBtn.on('atv:enter', function () {
        setQuery('', true);
        if (nav) {
          nav.setPos(0, 0);
          nav.focus();
        }
      });

      inputEl.on('focus', function () {
        safe(function () {
          if (!isAppleTv() && window.Lampa && Lampa.Keypad && typeof Lampa.Keypad.disable === 'function') {
            Lampa.Keypad.disable();
          }
        });
      });

      inputEl.on('blur', function () {
        lastBlurAt = Date.now();
        safe(function () {
          if (window.Lampa && Lampa.Keypad && typeof Lampa.Keypad.enable === 'function') {
            Lampa.Keypad.enable();
          }
        });
        var v = String(inputEl.val() || '');
        query = v;
        syncClearBtn();
        if (v.trim().length >= 2) {
          saveSearchQuery(v.trim());
          renderRecent();
          scheduleSearch(true);
        }
      });

      inputEl.on('input change', function () {
        query = String(inputEl.val() || '');
        syncClearBtn();
        scheduleSearch(false);
      });

      inputEl.on('keydown', function (e) {
        var code = e && e.keyCode;
        if (code === 13 || code === 65376) {
          if (e.preventDefault) e.preventDefault();
          query = String(inputEl.val() || '');
          syncClearBtn();
          if (query.trim().length >= 2) {
            saveSearchQuery(query.trim());
            renderRecent();
          }
          scheduleSearch(true);
          if (inputEl[0]) inputEl[0].blur();
        } else if (code === 27 || code === 461) {
          if (e.preventDefault) e.preventDefault();
          if (inputEl[0]) inputEl[0].blur();
        } else if (code === 40) {
          if (e.preventDefault) e.preventDefault();
          if (inputEl[0]) inputEl[0].blur();
          if (nav) {
            nav.setPos(1, 0);
            nav.focus();
          }
        } else if (code === 38) {
          if (e.preventDefault) e.preventDefault();
          if (inputEl[0]) inputEl[0].blur();
          safe(function () { Lampa.Controller.toggle('head'); });
        }
      });

      syncClearBtn();
      renderRecent();
      renderResults([], 'Нажмите на поле поиска или выберите запрос из истории');

      nav = createRowNavigator(root);
      // Фокус сразу на поле ввода (жидкое стекло)
      nav.setPos(0, 0);
      return this.render();
    };

    this.start = function () {
      if (this.activity && this.activity.loader) this.activity.loader(false);
      activeTab = 'search';
      overlayTab = '';
      paintActiveTab();
      if (nav) nav.bind();
    };

    this.pause = function () {};
    this.stop = function () {};
    this.render = function () { return root; };
    this.destroy = function () {
      if (searchTimer) clearTimeout(searchTimer);
      safe(function () {
        if (window.Lampa && Lampa.Keypad && typeof Lampa.Keypad.enable === 'function') {
          Lampa.Keypad.enable();
        }
      });
      root.remove();
    };
  }

  // =========================================================================
  // 6. TV / IPTV HUB COMPONENT (atv_tv — FALLBACK IF NO IPTV PLUGIN ACTIVE)
  // =========================================================================

  function findInstalledIptvMenuItem() {
    var found = null;
    safe(function () {
      var byAction = $('.menu .menu__item[data-action="iptv"], .menu .menu__item[data-action*="iptv"]').first();
      if (byAction.length) {
        found = byAction;
        return;
      }
      $('.menu .menu__item').each(function () {
        if (found) return;
        var el = $(this);
        var txt = String(el.find('.menu__text').text() || el.text() || '').trim();
        if (/^iptv$|^tv$|^тв$|телевид|каналы/i.test(txt)) {
          found = el;
        }
      });
    });
    return found;
  }

  function openTvTab() {
    activeTab = 'iptv';
    overlayTab = '';
    paintActiveTab();

    // 1. Если установлен плагин IPTV (например @lampa IPTV) — запускаем его пункт меню напрямую
    var menuItem = findInstalledIptvMenuItem();
    if (menuItem && menuItem.length) {
      menuItem.trigger('hover:enter');
      return;
    }

    // 2. Если зарегистрирован компонент iptv — открываем его
    var hasIptvComp = safe(function () {
      return !!(window.Lampa && Lampa.Component && typeof Lampa.Component.get === 'function' && Lampa.Component.get('iptv'));
    }, false);
    if (hasIptvComp) {
      Lampa.Activity.push({ url: '', title: 'TV (IPTV)', component: 'iptv', page: 1 });
      return;
    }

    // 3. Иначе открываем аккуратный экран TV с кнопками настройки IPTV
    Lampa.Activity.push({ url: '', title: 'TV (IPTV)', component: 'atv_tv', page: 1 });
  }

  function AtvTvComponent() {
    var root = $('<div class="atv-tv-page"></div>');
    var nav = null;

    this.create = function () {
      if (this.activity && this.activity.loader) this.activity.loader(false);
      root.html(
        '<div class="atv-tv-card">' +
          '<h2 class="atv-tv-title">TV / IPTV</h2>' +
          '<p class="atv-tv-desc">Эта вкладка предназначена для ваших IPTV-каналов и плейлистов. ' +
          'Как только вы подключите IPTV-плагин (например, «@lampa IPTV» в Расширениях), нажатие на «TV» сверху будет сразу открывать список каналов.</p>' +
          '<div class="atv-tv-actions" data-atv-row="actions">' +
            '<div class="atv-tv-btn atv-tv-ext" data-atv-focusable="1">Открыть Настройки → Расширения</div>' +
            '<div class="atv-tv-btn atv-tv-menu" data-atv-focusable="1">Открыть левое меню Lampa</div>' +
          '</div>' +
        '</div>'
      );

      root.find('.atv-tv-ext').on('atv:enter', function () {
        safe(function () {
          if (window.Lampa && Lampa.Settings && typeof Lampa.Settings.create === 'function') {
            Lampa.Controller.toggle('settings');
            setTimeout(function () {
              try { Lampa.Settings.create('plugins'); } catch (e) {}
            }, 60);
          } else {
            Lampa.Controller.toggle('settings');
          }
        });
      });

      root.find('.atv-tv-menu').on('atv:enter', function () {
        safe(function () { Lampa.Controller.toggle('menu'); });
      });

      nav = createRowNavigator(root);
      return this.render();
    };

    this.start = function () {
      if (this.activity && this.activity.loader) this.activity.loader(false);
      activeTab = 'iptv';
      overlayTab = '';
      paintActiveTab();
      if (nav) nav.bind();
    };

    this.pause = function () {};
    this.stop = function () {};
    this.render = function () { return root; };
    this.destroy = function () { root.remove(); };
  }

  // =========================================================================
  // 7. TOPBAR MOUNTING, ACTIVE TAB SYNC & NATIVE LAMPA NAVIGATION
  // =========================================================================

  function paintActiveTab() {
    var showTab = overlayTab || activeTab;
    var bar = $('.' + TOPBAR_CLASS);
    if (!bar.length) return;
    bar.find('.atv-head-btn').removeClass('atv-active');
    bar.find('.atv-head-btn[data-atv-tab="' + showTab + '"]').addClass('atv-active');
  }

  function detectTabFromObject(obj) {
    if (!obj) return '';
    var comp = String(obj.component || '');
    var title = String(obj.title || '');
    if (comp === 'main') return 'main';
    if (comp === 'atv_search') return 'search';
    if (comp === 'atv_tv' || comp.indexOf('iptv') >= 0 || /\biptv\b/i.test(title)) return 'iptv';
    if (comp === 'category' || comp === 'category_full') {
      if (String(obj.genres) === '16') return 'cartoon';
      if (obj.url === 'tv') return 'tv';
      if (obj.url === 'movie') return 'movie';
    }
    if (comp === 'bookmarks' || comp === 'favorite' || comp === 'watch_history') {
      return 'my';
    }
    return '';
  }

  function syncActiveTabFromActivity(obj) {
    var target = obj || safe(function () {
      return Lampa.Activity && Lampa.Activity.active ? Lampa.Activity.active() : null;
    }, null);
    var detected = detectTabFromObject(target);
    if (detected) activeTab = detected;
    paintActiveTab();
  }

  function withParental(area, cb) {
    safe(function () {
      if (window.Lampa && Lampa.ParentalControl && typeof Lampa.ParentalControl.personal === 'function') {
        Lampa.ParentalControl.personal(area, cb, false, true);
      } else {
        cb();
      }
    });
  }

  function openRoute(routeName, params) {
    safe(function () {
      var cur = Lampa.Activity && Lampa.Activity.active ? Lampa.Activity.active() : null;
      if (cur && routeName === 'main' && cur.component === 'main') {
        Lampa.Controller.toggle('content');
        return;
      }
      if (cur && routeName === 'bookmarks' && cur.component === 'bookmarks') {
        Lampa.Controller.toggle('content');
        return;
      }
      if (window.Lampa && Lampa.Router && typeof Lampa.Router.call === 'function') {
        Lampa.Router.call(routeName, params);
      } else if (window.Lampa && Lampa.Activity && typeof Lampa.Activity.push === 'function') {
        var pushObj = {
          url: params.url || '',
          component: routeName,
          source: params.source || activeSource(),
          page: params.page || 1
        };
        if (params.title) pushObj.title = params.title;
        if (params.genres) pushObj.genres = params.genres;
        Lampa.Activity.push(pushObj);
      }
    });
  }

  function handleTabEnter(tabId) {
    unlockAudio();
    safe(function () {
      var src = activeSource();
      var srcLabel = String(src).toUpperCase();

      if (tabId === 'main') {
        activeTab = 'main';
        overlayTab = '';
        paintActiveTab();
        openRoute('main', { title: tr('title_main', 'Главная') + ' - ' + srcLabel });
      } else if (tabId === 'movie') {
        activeTab = 'movie';
        overlayTab = '';
        paintActiveTab();
        openRoute('category', {
          url: 'movie',
          title: tr('menu_movies', 'Фильмы') + ' - ' + srcLabel,
          source: src
        });
      } else if (tabId === 'tv') {
        activeTab = 'tv';
        overlayTab = '';
        paintActiveTab();
        openRoute('category', {
          url: 'tv',
          title: tr('menu_tv', 'Сериалы') + ' - ' + srcLabel,
          source: src
        });
      } else if (tabId === 'cartoon') {
        activeTab = 'cartoon';
        overlayTab = '';
        paintActiveTab();
        openRoute('category', {
          url: 'movie',
          genres: 16,
          title: tr('menu_multmovie', 'Мультфильмы') + ' - ' + srcLabel,
          source: src
        });
      } else if (tabId === 'iptv') {
        openTvTab();
      } else if (tabId === 'my') {
        withParental('bookmarks', function () {
          activeTab = 'my';
          overlayTab = '';
          paintActiveTab();
          openRoute('bookmarks', { title: tr('settings_input_links', 'Закладки') });
        });
      } else if (tabId === 'search') {
        if (isOn('ui_enabled', true) && isOn('ui_search_on', true)) {
          activeTab = 'search';
          overlayTab = '';
          paintActiveTab();
          var cur = Lampa.Activity && Lampa.Activity.active ? Lampa.Activity.active() : null;
          if (cur && cur.component === 'atv_search') {
            Lampa.Controller.toggle('content');
          } else {
            Lampa.Activity.push({ url: '', title: 'Поиск', component: 'atv_search', page: 1 });
          }
        } else {
          overlayTab = 'search';
          paintActiveTab();
          if (window.Lampa && Lampa.Search && typeof Lampa.Search.open === 'function') {
            Lampa.Search.open();
          } else if (window.Lampa && Lampa.Controller && typeof Lampa.Controller.toggle === 'function') {
            Lampa.Controller.toggle('search');
          }
        }
      } else if (tabId === 'settings') {
        withParental('settings', function () {
          overlayTab = 'settings';
          paintActiveTab();
          if (window.Lampa && Lampa.Controller && typeof Lampa.Controller.toggle === 'function') {
            Lampa.Controller.toggle('settings');
          }
        });
      }
    });
  }

  function mountTopbar() {
    safe(function () {
      var headBody = $('.head .head__body');
      if (!headBody.length) return;

      var existing = headBody.find('.' + TOPBAR_CLASS);
      if (existing.length) {
        updateClockAndWeather(false);
        paintActiveTab();
        return;
      }

      var navHtml = '';
      for (var i = 0; i < TOP_TABS.length; i++) {
        navHtml +=
          '<div class="atv-head-btn selector" data-atv-tab="' +
          TOP_TABS[i].id +
          '">' +
          escHtml(TOP_TABS[i].title) +
          '</div>';
      }

      var bar = $(
        '<div class="' + TOPBAR_CLASS + '">' +
          '<div class="atv-head-info">' +
            '<div class="atv-head-time"></div>' +
            '<div class="atv-head-weather">' +
              '<div class="atv-head-city"></div>' +
              '<div class="atv-head-temp"></div>' +
            '</div>' +
          '</div>' +
          '<div class="atv-head-nav">' + navHtml + '</div>' +
          '<div class="atv-head-right">' +
            '<div class="atv-head-btn atv-head-btn--settings selector" data-atv-tab="settings">Настройки</div>' +
          '</div>' +
        '</div>'
      );

      bar.find('.atv-head-btn').on('hover:enter', function () {
        var tab = $(this).attr('data-atv-tab');
        handleTabEnter(tab);
      }).on('hover:focus', function () {
        bar.addClass('atv-focused');
      });

      headBody.append(bar);
      syncActiveTabFromActivity();
      startTimers();
    });
  }

  function unmountTopbarTimersOnly() {
    stopTimers();
    $('.' + TOPBAR_CLASS).removeClass('atv-focused');
  }

  // =========================================================================
  // 7.5. STAGE 2: CARD FOCUS & 0.3s EXPANSION (NEIGHBOR SHIFT + META OVERLAY)
  // =========================================================================

  function isCardExpandEnabled() {
    return isOn('ui_enabled', true) && isOn('ui_card_expand', true) && !playerActive;
  }

  function formatRuntimeRu(mins) {
    var m = parseInt(mins, 10);
    if (!m || m <= 0) return '';
    var h = Math.floor(m / 60);
    var r = m % 60;
    if (h > 0 && r > 0) return h + ' ч ' + (r < 10 ? '0' + r : r) + ' мин';
    if (h > 0) return h + ' ч';
    return r + ' мин';
  }

  function pluralSeasonsRu(n) {
    var v = parseInt(n, 10);
    if (!v || v <= 0) return '';
    var mod10 = v % 10;
    var mod100 = v % 100;
    if (mod10 === 1 && mod100 !== 11) return v + ' сезон';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return v + ' сезона';
    return v + ' сезонов';
  }

  function isExpandableCardEl(el) {
    if (!el || el.nodeType !== 1 || !el.classList) return false;
    if (!el.classList.contains('card')) return false;
    if (
      el.classList.contains('card--wide') ||
      el.classList.contains('card--collection') ||
      el.classList.contains('card--small') ||
      el.classList.contains('card--episode') ||
      el.classList.contains('card-more') ||
      el.classList.contains('card--prefab')
    ) {
      return false;
    }
    if (el.closest && el.closest('.player')) return false;
    return true;
  }

  function isHorizontalLineCardEl(el) {
    if (!el || !el.parentNode || !el.parentNode.classList) return false;
    if (el.classList.contains('card--category')) return false;
    var p = el.parentNode;
    if (p.classList.contains('mapping--grid')) return false;
    return p.classList.contains('mapping--line') || p.classList.contains('items-cards');
  }

  function extractCardData(el) {
    if (!el) return null;
    var d = el.card_data || null;
    if (!d && window.$) {
      d = safe(function () {
        var jq = $(el);
        return (typeof jq.data === 'function' ? (jq.data('json') || jq.data('card')) : null) || null;
      }, null);
    }
    if (d && typeof d === 'object') return d;
    // Мягкий фолбек из DOM, если карточка создана сторонним плагином без card_data
    var titleNode = el.querySelector('.card__title');
    var ageNode = el.querySelector('.card__age');
    var voteNode = el.querySelector('.card__vote');
    var t = titleNode ? String(titleNode.textContent || '').trim() : '';
    var a = ageNode ? String(ageNode.textContent || '').trim() : '';
    var v = voteNode ? parseFloat(String(voteNode.textContent || '').replace(',', '.')) : 0;
    if (!t && !a && !v) return null;
    return { title: t, release_date: a, vote_average: isNaN(v) ? 0 : v };
  }

  function extractGenresText(data, details) {
    var names = [];
    var src = (details && Array.isArray(details.genres) && details.genres.length)
      ? details.genres
      : (data && Array.isArray(data.genres) ? data.genres : null);

    if (src && src.length) {
      for (var i = 0; i < src.length; i++) {
        var g = src[i];
        var label = typeof g === 'string' ? g : (g && g.name ? g.name : '');
        if (label && names.indexOf(label) === -1) names.push(label);
        if (names.length >= 2) break;
      }
    } else if (data && Array.isArray(data.genre_ids)) {
      for (var j = 0; j < data.genre_ids.length; j++) {
        var mapped = TMDB_GENRES_RU[data.genre_ids[j]];
        if (mapped && names.indexOf(mapped) === -1) names.push(mapped);
        if (names.length >= 2) break;
      }
    }
    return names.join(', ');
  }

  function buildCardMetaHtml(data, details) {
    var parts = [];
    var genreTxt = extractGenresText(data, details);
    if (genreTxt) parts.push('<span>' + escHtml(genreTxt) + '</span>');

    var runtimeMins =
      (details && details.runtime) ||
      (data && data.runtime) ||
      (details && Array.isArray(details.episode_run_time) && details.episode_run_time[0]) ||
      (data && Array.isArray(data.episode_run_time) && data.episode_run_time[0]) ||
      0;
    var seasonsCount =
      (details && details.number_of_seasons) ||
      (data && data.number_of_seasons) ||
      0;

    var durTxt = '';
    if (seasonsCount > 0) {
      durTxt = pluralSeasonsRu(seasonsCount);
    } else if (runtimeMins > 0) {
      durTxt = formatRuntimeRu(runtimeMins);
    }
    if (durTxt) parts.push('<span>' + escHtml(durTxt) + '</span>');

    var rawDate = (data && (data.release_date || data.first_air_date || data.release_year)) || '';
    var year = rawDate ? String(rawDate).slice(0, 4) : '';
    if (/^\d{4}$/.test(year) && (!durTxt || parts.length < 2)) {
      parts.push('<span>' + escHtml(year) + '</span>');
    }

    var rateNum = parseFloat((details && details.vote_average) || (data && data.vote_average) || 0);
    var html = parts.join('<span class="atv-card-ov-dot">•</span>');
    if (rateNum > 0) {
      var rateStr = rateNum.toFixed(1);
      html += (html ? ' ' : '') + '<span class="atv-card-ov-rate">★ ' + escHtml(rateStr) + '</span>';
    }
    return html;
  }

  function populateCardOverlay(cardEl, data, details) {
    safe(function () {
      var view = cardEl.querySelector('.card__view');
      if (!view) return;

      var clip = view.querySelector('.atv-card-clip');
      if (!clip) {
        clip = document.createElement('div');
        clip.className = 'atv-card-clip';
        clip.innerHTML =
          '<img class="atv-card-backdrop" alt="" />' +
          '<div class="atv-card-ov">' +
            '<div class="atv-card-ov-title"></div>' +
            '<div class="atv-card-ov-meta"></div>' +
          '</div>';
        view.appendChild(clip);
      }

      var titleText =
        (data && (data.title || data.name || data.original_title || data.original_name)) ||
        (cardEl.querySelector('.card__title') ? cardEl.querySelector('.card__title').textContent : '') ||
        '';
      var titleEl = clip.querySelector('.atv-card-ov-title');
      var metaEl = clip.querySelector('.atv-card-ov-meta');
      if (titleEl) titleEl.textContent = String(titleText || '').trim();
      if (metaEl) metaEl.innerHTML = buildCardMetaHtml(data, details);

      var bdPath = (details && details.backdrop_path) || (data && data.backdrop_path) || '';
      var bdImg = clip.querySelector('.atv-card-backdrop');
      if (bdImg && bdPath && isHorizontalLineCardEl(cardEl)) {
        var bdUrl = getImgUrl(bdPath, 'w780');
        if (bdUrl && bdImg.getAttribute('data-atv-src') !== bdUrl) {
          bdImg.classList.remove('is-loaded');
          bdImg.setAttribute('data-atv-src', bdUrl);
          bdImg.onload = function () { bdImg.classList.add('is-loaded'); };
          bdImg.onerror = function () { bdImg.classList.remove('is-loaded'); };
          bdImg.src = bdUrl;
        }
      }
    });
  }

  function fetchCardDetailsIfNeeded(cardEl, data) {
    if (!data || !data.id) return;
    var hasDur = Boolean(
      data.runtime ||
      data.number_of_seasons ||
      (Array.isArray(data.episode_run_time) && data.episode_run_time.length)
    );
    var mediaType = (data.media_type === 'tv' || data.first_air_date || data.original_name || data.name) && !data.title ? 'tv' : 'movie';
    var key = mediaType + ':' + data.id;

    if (cardDetailsCache[key]) {
      populateCardOverlay(cardEl, data, cardDetailsCache[key]);
      return;
    }
    if (hasDur && data.backdrop_path) return;
    if (cardDetailsPending[key]) return;
    cardDetailsPending[key] = true;

    tmdbGet(
      mediaType + '/' + encodeURIComponent(data.id),
      function (res) {
        delete cardDetailsPending[key];
        if (!res || typeof res !== 'object') return;
        cardDetailsCache[key] = {
          runtime: res.runtime || 0,
          episode_run_time: res.episode_run_time || [],
          number_of_seasons: res.number_of_seasons || 0,
          genres: res.genres || [],
          vote_average: res.vote_average || 0,
          backdrop_path: res.backdrop_path || ''
        };
        if (expandedCardEl === cardEl && document.body.contains(cardEl)) {
          populateCardOverlay(cardEl, data, cardDetailsCache[key]);
        }
      },
      function () {
        delete cardDetailsPending[key];
      }
    );
  }

  function collapseExpandedCard() {
    if (cardExpandTimer) {
      clearTimeout(cardExpandTimer);
      cardExpandTimer = null;
    }
    if (expandedCardEl) {
      var prev = expandedCardEl;
      prev.classList.remove('atv-card--expanded');
      prev.classList.remove('atv-card--info');
      expandedCardEl = null;
      // Синхронный reflow до target-фазы scroll.update() в Lampa, чтобы offsetLeft следующей карточки был точным
      if (prev.parentNode) {
        void prev.offsetWidth;
      }
    }
  }

  function expandCard(cardEl) {
    if (!isCardExpandEnabled() || !isExpandableCardEl(cardEl)) return;
    if (expandedCardEl && expandedCardEl !== cardEl) {
      collapseExpandedCard();
    }
    var data = extractCardData(cardEl);
    var mediaType = data && (data.media_type === 'tv' || data.first_air_date || data.original_name || data.name) && !data.title ? 'tv' : 'movie';
    var cached = data && data.id ? cardDetailsCache[mediaType + ':' + data.id] : null;

    populateCardOverlay(cardEl, data, cached);

    if (isHorizontalLineCardEl(cardEl)) {
      cardEl.classList.add('atv-card--expanded');
    } else {
      cardEl.classList.add('atv-card--info');
    }
    expandedCardEl = cardEl;

    if (data && data.id) {
      fetchCardDetailsIfNeeded(cardEl, data);
    }
  }

  function scheduleCardExpand(cardEl) {
    var now = Date.now();
    var isFastScroll = lastCardFocusAt > 0 && (now - lastCardFocusAt) < 260;
    lastCardFocusAt = now;

    if (cardExpandTimer) {
      clearTimeout(cardExpandTimer);
      cardExpandTimer = null;
    }
    if (expandedCardEl && expandedCardEl !== cardEl) {
      var prev = expandedCardEl;
      prev.classList.remove('atv-card--expanded');
      prev.classList.remove('atv-card--info');
      expandedCardEl = null;
      if (prev.parentNode) {
        void prev.offsetWidth;
      }
    }
    focusedCardEl = cardEl;
    if (!isCardExpandEnabled() || !isExpandableCardEl(cardEl)) return;

    var delay = isFastScroll ? CARD_FAST_SCROLL_DELAY : CARD_EXPAND_DELAY;
    cardExpandTimer = setTimeout(function () {
      cardExpandTimer = null;
      if (!isCardExpandEnabled()) return;
      if (focusedCardEl !== cardEl) return;
      if (!document.body.contains(cardEl)) return;
      if (!cardEl.classList.contains('focus') && !cardEl.classList.contains('hover')) return;
      expandCard(cardEl);
    }, delay);
  }

  function bindCardExpandListeners() {
    safe(function () {
      if (typeof document === 'undefined' || !document.addEventListener) return;

      // Capture-фаза перехватывает не-всплывающие Utils.trigger(target, 'hover:focus') в Lampa 3.x
      document.addEventListener('hover:focus', function (e) {
        if (trailerCinemaActive) return;
        var target = e && e.target;
        var card = target && target.closest ? target.closest('.card') : null;
        if (card && isExpandableCardEl(card)) {
          scheduleCardExpand(card);
          scheduleBackgroundTrailer(card);
        } else {
          focusedCardEl = null;
          collapseExpandedCard();
          stopBackgroundTrailer(false);
        }
      }, true);

      // Предпросмотр мышкой на десктопе (на Apple TV мыши нет)
      var onAppleTv = Boolean(
        window.Lampa && Lampa.Platform && typeof Lampa.Platform.is === 'function' && Lampa.Platform.is('apple_tv')
      );
      if (!onAppleTv) {
        document.addEventListener('mouseover', function (e) {
          if (trailerCinemaActive) return;
          var target = e && e.target;
          var card = target && target.closest ? target.closest('.card') : null;
          if (card && card !== focusedCardEl && isExpandableCardEl(card) && card.classList.contains('hover')) {
            scheduleCardExpand(card);
            scheduleBackgroundTrailer(card);
          }
        }, true);
      }

      window.addEventListener('message', onTrailerBridgeMessage, false);
    });
  }

  // =========================================================================
  // 7.6. STAGE 3: BACKGROUND TRAILER (1.5s) & FULLSCREEN CINEMA MODE (5-6s)
  // =========================================================================

  function isTrailersEnabled() {
    return isOn('ui_enabled', true) && isOn('ui_trailers_on', true) && !playerActive;
  }

  function getTrailerDelayMs() {
    var raw = parseFloat(getParam('ui_trailer_delay', '1.5'));
    if (isNaN(raw) || raw < 0.5 || raw > 10) return 1500;
    return Math.round(raw * 1000);
  }

  function getTrailerSoundDelayMs() {
    var raw = String(getParam('ui_trailer_sound_delay', '6'));
    if (raw === 'off') return 0;
    var sec = parseFloat(raw);
    if (isNaN(sec) || sec < 2 || sec > 20) return 6000;
    return Math.round(sec * 1000);
  }

  function isTrailerVideoMode() {
    return String(getParam('ui_trailer_source', 'video')) !== 'backdrop';
  }

  function pickBestYoutubeTrailer(results) {
    if (!Array.isArray(results) || !results.length) return '';
    var best = null;
    var bestScore = -1;
    for (var i = 0; i < results.length; i++) {
      var v = results[i];
      if (!v || !v.key) continue;
      if (v.site && String(v.site).toLowerCase() !== 'youtube') continue;
      var type = String(v.type || '').toLowerCase();
      var lang = String(v.iso_639_1 || '').toLowerCase();
      var score = 0;
      if (type === 'trailer') score += 40;
      else if (type === 'teaser') score += 25;
      else if (type === 'clip') score += 10;
      else score += 5;
      if (lang === 'ru') score += 30;
      else if (lang === 'en') score += 15;
      if (v.official) score += 10;
      if (score > bestScore) {
        bestScore = score;
        best = v.key;
      }
    }
    return best || '';
  }

  function fetchTrailerKey(data, cb) {
    if (!data || !data.id) {
      if (cb) cb('');
      return;
    }
    var mediaType = (data.media_type === 'tv' || data.first_air_date || data.original_name || data.name) && !data.title ? 'tv' : 'movie';
    var cacheKey = mediaType + ':' + data.id;
    if (Object.prototype.hasOwnProperty.call(trailerCache, cacheKey)) {
      if (cb) cb(trailerCache[cacheKey]);
      return;
    }

    // Сначала ищем русский трейлер, если нет — английский
    tmdbGet(
      mediaType + '/' + encodeURIComponent(data.id) + '/videos?language=ru-RU',
      function (resRu) {
        var keyRu = pickBestYoutubeTrailer(resRu && resRu.results);
        if (keyRu) {
          trailerCache[cacheKey] = keyRu;
          if (cb) cb(keyRu);
          return;
        }
        tmdbGet(
          mediaType + '/' + encodeURIComponent(data.id) + '/videos?language=en-US',
          function (resEn) {
            var keyEn = pickBestYoutubeTrailer(resEn && resEn.results);
            trailerCache[cacheKey] = keyEn || '';
            if (cb) cb(trailerCache[cacheKey]);
          },
          function () {
            trailerCache[cacheKey] = '';
            if (cb) cb('');
          }
        );
      },
      function () {
        if (cb) cb('');
      }
    );
  }

  function ensureTrailerDom() {
    var stage = document.getElementById(TRAILER_STAGE_ID);
    if (!stage) {
      stage = document.createElement('div');
      stage.id = TRAILER_STAGE_ID;
      stage.innerHTML =
        '<img class="atv-tr-backdrop atv-tr-backdrop-a" alt="" />' +
        '<img class="atv-tr-backdrop atv-tr-backdrop-b" alt="" />' +
        '<div class="atv-tr-frame-slot"></div>' +
        '<div class="atv-tr-vignette"></div>' +
        '<div class="atv-tr-cinema-vignette"></div>' +
        '<div class="atv-tr-cinema-bar">' +
          '<div class="atv-tr-cinema-title"></div>' +
          '<div class="atv-tr-progress"><div class="atv-tr-progress-fill"></div></div>' +
          '<div class="atv-tr-cinema-hint"></div>' +
        '</div>';
      stage.addEventListener('click', function () {
        if (trailerCinemaActive) exitTrailerCinemaMode(true);
      });
      document.body.appendChild(stage);
    }
    var pill = document.getElementById(TRAILER_PILL_ID);
    if (!pill) {
      pill = document.createElement('div');
      pill.id = TRAILER_PILL_ID;
      document.body.appendChild(pill);
    }
    return { stage: stage, pill: pill };
  }

  function showTrailerBackdrop(primaryUrl, fallbackUrl, sessionId) {
    var stage = document.getElementById(TRAILER_STAGE_ID);
    if (!stage || sessionId !== trailerSessionSeq) return;
    var layers = [
      stage.querySelector('.atv-tr-backdrop-a'),
      stage.querySelector('.atv-tr-backdrop-b')
    ];
    if (!layers[0] || !layers[1]) return;

    var nextIdx = trailerActiveLayer === 0 ? 1 : 0;
    var nextImg = layers[nextIdx];
    var prevImg = layers[trailerActiveLayer];

    function reveal() {
      if (sessionId !== trailerSessionSeq) return;
      nextImg.style.zIndex = '1';
      prevImg.style.zIndex = '0';
      nextImg.classList.add('is-loaded');
      trailerActiveLayer = nextIdx;
      setTimeout(function () {
        if (sessionId === trailerSessionSeq && prevImg !== nextImg) {
          prevImg.classList.remove('is-loaded');
        }
      }, 220);
    }

    function loadUrl(url, nextFallback) {
      if (!url) {
        if (nextFallback) loadUrl(nextFallback, '');
        return;
      }
      nextImg.onload = null;
      nextImg.onerror = null;
      nextImg.classList.remove('is-loaded');
      if (nextImg.getAttribute('data-atv-url') === url && nextImg.complete && nextImg.naturalWidth > 0) {
        reveal();
        return;
      }
      nextImg.onload = function () { reveal(); };
      nextImg.onerror = function () {
        if (nextFallback && nextFallback !== url) {
          loadUrl(nextFallback, '');
        }
      };
      nextImg.setAttribute('data-atv-url', url);
      nextImg.src = url;
      if (nextImg.complete && nextImg.naturalWidth > 0) {
        reveal();
      }
    }

    loadUrl(primaryUrl, fallbackUrl);
  }

  function startBackdropSlideshow(data, initialUrl, cardFallbackUrl, sessionId) {
    if (trailerSlideTimer) {
      clearInterval(trailerSlideTimer);
      trailerSlideTimer = null;
    }
    if (!data || !data.id) return;
    var mediaType = (data.media_type === 'tv' || data.first_air_date || data.original_name || data.name) && !data.title ? 'tv' : 'movie';
    var cacheKey = mediaType + ':' + data.id;

    function runSlides(paths) {
      if (sessionId !== trailerSessionSeq || !paths || paths.length < 2) return;
      var urls = [];
      for (var i = 0; i < paths.length; i++) {
        var u = getImgUrl(paths[i], 'w1280');
        if (u && urls.indexOf(u) === -1) urls.push(u);
      }
      if (urls.length < 2) return;
      var slideIdx = (initialUrl && urls[0] === initialUrl) ? 1 : 0;
      if (trailerSlideTimer) clearInterval(trailerSlideTimer);
      trailerSlideTimer = setInterval(function () {
        if (sessionId !== trailerSessionSeq) {
          clearInterval(trailerSlideTimer);
          trailerSlideTimer = null;
          return;
        }
        if (trailerVideoPlaying) return;
        var nextUrl = urls[slideIdx % urls.length];
        slideIdx++;
        showTrailerBackdrop(nextUrl, cardFallbackUrl, sessionId);
      }, 5500);
    }

    if (Object.prototype.hasOwnProperty.call(backdropGalleryCache, cacheKey)) {
      runSlides(backdropGalleryCache[cacheKey]);
      return;
    }

    tmdbGet(
      mediaType + '/' + encodeURIComponent(data.id) + '/images?include_image_language=null,en,ru',
      function (res) {
        var list = (res && Array.isArray(res.backdrops)) ? res.backdrops : [];
        var paths = [];
        for (var i = 0; i < list.length && paths.length < 5; i++) {
          if (list[i] && list[i].file_path) paths.push(list[i].file_path);
        }
        backdropGalleryCache[cacheKey] = paths;
        runSlides(paths);
      },
      function () {
        backdropGalleryCache[cacheKey] = [];
      }
    );
  }

  function setTrailerPill(text) {
    var pill = document.getElementById(TRAILER_PILL_ID);
    if (!pill) return;
    if (text) {
      pill.textContent = text;
      pill.classList.add('is-visible');
    } else {
      pill.classList.remove('is-visible');
    }
  }

  function setTrailerProgress(pct) {
    var fill = document.querySelector('#' + TRAILER_STAGE_ID + ' .atv-tr-progress-fill');
    if (fill) {
      var clamped = Math.max(0, Math.min(100, Number(pct) || 0));
      fill.style.width = clamped.toFixed(1) + '%';
    }
  }

  function postTrailerCmd(type, data) {
    safe(function () {
      if (trailerFrameWindow && trailerBridgeId) {
        trailerFrameWindow.postMessage({
          bridgeId: trailerBridgeId,
          type: type,
          data: data || {}
        }, '*');
      }
    });
  }

  function removeTrailerIframe() {
    if (trailerFallbackTimer) {
      clearTimeout(trailerFallbackTimer);
      trailerFallbackTimer = null;
    }
    if (trailerFrameWindow && trailerBridgeId) {
      postTrailerCmd('destroy');
    }
    trailerFrameWindow = null;
    trailerBridgeId = '';
    trailerVideoPlaying = false;
    var slot = document.querySelector('#' + TRAILER_STAGE_ID + ' .atv-tr-frame-slot');
    if (slot) slot.innerHTML = '';
  }

  function onTrailerBridgeMessage(event) {
    if (!event || !event.data || !trailerBridgeId || event.data.bridgeId !== trailerBridgeId) return;
    var type = event.data.type;
    var data = event.data.data || {};

    if (type === 'ready') {
      lastTrailerDiag = 'Мост готов, запуск видео...';
    } else if (type === 'stateChange') {
      if (data.state === 1) {
        trailerVideoPlaying = true;
        lastTrailerDiag = 'YouTube играет внутри приложения (state:1)';
        if (trailerFallbackTimer) {
          clearTimeout(trailerFallbackTimer);
          trailerFallbackTimer = null;
        }
        var frame = document.querySelector('#' + TRAILER_STAGE_ID + ' .atv-tr-frame');
        if (frame) frame.classList.add('is-playing');
        setTrailerPill('Идёт трейлер без звука');

        if (trailerCinemaActive) {
          postTrailerCmd('unMuteFade', { target: 80, duration: 2400 });
          var hint = document.querySelector('#' + TRAILER_STAGE_ID + ' .atv-tr-cinema-hint');
          if (hint) hint.textContent = 'Звук включён. OK: смотреть фильм. Вниз или «Назад»: вернуть карточки';
          if (trailerStillProgressTimer) {
            clearInterval(trailerStillProgressTimer);
            trailerStillProgressTimer = null;
          }
        }
      } else if (data.state === 0) {
        if (trailerCinemaActive) {
          exitTrailerCinemaMode(true);
        }
      } else {
        lastTrailerDiag = 'YouTube состояние: ' + data.state;
      }
    } else if (type === 'time') {
      if (trailerVideoPlaying && data.duration > 0) {
        setTrailerProgress((data.currentTime / data.duration) * 100);
      }
    } else if (type === 'error') {
      lastTrailerDiag = 'YouTube ошибка ' + (data.error || '?') + ' → кадры из фильма';
      removeTrailerIframe();
      setTrailerPill('Кадры из фильма');
      if (trailerCinemaActive) {
        var h = document.querySelector('#' + TRAILER_STAGE_ID + ' .atv-tr-cinema-hint');
        if (h) h.textContent = 'Кадры из фильма. OK: смотреть фильм. Вниз или «Назад»: вернуть карточки';
      }
    }
  }

  function mountTrailerIframe(videoKey, sessionId) {
    if (!videoKey || sessionId !== trailerSessionSeq) return;
    var slot = document.querySelector('#' + TRAILER_STAGE_ID + ' .atv-tr-frame-slot');
    if (!slot) return;

    removeTrailerIframe();
    trailerBridgeId = 'atv_tr_' + sessionId + '_' + Math.random().toString(36).slice(2, 7);
    lastTrailerDiag = 'Загрузка youtube-nocookie (' + videoKey + ')';

    var bridgeUrl =
      BASE_URL +
      'trailer_bridge.html?v=' + encodeURIComponent(PLUGIN_VERSION) +
      '&bridgeId=' + encodeURIComponent(trailerBridgeId) +
      '&videoId=' + encodeURIComponent(videoKey) +
      '&autoplay=1&mute=1&start=0';

    var iframe = document.createElement('iframe');
    iframe.className = 'atv-tr-frame';
    iframe.setAttribute('frameborder', '0');
    iframe.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
    iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    iframe.src = bridgeUrl;
    iframe.onload = function () {
      if (sessionId !== trailerSessionSeq) return;
      safe(function () {
        trailerFrameWindow = iframe.contentWindow;
      });
    };

    slot.appendChild(iframe);

    trailerFallbackTimer = setTimeout(function () {
      trailerFallbackTimer = null;
      if (sessionId !== trailerSessionSeq) return;
      if (!trailerVideoPlaying) {
        lastTrailerDiag = 'Таймаут YouTube (6,5 с) → кадры из фильма';
        removeTrailerIframe();
        setTrailerPill('Кадры из фильма');
      }
    }, 6500);
  }

  function openCinemaMovie() {
    var data = trailerActiveData;
    var cardEl = trailerActiveCardEl;
    stopBackgroundTrailer(false);

    if (data && data.id && window.Lampa && Lampa.Activity && typeof Lampa.Activity.push === 'function') {
      var method = (data.media_type === 'tv' || data.first_air_date || data.original_name || data.name) && !data.title ? 'tv' : 'movie';
      Lampa.Activity.push({
        url: '',
        component: 'full',
        id: data.id,
        method: method,
        card: data,
        source: 'tmdb'
      });
      return;
    }

    if (cardEl && document.body.contains(cardEl)) {
      safe(function () {
        var ev = document.createEvent('Event');
        ev.initEvent('hover:enter', false, true);
        cardEl.dispatchEvent(ev);
      });
    }
  }

  function exitTrailerCinemaMode(restoreController) {
    if (!trailerCinemaActive) return;
    var prevCtrl = trailerPrevController || 'content';
    stopBackgroundTrailer(false);
    if (restoreController && window.Lampa && Lampa.Controller && typeof Lampa.Controller.toggle === 'function') {
      safe(function () {
        Lampa.Controller.toggle(prevCtrl);
      });
    }
  }

  function enterTrailerCinemaMode(sessionId) {
    if (sessionId !== trailerSessionSeq) return;
    if (!isTrailersEnabled() || !trailerActiveCardEl || !document.body.contains(trailerActiveCardEl)) return;
    if (document.body.classList.contains('settings--open') || document.body.classList.contains('selectbox--open') || document.querySelector('.modal')) return;

    trailerCinemaActive = true;
    trailerPrevController = safe(function () {
      var c = Lampa.Controller.enabled();
      return (c && c.name && c.name !== 'atv_trailer_cinema') ? c.name : 'content';
    }, 'content');

    var title =
      (trailerActiveData && (trailerActiveData.title || trailerActiveData.name || trailerActiveData.original_title || trailerActiveData.original_name)) ||
      (trailerActiveCardEl.querySelector('.card__title') ? trailerActiveCardEl.querySelector('.card__title').textContent : '') ||
      '';

    var titleEl = document.querySelector('#' + TRAILER_STAGE_ID + ' .atv-tr-cinema-title');
    var hintEl = document.querySelector('#' + TRAILER_STAGE_ID + ' .atv-tr-cinema-hint');
    if (titleEl) titleEl.textContent = String(title || '').trim();

    if (trailerVideoPlaying) {
      if (hintEl) hintEl.textContent = 'Звук включён. OK: смотреть фильм. Вниз или «Назад»: вернуть карточки';
      postTrailerCmd('unMuteFade', { target: 80, duration: 2400 });
    } else {
      if (hintEl) hintEl.textContent = 'Кадры из фильма. OK: смотреть фильм. Вниз или «Назад»: вернуть карточки';
      var startedAt = Date.now();
      setTrailerProgress(4);
      if (trailerStillProgressTimer) clearInterval(trailerStillProgressTimer);
      trailerStillProgressTimer = setInterval(function () {
        if (!trailerCinemaActive || trailerVideoPlaying) {
          clearInterval(trailerStillProgressTimer);
          trailerStillProgressTimer = null;
          return;
        }
        var pct = Math.min(100, 4 + ((Date.now() - startedAt) / 22000) * 96);
        setTrailerProgress(pct);
      }, 250);
    }

    $('body').addClass('atv-trailer-cinema');

    safe(function () {
      if (window.Lampa && Lampa.Controller && typeof Lampa.Controller.add === 'function') {
        Lampa.Controller.add('atv_trailer_cinema', {
          invisible: true,
          toggle: function () {},
          up: function () { exitTrailerCinemaMode(true); },
          down: function () { exitTrailerCinemaMode(true); },
          left: function () { exitTrailerCinemaMode(true); },
          right: function () { exitTrailerCinemaMode(true); },
          back: function () { exitTrailerCinemaMode(true); },
          enter: function () { openCinemaMovie(); },
          gone: function () {
            if (trailerCinemaActive) stopBackgroundTrailer(false);
          }
        });
        Lampa.Controller.toggle('atv_trailer_cinema');
      }
    });
  }

  function startBackgroundTrailer(cardEl, sessionId) {
    if (sessionId !== trailerSessionSeq) return;
    if (!isTrailersEnabled() || !cardEl || !document.body.contains(cardEl)) return;
    if (!cardEl.classList.contains('focus') && !cardEl.classList.contains('hover')) return;
    if (document.body.classList.contains('settings--open') || document.body.classList.contains('selectbox--open') || document.querySelector('.modal')) return;

    var data = extractCardData(cardEl);
    if (!data) return;

    trailerActiveCardEl = cardEl;
    trailerActiveData = data;

    var dom = ensureTrailerDom();
    var mediaType = (data.media_type === 'tv' || data.first_air_date || data.original_name || data.name) && !data.title ? 'tv' : 'movie';
    var cachedDet = data.id ? cardDetailsCache[mediaType + ':' + data.id] : null;
    var bdPath = (cachedDet && cachedDet.backdrop_path) || data.backdrop_path || '';
    var posterPath = data.poster_path || '';
    var cardImgNode = cardEl.querySelector('.card__img');
    var cardImgSrc = (cardImgNode && cardImgNode.src && cardImgNode.src.indexOf('img_load') === -1 && cardImgNode.src.indexOf('img_broken') === -1)
      ? cardImgNode.src
      : '';

    var primaryBg = bdPath ? getImgUrl(bdPath, 'w1280') : (posterPath ? getImgUrl(posterPath, 'w780') : cardImgSrc);
    var fallbackBg = cardImgSrc || (posterPath ? getImgUrl(posterPath, 'w780') : '');

    showTrailerBackdrop(primaryBg, fallbackBg, sessionId);
    startBackdropSlideshow(data, primaryBg, fallbackBg, sessionId);

    setTrailerProgress(0);
    dom.stage.classList.add('is-active');

    if (isTrailerVideoMode()) {
      setTrailerPill('Загрузка трейлера...');
      fetchTrailerKey(data, function (videoKey) {
        if (sessionId !== trailerSessionSeq) return;
        if (videoKey) {
          mountTrailerIframe(videoKey, sessionId);
        } else {
          lastTrailerDiag = 'Нет YouTube-трейлера в TMDB → кадры';
          setTrailerPill('Кадры из фильма');
        }
      });
    } else {
      lastTrailerDiag = 'Режим «Только кадры из фильма»';
      setTrailerPill('Кадры из фильма');
    }

    var soundDelay = getTrailerSoundDelayMs();
    if (soundDelay > 0) {
      trailerCinemaTimer = setTimeout(function () {
        trailerCinemaTimer = null;
        enterTrailerCinemaMode(sessionId);
      }, soundDelay);
    }
  }

  function stopBackgroundTrailer(restoreController) {
    trailerSessionSeq++;
    if (trailerStartTimer) {
      clearTimeout(trailerStartTimer);
      trailerStartTimer = null;
    }
    if (trailerCinemaTimer) {
      clearTimeout(trailerCinemaTimer);
      trailerCinemaTimer = null;
    }
    if (trailerStillProgressTimer) {
      clearInterval(trailerStillProgressTimer);
      trailerStillProgressTimer = null;
    }
    if (trailerSlideTimer) {
      clearInterval(trailerSlideTimer);
      trailerSlideTimer = null;
    }
    var wasCinema = trailerCinemaActive;
    var prevCtrl = trailerPrevController || 'content';
    trailerCinemaActive = false;
    trailerActiveCardEl = null;
    trailerActiveData = null;

    removeTrailerIframe();
    $('body').removeClass('atv-trailer-cinema');
    setTrailerPill('');

    var stage = document.getElementById(TRAILER_STAGE_ID);
    if (stage) {
      stage.classList.remove('is-active');
      var bds = stage.querySelectorAll('.atv-tr-backdrop');
      for (var i = 0; i < bds.length; i++) {
        bds[i].classList.remove('is-loaded');
      }
    }

    if (wasCinema && restoreController && window.Lampa && Lampa.Controller && typeof Lampa.Controller.toggle === 'function') {
      safe(function () {
        Lampa.Controller.toggle(prevCtrl);
      });
    }
  }

  function scheduleBackgroundTrailer(cardEl) {
    stopBackgroundTrailer(false);
    if (!isTrailersEnabled() || !isExpandableCardEl(cardEl)) return;
    var sessionId = trailerSessionSeq;
    var delay = getTrailerDelayMs();

    trailerStartTimer = setTimeout(function () {
      trailerStartTimer = null;
      startBackgroundTrailer(cardEl, sessionId);
    }, delay);
  }

  function applyAll(overrideGlass) {
    safe(function () {
      var designOn = isOn('ui_enabled', true);
      var topbarOn = designOn && isOn('ui_topbar_on', true);

      applyThemeStyles(overrideGlass);
      applyAmbientSnow();

      if (topbarOn) {
        mountTopbar();
        if (!clockTimer) startTimers();
        else updateClockAndWeather(false);
      } else {
        unmountTopbarTimersOnly();
      }
    });
  }

  // =========================================================================
  // 8. MANUAL DIAGNOSTIC MODAL (ON DEMAND FROM SETTINGS)
  // =========================================================================

  function injectDiagStyles() {
    if ($('#' + DIAG_STYLE_ID).length) return;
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
      '.atv-d-err{color:#ff7675;font-weight:700}';
    $('head').append('<style id="' + DIAG_STYLE_ID + '">' + css + '</style>');
  }

  function diagBadge(kind, text) {
    var cls = kind === 'ok' ? 'atv-d-ok' : (kind === 'warn' ? 'atv-d-warn' : 'atv-d-err');
    var icon = kind === 'ok' ? 'OK' : (kind === 'warn' ? 'ОГРАН.' : 'НЕТ');
    return '<span class="' + cls + '">[' + icon + ']</span> ' + escHtml(text);
  }

  function openDiagnosticModal() {
    injectDiagStyles();
    var prevCtrl = safe(function () {
      var c = Lampa.Controller.enabled();
      return c && c.name ? c.name : 'content';
    }, 'content');

    var platform = safe(function () { return Lampa.Platform.get() || 'noname'; }, '?');
    var appVer = safe(function () { return (Lampa.Manifest && Lampa.Manifest.app_version) || '?'; }, '?');
    var iptvEl = findInstalledIptvMenuItem();

    var content = $(
      '<div class="atv-d-wrap">' +
        '<div class="atv-d-banner">Новый интерфейс — Версия ' + PLUGIN_VERSION + ' (Этап 3: трейлеры на фоне + карточки)</div>' +
        '<div class="atv-d-meta">Платформа: <b>' + escHtml(platform) + '</b> | Lampa: <b>' + escHtml(appVer) + '</b> | Окно: <b>' + window.innerWidth + 'x' + window.innerHeight + '</b></div>' +
        '<div class="atv-d-list">' +
          '<div class="atv-d-row"><div class="atv-d-label">Трейлеры на фоне</div><div class="atv-d-val">' + (isTrailersEnabled() ? diagBadge('ok', 'Включены (' + getParam('ui_trailer_delay', '1.5') + ' с → кино-режим)') : diagBadge('warn', 'Выключены в настройках')) + '</div></div>' +
          '<div class="atv-d-row"><div class="atv-d-label">Статус трейлера</div><div class="atv-d-val">' + escHtml(lastTrailerDiag) + '</div></div>' +
          '<div class="atv-d-row"><div class="atv-d-label">Раскрытие карточек</div><div class="atv-d-val">' + (isCardExpandEnabled() ? diagBadge('ok', 'Включено (белая обводка → 0,3 с раскрытие)') : diagBadge('warn', 'Выключено в настройках')) + '</div></div>' +
          '<div class="atv-d-row"><div class="atv-d-label">IPTV в меню</div><div class="atv-d-val">' + (iptvEl ? diagBadge('ok', 'Найден пункт: ' + (iptvEl.text() || '').trim()) : diagBadge('warn', 'Пункт IPTV в меню не найден (откроется экран TV)')) + '</div></div>' +
          '<div class="atv-d-row"><div class="atv-d-label">Новогодний режим</div><div class="atv-d-val">' + (isNewYearActive() ? diagBadge('ok', 'Активен (снег + мелодия на новогодних фильмах)') : diagBadge('warn', 'Выключен или вне сезона')) + '</div></div>' +
          '<div class="atv-d-row"><div class="atv-d-label">История поиска</div><div class="atv-d-val">' + diagBadge('ok', 'Запросов в памяти: ' + getSearchHistory().length) + '</div></div>' +
        '</div>' +
      '</div>'
    );

    function closeModal() {
      safe(function () { Lampa.Modal.close(); });
      safe(function () { Lampa.Controller.toggle(prevCtrl); });
    }

    if (window.Lampa && Lampa.Modal && typeof Lampa.Modal.open === 'function') {
      Lampa.Modal.open({
        title: 'Диагностика Luxo (Версия ' + PLUGIN_VERSION + ')',
        size: 'medium',
        html: content,
        buttons: [
          {
            name: 'Тест новогоднего эффекта',
            onSelect: function () {
              unlockAudio();
              triggerHolidayCelebration('');
            }
          },
          { name: 'Закрыть', onSelect: closeModal }
        ],
        onBack: closeModal
      });
    }
  }

  // =========================================================================
  // 9. SETTINGS («НОВЫЙ ИНТЕРФЕЙС», NON-DESTRUCTIVE)
  // =========================================================================

  function registerSettings() {
    safe(function () {
      if (!window.Lampa || !Lampa.SettingsApi) return;

      Lampa.SettingsApi.addComponent({
        component: SETTING_COMP,
        name: 'Новый интерфейс',
        before: (window.lampa_settings && window.lampa_settings.account_use === false) ? 'interface' : 'account',
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M10 8l6 4-6 4z"/></svg>'
      });

      function addParam(name, type, title, descr, def, values, onChangeFn) {
        var param = { name: name, type: type };
        if (typeof def !== 'undefined') param.default = def;
        if (values) param.values = values;
        var field = { name: title };
        if (descr) field.description = descr;
        Lampa.SettingsApi.addParam({
          component: SETTING_COMP,
          param: param,
          field: field,
          onChange: onChangeFn || function () { setTimeout(function () { applyAll(); }, 20); }
        });
      }

      addParam('ui_enabled', 'trigger', 'Новый дизайн', '', true);
      addParam('ui_theme_on', 'trigger', 'Стеклянная тема', '', true);
      addParam(
        'ui_glass',
        'select',
        'Прозрачность панелей',
        '',
        '50',
        GLASS_VALUES,
        function (val) { applyAll(val); }
      );
      addParam('ui_topbar_on', 'trigger', 'Верхняя строка меню', '', true);
      addParam(
        'ui_card_expand',
        'trigger',
        'Раскрытие карточек (0,3 с)',
        'Быстрое листание — белая обводка; остановка 0,3 с — раскрытие и описание',
        true
      );
      addParam(
        'ui_trailers_on',
        'trigger',
        'Трейлеры на фоне',
        'Трейлер без звука за карточками, затем полный экран со звуком (или кадр из фильма)',
        true
      );
      addParam('ui_trailer_source', 'select', 'Источник фона', '', 'video', TRAILER_SOURCE_VALUES);
      addParam('ui_trailer_delay', 'select', 'Задержка перед трейлером', '', '1.5', TRAILER_DELAY_VALUES);
      addParam('ui_trailer_sound_delay', 'select', 'Звук и полный экран', '', '6', TRAILER_SOUND_VALUES);
      addParam('ui_search_on', 'trigger', 'Новый экран поиска (жидкое стекло)', '', true);

      var cityValues = {};
      var cityKeys = Object.keys(CITIES);
      for (var i = 0; i < cityKeys.length; i++) {
        cityValues[cityKeys[i]] = CITIES[cityKeys[i]][0];
      }
      addParam(
        'ui_city',
        'select',
        'Город для погоды',
        '',
        'tbilisi',
        cityValues,
        function () {
          setTimeout(function () {
            applyAll();
            updateClockAndWeather(true);
          }, 20);
        }
      );

      addParam('ui_newyear', 'trigger', 'Новогодний эффект (снег и звук)', '', true);
      addParam('ui_newyear_mode', 'select', 'Когда включать новогодний эффект', '', 'holidays', NEWYEAR_MODES);
      addParam(
        'ui_newyear_test',
        'button',
        'Тест новогоднего эффекта',
        'Проверить анимацию снега и звук прямо сейчас',
        undefined,
        undefined,
        function () {
          unlockAudio();
          triggerHolidayCelebration('');
        }
      );

      addParam(
        'ui_diag_open',
        'button',
        'Диагностика Luxo (Версия ' + PLUGIN_VERSION + ')',
        'Проверка трейлеров, карточек, IPTV, поиска и новогоднего режима',
        undefined,
        undefined,
        function () { openDiagnosticModal(); }
      );
    });
  }

  // =========================================================================
  // 10. EVENT SUBSCRIPTIONS & BOOTSTRAP
  // =========================================================================

  function bindListeners() {
    safe(function () {
      if (typeof document !== 'undefined' && document.addEventListener) {
        document.addEventListener('keydown', unlockAudio, true);
        document.addEventListener('mousedown', unlockAudio, true);
      }
    });

    bindCardExpandListeners();

    safe(function () {
      if (window.Lampa && Lampa.Storage && Lampa.Storage.listener) {
        Lampa.Storage.listener.follow('change', function (e) {
          if (e && e.name && String(e.name).indexOf('ui_') === 0) {
            applyAll(e.name === 'ui_glass' ? e.value : undefined);
          }
        });
      }
    });

    safe(function () {
      if (window.Lampa && Lampa.Listener) {
        Lampa.Listener.follow('activity', function (e) {
          if (e && (e.type === 'start' || e.type === 'archive')) {
            overlayTab = '';
            collapseExpandedCard();
            stopBackgroundTrailer(false);
            syncActiveTabFromActivity(e.object);
            if (e.component !== 'full') {
              clearHolidayBurst();
            }
          }
        });

        Lampa.Listener.follow('full', function (e) {
          if (!e) return;
          if (e.type === 'start' || e.type === 'complite') {
            var movie = (e.data && e.data.movie) || (e.object && e.object.card) || null;
            var methodHint = (e.object && e.object.method) || '';
            checkAndCelebrateMovie(movie, e.data, methodHint);
          }
        });
      }
    });

    safe(function () {
      if (window.Lampa && Lampa.Player && Lampa.Player.listener) {
        Lampa.Player.listener.follow('start', function () {
          playerActive = true;
          collapseExpandedCard();
          stopBackgroundTrailer(false);
          clearHolidayBurst();
          $('#' + SNOW_AMBIENT_ID).remove();
        });
        Lampa.Player.listener.follow('destroy', function () {
          playerActive = false;
          applyAmbientSnow();
        });
      }
    });

    safe(function () {
      if (window.Lampa && Lampa.Controller && Lampa.Controller.listener) {
        Lampa.Controller.listener.follow('toggle', function (e) {
          var name = e && e.name ? String(e.name) : '';
          if (name === 'head') {
            $('.' + TOPBAR_CLASS).addClass('atv-focused');
            collapseExpandedCard();
            stopBackgroundTrailer(false);
          } else {
            $('.' + TOPBAR_CLASS).removeClass('atv-focused');
            if (
              name === 'menu' ||
              name === 'settings' ||
              name === 'settings_component' ||
              name === 'modal' ||
              name === 'select' ||
              name === 'search'
            ) {
              collapseExpandedCard();
              stopBackgroundTrailer(false);
            }
          }
        });
      }
    });

    safe(function () {
      if (window.Lampa && Lampa.Search && Lampa.Search.listener) {
        Lampa.Search.listener.follow('open', function () {
          overlayTab = 'search';
          collapseExpandedCard();
          stopBackgroundTrailer(false);
          paintActiveTab();
        });
        Lampa.Search.listener.follow('close', function () {
          if (overlayTab === 'search') overlayTab = '';
          paintActiveTab();
        });
      }
    });

    safe(function () {
      if (window.Lampa && Lampa.Settings && Lampa.Settings.listener) {
        Lampa.Settings.listener.follow('open', function () {
          overlayTab = 'settings';
          collapseExpandedCard();
          stopBackgroundTrailer(false);
          paintActiveTab();
        });
        Lampa.Settings.listener.follow('close', function () {
          if (overlayTab === 'settings') overlayTab = '';
          paintActiveTab();
        });
      }
    });
  }

  function start() {
    safe(function () {
      if (window.Lampa && Lampa.Component && typeof Lampa.Component.add === 'function') {
        Lampa.Component.add('atv_search', AtvSearchComponent);
        Lampa.Component.add('atv_tv', AtvTvComponent);
      }
    });

    registerSettings();
    applyAll();
    bindListeners();

    safe(function () {
      if (window.Lampa && Lampa.Noty && typeof Lampa.Noty.show === 'function') {
        Lampa.Noty.show('Новый интерфейс — Версия ' + PLUGIN_VERSION, { time: 3500 });
      }
    });
  }

  if (window.appready) {
    start();
  } else if (window.Lampa && Lampa.Listener) {
    Lampa.Listener.follow('app', function (e) {
      if (e && e.type === 'ready') start();
    });
  }
})();
