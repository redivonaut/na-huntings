/* NA Hunts Relay Network — theme, navigation, chat, live data, filters and forms. */
import { chatLogs } from '../data/chat-logs';
import { FALLBACK_STATS, dcAbbr, dcChartColor, dcKey, donutGradient, sortByDc, type DcStat, type Stats, type WorldStat } from '../data/stats';
import { drawSankey } from './sankey';
import { DIRECTORY_URL } from '../data/site';

(function () {
  'use strict';

  const root = document.documentElement;
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  /* ---------- Small helpers ---------- */
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] || c);

  function readPref(key: string): string | null {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function writePref(key: string, value: string): void {
    try { localStorage.setItem(key, value); } catch { /* storage unavailable */ }
  }

  /* ---------- Theme (auto / light / dark) ---------- */
  type ThemePref = 'auto' | 'light' | 'dark';
  const THEME_KEY = 'nahunts-theme-pref';
  const LEGACY_THEME_KEY = 'nahunts-theme';
  const systemDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const toggle = document.getElementById('theme-toggle') as HTMLButtonElement | null;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  let themePref: ThemePref = 'auto';

  function normalisePref(value: string | null): ThemePref {
    return value === 'light' || value === 'dark' ? value : 'auto';
  }
  function resolvedTheme(pref: ThemePref): 'light' | 'dark' {
    if (pref === 'auto') return systemDark?.matches ? 'dark' : 'light';
    return pref;
  }
  function applyTheme(pref: ThemePref, persist: boolean): void {
    themePref = pref;
    const theme = resolvedTheme(pref);
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-theme-pref', pref);
    if (persist) writePref(THEME_KEY, pref);
    const next: ThemePref = pref === 'auto' ? 'light' : pref === 'light' ? 'dark' : 'auto';
    const current = pref === 'auto' ? 'Auto (system)' : pref === 'light' ? 'Light' : 'Dark';
    const nextLabel = next === 'auto' ? 'Follow the system theme' : next === 'light' ? 'Switch to light mode' : 'Switch to dark mode';
    if (toggle) {
      toggle.setAttribute('aria-label', `Theme: ${current}. ${nextLabel}.`);
      toggle.setAttribute('aria-pressed', String(theme === 'dark'));
      toggle.title = nextLabel;
    }
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#191d14' : '#fefae0');
  }

  // Prefer the new preference; fall back to the legacy resolved-theme key so
  // returning visitors keep the theme they picked before Auto existed.
  const storedPref = readPref(THEME_KEY);
  themePref = storedPref ? normalisePref(storedPref) : normalisePref(readPref(LEGACY_THEME_KEY));
  applyTheme(themePref, false);

  toggle?.addEventListener('click', () => {
    const next: ThemePref = themePref === 'auto' ? 'light' : themePref === 'light' ? 'dark' : 'auto';
    applyTheme(next, true);
  });

  systemDark?.addEventListener('change', () => {
    if (themePref === 'auto') applyTheme('auto', false);
  });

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
  interface ChatFilter { cwls: number[]; world: string }

  const CHAT_FILTER_KEY = 'nahunts-chat-filter';
  const CHAT_CWLS = [1, 2, 3, 4, 5, 6, 7, 8];

  function chatWorld(entry: ChatEntry): string {
    const at = entry.name.indexOf('@');
    return at >= 0 ? entry.name.slice(at + 1) : '';
  }
  function loadChatFilter(): ChatFilter {
    const raw = readPref(CHAT_FILTER_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Partial<ChatFilter>;
        const cwls = Array.isArray(parsed.cwls)
          ? parsed.cwls.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= 8)
          : [];
        return {
          cwls: [...new Set(cwls)].sort((a, b) => a - b),
          world: typeof parsed.world === 'string' ? parsed.world : '',
        };
      } catch { /* ignore malformed preferences */ }
    }
    return { cwls: [], world: '' };
  }
  function chatMatches(entry: ChatEntry, filter: ChatFilter): boolean {
    const cwl = Math.max(1, Math.min(8, Number(entry.cwl) || 1));
    if (filter.cwls.length && !filter.cwls.includes(cwl)) return false;
    if (filter.world && chatWorld(entry) !== filter.world) return false;
    return true;
  }

  function renderLogs(): void {
    const config = chatLogs as { minInterval: number; maxInterval: number; entries: ChatEntry[] };
    const entries = Array.isArray(config.entries) ? config.entries : [];
    if (!entries.length) return;

    const minSec = Math.max(1, Math.floor(Number(config.minInterval) || 2));
    const maxSec = Math.max(minSec, Math.floor(Number(config.maxInterval) || 6));
    const maxLines = 6;
    const allWorlds = [...new Set(entries.map(chatWorld).filter(Boolean))].sort((a, b) => a.localeCompare(b));

    // Both landing-page chat cards share one filter; changing it in either card
    // updates both immediately and persists once.
    const filter = loadChatFilter();
    const syncers: Array<() => void> = [];
    function applyFilter(): void {
      writePref(CHAT_FILTER_KEY, JSON.stringify(filter));
      syncers.forEach((sync) => sync());
    }

    function stamp(offsetSec: number): string {
      const d = new Date(Date.now() - offsetSec * 1000);
      const h = d.getHours();
      const minutes = String(d.getMinutes()).padStart(2, '0');
      const seconds = String(d.getSeconds()).padStart(2, '0');
      return (h % 12 || 12) + ':' + minutes + ':' + seconds + ' ' + (h >= 12 ? 'PM' : 'AM');
    }

    function makeLine(entry: ChatEntry, time: string): HTMLParagraphElement {
      const line = document.createElement('p');
      const cwl = Math.max(1, Math.min(8, Number(entry.cwl) || 1));
      line.className = 'chat-line cwl-' + cwl;
      function add(cls: string, value: string): void {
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
      const card = container.closest<HTMLElement>('.chat-card');
      const chips = card ? [...card.querySelectorAll<HTMLButtonElement>('[data-chat-cwl]')] : [];
      // The explicit generic trips over @cloudflare/workers-types' `Element`, so
      // cast the result instead of passing a type argument to querySelector.
      const worldSelect = (card?.querySelector('[data-chat-world]') as HTMLSelectElement | null) ?? null;
      const step = minSec + Math.floor(Math.random() * (maxSec - minSec + 1));

      if (filter.world && !allWorlds.includes(filter.world)) filter.world = '';
      if (worldSelect) {
        worldSelect.innerHTML = '<option value="">All worlds</option>' +
          allWorlds.map((w) => `<option value="${esc(w)}">${esc(w)}</option>`).join('');
        worldSelect.value = filter.world;
      }

      function updateChips(): void {
        chips.forEach((chip) => {
          const n = Number(chip.dataset.chatCwl);
          const on = filter.cwls.length === 0 || filter.cwls.includes(n);
          chip.classList.toggle('is-on', on);
          chip.setAttribute('aria-pressed', String(on));
        });
      }
      function syncEmpty(): void {
        const empty = container.querySelector('.chat-empty');
        const hasLine = container.querySelector('.chat-line:not(.chat-empty)');
        if (!hasLine && !empty) {
          const p = document.createElement('p');
          p.className = 'chat-line chat-empty';
          p.textContent = 'No messages match this filter.';
          container.appendChild(p);
        } else if (hasLine && empty) {
          empty.remove();
        }
      }
      function seed(): void {
        container.textContent = '';
        const list = entries.filter((entry) => chatMatches(entry, filter));
        const count = Math.min(maxLines, list.length);
        for (let i = 0; i < count; i++) {
          container.appendChild(makeLine(list[i], stamp((count - 1 - i) * step)));
        }
        syncEmpty();
        container.scrollTop = container.scrollHeight;
      }
      function push(entry: ChatEntry): void {
        if (!chatMatches(entry, filter)) return;
        const empty = container.querySelector('.chat-empty');
        if (empty) empty.remove();
        container.appendChild(makeLine(entry, stamp(0)));
        while (container.children.length > maxLines) container.removeChild(container.firstChild!);
        container.scrollTop = container.scrollHeight;
      }

      function sync(): void {
        if (worldSelect) worldSelect.value = filter.world;
        updateChips();
        seed();
      }
      syncers.push(sync);
      sync();

      if (!reduceMotion) {
        (function tick(): void {
          const delay = minSec + Math.floor(Math.random() * (maxSec - minSec + 1));
          window.setTimeout(() => {
            push(entries[Math.floor(Math.random() * entries.length)]);
            tick();
          }, delay * 1000);
        })();
      }

      chips.forEach((chip) => {
        chip.addEventListener('click', () => {
          const n = Number(chip.dataset.chatCwl);
          let set = filter.cwls.length ? new Set(filter.cwls) : new Set(CHAT_CWLS);
          if (set.has(n)) set.delete(n); else set.add(n);
          // Turning the last one off is a shortcut back to "show everything".
          if (!set.size) set = new Set(CHAT_CWLS);
          filter.cwls = set.size === CHAT_CWLS.length ? [] : [...set].sort((a, b) => a - b);
          applyFilter();
        });
      });
      worldSelect?.addEventListener('change', () => {
        filter.world = worldSelect.value;
        applyFilter();
      });

      const form = card?.querySelector<HTMLFormElement>('.chat-compose') ?? null;
      if (!form) return;
      const input = form.querySelector<HTMLInputElement>('.chat-input');
      if (!input) return;

      function setCwl(n: number): void {
        const cwl = Math.max(1, Math.min(8, n));
        input!.dataset.cwl = String(cwl);
        form!.classList.remove('cwl-1', 'cwl-2', 'cwl-3', 'cwl-4', 'cwl-5', 'cwl-6', 'cwl-7', 'cwl-8');
        form!.classList.add('cwl-' + cwl);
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

  /* ---------- Shared JSON fetch ---------- */
  // A timeout keeps a stalled request from leaving the page on its loading
  // state indefinitely.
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

  /* ---------- Live statistics ---------- */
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
      const updated = data.updatedAt ? new Date(data.updatedAt) : null;
      const updatedMs = updated ? updated.getTime() : NaN;
      const isFresh = Number.isFinite(updatedMs) && Date.now() - updatedMs < 5 * 60 * 1000; // 5 min cache
      const timeString = Number.isFinite(updatedMs) ? updated!.toLocaleTimeString() : 'unknown';
      const badgeClass = isFresh ? 'live' : 'saved';
      const badgeText = isFresh ? 'Live' : 'Saved';
      status.innerHTML = `<span class="stats-badge ${badgeClass}">${badgeText}</span> figures from the relayer directory · synced ${esc(timeString)}`;
    }
  }

  interface CompareCard {
    name: string;
    color: string;
    percent: number;
    count: number;
    worlds: number;
    top: WorldStat[];
  }

  function compareCard(data: Stats, dcName: string): CompareCard {
    const summary = data.byDc.find((d) => dcKey(d.dc) === dcKey(dcName));
    const rows = data.worlds
      .filter((w) => dcKey(w.dc) === dcKey(dcName) && w.relayers > 0)
      .sort((a, b) => b.relayers - a.relayers);
    const count = summary ? summary.relayers : rows.reduce((sum, w) => sum + w.relayers, 0);
    const percent = summary ? summary.percent : (data.totalRelayers ? (count / data.totalRelayers) * 100 : 0);
    return { name: dcName, color: dcChartColor(dcName), percent, count, worlds: rows.length, top: rows.slice(0, 5) };
  }

  function compareCardHtml(card: CompareCard): string {
    const top = card.top.length
      ? card.top.map((w) => `<li><span>${esc(w.world)}</span><b>${w.relayers}</b></li>`).join('')
      : '<li class="muted"><span>No covered worlds yet</span><b>0</b></li>';
    return `<div class="compare-card" style="--card-color:${card.color}">
      <h4>${esc(card.name)} <span>${card.percent.toFixed(1)}% of network</span></h4>
      <div class="compare-figure"><strong>${card.count}</strong><span>relayers</span></div>
      <p class="compare-meta">${card.worlds} world${card.worlds === 1 ? '' : 's'} covered</p>
      <ol class="compare-top">${top}</ol>
    </div>`;
  }

  function populateCompareOptions(data: Stats): void {
    const a = document.getElementById('compare-a') as HTMLSelectElement | null;
    const b = document.getElementById('compare-b') as HTMLSelectElement | null;
    if (!a || !b) return;
    const names = data.byDc.map((d) => d.dc);
    if (!names.length) return;
    const keepA = a.value;
    const keepB = b.value;
    const options = names.map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join('');
    a.innerHTML = options;
    b.innerHTML = options;
    a.value = names.includes(keepA) ? keepA : names[0];
    b.value = names.includes(keepB) ? keepB : (names.find((n) => n !== a.value) ?? names[0]);
    if (a.value === b.value && names.length > 1) {
      b.value = names.find((n) => n !== a.value) ?? b.value;
    }
  }

  function renderCompareCards(data: Stats): void {
    const grid = document.getElementById('compare-grid');
    const a = document.getElementById('compare-a') as HTMLSelectElement | null;
    const b = document.getElementById('compare-b') as HTMLSelectElement | null;
    if (!grid || !a || !b || !a.value || !b.value) return;
    grid.innerHTML = compareCardHtml(compareCard(data, a.value)) + compareCardHtml(compareCard(data, b.value));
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

  const statTotal = document.getElementById('stat-total');
  if (statTotal) {
    const sankeyEl = document.getElementById('coverage-sankey');
    const statusEl = document.getElementById('stats-status');
    const compareA = document.getElementById('compare-a') as HTMLSelectElement | null;
    const compareB = document.getElementById('compare-b') as HTMLSelectElement | null;
    const POLL_MS = 60_000; // refresh live figures once a minute while visible
    let latestStats: Stats | null = null;
    let compareReady = false;
    let drawKey = '';

    if (sankeyEl) drawSankey(sankeyEl, FALLBACK_STATS);

    [compareA, compareB].forEach((select) => {
      select?.addEventListener('change', () => {
        if (latestStats) renderCompareCards(latestStats);
      });
    });

    async function loadStats(): Promise<void> {
      try {
        const data = await fetchJson('/api/stats');
        if (!isStats(data)) throw new Error('bad payload');
        latestStats = data;
        applyStats(data);
        if (!compareReady) { populateCompareOptions(data); compareReady = true; }
        renderCompareCards(data);
        if (sankeyEl) {
          const key = JSON.stringify(data.byDc) + JSON.stringify(data.worlds);
          if (key !== drawKey) {
            drawKey = key;
            drawSankey(sankeyEl, data);
          }
        }
      } catch {
        if (!latestStats) {
          if (statusEl) statusEl.innerHTML = '<span>Showing the latest saved figures; live sheet data is temporarily unavailable.</span>';
        } else if (statusEl) {
          statusEl.innerHTML = '<span class="stats-badge stale">Reconnecting</span> Showing the last figures · retrying automatically';
        }
      }
    }

    void loadStats();
    window.setInterval(() => {
      if (document.visibilityState === 'visible') void loadStats();
    }, POLL_MS);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void loadStats();
    });
  }

  /* ---------- Live relayer directory ---------- */
  interface Relayer { name: string; dc: string; world: string }
  interface DirFilter { q: string; dc: string; world: string }

  const DIR_FILTER_KEY = 'nahunts-directory-filter';

  function isRelayer(value: unknown): value is Relayer {
    if (!value || typeof value !== 'object') return false;
    const r = value as Partial<Relayer>;
    return typeof r.name === 'string' && typeof r.dc === 'string' && typeof r.world === 'string';
  }

  function loadDirFilter(): DirFilter {
    const raw = readPref(DIR_FILTER_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Partial<DirFilter>;
        return {
          q: typeof parsed.q === 'string' ? parsed.q : '',
          dc: typeof parsed.dc === 'string' ? parsed.dc : '',
          world: typeof parsed.world === 'string' ? parsed.world : '',
        };
      } catch { /* ignore malformed preferences */ }
    }
    return { q: '', dc: '', world: '' };
  }

  interface Matcher { test: (r: Relayer) => boolean; invalid: boolean }
  // Plain text is a case-insensitive substring over name, world and DC.
  // `/pattern/flags` is treated as a regular expression.
  function makeMatcher(query: string): Matcher {
    const q = query.trim();
    if (q.length > 1 && q.startsWith('/')) {
      const end = q.lastIndexOf('/');
      if (end > 0) {
        try {
          const re = new RegExp(q.slice(1, end), q.slice(end + 1).replace(/[^imsu]/g, ''));
          return { test: (r) => re.test(`${r.name} ${r.world} ${r.dc}`), invalid: false };
        } catch {
          return { test: () => false, invalid: true };
        }
      }
    }
    const lower = q.toLowerCase();
    return {
      test: (r) => !lower
        || r.name.toLowerCase().includes(lower)
        || r.world.toLowerCase().includes(lower)
        || r.dc.toLowerCase().includes(lower),
      invalid: false,
    };
  }

  const maybeTbody = document.getElementById('relayer-tbody');
  if (maybeTbody) {
    const tbody = maybeTbody;
    let relayers: Relayer[] = [];
    const search = document.getElementById('relayer-search') as HTMLInputElement | null;
    const dcFilter = document.getElementById('relayer-dc') as HTMLSelectElement | null;
    const worldFilter = document.getElementById('relayer-world') as HTMLSelectElement | null;
    const clearBtn = document.getElementById('relayer-clear') as HTMLButtonElement | null;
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

    function worldOptions(dcName: string): string[] {
      const set = new Set(
        relayers.filter((r) => !dcName || r.dc === dcName).map((r) => r.world),
      );
      return [...set].sort((a, b) => a.localeCompare(b));
    }

    function rebuildWorldOptions(keep: string): void {
      if (!worldFilter) return;
      const list = worldOptions(dcFilter?.value || '');
      worldFilter.innerHTML = '<option value="">All worlds</option>' +
        list.map((w) => `<option value="${esc(w)}">${esc(w)}</option>`).join('');
      worldFilter.value = list.includes(keep) ? keep : '';
    }

    function persistFilter(): void {
      const value: DirFilter = {
        q: search?.value || '',
        dc: dcFilter?.value || '',
        world: worldFilter?.value || '',
      };
      writePref(DIR_FILTER_KEY, JSON.stringify(value));
    }

    function render() {
      const matcher = makeMatcher(search?.value || '');
      const dc = dcFilter?.value || '';
      const world = worldFilter?.value || '';
      const filtered = matcher.invalid
        ? []
        : relayers.filter((r) => matcher.test(r) && (!dc || r.dc === dc) && (!world || r.world === world));
      const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
      if (page > pages) page = pages;
      const slice = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
      const unavailable = loadFailed && relayers.length === 0;
      tbody.innerHTML = slice.length
        ? slice.map((r) => `<tr><td class="cell-name">${esc(r.name)}</td>${tagFor(r)}</tr>`).join('')
        : unavailable
          ? '<tr><td colspan="3" class="empty-state">The live directory is temporarily unavailable.</td></tr>'
          : matcher.invalid
            ? '<tr><td colspan="3" class="empty-state">That regular expression is not valid.</td></tr>'
            : relayers.length === 0
              ? '<tr><td colspan="3" class="empty-state">No relayers are listed yet.</td></tr>'
              : '<tr><td colspan="3" class="empty-state">No relayers match these filters.</td></tr>';
      if (count) {
        count.textContent = unavailable
          ? 'Directory unavailable'
          : matcher.invalid
            ? 'Invalid pattern'
            : `${filtered.length} of ${relayers.length} relayers`;
      }
      if (pageLabel) pageLabel.textContent = `Page ${page} of ${pages}`;
      if (prevBtn) prevBtn.disabled = page <= 1;
      if (nextBtn) nextBtn.disabled = page >= pages;
    }

    search?.addEventListener('input', () => { page = 1; render(); persistFilter(); });
    dcFilter?.addEventListener('change', () => {
      page = 1;
      rebuildWorldOptions(worldFilter?.value || '');
      render();
      persistFilter();
    });
    worldFilter?.addEventListener('change', () => { page = 1; render(); persistFilter(); });
    clearBtn?.addEventListener('click', () => {
      if (search) search.value = '';
      if (dcFilter) dcFilter.value = '';
      rebuildWorldOptions('');
      page = 1;
      render();
      persistFilter();
      search?.focus();
    });
    prevBtn?.addEventListener('click', () => { if (page > 1) { page--; render(); } });
    nextBtn?.addEventListener('click', () => { page++; render(); });

    fetchJson('/api/relayers')
      .then((data) => {
        const list = (data as { relayers?: unknown }).relayers;
        if (!Array.isArray(list) || !list.every(isRelayer)) throw new Error('bad payload');
        relayers = list;

        const saved = loadDirFilter();
        if (search) search.value = saved.q;
        if (dcFilter && saved.dc) {
          const has = Array.from(dcFilter.options).some((option) => option.value === saved.dc);
          dcFilter.value = has ? saved.dc : '';
        }
        rebuildWorldOptions(saved.world);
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

  /* ---------- Export the network diagram as a standalone SVG ---------- */
  const downloadDiagram = document.getElementById('download-diagram') as HTMLButtonElement | null;
  if (downloadDiagram) {
    downloadDiagram.addEventListener('click', () => {
      const svg = document.getElementById('network-diagram');
      if (!svg) return;
      const clone = svg.cloneNode(true) as SVGSVGElement;
      clone.setAttribute('xmlns', SVG_NS);
      clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');

      // Inline the page styles so the exported file renders on its own.
      let css = '';
      for (const sheet of Array.from(document.styleSheets)) {
        try {
          for (const rule of Array.from(sheet.cssRules)) css += rule.cssText + '\n';
        } catch { /* cross-origin stylesheet: skip */ }
      }
      if (css) {
        const style = document.createElementNS(SVG_NS, 'style');
        style.textContent = css;
        clone.insertBefore(style, clone.firstChild);
      }

      const backdrop = document.createElementNS(SVG_NS, 'rect');
      backdrop.setAttribute('x', '0');
      backdrop.setAttribute('y', '0');
      backdrop.setAttribute('width', '1100');
      backdrop.setAttribute('height', '620');
      backdrop.setAttribute('fill', '#fefae0');
      clone.insertBefore(backdrop, clone.firstChild);

      const source = new XMLSerializer().serializeToString(clone);
      const blob = new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n' + source], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'na-hunts-network.svg';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }

  /* ---------- Join / contact form ---------- */
  const joinStatus = document.getElementById('join-status');
  if (joinStatus) {
    fetchJson('/api/join-status')
      .then((data) => {
        const info = data as { configured?: boolean };
        joinStatus.className = 'join-status ' + (info.configured ? 'ok' : 'warn');
        joinStatus.textContent = info.configured
          ? 'Form delivery is configured. Your submission goes straight to the network team.'
          : 'Form delivery is not configured yet. Please also contact the network directly (details in the footer).';
      })
      .catch(() => { joinStatus.textContent = ''; });
  }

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
