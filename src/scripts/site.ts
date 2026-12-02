/* NA Hunts Relay Network — theme, navigation, chat, live data, filters and forms. */
import { chatLogs } from '../data/chat-logs';
import { FALLBACK_STATS, dcAbbr, dcChartColor, dcKey, donutGradient, sortByDc, type DcStat, type Stats, type WorldStat } from '../data/stats';
import { drawSankey } from './sankey';
import { DC_NAMES, DIRECTORY_URL, WORLDS, type DcKey } from '../data/site';

(function () {
  'use strict';

  const root = document.documentElement;
  const motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let reduceMotion = motionQuery?.matches ?? false;
  const motionListeners: Array<(reduced: boolean) => void> = [];
  const SVG_NS = 'http://www.w3.org/2000/svg';

  motionQuery?.addEventListener('change', (event) => {
    reduceMotion = event.matches;
    motionListeners.forEach((listener) => listener(reduceMotion));
  });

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
  interface ChatFilter { world: string }

  const CHAT_FILTER_KEY = 'nahunts-chat-filter';
  const DC_ORDER: DcKey[] = ['aether', 'crystal', 'dynamis', 'primal'];
  const worldDc = new Map(WORLDS.map((w) => [w.name.toLowerCase(), w.dc]));

  function chatWorld(entry: ChatEntry): string {
    const at = entry.name.indexOf('@');
    return at >= 0 ? entry.name.slice(at + 1) : '';
  }
  function loadChatFilter(): ChatFilter {
    const raw = readPref(CHAT_FILTER_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Partial<ChatFilter>;
        return { world: typeof parsed.world === 'string' ? parsed.world : '' };
      } catch { /* ignore malformed preferences */ }
    }
    return { world: '' };
  }
  function chatMatches(entry: ChatEntry, filter: ChatFilter): boolean {
    if (filter.world && chatWorld(entry) !== filter.world) return false;
    return true;
  }
  // World options are grouped by data center so the list reads in the same
  // order as the rest of the site; worlds missing from the site data fall into
  // a trailing "Other" group rather than disappearing.
  function chatWorldOptions(worlds: string[]): string {
    const groups = new Map<DcKey | 'other', string[]>();
    worlds.forEach((world) => {
      const dc = worldDc.get(world.toLowerCase()) ?? 'other';
      const list = groups.get(dc) ?? [];
      list.push(world);
      groups.set(dc, list);
    });
    return [...DC_ORDER, 'other' as const].flatMap((dc) => {
      const list = groups.get(dc);
      if (!list) return [];
      const label = dc === 'other' ? 'Other worlds' : DC_NAMES[dc];
      return [`<optgroup label="${esc(label)}">` +
        list.sort((a, b) => a.localeCompare(b)).map((w) => `<option value="${esc(w)}">${esc(w)}</option>`).join('') +
        '</optgroup>'];
    }).join('');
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
      line.appendChild(document.createTextNode(' ' + (entry.text || '')));
      return line;
    }

    document.querySelectorAll<HTMLElement>('[data-log-list]').forEach((container) => {
      const card = container.closest<HTMLElement>('.chat-card');
      // The explicit generic trips over @cloudflare/workers-types' `Element`, so
      // cast the result instead of passing a type argument to querySelector.
      const worldSelect = (card?.querySelector('[data-chat-world]') as HTMLSelectElement | null) ?? null;
      const step = minSec + Math.floor(Math.random() * (maxSec - minSec + 1));

      if (filter.world && !allWorlds.includes(filter.world)) {
        filter.world = '';
        writePref(CHAT_FILTER_KEY, JSON.stringify(filter));
      }
      if (worldSelect) {
        worldSelect.innerHTML = '<option value="">All worlds</option>' + chatWorldOptions(allWorlds);
        worldSelect.value = filter.world;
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
        seed();
      }
      syncers.push(sync);
      sync();

      let timerId: number | undefined;
      function stopTicking(): void {
        if (timerId !== undefined) window.clearTimeout(timerId);
        timerId = undefined;
      }
      function tick(): void {
        const delay = minSec + Math.floor(Math.random() * (maxSec - minSec + 1));
        timerId = window.setTimeout(() => {
          // Pick from the filtered pool: otherwise a world filter drops most
          // uniform picks and the visible log looks frozen.
          const pool = entries.filter((entry) => chatMatches(entry, filter));
          const source = pool.length ? pool : entries;
          push(source[Math.floor(Math.random() * source.length)]);
          timerId = undefined;
          tick();
        }, delay * 1000);
      }
      function startTicking(): void {
        stopTicking();
        if (!reduceMotion) tick();
      }
      motionListeners.push((reduced) => {
        if (reduced) stopTicking();
        else startTicking();
      });
      startTicking();

      worldSelect?.addEventListener('change', () => {
        filter.world = worldSelect.value;
        applyFilter();
      });

      const form = card?.querySelector<HTMLFormElement>('.chat-compose') ?? null;
      if (!form) return;
      const input = form.querySelector<HTMLInputElement>('.chat-input');
      if (!input) return;
      const cwlSelect = (form.querySelector('[data-chat-cwl-input]') as HTMLSelectElement | null) ?? null;

      function setCwl(n: number): void {
        const cwl = Math.max(1, Math.min(8, n));
        input!.dataset.cwl = String(cwl);
        form!.classList.remove('cwl-1', 'cwl-2', 'cwl-3', 'cwl-4', 'cwl-5', 'cwl-6', 'cwl-7', 'cwl-8');
        form!.classList.add('cwl-' + cwl);
        if (cwlSelect) cwlSelect.value = String(cwl);
      }
      setCwl(Number(cwlSelect?.value) || 4);
      cwlSelect?.addEventListener('change', () => setCwl(Number(cwlSelect.value)));

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const value = (input.value || '').trim();
        if (!value) return;
        // The active filter applies to your own line too; when a world is
        // selected, address the demo line to it so it is visible.
        const name = filter.world ? `You@${filter.world}` : (input.dataset.name || 'You@World');
        push({ cwl: Number(input.dataset.cwl) || 4, name, text: value });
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

    function syncMarquee(): void {
      worldTrack!.querySelector('.world-run.is-clone')?.remove();
      const animate = !reduceMotion && tags.length > 0;
      if (animate) {
        const clone = worldRun!.cloneNode(true) as HTMLElement;
        clone.classList.remove('tag-group');
        clone.classList.add('is-clone');
        clone.setAttribute('aria-hidden', 'true');
        clone.querySelectorAll<HTMLButtonElement>('button').forEach((button) => { button.tabIndex = -1; });
        worldTrack!.appendChild(clone);
      }
      worldTrack!.classList.toggle('is-animating', animate);
      worldMarquee!.classList.toggle('is-animating', animate);
    }
    syncMarquee();
    motionListeners.push(syncMarquee);
  }

  /* ---------- Scroll reveals ---------- */
  const reveals = document.querySelectorAll<HTMLElement>('.reveal');
  root.classList.add('js-reveal');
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
  motionListeners.push((reduced) => {
    if (reduced) revealAll();
  });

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
        `<li aria-label="${esc(d.dc)} data center: ${d.relayers} relayers, ${d.percent.toFixed(1)}% of total"><span class="swatch" style="background:${dcChartColor(d.dc)}"></span>${esc(d.dc)} <b>${d.relayers}</b><em>${d.percent.toFixed(1)}%</em></li>`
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
          <table><caption class="sr-only">Per-world relayer breakdown for ${esc(d.dc)}</caption><thead><tr><th scope="col">World</th><th scope="col">#</th><th scope="col">% DC</th><th scope="col">% total</th></tr></thead><tbody>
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
      const nextState = `<span class="stats-badge ${badgeClass}">${badgeText}</span> figures from the relayer directory`;
      const messageEl = status.querySelector<HTMLElement>('#stats-status-message') ?? status;
      if (messageEl.innerHTML !== nextState) messageEl.innerHTML = nextState;
      const syncedEl = status.querySelector<HTMLElement>('#stats-synced');
      if (syncedEl) syncedEl.textContent = `synced ${timeString}`;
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

  const statTotal = document.getElementById('stat-total');
  if (statTotal) {
    const sankeyEl = document.getElementById('coverage-sankey');
    const statusEl = document.getElementById('stats-status');
    const POLL_MS = 60_000; // refresh live figures once a minute while visible
    let latestStats: Stats | null = null;
    let drawKey = '';

    if (sankeyEl) drawSankey(sankeyEl, FALLBACK_STATS);

    async function loadStats(): Promise<void> {
      try {
        const data = await fetchJson('/api/stats');
        if (!isStats(data)) throw new Error('bad payload');
        latestStats = data;
        applyStats(data);
        if (sankeyEl) {
          const key = JSON.stringify(data.byDc) + JSON.stringify(data.worlds);
          if (key !== drawKey) {
            drawKey = key;
            drawSankey(sankeyEl, data);
          }
        }
      } catch {
        const messageEl = statusEl?.querySelector<HTMLElement>('#stats-status-message') ?? statusEl;
        if (messageEl) {
          const nextMessage = !latestStats
            ? '<span>Showing the latest saved figures; live sheet data is temporarily unavailable.</span>'
            : '<span class="stats-badge stale">Reconnecting</span> Showing the last figures · retrying automatically';
          if (messageEl.innerHTML !== nextMessage) messageEl.innerHTML = nextMessage;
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

    function persistFilter(): void {
      const value: DirFilter = {
        q: search?.value || '',
        dc: dcFilter?.value || '',
        world: worldFilter?.value || '',
      };
      writePref(DIR_FILTER_KEY, JSON.stringify(value));
    }

    // World options are grouped by data center, matching the chat filter, so
    // "All worlds" still reads in data-center order.
    function worldOptions(dcName: string): string {
      const groups = new Map<string, Set<string>>();
      relayers.forEach((r) => {
        if (dcName && r.dc !== dcName) return;
        const set = groups.get(r.dc) ?? new Set<string>();
        set.add(r.world);
        groups.set(r.dc, set);
      });
      const dcOrder = DC_ORDER.map((key) => DC_NAMES[key]);
      const rank = (dc: string) => {
        const i = dcOrder.indexOf(dc);
        return i === -1 ? dcOrder.length : i;
      };
      return [...groups.keys()].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b)).map((dc) => {
        const worlds = [...groups.get(dc)!].sort((a, b) => a.localeCompare(b));
        return `<optgroup label="${esc(dc)}">` +
          worlds.map((w) => `<option value="${esc(w)}">${esc(w)}</option>`).join('') +
          '</optgroup>';
      }).join('');
    }

    function rebuildWorldOptions(keep: string): void {
      if (!worldFilter) return;
      worldFilter.innerHTML = '<option value="">All worlds</option>' + worldOptions(dcFilter?.value || '');
      // A saved world can disappear when the DC filter changes; selecting an
      // absent value would leave the control blank instead of "All worlds".
      const has = Array.from(worldFilter.options).some((option) => option.value === keep);
      worldFilter.value = has ? keep : '';
      if (!has && keep) persistFilter();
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
        // Alphabetical by name; world breaks ties so duplicate names stay
        // grouped predictably.
        relayers = [...list].sort((a, b) =>
          a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }) || a.world.localeCompare(b.world));

        const saved = loadDirFilter();
        if (search) search.value = saved.q;
        let dcCorrected = false;
        if (dcFilter && saved.dc) {
          const has = Array.from(dcFilter.options).some((option) => option.value === saved.dc);
          dcCorrected = !has;
          dcFilter.value = has ? saved.dc : '';
        }
        rebuildWorldOptions(saved.world);
        // A saved DC that no longer exists is corrected on screen; rewrite it
        // so the stored filter matches what is shown.
        if (dcCorrected) persistFilter();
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
    const submitButton = document.getElementById('join-submit') as HTMLButtonElement | null;
    let sending = false;
    joinForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (sending) return;
      sending = true;
      let timer: number | undefined;
      try {
        submitButton?.setAttribute('disabled', '');
        joinForm.setAttribute('aria-busy', 'true');
        if (status) { status.className = 'form-status'; status.textContent = 'Sending…'; }
        const data = Object.fromEntries(new FormData(joinForm).entries());
        const controller = new AbortController();
        timer = window.setTimeout(() => controller.abort(), 10000);
        let res: Response;
        try {
          res = await fetch('/api/join', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
            signal: controller.signal,
          });
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') throw err;
          throw new Error('Something went wrong.');
        }
        let result: { ok?: boolean; error?: string } | null = null;
        try {
          result = (await res.json()) as { ok?: boolean; error?: string } | null;
        } catch {
          result = null;
        }
        if (!res.ok || !result?.ok) throw new Error(result?.error || 'Something went wrong.');
        if (status) {
          status.className = 'form-status success';
          status.textContent = 'Thanks — your submission has been received. A network leader will be in touch.';
        }
        joinForm.reset();
      } catch (err) {
        if (status) {
          status.className = 'form-status error';
          const aborted = err instanceof DOMException && err.name === 'AbortError';
          status.textContent = aborted
            ? 'The request timed out. Please try again.'
            : err instanceof Error && err.message ? err.message : 'Something went wrong.';
        }
      } finally {
        if (timer !== undefined) window.clearTimeout(timer);
        sending = false;
        submitButton?.removeAttribute('disabled');
        joinForm.removeAttribute('aria-busy');
      }
    });
  }
})();
