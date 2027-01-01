// Lampa Apple TV UI — Версия 3 (Этап 1: яркая погода и чистый фон Поиска)
(function () {
  'use strict';

  if (window.atv_ui_v3_loaded) return;
  window.atv_ui_v3_loaded = true;

  var PLUGIN_VERSION = '3';
  var THEME_STYLE_ID = 'atv-ui-style';
  var DIAG_STYLE_ID = 'atv-diag-style';
  var TOPBAR_CLASS = 'atv-head-bar';
  var SETTING_COMP = 'ui_new';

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

  var clockTimer = null;
  var weatherTimer = null;
  var lastWeatherCity = '';
  var lastWeatherText = '';
  var activeTab = 'main';
  var overlayTab = '';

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

  function weatherDesc(code) {
    code = parseInt(code, 10);
    if (isNaN(code)) return '';
    if (code === 0) return 'ясно';
    if (code === 1 || code === 2) return 'малооблачно';
    if (code === 3) return 'облачно';
    if (code === 45 || code === 48) return 'туман';
    if (code >= 51 && code <= 57) return 'морось';
    if ((code >= 61 && code <= 67)) return 'дождь';
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'снег';
    if (code >= 80 && code <= 82) return 'ливень';
    if (code >= 95) return 'гроза';
    return '';
  }

  // =========================================================================
  // 1. GLASS THEME & TOPBAR STYLES (VERIFIED AGAINST yumata/lampa-source)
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

        // Стеклянные панели Lampa (полный background: перебивает #262829, glass--style и black--style)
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
        // Экран поиска — полноэкранный, поэтому плотный тёмно-синий фон без рамки (не просвечивает постеры)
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

        // Элементы настроек и списков (как на странице 10 макета PDF, без обрезания краёв)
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
      // Встраиваемся в родную .head (z-index: 15), скрываем штатные элементы через display:none (offsetParent === null)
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
          'gap:1em;' +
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
        // Сворачиваем левую полосу иконок, пока меню закрыто; при нажатии «Влево» на краю оно открывается штатно
        'body.atv-topbar-on:not(.menu--open) .wrap__left{' +
          'width:15em!important;' +
          'margin-left:-15em!important;' +
          'visibility:hidden!important' +
        '}' +

        // Левый блок: крупные и чёткие время, город и погода (не .selector)
        '.atv-head-info{' +
          'display:flex;align-items:center;gap:0.95em;white-space:nowrap;min-width:17em;flex-shrink:0' +
        '}' +
        '.atv-head-time{' +
          'font-size:2.45em;font-weight:700;color:#fff;letter-spacing:-0.02em;line-height:1;text-shadow:0 2px 8px rgba(0,0,0,0.65)' +
        '}' +
        '.atv-head-weather{' +
          'display:flex;flex-direction:column;gap:0.14em;line-height:1.18' +
        '}' +
        '.atv-head-city{font-size:1.16em;font-weight:700;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,0.72)}' +
        '.atv-head-temp{font-size:1.16em;font-weight:600;color:#f4f8ff;text-shadow:0 1px 6px rgba(0,0,0,0.78)}' +

        // Центральное меню и правая кнопка «Настройки»
        '.atv-head-nav{display:flex;align-items:center;justify-content:center;gap:0.35em;flex:1;min-width:0}' +
        '.atv-head-right{display:flex;align-items:center;justify-content:flex-end;min-width:8.5em;flex-shrink:0}' +
        '.atv-head-btn{' +
          'color:rgba(255,255,255,0.84);' +
          'background:transparent;' +
          'font-size:1.12em;' +
          'font-weight:600;' +
          'padding:0.52em 1.15em;' +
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

    return css;
  }

  function applyThemeStyles(overrideGlass) {
    safe(function () {
      var designOn = isOn('ui_enabled', true);
      var themeOn = designOn && isOn('ui_theme_on', true);
      var topbarOn = designOn && isOn('ui_topbar_on', true);
      var rawGlass = (typeof overrideGlass !== 'undefined' && overrideGlass !== null && overrideGlass !== '')
        ? overrideGlass
        : getParam('ui_glass', '50');
      var pct = clampInt(rawGlass, 0, 100, 50);

      $('body').toggleClass('atv-theme-on', themeOn);
      $('body').toggleClass('atv-topbar-on', topbarOn);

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
        $.ajax({
          url: url,
          dataType: 'json',
          timeout: 8000,
          success: handle
        });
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
        // Защита от гонки при быстрой смене города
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
  // 3. TOPBAR MOUNTING, ACTIVE TAB SYNC & NATIVE LAMPA NAVIGATION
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
    var comp = obj.component || '';
    if (comp === 'main') return 'main';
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
      } else if (tabId === 'my') {
        withParental('bookmarks', function () {
          activeTab = 'my';
          overlayTab = '';
          paintActiveTab();
          openRoute('bookmarks', { title: tr('settings_input_links', 'Закладки') });
        });
      } else if (tabId === 'search') {
        overlayTab = 'search';
        paintActiveTab();
        if (window.Lampa && Lampa.Search && typeof Lampa.Search.open === 'function') {
          Lampa.Search.open();
        } else if (window.Lampa && Lampa.Controller && typeof Lampa.Controller.toggle === 'function') {
          Lampa.Controller.toggle('search');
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

  function applyAll(overrideGlass) {
    safe(function () {
      var designOn = isOn('ui_enabled', true);
      var topbarOn = designOn && isOn('ui_topbar_on', true);

      applyThemeStyles(overrideGlass);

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
  // 4. MANUAL DIAGNOSTIC MODAL (FROM STAGE 0 — ON DEMAND ONLY)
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
    $('head').append('<style id="' + DIAG_STYLE_ID + '">' + css + '</style>');
  }

  function diagBadge(kind, text) {
    var cls = kind === 'ok' ? 'atv-d-ok' : (kind === 'warn' ? 'atv-d-warn' : 'atv-d-err');
    var icon = kind === 'ok' ? 'OK' : (kind === 'warn' ? 'ОГРАН.' : 'НЕТ');
    return '<span class="' + cls + '">[' + icon + ']</span> ' + escHtml(text);
  }

  function checkBlur() {
    return safe(function () {
      var std = !!(window.CSS && CSS.supports && CSS.supports('backdrop-filter', 'blur(10px)'));
      var wk = !!(window.CSS && CSS.supports && CSS.supports('-webkit-backdrop-filter', 'blur(10px)'));
      if (std || wk) {
        return diagBadge('ok', 'Поддерживается (' + (std ? 'standard' : '') + (std && wk ? ' + ' : '') + (wk ? '-webkit' : '') + ')');
      }
      return diagBadge('err', 'backdrop-filter не поддерживается');
    }, diagBadge('err', 'Ошибка проверки blur'));
  }

  function checkAnimations() {
    return safe(function () {
      var s = document.createElement('div').style;
      var anim = ('animationName' in s) || ('webkitAnimationName' in s);
      var trans = ('transition' in s) || ('webkitTransition' in s);
      var raf = typeof window.requestAnimationFrame === 'function';
      if (anim && trans) return diagBadge('ok', '@keyframes + transition' + (raf ? ' + rAF' : ''));
      return diagBadge('warn', 'anim=' + anim + ', transition=' + trans);
    }, diagBadge('err', 'Ошибка проверки анимаций'));
  }

  function checkSpeech(cell) {
    safe(function () {
      if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== 'function') {
        cell.html(diagBadge('err', 'window.speechSynthesis недоступен'));
        return;
      }
      var list = safe(function () { return window.speechSynthesis.getVoices() || []; }, []);
      var ru = 0;
      for (var i = 0; i < list.length; i++) {
        if (list[i] && list[i].lang && String(list[i].lang).toLowerCase().indexOf('ru') === 0) ru++;
      }
      if (list.length > 0) cell.html(diagBadge('ok', 'API есть, голосов: ' + list.length + ' (RU: ' + ru + ')'));
      else cell.html(diagBadge('warn', 'API есть, голосов пока 0'));
    });
  }

  function checkAutoplay(cell) {
    safe(function () {
      if (typeof window.Audio !== 'function') {
        cell.html(diagBadge('err', 'HTML5 Audio недоступен'));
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
        cell.html(diagBadge(kind, 'без звука: ' + res.muted + ' | со звуком: ' + res.unmuted + ' | AudioCtx: ' + res.ctx));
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
        cell.html(diagBadge('warn', 'Таймаут 6с'));
      }, 6000);
      iframe.onload = function () {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        cell.html(diagBadge('ok', 'iframe загружен'));
      };
      iframe.onerror = function () {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        cell.html(diagBadge('err', 'Ошибка загрузки iframe'));
      };
      ytBox.empty().append(iframe);
      cell.html(diagBadge('warn', 'Загрузка...'));
    });
  }

  function checkTmdbApi(cell) {
    safe(function () {
      var hasApi = !!(window.Lampa && Lampa.TMDB && typeof Lampa.TMDB.api === 'function');
      var key = safe(function () { return Lampa.TMDB.key(); }, '') || '4ef0d7355d9ffb5151e987764708ce96';
      var reqUrl = hasApi
        ? Lampa.TMDB.api('movie/popular?api_key=' + encodeURIComponent(key) + '&language=ru&page=1')
        : 'https://api.themoviedb.org/3/movie/popular?api_key=' + encodeURIComponent(key) + '&language=ru&page=1';
      if (window.Lampa && Lampa.Reguest) {
        var net = new Lampa.Reguest();
        net.timeout(7000);
        net.silent(
          reqUrl,
          function (data) {
            var count = data && data.results ? data.results.length : 0;
            cell.html(count > 0 ? diagBadge('ok', 'TMDB отвечает (' + count + ' фильмов)') : diagBadge('warn', 'TMDB ответил пусто'));
          },
          function () { cell.html(diagBadge('err', 'TMDB запрос не прошёл')); }
        );
      } else {
        cell.html(diagBadge('err', 'Lampa.Reguest недоступен'));
      }
    });
  }

  function checkLampaApis() {
    var names = [
      ['SettingsApi', function () { return !!(Lampa.SettingsApi && Lampa.SettingsApi.addParam); }],
      ['Router', function () { return !!(Lampa.Router && Lampa.Router.call); }],
      ['Search', function () { return !!(Lampa.Search && Lampa.Search.open); }],
      ['Modal', function () { return !!(Lampa.Modal && Lampa.Modal.open); }],
      ['Noty', function () { return !!(Lampa.Noty && Lampa.Noty.show); }],
      ['Controller', function () { return !!(Lampa.Controller && Lampa.Controller.toggle); }],
      ['Head', function () { return $('.head').length > 0; }],
      ['Menu', function () { return $('.menu').length > 0; }]
    ];
    var okList = [];
    var missList = [];
    for (var i = 0; i < names.length; i++) {
      if (safe(names[i][1], false)) okList.push(names[i][0]);
      else missList.push(names[i][0]);
    }
    if (!missList.length) return diagBadge('ok', 'Все на месте (' + okList.join(', ') + ')');
    return diagBadge('warn', 'Есть: ' + okList.join(', ') + ' | Нет: ' + missList.join(', '));
  }

  function runManualAudioSpeechTest(cellAudio, cellSpeech) {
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
        cellAudio.html(diagBadge('ok', 'После OK: WebAudio запущен (state=' + ac.state + ')'));
      } else {
        new Audio(SILENT_WAV).play();
        cellAudio.html(diagBadge('ok', 'После OK: HTML5 Audio запущен'));
      }
    });
    safe(function () {
      if (window.speechSynthesis && typeof window.SpeechSynthesisUtterance === 'function') {
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance('Тест речи');
        u.lang = 'ru-RU';
        u.onstart = function () { cellSpeech.html(diagBadge('ok', 'Речь воспроизведена')); };
        u.onerror = function (ev) { cellSpeech.html(diagBadge('err', 'Ошибка речи: ' + (ev && ev.error ? ev.error : 'unknown'))); };
        window.speechSynthesis.speak(u);
      } else {
        cellSpeech.html(diagBadge('err', 'SpeechSynthesis отсутствует'));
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

    var content = $(
      '<div class="atv-d-wrap">' +
        '<div class="atv-d-banner">Новый интерфейс — Версия ' + PLUGIN_VERSION + ' (Этап 1: тема и верхняя строка)</div>' +
        '<div class="atv-d-meta">' +
          'Платформа: <b>' + escHtml(platform) + '</b> | Экран: <b>' + escHtml(screenType) + '</b> | ' +
          'Lampa: <b>' + escHtml(appVer) + '</b> | Окно: <b>' + escHtml(winSize) + '</b>' +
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
      '</div>'
    );

    content.find('[data-k="blur"]').html(checkBlur());
    content.find('[data-k="anim"]').html(checkAnimations());
    content.find('[data-k="lampa"]').html(checkLampaApis());
    var cellAudio = content.find('[data-k="audio"]');
    var cellSpeech = content.find('[data-k="speech"]');
    checkAutoplay(cellAudio);
    checkSpeech(cellSpeech);
    checkYouTube(content.find('[data-k="yt"]'), content.find('[data-k="ytbox"]'));
    checkTmdbApi(content.find('[data-k="tmdb"]'));

    function closeModal() {
      safe(function () { Lampa.Modal.close(); });
      safe(function () { Lampa.Controller.toggle(prevCtrl); });
    }

    if (window.Lampa && Lampa.Modal && typeof Lampa.Modal.open === 'function') {
      Lampa.Modal.open({
        title: 'Диагностика Luxo (Версия ' + PLUGIN_VERSION + ')',
        size: 'large',
        html: content,
        buttons: [
          { name: 'Тест звука и речи', onSelect: function () { runManualAudioSpeechTest(cellAudio, cellSpeech); } },
          { name: 'Закрыть', onSelect: closeModal }
        ],
        onBack: closeModal
      });
    }
  }

  // =========================================================================
  // 5. SETTINGS («НОВЫЙ ИНТЕРФЕЙС», NON-DESTRUCTIVE)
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
        function (val) {
          applyAll(val);
        }
      );
      addParam('ui_topbar_on', 'trigger', 'Верхняя строка меню', '', true);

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

      addParam(
        'ui_diag_open',
        'button',
        'Диагностика Luxo (Версия ' + PLUGIN_VERSION + ')',
        'Проверка blur, YouTube, звука и API',
        undefined,
        undefined,
        function () { openDiagnosticModal(); }
      );
    });
  }

  // =========================================================================
  // 6. EVENT SUBSCRIPTIONS & BOOTSTRAP
  // =========================================================================

  function bindListeners() {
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
            syncActiveTabFromActivity(e.object);
          }
        });
      }
    });

    safe(function () {
      if (window.Lampa && Lampa.Controller && Lampa.Controller.listener) {
        Lampa.Controller.listener.follow('toggle', function (e) {
          if (e && e.name === 'head') {
            $('.' + TOPBAR_CLASS).addClass('atv-focused');
          } else {
            $('.' + TOPBAR_CLASS).removeClass('atv-focused');
          }
        });
      }
    });

    safe(function () {
      if (window.Lampa && Lampa.Search && Lampa.Search.listener) {
        Lampa.Search.listener.follow('open', function () {
          overlayTab = 'search';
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
