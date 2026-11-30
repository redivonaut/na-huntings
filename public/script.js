/* NA Hunts Relay Network — theme and mobile menu */
(function () {
  'use strict';

  var root = document.documentElement;
  var KEY = 'nahunts-theme';
  var toggle = document.getElementById('theme-toggle');
  var meta = document.querySelector('meta[name="theme-color"]');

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

  /* Follow system changes unless the visitor chose a theme explicitly */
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

  /* Chat logs — entries live in chat-logs.js */
  function renderLogs() {
    var data = window.NA_HUNT_LOGS || {};
    document.querySelectorAll('[data-log-list]').forEach(function (container) {
      var entries = data[container.getAttribute('data-log-list')];
      if (!Array.isArray(entries)) return;
      container.textContent = '';
      entries.forEach(function (entry) {
        var line = document.createElement('p');
        if (entry.placeholder) line.className = 'log-placeholder';
        function add(cls, value) {
          var span = document.createElement('span');
          span.className = cls;
          span.textContent = value;
          line.appendChild(span);
        }
        add('log-time', '[' + (entry.time || '--:--') + ']');
        line.appendChild(document.createTextNode(' '));
        add('log-cwl', '[' + (entry.cwl || 'CWL1') + ']');
        line.appendChild(document.createTextNode(' '));
        add('log-name', '<' + (entry.name || 'Name@World') + '>');
        line.appendChild(document.createTextNode(' ' + (entry.text || '')));
        container.appendChild(line);
      });
    });
  }
  renderLogs();

  /* Mobile navigation */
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
})();
