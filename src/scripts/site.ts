/* NA Hunts Relay Network — theme, navigation, chat, live data and forms. */
import { chatLogs } from '../data/chat-logs';
import { FALLBACK_STATS, dcAbbr, dcChartColor, dcKey, donutGradient, sortByDc, type DcStat, type Stats, type WorldStat } from '../data/stats';
import { drawSankey } from './sankey';
import { DIRECTORY_URL } from '../data/site';

(function () {
  'use strict';

  const root = document.documentElement;
  const KEY = 'nahunts-theme';
  const toggle = document.getElementById('theme-toggle') as HTMLButtonElement | null;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Theme ---------- */
  function applyTheme(theme: string, persist: boolean) {
    root.setAttribute('data-theme', theme);
    if (persist) {
      try { localStorage.setItem(KEY, theme); } catch { /* storage unavailable */ }
    }
    if (toggle) {
      const isDark = theme === 'dark';
      const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
      toggle.setAttribute('aria-label', label);
      toggle.setAttribute('aria-pressed', String(isDark));
      toggle.title = label;
    }
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#191d14' : '#fefae0');
  }

  applyTheme(root.getAttribute('data-theme') || 'light', false);

  toggle?.addEventListener('click', () => {
    applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
  });

  if (window.matchMedia) {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystemChange = (e: MediaQueryListEvent) => {
      let saved: string | null = null;
      try { saved = localStorage.getItem(KEY); } catch { /* ignore */ }
      if (!saved) applyTheme(e.matches ? 'dark' : 'light', false);
    };
    mq.addEventListener('change', onSystemChange);
  }

  /* ---------- Mobile navigation ---------- */
  const menuToggle = document.getElementById('menu-toggle');
  const nav = document.getElementById('nav');
  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', String(open));
    });
    nav.addEventListener('click', (e) => {
      if ((e.target as Element).closest('a')) {
        nav.classList.remove('is-open');
        menuToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- Live chat log ---------- */
  interface ChatEntry { cwl: number; name: string; text: string }
  function renderLogs() {
    const config = chatLogs as { minInterval: number; maxInterval: number; entries: ChatEntry[] };
    const entries = Array.isArray(config.entries) ? config.entries : [];
    if (!entries.length) return;

    const minSec = Math.max(1, Math.floor(Number(config.minInterval) || 2));
    const maxSec = Math.max(minSec, Math.floor(Number(config.maxInterval) || 6));
    const maxLines = 6;

    function stamp(offsetSec: number) {
      const d = new Date(Date.now() - offsetSec * 1000);
      const h = d.getHours();
      const minutes = String(d.getMinutes()).padStart(2, '0');
      const seconds = String(d.getSeconds()).padStart(2, '0');
      return (h % 12 || 12) + ':' + minutes + ':' + seconds + ' ' + (h >= 12 ? 'PM' : 'AM');
    }

    function makeLine(entry: ChatEntry, time: string) {
      const line = document.createElement('p');
      const cwl = Math.max(1, Math.min(8, Number(entry.cwl) || 1));
      line.className = 'chat-line cwl-' + cwl;
      function add(cls: string, value: string) {
        const span = document.createElement('span');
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

    document.querySelectorAll<HTMLElement>('[data-log-list]').forEach((container) => {
      container.textContent = '';
      const step = minSec + Math.floor(Math.random() * (maxSec - minSec + 1));
      const seed = Math.min(maxLines, entries.length);
      for (let i = 0; i < seed; i++) {
        container.appendChild(makeLine(entries[i], stamp((seed - 1 - i) * step)));
      }
      container.scrollTop = container.scrollHeight;

      function push(entry: ChatEntry) {
        container.appendChild(makeLine(entry, stamp(0)));
        while (container.children.length > maxLines) container.removeChild(container.firstChild!);
        container.scrollTop = container.scrollHeight;
      }

      if (!reduceMotion) {
        (function tick() {
          const delay = minSec + Math.floor(Math.random() * (maxSec - minSec + 1));
          window.setTimeout(() => {
            push(entries[Math.floor(Math.random() * entries.length)]);
            tick();
          }, delay * 1000);
        })();
      }

      const maybeForm = container.closest('.chat-card')?.querySelector<HTMLFormElement>('.chat-compose');
      if (!maybeForm) return;
      const form: HTMLFormElement = maybeForm;
      // Accessibility: label the compose input with the chat card title
      const card = container.closest<HTMLElement>('.chat-card');
      const cardTitle = card?.querySelector('.chat-head .mono')?.textContent || 'chat';
      const labelId = 'chat-compose-label-' + Math.random().toString(36).slice(2);
      // Prepend a visually-hidden label for screen readers
      const existingLabel = document.getElementById(labelId);
      if (!existingLabel) {
        const srLabel = document.createElement('span');
        srLabel.className = 'sr-only';
        srLabel.id = labelId;
        srLabel.textContent = 'Type a message in ' + cardTitle;
        container.insertBefore(srLabel, container.firstChild!);
      }
      const input = form.querySelector<HTMLInputElement>('.chat-input')!;
      const button = form.querySelector<HTMLButtonElement>('button')!;

      function setCwl(n: number) {
        const cwl = Math.max(1, Math.min(8, n));
        input.dataset.cwl = String(cwl);
        form.classList.remove('cwl-1', 'cwl-2', 'cwl-3', 'cwl-4', 'cwl-5', 'cwl-6', 'cwl-7', 'cwl-8');
        form.classList.add('cwl-' + cwl);
      }
      setCwl(4);

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const value = (input.value || '').trim();
        if (!value) return;
        const match = value.match(/^\/cwl([1-8])$/i);
        if (match) {
          setCwl(Number(match[1]));
          input.value = '';
          return;
        }
        push({ cwl: Number(input.dataset.cwl) || 4, name: input.dataset.name || 'You@World', text: value });
        input.value = '';
      });
      void button;
    });
  }
  renderLogs();

  /* ---------- Relay format tag selection ---------- */
  document.querySelectorAll<HTMLElement>('.tag-group').forEach((group) => {
    const tags = group.querySelectorAll<HTMLButtonElement>('.tag-option');
    tags.forEach((tag) => {
      tag.addEventListener('click', () => {
        tags.forEach((t) => t.classList.toggle('active', t === tag));
      });
    });
  });

  /* ---------- Relay format world strip ---------- */
  // Shuffle the world tags, then duplicate them so the left-to-right loop has
  // no visible seam. Without motion (or JavaScript) the single run simply
  // wraps inside the panel and shows every world.
  const worldMarquee = document.querySelector<HTMLElement>('[data-world-marquee]');
  const worldTrack = worldMarquee?.querySelector<HTMLElement>('[data-world-track]');
  const worldRun = worldTrack?.querySelector<HTMLElement>('.world-run');
  if (worldMarquee && worldTrack && worldRun) {
    const tags = [...worldRun.querySelectorAll<HTMLButtonElement>('.tag-option')];
    for (let i = tags.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tags[i], tags[j]] = [tags[j], tags[i]];
    }
    tags.forEach((tag) => worldRun.appendChild(tag));

    if (!reduceMotion && tags.length) {
      const clone = worldRun.cloneNode(true) as HTMLElement;
      clone.classList.remove('tag-group');
      clone.classList.add('is-clone');
      clone.setAttribute('aria-hidden', 'true');
      clone.querySelectorAll<HTMLButtonElement>('button').forEach((button) => { button.tabIndex = -1; });
      worldTrack.appendChild(clone);
      worldTrack.classList.add('is-animating');
      worldMarquee.classList.add('is-animating');
    }
  }

  /* ---------- Scroll reveals ---------- */
  const reveals = document.querySelectorAll<HTMLElement>('.reveal');
  function revealAll() {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealAll();
  } else {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    reveals.forEach((el) => observer.observe(el));
    window.setTimeout(revealAll, 2200);
  }

  /* ---------- Live statistics ---------- */
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] || c);

  // Shared JSON GET with a timeout so a stalled request falls back instead of
  // leaving the page on its loading state indefinitely.
  async function fetchJson(url: string, timeoutMs = 10000): Promise<unknown> {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error('bad response');
      return await response.json();
    } finally {
      window.clearTimeout(timer);
    }
  }

  function applyStats(data: Stats) {
    const setText = (id: string, value: string | number) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(value);
    };
    setText('stat-total', data.totalRelayers);
    setText('stat-worlds', data.coveredWorlds);
    setText('stat-dcs', data.activeDataCenters);
    setText('donut-total', data.totalRelayers);

    const byDc = sortByDc(data.byDc);
    const donut = document.getElementById('donut');
    if (donut) donut.style.background = donutGradient(byDc);

    const legend = document.getElementById('donut-legend');
    if (legend) {
      legend.innerHTML = byDc.map((d) =>
        `<li><span class="swatch" style="background:${dcChartColor(d.dc)}"></span>${esc(d.dc)} <b>${d.relayers}</b><em>${d.percent.toFixed(1)}%</em></li>`
      ).join('');
    }

    const leaders = [...data.worlds]
      .filter((w) => w.relayers > 0)
      .sort((a, b) => b.relayers - a.relayers)
      .slice(0, 5);
    const leaderList = document.getElementById('leader-list');
    if (leaderList) {
      leaderList.innerHTML = leaders.map((w, i) =>
        `<li><span class="rank">${i + 1}</span><span class="leader-world">${esc(w.world)}</span>` +
        `<span class="leader-dc"><span class="swatch" style="background:${dcChartColor(w.dc)}"></span>${esc(dcAbbr(w.dc))}</span>` +
        `<b>${w.relayers}</b></li>`
      ).join('');
    }

    const cards = document.getElementById('dc-cards');
    if (cards) {
      cards.innerHTML = byDc.map((d) => {
        const rows = data.worlds.filter((w) => w.dc === d.dc).sort((a, b) => b.relayers - a.relayers);
        return `<div class="dc-card" style="--card-color:${dcChartColor(d.dc)}">
          <h4>${esc(d.dc)} <span>${d.relayers} relayers</span></h4>
          <table><thead><tr><th>World</th><th>#</th><th>% DC</th><th>% total</th></tr></thead><tbody>
          ${rows.map((w) => `<tr><td>${esc(w.world)}</td><td>${w.relayers}</td><td>${w.percentDc.toFixed(1)}%</td><td>${w.percentTotal.toFixed(1)}%</td></tr>`).join('')}
          </tbody></table>
        </div>`;
      }).join('');
    }

    const status = document.getElementById('stats-status');
    if (status) {
      const rawTime = data.updatedAt ? new Date(data.updatedAt) : new Date(0);
      const isFresh = data.updatedAt && Date.now() - new Date(data.updatedAt).getTime() < 5 * 60 * 1000; // 5 min cache
      const timeString = isFresh ? rawTime.toLocaleTimeString() : 'just now';
      const badgeClass = isFresh ? 'live' : 'saved';
      const badgeText = isFresh ? 'Live' : 'Saved';
      status.innerHTML = `<span class="stats-badge ${badgeClass}">${badgeText}</span> figures from the relayer directory · synced ${esc(timeString)}`;
    }
  }

  const isNum = (n: unknown) => typeof n === 'number' && Number.isFinite(n);

  function isDcStat(value: unknown): value is DcStat {
    if (!value || typeof value !== 'object') return false;
    const d = value as Partial<DcStat>;
    return typeof d.dc === 'string' && isNum(d.relayers) && isNum(d.percent);
  }

  function isWorldStat(value: unknown): value is WorldStat {
    if (!value || typeof value !== 'object') return false;
    const w = value as Partial<WorldStat>;
    return typeof w.dc === 'string' && typeof w.world === 'string'
      && isNum(w.relayers) && isNum(w.percentDc) && isNum(w.percentTotal);
  }

  function isStats(value: unknown): value is Stats {
    if (!value || typeof value !== 'object') return false;
    const v = value as Partial<Stats>;
    return isNum(v.totalRelayers) && isNum(v.coveredWorlds) && isNum(v.activeDataCenters)
      && Array.isArray(v.byDc) && v.byDc.every(isDcStat)
      && Array.isArray(v.worlds) && v.worlds.every(isWorldStat);
  }

  if (document.getElementById('stat-total')) {
    const sankeyEl = document.getElementById('coverage-sankey');
    if (sankeyEl) drawSankey(sankeyEl, FALLBACK_STATS);
    fetchJson('/api/stats')
      .then((data) => {
        if (!isStats(data)) throw new Error('bad payload');
        applyStats(data);
        if (sankeyEl) drawSankey(sankeyEl, data);
      })
      .catch(() => {
        const status = document.getElementById('stats-status');
        if (status) status.innerHTML = '<span>Showing the latest saved figures; live sheet data is temporarily unavailable.</span>';
      });
  }

  /* ---------- Live relayer directory ---------- */
  interface Relayer { name: string; dc: string; world: string }
  function isRelayer(value: unknown): value is Relayer {
    if (!value || typeof value !== 'object') return false;
    const r = value as Partial<Relayer>;
    return typeof r.name === 'string' && typeof r.dc === 'string' && typeof r.world === 'string';
  }
  const maybeTbody = document.getElementById('relayer-tbody');
  if (maybeTbody) {
    const tbody = maybeTbody;
    let relayers: Relayer[] = [];
    const search = document.getElementById('relayer-search') as HTMLInputElement | null;
    const dcFilter = document.getElementById('relayer-dc') as HTMLSelectElement | null;
    const worldFilter = document.getElementById('relayer-world') as HTMLSelectElement | null;
    const count = document.getElementById('relayer-count');
    const status = document.getElementById('relayer-status');
    const pageLabel = document.getElementById('relayer-page');
    const prevBtn = document.getElementById('relayer-prev') as HTMLButtonElement | null;
    const nextBtn = document.getElementById('relayer-next') as HTMLButtonElement | null;
    const PAGE_SIZE = 25;
    let page = 1;
    let loadFailed = false;

    function tagFor(r: Relayer) {
      // World tags carry their data center's colour, matching the world strip
      // and the per-world cards.
      const k = dcKey(r.dc);
      return `<td class="cell-dc"><span class="sheet-tag dc-${k}">${esc(r.dc)}</span></td>
              <td class="cell-world"><span class="sheet-tag world-${k}">${esc(r.world)}</span></td>`;
    }

    function render() {
      const q = (search?.value || '').trim().toLowerCase();
      const dc = dcFilter?.value || '';
      const world = worldFilter?.value || '';
      const filtered = relayers.filter((r) =>
        (!q || r.name.toLowerCase().includes(q) || r.world.toLowerCase().includes(q) || r.dc.toLowerCase().includes(q)) &&
        (!dc || r.dc === dc) && (!world || r.world === world)
      );
      const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
      if (page > pages) page = pages;
      const slice = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
      const unavailable = loadFailed && relayers.length === 0;
      tbody.innerHTML = slice.length
        ? slice.map((r) => `<tr><td class="cell-name">${esc(r.name)}</td>${tagFor(r)}</tr>`).join('')
        : unavailable
          ? '<tr><td colspan="3" class="empty-state">The live directory is temporarily unavailable.</td></tr>'
          : relayers.length === 0
            ? '<tr><td colspan="3" class="empty-state">No relayers are listed yet.</td></tr>'
            : '<tr><td colspan="3" class="empty-state">No relayers match these filters.</td></tr>';
      if (count) count.textContent = unavailable ? 'Directory unavailable' : `${filtered.length} of ${relayers.length} relayers`;
      if (pageLabel) pageLabel.textContent = `Page ${page} of ${pages}`;
      if (prevBtn) (prevBtn as HTMLButtonElement).disabled = page <= 1;
      if (nextBtn) (nextBtn as HTMLButtonElement).disabled = page >= pages;
    }

    [search, dcFilter, worldFilter].forEach((el) => el?.addEventListener('input', () => { page = 1; render(); }));
    prevBtn?.addEventListener('click', () => { if (page > 1) { page--; render(); } });
    nextBtn?.addEventListener('click', () => { page++; render(); });

    fetchJson('/api/relayers')
      .then((data) => {
        const list = (data as { relayers?: unknown }).relayers;
        if (!Array.isArray(list) || !list.every(isRelayer)) throw new Error('bad payload');
        relayers = list;
        const worlds = [...new Set(relayers.map((r) => r.world))].sort();
        worldFilter?.insertAdjacentHTML('beforeend', worlds.map((w) => `<option value="${esc(w)}">${esc(w)}</option>`).join(''));
        render();
        if (status) status.innerHTML = relayers.length
          ? '<span>Live directory from the network sheet · updated automatically.</span>'
          : '<span>The sheet is reachable but currently lists no relayers.</span>';
      })
      .catch(() => {
        loadFailed = true;
        render();
        if (status) status.innerHTML = `<span class="error">The live directory is temporarily unavailable. <a href="${DIRECTORY_URL}" target="_blank" rel="noopener noreferrer" title="Open the network Google Sheet in a new tab">Open the full directory ↗</a></span>`;
      });
  }

  /* ---------- Join / contact form ---------- */
  const joinForm = document.getElementById('join-form') as HTMLFormElement | null;
  if (joinForm) {
    const status = document.getElementById('form-status');
    joinForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (status) { status.className = 'form-status'; status.textContent = 'Sending…'; }
      const data = Object.fromEntries(new FormData(joinForm).entries());
      try {
        const res = await fetch('/api/join', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        const result = (await res.json()) as { ok?: boolean; error?: string };
        if (!res.ok || !result.ok) throw new Error(result.error || 'Something went wrong.');
        if (status) {
          status.className = 'form-status success';
          status.textContent = 'Thanks — your submission has been received. A network leader will be in touch.';
        }
        joinForm.reset();
      } catch (err) {
        if (status) {
          status.className = 'form-status error';
          status.textContent = err instanceof Error ? err.message : 'Something went wrong.';
        }
      }
    });
  }
})();
