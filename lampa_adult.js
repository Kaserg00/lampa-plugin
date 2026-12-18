(function () {
    'use strict';

    // Сайты добавляются в Lampa: меню 18+ → «Добавить сайт» — и хранятся в памяти приложения
    var SOURCES = [];
    function loadSources() {
        try { SOURCES = JSON.parse(Lampa.Storage.get('xxx_sources', '[]')) || []; }
        catch (e) { SOURCES = []; }
    }
    function saveSources() { Lampa.Storage.set('xxx_sources', JSON.stringify(SOURCES)); }
    var SOURCE = {};
    var MENU_NAME = '18+';

    // Запасные шаблоны поиска, если форма поиска на сайте не найдена
    var SEARCH_GUESS = [
        '/search/{query}/{page}/',
        '/search/{query}/page/{page}/',
        '/search/{query}?page={page}',
        '/search?q={query}&page={page}',
        '/search/?q={query}&page={page}',
        '/search?search={query}&page={page}',
        '/video/search?search={query}&page={page}',
        '/?s={query}&page={page}'
    ];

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

    // Из ссылки на раздел делает шаблон пути с {page}
    function makeTpl(link) {
        var u = new URL(link);
        var path = u.pathname + u.search;
        if (path.indexOf('{page}') < 0) {
            if (/([?&]page=)\d+/.test(path)) path = path.replace(/([?&]page=)\d+/, '$1{page}');
            else if (/\/\d+\/?(\?|$)/.test(path)) path = path.replace(/\/\d+(\/?)(\?|$)/, '/{page}$1$2');
            else path += (path.indexOf('?') < 0 ? '?' : '&') + 'page={page}';
        }
        return path;
    }

    // Ссылка похожа на раздел/категорию, а не на видео
    function looksList(url) {
        return /\/(categor|category|tags?|channels?|pornstars?|models?|genres?|niches?|collections?|search|playlists?|studios?|sites?)(\/|\?|$|-)/i.test(url);
    }

    // Любая ссылка с картинкой внутри считается карточкой
    function autoParse(doc) {
        var res = [], seen = {};
        doc.querySelectorAll('a[href]').forEach(function (a) {
            var i = a.querySelector('img');
            if (!i) return;
            var href = abs(a.getAttribute('href'));
            if (seen[href] || href.indexOf(SOURCE.base) !== 0) return;
            var title = (a.getAttribute('title') || i.getAttribute('alt') || a.textContent || '').replace(/\s+/g, ' ').trim();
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
        return autoParse(doc);
    }

    // Прямые ссылки mp4/m3u8 на странице видео
    function parseVideo(html) {
        html = html.replace(/\\\//g, '/').replace(/\\u002F/gi, '/').replace(/&amp;/g, '&');
        var m = html.match(/https?:[^"'\s\\]+\.(?:m3u8|mp4)[^"'\s\\]*/g) || [];
        var seen = {}, out = [];
        m.forEach(function (u) {
            if (!seen[u]) { seen[u] = 1; out.push(u); }
        });
        var good = out.filter(function (u) { return !/(preview|thumb|trailer|teaser|sprite)/i.test(u); });
        return good.length ? good : out;
    }

    // Разделы сайта из меню главной страницы
    function parseCategories(html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var re = /(categor|tags?\/|channels?|genres?|niches?|pornstars?|models?|collections?|sites?\/|porn\/)/i;
        var bad = /(login|register|signup|sign-up|join|contact|dmca|2257|terms|privacy|about|premium|upload|javascript|mailto)/i;
        var seen = {}, out = [];
        doc.querySelectorAll('a[href]').forEach(function (a) {
            var href = a.getAttribute('href') || '';
            if (!href || href[0] === '#') return;
            var full = abs(href);
            if (full.indexOf(SOURCE.base) !== 0 || bad.test(full)) return;
            var path = full.slice(SOURCE.base.length);
            if (path.length < 2 || seen[full]) return;
            var text = (a.textContent || a.getAttribute('title') || '').replace(/\s+/g, ' ').trim();
            if (text.length < 2 || text.length > 40) return;
            var inNav = a.closest && a.closest('nav, header, .menu, .nav, .categories, .tags, ul[class*=nav], ul[class*=menu]');
            if (!(re.test(path) || inNav)) return;
            seen[full] = 1;
            out.push({ title: text, url: full });
        });
        return out.slice(0, 200);
    }

    // Форма поиска на странице → шаблон пути поиска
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

    // Подбор рабочего шаблона поиска перебором
    function findSearch(query, cb) {
        var listUrl = SOURCE.base + SOURCE.list.replace('{page}', 1);
        var sig = '';
        var cands = SEARCH_GUESS.slice();
        function tryNext(i) {
            if (i >= cands.length) return cb('');
            var url = SOURCE.base + cands[i].replace('{query}', encodeURIComponent(query)).replace('{page}', 1);
            get(url, function (h) {
                var it = parseList(h);
                if (it.length >= 4 && it[0].url !== sig) cb(cands[i]);
                else tryNext(i + 1);
            }, function () { tryNext(i + 1); });
        }
        get(listUrl, function (h) {
            var first = parseList(h)[0];
            sig = first ? first.url : '';
            var det = detectSearch(h, SOURCE.base);
            if (det) cands.unshift(det);
            tryNext(0);
        }, function () { tryNext(0); });
    }

    function open(opts) {
        opts = opts || {};
        Lampa.Activity.push({
            url: '',
            title: opts.title || (SOURCE.name + (opts.query ? ': ' + opts.query : '')),
            source: SOURCES.indexOf(SOURCE),
            component: 'xxx_plugin',
            query: opts.query || '',
            tpl: opts.tpl || '',
            page: 1
        });
    }

    function openList(it) {
        open({ tpl: makeTpl(it.url), title: it.title });
    }

    function streamTitle(u) {
        var q = (u.match(/(\d{3,4})p/i) || [])[1];
        return (q ? q + 'p · ' : '') + (/\.m3u8/i.test(u) ? 'HLS' : 'MP4');
    }

    // HLS (m3u8) вперёд, внутри группы — по убыванию качества
    function sortStreams(list) {
        function q(u) { return parseInt((u.match(/(\d{3,4})p/i) || [0, 0])[1], 10) || 0; }
        function h(u) { return /\.m3u8/i.test(u) ? 1 : 0; }
        return list.slice().sort(function (x, y) { return (h(y) - h(x)) || (q(y) - q(x)); });
    }

    function canExternal() {
        return typeof Lampa.Platform !== 'undefined' && Lampa.Platform.is('android') &&
            typeof Lampa.Android !== 'undefined' && Lampa.Android.openPlayer;
    }

    function play(item) {
        if (looksList(item.url)) return openList(item);
        Lampa.Noty.show('Загрузка...');
        get(item.url, function (html) {
            var links = parseVideo(html);
            if (!links.length) {
                // не видео — возможно, это раздел со списком
                if (parseList(html).length >= 4) return openList(item);
                return Lampa.Noty.show('Видео не найдено');
            }
            links = sortStreams(links);
            if (links.length === 1 && !canExternal()) {
                return Lampa.Player.play({ url: links[0], title: item.title });
            }
            var items = links.map(function (u) { return { title: streamTitle(u), url: u }; });
            if (canExternal()) items.push({ title: 'Открыть во внешнем плеере', ext: true, url: links[0] });
            Lampa.Select.show({
                title: 'Поток (если ошибка 403 — выберите другой)',
                items: items,
                onSelect: function (a) {
                    if (a.ext) Lampa.Android.openPlayer(a.url, { title: item.title });
                    else Lampa.Player.play({ url: a.url, title: item.title });
                },
                onBack: function () { Lampa.Controller.toggle('xxx_content'); }
            });
        }, function () { Lampa.Noty.show('Ошибка сети'); });
    }

    // Ищет ссылку «следующая страница» в самой разметке сайта
    function parseNext(html, cur, num) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var n = null;
        var el = doc.querySelector('link[rel=next], a[rel=next]');
        if (el && el.getAttribute('href')) n = el.getAttribute('href');
        if (!n) {
            var all = doc.querySelectorAll('a[href]');
            for (var i = 0; i < all.length; i++) {
                var a = all[i];
                var txt = (a.textContent || '').replace(/\s+/g, ' ').trim();
                var lab = ((a.getAttribute('aria-label') || '') + ' ' + (a.getAttribute('title') || '') + ' ' +
                    (a.getAttribute('class') || '')).toLowerCase();
                if (/^(next|след|далее|вперед|вперёд|»|›|→|>)/i.test(txt) || /(^|[\s_-])next([\s_-]|$)|следующ/.test(lab)) {
                    n = a.getAttribute('href');
                    if (n && n !== '#') break;
                    n = null;
                }
            }
        }
        if (!n) {
            var nums = doc.querySelectorAll('[class*=pagin] a, [class*=pager] a, .page-numbers a');
            for (var j = 0; j < nums.length; j++) {
                if ((nums[j].textContent || '').trim() === String(num + 1)) { n = nums[j].getAttribute('href'); break; }
            }
        }
        if (!n || n === '#' || n.indexOf('javascript') === 0) return null;
        try {
            var full = new URL(n, cur).href;
            if (full === cur || full.indexOf(SOURCE.base) !== 0) return null;
            return full;
        } catch (e) { return null; }
    }

    function Component(object) {
        var scroll = new Lampa.Scroll({ mask: true, over: true, step: 250 });
        var html = $('<div></div>');
        var body = $('<div class="category-full"></div>');
        var page = 1, loading = false, done = false, last, total = 0, seen = {};
        var self = this;

        this.create = function () {
            SOURCE = SOURCES[object.source || 0];
            scroll.minus();
            html.append(scroll.render());
            scroll.append(body);
            this.load();
            return this.render();
        };

        var nextUrl = null, curTpl = '';

        function tplUrl(tpl, n) {
            return SOURCE.base + tpl
                .replace('{query}', encodeURIComponent(object.query || ''))
                .replace('{page}', n);
        }

        function refresh() {
            var ok = true;
            try {
                var act = Lampa.Activity.active();
                ok = !act || act.component === 'xxx_plugin';
            } catch (e) {}
            if (ok) {
                Lampa.Controller.collectionSet(scroll.render());
                Lampa.Controller.collectionFocus(last || false, scroll.render());
            }
        }

        function go(tpl) {
            curTpl = tpl;
            // следующую страницу берём из ссылки самого сайта, если она есть
            var url = (page > 1 && nextUrl) ? nextUrl : tplUrl(tpl, page);
            get(url, function (h) {
                var items = parseList(h).filter(function (it) { return !seen[it.url]; });
                loading = false;
                if (!items.length) {
                    done = true;
                    if (page === 1) Lampa.Noty.show('Ничего не найдено');
                    return;
                }
                nextUrl = parseNext(h, url, page);
                items.forEach(function (it) { seen[it.url] = 1; self.card(it); });
                total += items.length;
                page++;
                if (page === 2) self.start();
                else refresh();
            }, function () {
                loading = false;
                Lampa.Noty.show('Не удалось загрузить страницу');
            });
        }

        this.load = function () {
            if (loading || done) return;
            loading = true;
            if (page > 1 && curTpl) return go(curTpl);
            if (object.tpl) return go(object.tpl);
            if (object.query) {
                if (SOURCE.search) return go(SOURCE.search);
                Lampa.Noty.show('Ищу способ поиска на сайте...');
                return findSearch(object.query, function (t) {
                    if (t) {
                        SOURCE.search = t;
                        saveSources();
                        go(t);
                    } else {
                        loading = false;
                        Lampa.Noty.show('Поиск на этом сайте не удалось подключить');
                    }
                });
            }
            go(SOURCE.list);
        };

        this.card = function (it) {
            var card = Lampa.Template.get('card', { title: it.title, release_year: '' });
            card.addClass('card--collection');
            card.find('.card__img').attr('src', it.img);
            card.on('hover:focus', function () {
                last = card[0];
                scroll.update(card, true);
                if (body.children().index(card) >= total - 8) self.load();
            }).on('hover:enter', function () { play(it); });
            body.append(card);
        };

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
                down: function () {
                    if (Navigator.canmove('down')) Navigator.move('down');
                    else self.load();
                },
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

    // Добавление сайта по одной ссылке
    function addSite() {
        ask('Ссылка на сайт или раздел', 'https://', function (link) {
            var u;
            try { u = new URL(link); } catch (e) { return Lampa.Noty.show('Неверная ссылка'); }
            var base = u.origin, path = makeTpl(link);
            function finish(search) {
                SOURCES.push({
                    name: u.hostname.replace(/^www\./, ''),
                    base: base, list: path, search: search
                });
                saveSources();
                Lampa.Noty.show('Сайт добавлен');
                showSites();
            }
            Lampa.Noty.show('Проверка сайта...');
            get(link, function (h) { finish(detectSearch(h, base)); }, function () { finish(''); });
        });
    }

    function showCategories() {
        Lampa.Noty.show('Загрузка разделов...');
        get(SOURCE.base + '/', function (h) {
            var cats = parseCategories(h);
            if (!cats.length) return Lampa.Noty.show('Разделы не найдены');
            Lampa.Select.show({
                title: 'Разделы: ' + SOURCE.name,
                items: cats.map(function (c) { return { title: c.title, url: c.url }; }),
                onSelect: function (a) { openList({ url: a.url, title: a.title }); },
                onBack: showSiteMenu
            });
        }, function () { Lampa.Noty.show('Ошибка сети'); });
    }

    function showSiteMenu() {
        Lampa.Select.show({
            title: SOURCE.name,
            items: [
                { title: 'Главная', k: 'home' },
                { title: 'Поиск', k: 'search' },
                { title: 'Категории и разделы', k: 'cats' }
            ],
            onSelect: function (a) {
                if (a.k === 'home') open({});
                else if (a.k === 'cats') showCategories();
                else Lampa.Input.edit({ title: 'Поиск по сайту', value: '', free: true, nosave: true },
                    function (q) { if (q) open({ query: q }); });
            },
            onBack: showSites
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
                showSiteMenu();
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
        btn.on('hover:enter', function () { gate(showSites); });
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
