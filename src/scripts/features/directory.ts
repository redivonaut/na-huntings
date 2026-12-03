/* Live relayer directory with search, filters, and pagination. */
import { fetchJson } from '../utils/fetch';
import { readJSON, writeJSON } from '../utils/storage';
import { makeMatcher } from '../matcher';
import { DC_NAMES, DIRECTORY_URL, type DcKey } from '../../data/site';

const DIR_FILTER_KEY = 'nahunts-directory-filter';
const PAGE_SIZE = 25;

interface Relayer {
  name: string;
  dc: string;
  world: string;
}
interface DirFilter {
  q: string;
  dc: string;
  world: string;
}

function isRelayer(value: unknown): value is Relayer {
  if (!value || typeof value !== 'object') return false;
  const r = value as Partial<Relayer>;
  return typeof r.name === 'string' && typeof r.dc === 'string' && typeof r.world === 'string';
}

function loadDirFilter(): DirFilter {
  return readJSON(DIR_FILTER_KEY, { q: '', dc: '', world: '' });
}

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] || c
  );

function dcKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z]/g, '');
}

function tagFor(r: Relayer): string {
  const k = dcKey(r.dc);
  return `<td class="cell-dc"><span class="sheet-tag dc-${k}">${esc(r.dc)}</span></td>
          <td class="cell-world"><span class="sheet-tag world-${k}">${esc(r.world)}</span></td>`;
}

const DC_ORDER: DcKey[] = ['aether', 'crystal', 'dynamis', 'primal'];

function worldOptions(dcName: string, relayers: Relayer[]): string {
  const groups = new Map<string, Set<string>>();
  relayers.forEach(r => {
    if (dcName && r.dc !== dcName) return;
    const set = groups.get(r.dc) ?? new Set<string>();
    set.add(r.world);
    groups.set(r.dc, set);
  });
  const dcOrder = DC_ORDER.map(key => DC_NAMES[key]);
  const rank = (dc: string) => {
    const i = dcOrder.indexOf(dc);
    return i === -1 ? dcOrder.length : i;
  };
  return [...groups.keys()]
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
    .map(dc => {
      const worlds = [...groups.get(dc)!].sort((a, b) => a.localeCompare(b));
      return (
        `<optgroup label="${esc(dc)}">` +
        worlds.map(w => `<option value="${esc(w)}">${esc(w)}</option>`).join('') +
        '</optgroup>'
      );
    })
    .join('');
}

export function initDirectory(): void {
  const maybeTbody = document.getElementById('relayer-tbody');
  if (!maybeTbody) return;

  const tbody = maybeTbody;
  let relayers: Relayer[] = [];
  let page = 1;
  let loadFailed = false;

  const search = document.getElementById('relayer-search') as HTMLInputElement | null;
  const dcFilter = document.getElementById('relayer-dc') as HTMLSelectElement | null;
  const worldFilter = document.getElementById('relayer-world') as HTMLSelectElement | null;
  const clearBtn = document.getElementById('relayer-clear') as HTMLButtonElement | null;
  const count = document.getElementById('relayer-count');
  const status = document.getElementById('relayer-status');
  const pageLabel = document.getElementById('relayer-page');
  const prevBtn = document.getElementById('relayer-prev') as HTMLButtonElement | null;
  const nextBtn = document.getElementById('relayer-next') as HTMLButtonElement | null;

  function persistFilter(): void {
    const value: DirFilter = {
      q: search?.value || '',
      dc: dcFilter?.value || '',
      world: worldFilter?.value || '',
    };
    writeJSON(DIR_FILTER_KEY, value);
  }

  function rebuildWorldOptions(keep: string): void {
    if (!worldFilter) return;
    worldFilter.innerHTML =
      '<option value="">All worlds</option>' + worldOptions(dcFilter?.value || '', relayers);
    const has = Array.from(worldFilter.options).some(option => option.value === keep);
    worldFilter.value = has ? keep : '';
    if (!has && keep) persistFilter();
  }

  function render(): void {
    const matcher = makeMatcher(search?.value || '');
    const dc = dcFilter?.value || '';
    const world = worldFilter?.value || '';
    const filtered = matcher.invalid
      ? []
      : relayers.filter(
          r => matcher.test(r) && (!dc || r.dc === dc) && (!world || r.world === world)
        );
    const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (page > pages) page = pages;
    const slice = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    const unavailable = loadFailed && relayers.length === 0;
    tbody.innerHTML = slice.length
      ? slice.map(r => `<tr><td class="cell-name">${esc(r.name)}</td>${tagFor(r)}</tr>`).join('')
      : unavailable
        ? '<tr><td colspan="3" class="empty-state">The live directory is temporarily unavailable. <button class="btn btn-sm" id="retry-load" style="margin-left:.5rem">Retry</button></tr>'
        : matcher.invalid
          ? '<tr><td colspan="3" class="empty-state">That regular expression is not valid.</td></tr>'
          : relayers.length === 0
            ? '<tr><td colspan="3" class="empty-state">No relayers are listed yet.</td></tr>'
            : '<tr><td colspan="3" class="empty-state">No relayers match these filters.</td></tr>';

    // Add retry button handler
    const retryBtn = document.getElementById('retry-load');
    retryBtn?.addEventListener('click', loadRelayers);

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

  async function loadRelayers(): Promise<void> {
    try {
      loadFailed = false;
      const data = await fetchJson('/api/relayers');
      const list = (data as { relayers?: unknown }).relayers;
      if (!Array.isArray(list) || !list.every(isRelayer)) throw new Error('bad payload');

      relayers = [...list].sort(
        (a, b) =>
          a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }) ||
          a.world.localeCompare(b.world)
      );

      const saved = loadDirFilter();
      if (search) search.value = saved.q;
      let dcCorrected = false;
      if (dcFilter && saved.dc) {
        const has = Array.from(dcFilter.options).some(option => option.value === saved.dc);
        dcCorrected = !has;
        dcFilter.value = has ? saved.dc : '';
      }
      rebuildWorldOptions(saved.world);
      if (dcCorrected) persistFilter();
      page = 1;
      render();
      if (status)
        status.innerHTML = relayers.length
          ? '<span>Live directory from the network sheet · updated automatically.</span>'
          : '<span>The sheet is reachable but currently lists no relayers.</span>';
    } catch {
      loadFailed = true;
      render();
      if (status)
        status.innerHTML = `<span class="error">The live directory is temporarily unavailable. <a href="${DIRECTORY_URL}" target="_blank" rel="noopener noreferrer" title="Open the network Google Sheet in a new tab">Open the full directory ↗</a></span>`;
    }
  }

  search?.addEventListener('input', () => {
    page = 1;
    render();
    persistFilter();
  });
  dcFilter?.addEventListener('change', () => {
    page = 1;
    rebuildWorldOptions(worldFilter?.value || '');
    render();
    persistFilter();
  });
  worldFilter?.addEventListener('change', () => {
    page = 1;
    render();
    persistFilter();
  });
  clearBtn?.addEventListener('click', () => {
    if (search) search.value = '';
    if (dcFilter) dcFilter.value = '';
    rebuildWorldOptions('');
    page = 1;
    render();
    persistFilter();
    search?.focus();
  });
  prevBtn?.addEventListener('click', () => {
    if (page > 1) {
      page--;
      render();
    }
  });
  nextBtn?.addEventListener('click', () => {
    page++;
    render();
  });

  void loadRelayers();
}
