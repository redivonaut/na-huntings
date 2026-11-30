/* NA Hunts Relay Network — theme, mobile menu, live chat log and reveals */
(function () {
  'use strict';

  var root = document.documentElement;
  var KEY = 'nahunts-theme';
  var toggle = document.getElementById('theme-toggle');
  var meta = document.querySelector('meta[name="theme-color"]');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Theme ---------- */
  function applyTheme(theme, persist) {
    root.setAttribute('data-theme', theme);
    if (persist) {
      try { localStorage.setItem(KEY, theme); } catch (e) { /* storage unavailable */ }
    }
    if (toggle) {
      var isDark = theme === 'dark';
      var label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
      toggle.setAttribute('aria-label', label);
      toggle.setAttribute('aria-pressed', String(isDark));
      toggle.setAttribute('title', label);
    }
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#191d14' : '#fefae0');
  }

  applyTheme(root.getAttribute('data-theme') || 'light', false);

  if (toggle) {
    toggle.addEventListener('click', function () {
      applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
    });
  }

  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onSystemChange = function (e) {
      var saved = null;
      try { saved = localStorage.getItem(KEY); } catch (err) { /* ignore */ }
      if (!saved) applyTheme(e.matches ? 'dark' : 'light', false);
    };
    if (mq.addEventListener) mq.addEventListener('change', onSystemChange);
    else if (mq.addListener) mq.addListener(onSystemChange);
  }

  /* ---------- Mobile navigation ---------- */
  var menuToggle = document.getElementById('menu-toggle');
  var nav = document.getElementById('nav');
  if (menuToggle && nav) {
    menuToggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', String(open));
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        nav.classList.remove('is-open');
        menuToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- Live chat log ---------- */
  function renderLogs() {
    var config = window.NA_HUNT_LOGS || {};
    var entries = Array.isArray(config.entries) ? config.entries : [];
    if (!entries.length) return;

    /* random delay, in whole seconds */
    var minSec = Math.max(1, Math.floor(Number(config.minInterval) || 2));
    var maxSec = Math.max(minSec, Math.floor(Number(config.maxInterval) || 6));
    var maxLines = 6;

    function stamp(offsetSec) {
      var d = new Date(Date.now() - offsetSec * 1000);
      var h = d.getHours();
      var minutes = String(d.getMinutes()).padStart(2, '0');
      var seconds = String(d.getSeconds()).padStart(2, '0');
      return (h % 12 || 12) + ':' + minutes + ':' + seconds + ' ' + (h >= 12 ? 'PM' : 'AM');
    }

    function makeLine(entry, time) {
      var line = document.createElement('p');
      var cwl = Math.max(1, Math.min(8, Number(entry.cwl) || 1));
      line.className = 'chat-line cwl-' + cwl;
      function add(cls, value) {
        var span = document.createElement('span');
        span.className = cls;
        span.textContent = value;
        line.appendChild(span);
      }
      add('log-time', '[' + time + ']');
      line.appendChild(document.createTextNode(' '));
      add('log-cwl', '[CWL' + cwl + ']');
      line.appendChild(document.createTextNode(' '));
      add('log-name', '<' + (entry.name || 'Role@World') + '>');
      line.appendChild(document.createTextNode(' ' + (entry.text || 'PLACEHOLDER')));
      return line;
    }

    document.querySelectorAll('[data-log-list]').forEach(function (container) {
      container.textContent = '';

      /* seed oldest -> newest, so timestamps ascend toward the composer */
      var step = minSec + Math.floor(Math.random() * (maxSec - minSec + 1));
      var seed = Math.min(maxLines, entries.length);
      for (var i = 0; i < seed; i++) {
        container.appendChild(makeLine(entries[i], stamp((seed - 1 - i) * step)));
      }
      container.scrollTop = container.scrollHeight;

      function push(entry) {
        container.appendChild(makeLine(entry, stamp(0)));
        while (container.children.length > maxLines) container.removeChild(container.firstChild);
        container.scrollTop = container.scrollHeight;
      }

      if (!reduceMotion) {
        (function tick() {
          var delay = minSec + Math.floor(Math.random() * (maxSec - minSec + 1));
          window.setTimeout(function () {
            push(entries[Math.floor(Math.random() * entries.length)]);
            tick();
          }, delay * 1000);
        })();
      }

      /* Composer: local only. /cwl1–/cwl8 changes the input and send-button colour. */
      var form = container.closest('.chat-card').querySelector('.chat-compose');
      if (!form) return;
      var input = form.querySelector('.chat-input');
      var button = form.querySelector('button');

      function setCwl(n) {
        var cwl = Math.max(1, Math.min(8, n));
        input.dataset.cwl = cwl;
        form.classList.remove('cwl-1', 'cwl-2', 'cwl-3', 'cwl-4', 'cwl-5', 'cwl-6', 'cwl-7', 'cwl-8');
        form.classList.add('cwl-' + cwl);
      }
      setCwl(4);

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var value = (input.value || '').trim();
        if (!value) return;
        var match = value.match(/^\/cwl([1-8])$/i);
        if (match) {
          setCwl(Number(match[1]));
          input.value = '';
          return;
        }
        push({ cwl: Number(input.dataset.cwl) || 4, name: (input.dataset.name || 'You@World'), text: value });
        input.value = '';
      });
    });
  }
  renderLogs();

  /* ---------- Relay format tag selection ---------- */
  document.querySelectorAll('.tag-group').forEach(function (group) {
    var tags = group.querySelectorAll('.tag-option');
    tags.forEach(function (tag) {
      tag.addEventListener('click', function () {
        tags.forEach(function (t) { t.classList.toggle('active', t === tag); });
      });
    });
  });

  /* ---------- Scroll reveals ---------- */
  var reveals = document.querySelectorAll('.reveal');
  function revealAll() {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealAll();
  } else {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    reveals.forEach(function (el) { observer.observe(el); });
    window.setTimeout(revealAll, 2200);
  }
})();
