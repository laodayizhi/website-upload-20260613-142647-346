(function () {
  function qs(selector, root) {
    return (root || document).querySelector(selector);
  }

  function qsa(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  var menuButton = qs('.menu-toggle');
  var mobilePanel = qs('.mobile-panel');

  if (menuButton && mobilePanel) {
    menuButton.addEventListener('click', function () {
      mobilePanel.classList.toggle('open');
    });
  }

  var hero = qs('[data-hero]');

  if (hero) {
    var slides = qsa('.hero-slide', hero);
    var dots = qsa('.hero-dot', hero);
    var current = 0;
    var timer = null;

    function setSlide(index) {
      if (!slides.length) {
        return;
      }

      current = (index + slides.length) % slides.length;

      slides.forEach(function (slide, slideIndex) {
        slide.classList.toggle('active', slideIndex === current);
      });

      dots.forEach(function (dot, dotIndex) {
        dot.classList.toggle('active', dotIndex === current);
      });
    }

    function start() {
      stop();
      timer = window.setInterval(function () {
        setSlide(current + 1);
      }, 5200);
    }

    function stop() {
      if (timer) {
        window.clearInterval(timer);
      }
    }

    qsa('[data-hero-prev]', hero).forEach(function (button) {
      button.addEventListener('click', function () {
        setSlide(current - 1);
        start();
      });
    });

    qsa('[data-hero-next]', hero).forEach(function (button) {
      button.addEventListener('click', function () {
        setSlide(current + 1);
        start();
      });
    });

    dots.forEach(function (dot, dotIndex) {
      dot.addEventListener('click', function () {
        setSlide(dotIndex);
        start();
      });
    });

    hero.addEventListener('mouseenter', stop);
    hero.addEventListener('mouseleave', start);
    setSlide(0);
    start();
  }

  qsa('[data-filter-scope]').forEach(function (scope) {
    var input = qs('[data-filter-input]', scope);
    var year = qs('[data-filter-year]', scope);
    var type = qs('[data-filter-type]', scope);
    var reset = qs('[data-filter-reset]', scope);
    var cards = qsa('.movie-card', scope);
    var empty = qs('.empty-state', scope);
    var params = new URLSearchParams(window.location.search);

    if (input && params.get('q')) {
      input.value = params.get('q');
    }

    function value(node) {
      return node ? String(node.value || '').trim().toLowerCase() : '';
    }

    function apply() {
      var keyword = value(input);
      var selectedYear = value(year);
      var selectedType = value(type);
      var visible = 0;

      cards.forEach(function (card) {
        var haystack = [
          card.getAttribute('data-title') || '',
          card.getAttribute('data-year') || '',
          card.getAttribute('data-type') || '',
          card.getAttribute('data-keywords') || ''
        ].join(' ').toLowerCase();
        var matchKeyword = !keyword || haystack.indexOf(keyword) !== -1;
        var matchYear = !selectedYear || String(card.getAttribute('data-year') || '').indexOf(selectedYear) !== -1;
        var matchType = !selectedType || String(card.getAttribute('data-type') || '').toLowerCase().indexOf(selectedType) !== -1;
        var show = matchKeyword && matchYear && matchType;

        card.style.display = show ? '' : 'none';

        if (show) {
          visible += 1;
        }
      });

      if (empty) {
        empty.style.display = visible ? 'none' : 'block';
      }
    }

    [input, year, type].forEach(function (node) {
      if (node) {
        node.addEventListener('input', apply);
        node.addEventListener('change', apply);
      }
    });

    if (reset) {
      reset.addEventListener('click', function () {
        if (input) {
          input.value = '';
        }
        if (year) {
          year.value = '';
        }
        if (type) {
          type.value = '';
        }
        apply();
      });
    }

    apply();
  });

  qsa('.video-shell').forEach(function (shell) {
    var video = qs('video', shell);
    var button = qs('.player-cover', shell);
    var message = qs('.player-message', shell);

    if (!video) {
      return;
    }

    var source = video.getAttribute('data-m3u8');

    function showMessage(text) {
      if (message) {
        message.textContent = text;
        message.classList.add('show');
      }
    }

    function init() {
      if (!source) {
        showMessage('视频暂时无法载入');
        return;
      }

      if (window.Hls && window.Hls.isSupported()) {
        var hls = new window.Hls({
          enableWorker: true,
          lowLatencyMode: true
        });

        hls.loadSource(source);
        hls.attachMedia(video);
        hls.on(window.Hls.Events.ERROR, function (event, data) {
          if (!data || !data.fatal) {
            return;
          }

          if (data.type === window.Hls.ErrorTypes.NETWORK_ERROR) {
            hls.startLoad();
            showMessage('视频网络连接正在恢复');
          } else if (data.type === window.Hls.ErrorTypes.MEDIA_ERROR) {
            hls.recoverMediaError();
            showMessage('视频播放正在恢复');
          } else {
            showMessage('视频加载失败，请稍后重试');
            hls.destroy();
          }
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = source;
      } else {
        showMessage('视频加载失败，请稍后重试');
      }
    }

    function play() {
      var promise = video.play();
      shell.classList.add('playing');

      if (promise && promise.catch) {
        promise.catch(function () {
          shell.classList.remove('playing');
        });
      }
    }

    init();

    if (button) {
      button.addEventListener('click', play);
    }

    video.addEventListener('click', function () {
      if (video.paused) {
        play();
      } else {
        video.pause();
        shell.classList.remove('playing');
      }
    });

    video.addEventListener('play', function () {
      shell.classList.add('playing');
    });

    video.addEventListener('pause', function () {
      shell.classList.remove('playing');
    });
  });
})();
