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
    var min = Math.max(1, Number(config.minInterval) || 2) * 1000;
    var max = Math.max(min, Number(config.maxInterval) || 6) * 1000;
    var maxLines = 6;

    function stamp(agoMs) {
      var d = new Date(Date.now() - agoMs);
      var h = d.getHours();
      var minutes = String(d.getMinutes()).padStart(2, '0');
      return (h % 12 || 12) + ':' + minutes + ' ' + (h >= 12 ? 'PM' : 'AM');
    }

    function makeLine(entry, time) {
      var line = document.createElement('p');
      var cwl = Math.max(1, Math.min(8, Number(entry.cwl) || 1));
      line.className = 'chat-line cwl-' + cwl;
      if (entry.placeholder) line.classList.add('log-placeholder');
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
      var seed = Math.min(3, entries.length);
      var ago = 0;
      for (var i = 0; i < seed; i++) {
        container.appendChild(makeLine(entries[i], stamp(ago)));
        ago += min + Math.random() * (max - min);
      }
      container.scrollTop = container.scrollHeight;

      function push(line) {
        container.appendChild(line);
        while (container.children.length > maxLines) container.removeChild(container.firstChild);
        container.scrollTo({ top: container.scrollHeight, behavior: reduceMotion ? 'auto' : 'smooth' });
      }

      if (!reduceMotion) {
        (function tick() {
          window.setTimeout(function () {
            push(makeLine(entries[Math.floor(Math.random() * entries.length)], stamp(0)));
            tick();
          }, min + Math.random() * (max - min));
        })();
      }

      /* Composer: local-only, nothing is stored or sent. /cwl1–/cwl8 sets the colour. */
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
        var cwl = Number(input.dataset.cwl) || 4;
        var name = (input.dataset.name || 'You@World').trim();
        push(makeLine({ cwl: cwl, name: name, text: value }, stamp(0)));
        input.value = '';
      });
    });
  }
  renderLogs();

  /* ---------- Format tabs ---------- */
  document.querySelectorAll('.tab-group').forEach(function (group) {
    var buttons = group.querySelectorAll('.tab');
    var panels = group.querySelectorAll('.tab-content');
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        buttons.forEach(function (b) { b.classList.toggle('active', b === btn); });
        panels.forEach(function (panel) {
          panel.classList.toggle('active', panel.dataset.panel === btn.dataset.tab);
        });
      });
    });
  });

  /* ---------- Sheet preview tabs ---------- */
  document.querySelectorAll('.sheet-preview').forEach(function (preview) {
    var tabs = preview.querySelectorAll('.sheet-tabs button');
    var views = preview.querySelectorAll('.sheet-view');
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        tabs.forEach(function (t) { t.classList.toggle('active', t === tab); });
        views.forEach(function (view) {
          view.classList.toggle('active', view.dataset.view === tab.dataset.view);
        });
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
