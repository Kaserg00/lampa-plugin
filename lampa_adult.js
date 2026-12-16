(function () {
    'use strict';

    // ====== НАСТРОЙКИ ИСТОЧНИКА (подставьте свой сайт и CSS-селекторы) ======
    // Сайты добавляются прямо в Lampa (меню 18+ → «Добавить сайт») и хранятся в памяти приложения
    var SOURCES = [];
    var DEFAULTS = [];
    function loadSources() {
        var raw = Lampa.Storage.get('xxx_sources', '');
        try { SOURCES = raw ? (JSON.parse(raw) || []) : DEFAULTS.slice(); }
        catch (e) { SOURCES = DEFAULTS.slice(); }
        if (!raw) saveSources();
    }
    function saveSources() { Lampa.Storage.set('xxx_sources', JSON.stringify(SOURCES)); }
    var SOURCE = {};
    var MENU_NAME = '18+';

    function abs(u) {
        if (!u) return '';
        if (u.indexOf('//') === 0) return 'https:' + u;
        if (u.indexOf('http') === 0) return u;
        return SOURCE.base + (u[0] === '/' ? '' : '/') + u;
    }

    function get(url, ok, fail) {
        var net = new Lampa.Reguest();
        net.native(url, ok, fail, false, { dataType: 'text' });
    }

    // Автоматический режим: любая ссылка с картинкой внутри считается карточкой видео
    function autoParse(doc) {
        var res = [], seen = {};
        doc.querySelectorAll('a[href]').forEach(function (a) {
            var i = a.querySelector('img');
            if (!i) return;
            var href = abs(a.getAttribute('href'));
            if (seen[href] || href.indexOf(SOURCE.base) !== 0) return;
            var title = (a.getAttribute('title') || i.getAttribute('alt') || a.textContent || '').trim();
            if (title.length < 3) return;
            seen[href] = 1;
            res.push({
                url: href,
                title: title,
                img: abs(i.getAttribute('data-src') || i.getAttribute('data-original') || i.getAttribute('src'))
            });
        });
        return res;
    }

    function parseList(html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        if (!SOURCE.item) return autoParse(doc);
        var res = [];
        doc.querySelectorAll(SOURCE.item).forEach(function (el) {
            var a = el.querySelector(SOURCE.link);
            var t = el.querySelector(SOURCE.title);
            var i = el.querySelector(SOURCE.img);
            if (!a) return;
            res.push({
                url: abs(a.getAttribute('href')),
                title: (t ? t.textContent : a.getAttribute('title') || '').trim(),
                img: i ? abs(i.getAttribute('data-src') || i.getAttribute('src')) : ''
            });
        });
        return res;
    }

    // Ищет прямые ссылки mp4/m3u8 на странице видео
    function parseVideo(html) {
        html = html.replace(/\\\//g, '/').replace(/\\u002F/gi, '/').replace(/&amp;/g, '&');
        var m = html.match(/https?:[^"'\s\\]+\.(?:m3u8|mp4)[^"'\s\\]*/g) || [];
        var seen = {}, out = [];
        m.forEach(function (u) {
            u = u.replace(/\\\//g, '/');
            if (!seen[u]) { seen[u] = 1; out.push(u); }
        });
        return out;
    }

    function play(item) {
        Lampa.Noty.show('Загрузка...');
        get(item.url, function (html) {
            var links = parseVideo(html);
            if (!links.length) return Lampa.Noty.show('Видео не найдено');
            if (links.length === 1) {
                Lampa.Player.play({ url: links[0], title: item.title });
            } else {
                Lampa.Select.show({
                    title: 'Качество',
                    items: links.map(function (u, n) { return { title: 'Поток ' + (n + 1), url: u }; }),
                    onSelect: function (a) {
                        Lampa.Player.play({ url: a.url, title: item.title });
                    },
                    onBack: function () { Lampa.Controller.toggle('xxx_content'); }
                });
            }
        }, function () { Lampa.Noty.show('Ошибка сети'); });
    }

    function Component(object) {
        var scroll = new Lampa.Scroll({ mask: true, over: true, step: 250 });
        var html = $('<div></div>');
        var body = $('<div class="category-full"></div>');
        var page = 1, loading = false, last, total = 0;

        this.create = function () {
            SOURCE = SOURCES[object.source || 0];
            scroll.minus();
            html.append(scroll.render());
            scroll.append(body);
            this.load();
            return this.render();
        };

        this.load = function () {
            if (loading) return;
            loading = true;
            var useSearch = object.query && SOURCE.search;
            if (object.query && !SOURCE.search) Lampa.Noty.show('Поиск для сайта не найден, показан общий список');
            var path = useSearch
                ? SOURCE.search.replace('{query}', encodeURIComponent(object.query))
                : SOURCE.list;
            var url = SOURCE.base + path.replace('{page}', page);
            var self = this;
            get(url, function (h) {
                var items = parseList(h);
                items.forEach(function (it) { self.card(it); });
                total += items.length;
                page++;
                loading = false;
                if (page === 2) {
                    self.start();
                    Lampa.Controller.enable('xxx_content');
                }
            }, function () {
                loading = false;
                Lampa.Noty.show('Не удалось загрузить список');
            });
        };

        this.card = function (it) {
            var card = Lampa.Template.get('card', { title: it.title, release_year: '' });
            card.addClass('card--collection');
            card.find('.card__img').attr('src', it.img);
            card.on('hover:focus', function () {
                last = card[0];
                scroll.update(card, true);
                if (body.children().index(card) >= total - 4) loadMore();
            }).on('hover:enter', function () { play(it); });
            body.append(card);
        };

        var self = this;
        function loadMore() { self.load(); }

        this.start = function () {
            Lampa.Controller.add('xxx_content', {
                toggle: function () {
                    Lampa.Controller.collectionSet(scroll.render());
                    Lampa.Controller.collectionFocus(last || false, scroll.render());
                },
                left: function () {
                    if (Navigator.canmove('left')) Navigator.move('left');
                    else Lampa.Controller.toggle('menu');
                },
                right: function () { Navigator.move('right'); },
                up: function () {
                    if (Navigator.canmove('up')) Navigator.move('up');
                    else Lampa.Controller.toggle('head');
                },
                down: function () { if (Navigator.canmove('down')) Navigator.move('down'); },
                back: function () { Lampa.Activity.backward(); }
            });
            Lampa.Controller.toggle('xxx_content');
        };

        this.pause = function () {};
        this.stop = function () {};
        this.render = function () { return html; };
        this.destroy = function () {
            scroll.destroy();
            html.remove();
            body.remove();
        };
    }

    function open(query) {
        Lampa.Activity.push({
            url: '',
            title: SOURCE.name + (query ? ': ' + query : ''),
            source: SOURCES.indexOf(SOURCE),
            component: 'xxx_plugin',
            query: query || '',
            page: 1
        });
    }

    function gate(cb) {
        if (Lampa.Storage.get('xxx_age_ok', 'false') === 'true') return cb();
        Lampa.Select.show({
            title: 'Контент 18+',
            items: [
                { title: 'Мне есть 18 лет', yes: true },
                { title: 'Нет, выйти' }
            ],
            onSelect: function (a) {
                if (a.yes) {
                    Lampa.Storage.set('xxx_age_ok', 'true');
                    cb();
                } else Lampa.Controller.toggle('menu');
            },
            onBack: function () { Lampa.Controller.toggle('menu'); }
        });
    }

    function ask(title, value, cb) {
        Lampa.Input.edit({ title: title, value: value || '', free: true, nosave: true }, function (v) {
            if (v) cb(v.trim());
        });
    }

    // Ищет форму поиска на странице и строит шаблон пути поиска
    function detectSearch(html, base) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var forms = doc.querySelectorAll('form');
        for (var i = 0; i < forms.length; i++) {
            var f = forms[i];
            if ((f.getAttribute('method') || 'get').toLowerCase() !== 'get') continue;
            var inp = f.querySelector('input[type=search], input[name=q], input[name=search], input[name=s], input[name=k], input[name=query], input[name=keyword], input[name=text]');
            if (!inp || !inp.getAttribute('name')) continue;
            var u;
            try { u = new URL(f.getAttribute('action') || '/', base); } catch (e) { continue; }
            var path = u.pathname + (u.search || '');
            path += (path.indexOf('?') < 0 ? '?' : '&') + inp.getAttribute('name') + '={query}&page={page}';
            return path;
        }
        return '';
    }

    // Добавление сайта по одной ссылке
    function addSite() {
        ask('Ссылка на сайт или раздел', 'https://', function (link) {
            var u;
            try { u = new URL(link); } catch (e) { return Lampa.Noty.show('Неверная ссылка'); }
            var base = u.origin, path = u.pathname + u.search;
            if (path.indexOf('{page}') < 0) {
                if (/([?&]page=)\d+/.test(path)) path = path.replace(/([?&]page=)\d+/, '$1{page}');
                else if (/\/\d+\/?(\?|$)/.test(path)) path = path.replace(/\/\d+(\/?)(\?|$)/, '/{page}$1$2');
                else path += (path.indexOf('?') < 0 ? '?' : '&') + 'page={page}';
            }
            function finish(search) {
                SOURCES.push({
                    name: u.hostname.replace(/^www\./, ''),
                    base: base, list: path, search: search
                });
                saveSources();
                Lampa.Noty.show(search ? 'Сайт добавлен' : 'Сайт добавлен, поиск не найден');
                showSites();
            }
            Lampa.Noty.show('Проверка сайта...');
            get(link, function (h) { finish(detectSearch(h, base)); }, function () { finish(''); });
        });
    }

    function showSites() {
        var items = SOURCES.map(function (src, n) { return { title: src.name, n: n }; });
        items.push({ title: '+ Добавить сайт', add: true });
        if (SOURCES.length) items.push({ title: '− Удалить сайт', del: true });
        Lampa.Select.show({
            title: 'Выберите сайт',
            items: items,
            onSelect: function (a) {
                if (a.add) return addSite();
                if (a.del) return delSite();
                SOURCE = SOURCES[a.n];
                Lampa.Input.edit({ title: 'Поиск (пусто — все)', value: '', free: true, nosave: true },
                    function (q) { open(q); });
            },
            onBack: function () { Lampa.Controller.toggle('menu'); }
        });
    }

    function delSite() {
        Lampa.Select.show({
            title: 'Удалить сайт',
            items: SOURCES.map(function (src, n) { return { title: src.name, n: n }; }),
            onSelect: function (a) {
                SOURCES.splice(a.n, 1);
                saveSources();
                showSites();
            },
            onBack: showSites
        });
    }

    function addMenu() {
        var btn = $('<li class="menu__item selector"><div class="menu__ico">' +
            '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10"/></svg>' +
            '</div><div class="menu__text">' + MENU_NAME + '</div></li>');
        btn.on('hover:enter', function () {
            gate(showSites);
        });
        $('.menu .menu__list').eq(0).append(btn);
    }

    function init() {
        loadSources();
        Lampa.Component.add('xxx_plugin', Component);
        addMenu();
    }

    if (window.appready) init();
    else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') init(); });
})();
