(function () {
    function ready(callback) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', callback);
        } else {
            callback();
        }
    }

    function setupMobileMenu() {
        var button = document.querySelector('.mobile-menu-button');
        var menu = document.querySelector('.mobile-nav');
        if (!button || !menu) {
            return;
        }
        button.addEventListener('click', function () {
            var open = menu.classList.toggle('is-open');
            button.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
    }

    function setupHero() {
        var slides = Array.prototype.slice.call(document.querySelectorAll('[data-hero-slide]'));
        var dots = Array.prototype.slice.call(document.querySelectorAll('[data-hero-dot]'));
        if (!slides.length) {
            return;
        }
        var active = 0;
        var timer = null;
        function show(index) {
            active = (index + slides.length) % slides.length;
            slides.forEach(function (slide, slideIndex) {
                slide.classList.toggle('is-active', slideIndex === active);
            });
            dots.forEach(function (dot, dotIndex) {
                dot.classList.toggle('is-active', dotIndex === active);
            });
        }
        function play() {
            window.clearInterval(timer);
            timer = window.setInterval(function () {
                show(active + 1);
            }, 5200);
        }
        dots.forEach(function (dot) {
            dot.addEventListener('click', function () {
                show(Number(dot.getAttribute('data-hero-dot') || 0));
                play();
            });
        });
        show(0);
        play();
    }

    function setupGlobalSearch() {
        if (!window.SITE_MOVIES || !Array.isArray(window.SITE_MOVIES)) {
            return;
        }
        var inputs = Array.prototype.slice.call(document.querySelectorAll('.global-search-input'));
        inputs.forEach(function (input) {
            var box = input.parentElement ? input.parentElement.querySelector('.global-search-results') : null;
            if (!box) {
                return;
            }
            function render() {
                var query = input.value.trim().toLowerCase();
                if (!query) {
                    box.classList.remove('is-open');
                    box.innerHTML = '';
                    return;
                }
                var results = window.SITE_MOVIES.filter(function (movie) {
                    return [movie.title, movie.category, movie.year, movie.region, movie.type, movie.genre]
                        .join(' ')
                        .toLowerCase()
                        .indexOf(query) !== -1;
                }).slice(0, 10);
                box.innerHTML = results.map(function (movie) {
                    return '<a class="search-result-link" href="./' + movie.url + '"><strong>' + escapeHtml(movie.title) + '</strong><span>' + escapeHtml(movie.year + ' · ' + movie.region + ' · ' + movie.genre) + '</span></a>';
                }).join('');
                box.classList.toggle('is-open', results.length > 0);
            }
            input.addEventListener('input', render);
            input.addEventListener('focus', render);
            document.addEventListener('click', function (event) {
                if (!input.parentElement || !input.parentElement.contains(event.target)) {
                    box.classList.remove('is-open');
                }
            });
        });
    }

    function escapeHtml(value) {
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function setupPageFilters() {
        var areas = Array.prototype.slice.call(document.querySelectorAll('[data-filter-area]'));
        areas.forEach(function (area) {
            var scope = area.closest('.section-block') || document;
            var input = scope.querySelector('.page-filter-input');
            var selects = Array.prototype.slice.call(scope.querySelectorAll('.filter-select'));
            var cards = Array.prototype.slice.call(area.querySelectorAll('.movie-card'));
            var empty = scope.querySelector('[data-empty-state]');
            function apply() {
                var query = input ? input.value.trim().toLowerCase() : '';
                var filters = {};
                selects.forEach(function (select) {
                    var key = select.getAttribute('data-filter-key');
                    if (key && select.value) {
                        filters[key] = select.value;
                    }
                });
                var visible = 0;
                cards.forEach(function (card) {
                    var text = [
                        card.getAttribute('data-title') || '',
                        card.getAttribute('data-region') || '',
                        card.getAttribute('data-type') || '',
                        card.getAttribute('data-genre') || ''
                    ].join(' ').toLowerCase();
                    var matched = !query || text.indexOf(query) !== -1;
                    Object.keys(filters).forEach(function (key) {
                        if ((card.getAttribute('data-' + key) || '') !== filters[key]) {
                            matched = false;
                        }
                    });
                    card.style.display = matched ? '' : 'none';
                    if (matched) {
                        visible += 1;
                    }
                });
                if (empty) {
                    empty.classList.toggle('is-visible', visible === 0);
                }
            }
            if (input) {
                input.addEventListener('input', apply);
            }
            selects.forEach(function (select) {
                select.addEventListener('change', apply);
            });
        });
    }

    function setupPlayers() {
        var players = Array.prototype.slice.call(document.querySelectorAll('[data-player]'));
        players.forEach(function (player) {
            var video = player.querySelector('video');
            var overlay = player.querySelector('.play-layer');
            var stream = player.getAttribute('data-stream');
            var started = false;
            if (!video || !stream) {
                return;
            }
            function start() {
                if (overlay) {
                    overlay.classList.add('is-hidden');
                }
                if (!started) {
                    started = true;
                    if (video.canPlayType('application/vnd.apple.mpegurl')) {
                        video.src = stream;
                        video.play().catch(function () {});
                    } else if (window.Hls && window.Hls.isSupported()) {
                        var hls = new window.Hls({
                            enableWorker: true,
                            lowLatencyMode: true
                        });
                        hls.loadSource(stream);
                        hls.attachMedia(video);
                        hls.on(window.Hls.Events.MANIFEST_PARSED, function () {
                            video.play().catch(function () {});
                        });
                    } else {
                        video.src = stream;
                        video.play().catch(function () {});
                    }
                } else {
                    video.play().catch(function () {});
                }
            }
            if (overlay) {
                overlay.addEventListener('click', start);
            }
            var sideButton = document.querySelector('.detail-side-card .primary-button');
            if (sideButton) {
                sideButton.addEventListener('click', function (event) {
                    event.preventDefault();
                    start();
                    player.scrollIntoView({ behavior: 'smooth', block: 'center' });
                });
            }
            video.addEventListener('click', function () {
                if (!started || video.paused) {
                    start();
                } else {
                    video.pause();
                }
            });
        });
    }

    ready(function () {
        setupMobileMenu();
        setupHero();
        setupGlobalSearch();
        setupPageFilters();
        setupPlayers();
    });
})();
