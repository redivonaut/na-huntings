/* NA Hunts Relay Network — theme, navigation, chat, live data and forms. */
import { chatLogs } from '../data/chat-logs';
import { FALLBACK_STATS } from '../data/stats';
import { drawSankey } from './sankey';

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
    if (mq.addEventListener) mq.addEventListener('change', onSystemChange);
    else if (mq.addListener) mq.addListener(onSystemChange);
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

  /* ---------- Network diagram: focus a node to trace its links ---------- */
  const maybeDiagram = document.getElementById('network-diagram');
  if (maybeDiagram) {
    const diagram = maybeDiagram;
    const caption = document.getElementById('graph-caption');
    const defaultCaption = caption?.textContent || '';
    const nodes = Array.from(diagram.querySelectorAll<SVGGElement>('.node[data-node]'));
    const links = Array.from(diagram.querySelectorAll<SVGPathElement>('.link[data-from]'));

    function clearFocus() {
      diagram.classList.remove('has-focus');
      nodes.forEach((n) => n.classList.remove('is-active'));
      links.forEach((l) => l.classList.remove('is-active'));
      if (caption) caption.textContent = defaultCaption;
    }

    function focusNode(node: SVGGElement) {
      clearFocus();
      const id = node.dataset.node;
      diagram.classList.add('has-focus');
      node.classList.add('is-active');
      links.forEach((l) => {
        if (l.dataset.from === id || l.dataset.to === id) l.classList.add('is-active');
      });
      if (caption) {
        const label = node.querySelector('text')?.textContent || '';
        const strong = document.createElement('strong');
        strong.textContent = label + ' — ';
        caption.textContent = '';
        caption.appendChild(strong);
        caption.appendChild(document.createTextNode(node.dataset.note || ''));
      }
    }

    nodes.forEach((node) => {
      node.addEventListener('mouseenter', () => focusNode(node));
      node.addEventListener('focus', () => focusNode(node));
      node.addEventListener('mouseleave', clearFocus);
      node.addEventListener('blur', clearFocus);
      node.addEventListener('click', (e) => { e.stopPropagation(); focusNode(node); });
    });
    diagram.addEventListener('click', clearFocus);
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
  interface DcStat { dc: string; relayers: number; percent: number }
  interface WorldStat { dc: string; world: string; relayers: number; percentDc: number; percentTotal: number }
  interface Stats {
    totalRelayers: number; coveredWorlds: number; activeDataCenters: number;
    byDc: DcStat[]; worlds: WorldStat[]; updatedAt?: string;
  }

  const esc = (s: string) => s.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] || c);
  const key = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '');
  const dcVar: Record<string, string> = {
    dynamis: 'var(--chart-1)', aether: 'var(--chart-2)',
    crystal: 'var(--chart-3)', primal: 'var(--chart-4)',
  };
  const colorFor = (dc: string) => dcVar[key(dc)] || 'var(--accent)';

  function applyStats(data: Stats) {
    const setText = (id: string, value: string | number) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(value);
    };
    setText('stat-total', data.totalRelayers);
    setText('stat-worlds', data.coveredWorlds);
    setText('stat-dcs', data.activeDataCenters);
    setText('donut-total', data.totalRelayers);

    const byDc = [...data.byDc].sort((a, b) => b.relayers - a.relayers);
    let cumulative = 0;
    const stops = byDc.map((d) => {
      const start = cumulative;
      cumulative += d.percent;
      return `${colorFor(d.dc)} ${start}% ${cumulative}%`;
    });
    const donut = document.getElementById('donut');
    if (donut) donut.style.background = `conic-gradient(${stops.join(', ')})`;

    const legend = document.getElementById('donut-legend');
    if (legend) {
      legend.innerHTML = byDc.map((d) =>
        `<li><span class="swatch" style="background:${colorFor(d.dc)}"></span>${esc(d.dc)} <b>${d.relayers}</b><em>${d.percent.toFixed(1)}%</em></li>`
      ).join('');
    }

    const share = document.getElementById('dc-share-bars');
    if (share) {
      share.innerHTML = byDc.map((d) =>
        `<div class="chart-row dc-${key(d.dc)}"><span>${esc(d.dc)}</span><i><b style="--w:${d.percent}%"></b></i><em>${d.percent.toFixed(1)}%</em></div>`
      ).join('');
    }

    const top = [...data.worlds].sort((a, b) => b.relayers - a.relayers).slice(0, 8);
    const max = top[0]?.relayers || 1;
    const bars = document.getElementById('world-bars');
    if (bars) {
      bars.innerHTML = top.map((w) =>
        `<div class="world-${key(w.dc)}"><span>${esc(w.world)}</span><i><b style="--w:${(w.relayers / max) * 100}%"></b></i><em>${w.relayers}</em></div>`
      ).join('');
    }

    const cards = document.getElementById('dc-cards');
    if (cards) {
      cards.innerHTML = byDc.map((d) => {
        const rows = data.worlds.filter((w) => w.dc === d.dc).sort((a, b) => b.relayers - a.relayers);
        return `<div class="dc-card" style="--card-color:${colorFor(d.dc)}">
          <h4>${esc(d.dc)} <span>${d.relayers} relayers</span></h4>
          <table><thead><tr><th>World</th><th>#</th><th>% DC</th><th>% total</th></tr></thead><tbody>
          ${rows.map((w) => `<tr><td>${esc(w.world)}</td><td>${w.relayers}</td><td>${w.percentDc.toFixed(1)}%</td><td>${w.percentTotal.toFixed(1)}%</td></tr>`).join('')}
          </tbody></table>
        </div>`;
      }).join('');
    }

    const status = document.getElementById('stats-status');
    if (status) {
      const time = data.updatedAt ? new Date(data.updatedAt).toLocaleTimeString() : 'just now';
      status.innerHTML = `<span>Live figures from the relayer directory · synced ${esc(time)}.</span>`;
    }
  }

  if (document.getElementById('stat-total')) {
    const sankeyEl = document.getElementById('coverage-sankey');
    if (sankeyEl) drawSankey(sankeyEl, FALLBACK_STATS);
    fetch('/api/stats')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('bad response'))))
      .then((data) => {
        applyStats(data as Stats);
        if (sankeyEl) drawSankey(sankeyEl, data as Stats);
      })
      .catch(() => {
        const status = document.getElementById('stats-status');
        if (status) status.innerHTML = '<span>Showing the latest saved figures; live sheet data is temporarily unavailable.</span>';
      });
  }

  /* ---------- Live relayer directory ---------- */
  interface Relayer { name: string; dc: string; world: string }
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

    function tagFor(r: Relayer) {
      const k = key(r.dc);
      const wk = key(r.world);
      return `<td class="cell-dc"><span class="sheet-tag dc-${k}">${esc(r.dc)}</span></td>
              <td class="cell-world"><span class="sheet-tag world-${wk}">${esc(r.world)}</span></td>`;
    }

    function render() {
      const q = (search?.value || '').trim().toLowerCase();
      const dc = dcFilter?.value || '';
      const world = worldFilter?.value || '';
      const filtered = relayers.filter((r) =>
        (!q || r.name.toLowerCase().includes(q) || r.world.toLowerCase().includes(q)) &&
        (!dc || r.dc === dc) && (!world || r.world === world)
      );
      const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
      if (page > pages) page = pages;
      const slice = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
      tbody.innerHTML = slice.length
        ? slice.map((r) => `<tr><td class="cell-name">${esc(r.name)}</td>${tagFor(r)}</tr>`).join('')
        : '<tr><td colspan="3" class="empty-state">No relayers match these filters.</td></tr>';
      if (count) count.textContent = `${filtered.length} of ${relayers.length} relayers`;
      if (pageLabel) pageLabel.textContent = `Page ${page} of ${pages}`;
      if (prevBtn) (prevBtn as HTMLButtonElement).disabled = page <= 1;
      if (nextBtn) (nextBtn as HTMLButtonElement).disabled = page >= pages;
    }

    [search, dcFilter, worldFilter].forEach((el) => el?.addEventListener('input', () => { page = 1; render(); }));
    prevBtn?.addEventListener('click', () => { if (page > 1) { page--; render(); } });
    nextBtn?.addEventListener('click', () => { page++; render(); });

    fetch('/api/relayers')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('bad response'))))
      .then((data) => {
        relayers = (data as { relayers: Relayer[] }).relayers || [];
        const worlds = [...new Set(relayers.map((r) => r.world))].sort();
        worldFilter?.insertAdjacentHTML('beforeend', worlds.map((w) => `<option value="${esc(w)}">${esc(w)}</option>`).join(''));
        render();
        if (status) status.innerHTML = '<span>Live directory from the network sheet · updated automatically.</span>';
      })
      .catch(() => {
        render();
        if (status) status.innerHTML = '<span class="error">The live directory is temporarily unavailable. <a href="https://docs.google.com/spreadsheets/d/e/2PACX-1vSv5FGJ6eijIRDTAgx8pOTiQY0qFCrVx395rsYTYqzYxaHraJ-Ndc47XQel7afLnpH8G-mpqEO5Qg4w/pubhtml#gid=0" target="_blank" rel="noopener noreferrer">Open the full directory ↗</a></span>';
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
