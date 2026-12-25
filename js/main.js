/* ==========================================================
   TM PARLA · Interacciones
   ========================================================== */
(function () {
    'use strict';

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- Cabecera: fondo al hacer scroll ---------- */
    var header = document.getElementById('header');

    // Coge fondo cuando se queda pegada arriba (después de pasar el banner de patrocinadores)
    function onScroll() {
        var stuck = window.scrollY > 0 && header.getBoundingClientRect().top <= 0;
        header.classList.toggle('is-scrolled', stuck);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });


    /* ---------- Menú móvil ---------- */
    var nav = document.getElementById('nav');
    var toggle = document.getElementById('menu-toggle');

    function setMenu(open) {
        // El menú empieza justo debajo de la cabecera, esté donde esté
        if (open) nav.style.setProperty('--nav-top', header.getBoundingClientRect().bottom + 'px');
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
        nav.classList.toggle('is-open', open);
        document.body.classList.toggle('menu-open', open);
    }

    toggle.addEventListener('click', function () {
        setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });

    // Cerrar al pulsar un enlace del menú
    nav.addEventListener('click', function (e) {
        if (e.target.closest('a')) setMenu(false);
    });

    // Cerrar con la tecla Escape
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && nav.classList.contains('is-open')) {
            setMenu(false);
            toggle.focus();
        }
    });

    // Si se agranda la ventana a tamaño escritorio, cerrar el menú
    var desktop = window.matchMedia('(min-width: 900px)');
    function onDesktopChange(e) {
        if (e.matches) setMenu(false);
    }
    if (desktop.addEventListener) desktop.addEventListener('change', onDesktopChange);
    else if (desktop.addListener) desktop.addListener(onDesktopChange);


    /* ---------- Noticias: caducidad y noticia destacada ----------
       Una noticia con data-caduca="AAAA-MM-DD" se oculta a partir del día siguiente.
       La primera que quede visible se muestra en grande. Si no queda ninguna,
       se ocultan la sección y sus enlaces del menú. */
    var newsSection = document.getElementById('noticias');
    if (newsSection) {
        var newsCards = Array.prototype.slice.call(newsSection.querySelectorAll('.news-card'));
        var nowDate = new Date();

        newsCards.forEach(function (card) {
            var until = card.getAttribute('data-caduca');
            if (until && new Date(until + 'T23:59:59') < nowDate) card.hidden = true;
            card.classList.remove('is-featured');
        });

        var visibleNews = newsCards.filter(function (card) { return !card.hidden; });
        if (visibleNews.length) {
            visibleNews[0].classList.add('is-featured');
            // Columnas en escritorio: 3, o 2 si solo hay dos noticias pequeñas
            var smallNews = visibleNews.length - 1;
            var newsGrid = newsSection.querySelector('.news');
            if (newsGrid && smallNews > 0 && smallNews < 3) newsGrid.style.setProperty('--news-cols', '2');
        } else {
            newsSection.hidden = true;
            Array.prototype.forEach.call(document.querySelectorAll('a[href="#noticias"]'), function (link) {
                (link.closest('li') || link).hidden = true;
            });
        }
    }


    /* ---------- Resaltar la sección activa en el menú ---------- */
    var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav__link'));
    var spySections = ['inicio'].concat(navLinks.map(function (l) {
        return l.getAttribute('href').slice(1);
    })).map(function (id) {
        return document.getElementById(id);
    }).filter(Boolean);

    if ('IntersectionObserver' in window) {
        var spy = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                var id = '#' + entry.target.id;
                navLinks.forEach(function (link) {
                    link.classList.toggle('is-active', link.getAttribute('href') === id);
                });
            });
        }, { rootMargin: '-45% 0px -50% 0px' });

        spySections.forEach(function (s) { spy.observe(s); });
    }


    /* ---------- Horarios: marcar el día de hoy ---------- */
    var today = new Date().getDay(); // 0 = domingo, 1 = lunes...
    var todayCard = document.querySelector('.day[data-day="' + today + '"]');
    if (todayCard) todayCard.classList.add('is-today');


    /* ---------- Horarios: filtros por grupo ---------- */
    var chips = document.querySelectorAll('.chip[data-filter]');
    var sessions = document.querySelectorAll('.session');

    Array.prototype.forEach.call(chips, function (chip) {
        chip.addEventListener('click', function () {
            var filter = chip.getAttribute('data-filter');

            Array.prototype.forEach.call(chips, function (c) {
                var active = c === chip;
                c.classList.toggle('is-active', active);
                c.setAttribute('aria-pressed', String(active));
            });

            Array.prototype.forEach.call(sessions, function (s) {
                var hide = filter !== 'all' && s.getAttribute('data-group') !== filter;
                s.classList.toggle('is-dimmed', hide);
            });
        });
    });


    /* ---------- Aparición de elementos al hacer scroll ---------- */
    var revealEls = document.querySelectorAll('.reveal');

    // Pequeño retraso escalonado entre elementos hermanos (efecto cascada)
    Array.prototype.forEach.call(revealEls, function (el) {
        var siblings = Array.prototype.filter.call(el.parentElement.children, function (c) {
            return c.classList.contains('reveal');
        });
        var index = siblings.indexOf(el);
        el.style.setProperty('--d', Math.min(index, 6) * 80 + 'ms');
    });

    function showAll() {
        Array.prototype.forEach.call(revealEls, function (el) { el.classList.add('is-visible'); });
    }

    if (reduceMotion || !('IntersectionObserver' in window)) {
        showAll();
    } else {
        var revealer = new IntersectionObserver(function (entries, obs) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    obs.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

        Array.prototype.forEach.call(revealEls, function (el) { revealer.observe(el); });
    }


    /* ---------- Contadores animados (cifras de la portada) ---------- */
    var counters = document.querySelectorAll('[data-count]');

    function animateCounter(el) {
        var target = parseInt(el.getAttribute('data-count'), 10) || 0;
        var duration = 1400;
        var start = null;

        function tick(now) {
            if (start === null) start = now;
            var progress = Math.min((now - start) / duration, 1);
            var eased = 1 - Math.pow(1 - progress, 3);
            el.textContent = Math.round(target * eased);
            if (progress < 1) requestAnimationFrame(tick);
        }
        el.textContent = '0';
        requestAnimationFrame(tick);
    }

    if (!reduceMotion && 'IntersectionObserver' in window) {
        var counterObs = new IntersectionObserver(function (entries, obs) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    animateCounter(entry.target);
                    obs.unobserve(entry.target);
                }
            });
        }, { threshold: 0.6 });

        Array.prototype.forEach.call(counters, function (c) { counterObs.observe(c); });
    }


    /* ---------- Equipos: racha, próximo partido y partido en casa ----------
       Todo se calcula a partir del calendario de cada equipo (lista .fixture),
       así que solo hay que mantener actualizado el calendario en el HTML. */
    var MATCH_DURATION = 4 * 60 * 60 * 1000; // un partido cuenta como "próximo" hasta 4 h después de empezar
    var now = Date.now();
    var dateFmt = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
    var timeFmt = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });

    function matchDate(fixture) {
        return new Date(fixture.getAttribute('data-date'));
    }

    function formatMatchDate(date) {
        return dateFmt.format(date) + ' · ' + timeFmt.format(date);
    }

    function textOf(root, selector) {
        var el = root.querySelector(selector);
        return el ? el.textContent.trim() : '';
    }

    function setText(root, attr, value) {
        var el = root.querySelector('[' + attr + ']');
        if (el) el.textContent = value;
    }

    var nextHome = null;

    Array.prototype.forEach.call(document.querySelectorAll('.team'), function (team) {
        var fixtures = Array.prototype.slice.call(team.querySelectorAll('.fixture'));

        // Racha: últimos 5 partidos jugados
        var played = fixtures.filter(function (f) { return f.classList.contains('is-played'); });
        var form = team.querySelector('[data-form]');
        if (form && played.length) {
            played.slice(-5).forEach(function (f) {
                var score = f.querySelector('.fixture__side');
                var win = score.classList.contains('is-win');
                var desc = (win ? 'Victoria ' : 'Derrota ') + score.textContent.trim() +
                    ' contra ' + textOf(f, '.fixture__rival') + ' (' + textOf(f, '.fixture__date') + ')';
                var item = document.createElement('li');
                item.className = 'form__item ' + (win ? 'is-win' : 'is-loss');
                item.textContent = win ? 'V' : 'D';
                item.title = desc;
                item.setAttribute('aria-label', desc);
                form.appendChild(item);
            });
            form.closest('.form-row').hidden = false;
        }

        // Próximo partido (el primero sin jugar cuya fecha no ha pasado)
        var next = null;
        fixtures.forEach(function (f) {
            if (f.classList.contains('is-played')) return;
            var date = matchDate(f);
            if (date.getTime() + MATCH_DURATION < now) {
                f.classList.add('is-past');
                return;
            }
            if (!next) {
                next = f;
                f.classList.add('is-next');
            }
            if (f.getAttribute('data-home') === 'true' && (!nextHome || date < nextHome.date)) {
                nextHome = { fixture: f, date: date, league: team.getAttribute('data-league') };
            }
        });

        var box = team.querySelector('[data-next]');
        if (box) {
            if (next) {
                setText(box, 'data-next-rival', textOf(next, '.fixture__rival'));
                setText(box, 'data-next-date', formatMatchDate(matchDate(next)));
                setText(box, 'data-next-where', next.getAttribute('data-home') === 'true' ? 'En casa' : 'Fuera');
                setText(box, 'data-next-venue', textOf(next, '.fixture__meta'));
            } else {
                box.hidden = true; // temporada terminada
            }
        }
    });

    var homeBox = document.querySelector('[data-home-match]');
    if (homeBox) {
        if (nextHome) {
            setText(homeBox, 'data-hm-rival', textOf(nextHome.fixture, '.fixture__rival'));
            setText(homeBox, 'data-hm-date', formatMatchDate(nextHome.date));
            setText(homeBox, 'data-hm-league', nextHome.league);
        } else {
            homeBox.hidden = true;
        }
    }


    /* ---------- Banner de patrocinadores en bucle ----------
       Repite los patrocinadores hasta llenar la pantalla y duplica el conjunto
       para que el desplazamiento no tenga cortes. */
    var sponsorBar = document.querySelector('.sponsors');
    var sponsorTrack = document.querySelector('[data-sponsors]');
    var SPONSOR_SPEED = 50; // píxeles por segundo (más alto = más rápido)

    if (sponsorBar && sponsorTrack && sponsorTrack.children.length) {
        var sponsorItems = Array.prototype.slice.call(sponsorTrack.children);
        var lastViewWidth = 0;
        var lastSetWidth = 0;

        // Ancho de un juego completo de patrocinadores (los originales siempre van primero)
        var measureSponsorSet = function () {
            return sponsorItems.reduce(function (sum, item) {
                return sum + item.getBoundingClientRect().width;
            }, 0);
        };

        var cloneSponsor = function (item) {
            var copy = item.cloneNode(true);
            copy.setAttribute('aria-hidden', 'true'); // las copias no se leen dos veces
            Array.prototype.forEach.call(copy.querySelectorAll('a'), function (a) { a.tabIndex = -1; });
            return copy;
        };

        // Solo se vuelve a montar si cambia el ancho de la pantalla o el de los logos
        // (así la animación no da saltos)
        var buildSponsors = function () {
            var viewWidth = sponsorTrack.parentElement.clientWidth;
            var setWidth = measureSponsorSet();
            if (!viewWidth || !setWidth) return;
            if (viewWidth === lastViewWidth && Math.abs(setWidth - lastSetWidth) < 1) return;
            lastViewWidth = viewWidth;
            lastSetWidth = setWidth;

            sponsorBar.classList.remove('is-ready');
            while (sponsorTrack.firstChild) sponsorTrack.removeChild(sponsorTrack.firstChild);
            sponsorItems.forEach(function (item) { sponsorTrack.appendChild(item); });

            // Primera mitad: los patrocinadores repetidos hasta cubrir la pantalla
            var copies = Math.max(1, Math.ceil(viewWidth / setWidth));
            for (var i = 1; i < copies; i++) {
                sponsorItems.forEach(function (item) { sponsorTrack.appendChild(cloneSponsor(item)); });
            }
            // Segunda mitad: copia exacta de la primera (la animación mueve justo una mitad)
            Array.prototype.slice.call(sponsorTrack.children).forEach(function (item) {
                sponsorTrack.appendChild(cloneSponsor(item));
            });

            sponsorTrack.style.animationDuration = (setWidth * copies / SPONSOR_SPEED) + 's';
            sponsorBar.classList.add('is-ready');
        };

        buildSponsors();
        // Por si alguna imagen no tenía medidas y cambia de tamaño al cargar
        window.addEventListener('load', buildSponsors);

        var sponsorResize;
        window.addEventListener('resize', function () {
            clearTimeout(sponsorResize);
            sponsorResize = setTimeout(buildSponsors, 200);
        });
    }


    /* ---------- Visor de carteles ----------
       Cualquier enlace con data-lightbox abre su imagen (href) en grande.
       Si el navegador no lo soporta, el enlace abre la imagen normalmente. */
    var lightbox = document.getElementById('lightbox');
    if (lightbox && typeof lightbox.showModal === 'function') {
        var lightboxImg = lightbox.querySelector('.lightbox__img');

        document.addEventListener('click', function (e) {
            var trigger = e.target.closest('[data-lightbox]');
            if (!trigger) return;
            e.preventDefault();
            lightboxImg.src = trigger.getAttribute('href');
            lightboxImg.alt = trigger.getAttribute('data-lightbox-alt') || '';
            lightbox.showModal();
        });

        // Se cierra con la X, con Escape o pulsando fuera de la imagen
        lightbox.addEventListener('click', function (e) {
            if (e.target === lightbox || e.target.closest('.lightbox__close')) lightbox.close();
        });

        lightbox.addEventListener('close', function () {
            lightboxImg.removeAttribute('src');
        });
    }


    /* ---------- Torneos: buscador de jugador@s y filtro por hora ----------
       Funciona solo con los grupos que haya en torneos.html (.group dentro de [data-groups]). */
    var groupsWrap = document.querySelector('[data-groups]');
    if (groupsWrap) {
        var groupCards = Array.prototype.slice.call(groupsWrap.querySelectorAll('.group'));
        var playerSearch = document.getElementById('player-search');
        var turnoChips = document.querySelectorAll('[data-turno-filter]');
        var searchResult = document.getElementById('search-result');
        var groupsEmpty = document.getElementById('groups-empty');
        var turno = 'all';

        // Sin tildes ni mayúsculas, para que "ivan" encuentre a "Iván"
        var simplify = function (text) {
            return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
        };

        groupCards.forEach(function (group) {
            Array.prototype.forEach.call(group.querySelectorAll('li'), function (player) {
                player.setAttribute('data-name', simplify(player.textContent));
            });
        });

        var filterGroups = function () {
            var words = playerSearch ? simplify(playerSearch.value).split(/\s+/).filter(Boolean) : [];
            var found = [];
            var shown = 0;

            groupCards.forEach(function (group) {
                var inTurno = turno === 'all' || group.getAttribute('data-turno') === turno;
                var hasMatch = false;

                Array.prototype.forEach.call(group.querySelectorAll('li'), function (player) {
                    var name = player.getAttribute('data-name');
                    var match = words.length > 0 && words.every(function (w) { return name.indexOf(w) !== -1; });
                    player.classList.toggle('is-match', match);
                    if (match) {
                        hasMatch = true;
                        if (inTurno) found.push({ player: player, group: group });
                    }
                });

                var visible = inTurno && (!words.length || hasMatch);
                group.hidden = !visible;
                group.classList.toggle('is-found', words.length > 0 && visible);
                if (visible) shown++;
            });

            if (groupsEmpty) groupsEmpty.hidden = shown > 0;
            if (!searchResult) return;

            if (found.length === 1) {
                var hit = found[0];
                searchResult.textContent = hit.player.textContent.trim() + ' juega en el ' +
                    textOf(hit.group, '.group__name') + ' a las ' + textOf(hit.group, '.group__time') + '.';
            } else if (found.length > 1) {
                searchResult.textContent = found.length + ' jugador@s coinciden con tu búsqueda.';
            } else {
                searchResult.textContent = '';
            }
        };

        if (playerSearch) playerSearch.addEventListener('input', filterGroups);

        Array.prototype.forEach.call(turnoChips, function (chip) {
            chip.addEventListener('click', function () {
                turno = chip.getAttribute('data-turno-filter');
                Array.prototype.forEach.call(turnoChips, function (c) {
                    var active = c === chip;
                    c.classList.toggle('is-active', active);
                    c.setAttribute('aria-pressed', String(active));
                });
                filterGroups();
            });
        });

        // Si el navegador recuerda lo que había escrito al volver a la página
        if (playerSearch && playerSearch.value) filterGroups();
    }


    /* ---------- Año actual en el pie ---------- */
    var year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();
})();
