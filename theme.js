(function () {
  'use strict';
  if (window.ui_theme_loaded) return;
  window.ui_theme_loaded = true;

  var css = [
    'body{background:linear-gradient(135deg,#1c3349 0%,#241b33 55%,#0b0d12 100%) fixed!important}',
    '.menu__item,.settings-folder,.settings-param,.selectbox-item{border-radius:1em}',
    '.full-start__button,.full-start-new__buttons .full-start__button{border-radius:2em}'
  ].join('');

  function apply() {
    var old = document.getElementById('ui-theme');
    if (old) old.parentNode.removeChild(old);
    if (!Lampa.Storage.field('ui_theme')) return;
    var el = document.createElement('style');
    el.id = 'ui-theme';
    el.textContent = css;
    document.body.appendChild(el);
  }

  function start() {
    Lampa.SettingsApi.addComponent({
      component: 'ui_theme',
      name: 'Новый интерфейс',
      icon: '<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/></svg>'
    });
    Lampa.SettingsApi.addParam({
      component: 'ui_theme',
      param: { name: 'ui_theme', type: 'trigger', default: true },
      field: { name: 'Тёмная тема', description: 'Шаг 1: фон и скруглённые кнопки' },
      onChange: function () { setTimeout(apply, 50); }
    });
    apply();
    Lampa.Noty.show('Новый интерфейс: шаг 1 загружен');
  }

  if (window.appready) start();
  else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') start(); });
})();
