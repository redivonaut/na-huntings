/* Chat log rendering and interaction. */
import { chatLogs } from '../../data/chat-logs';
import { readJSON, writeJSON } from '../utils/storage';
import { WORLDS, DC_NAMES, type DcKey } from '../../data/site';

const CHAT_FILTER_KEY = 'nahunts-chat-filter';
const DC_ORDER: DcKey[] = ['aether', 'crystal', 'dynamis', 'primal'];
const worldDc = new Map(WORLDS.map(w => [w.name.toLowerCase(), w.dc]));
const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null;
let reduceMotion = motionQuery?.matches ?? false;
const motionListeners: Array<(reduced: boolean) => void> = [];

motionQuery?.addEventListener('change', event => {
  reduceMotion = event.matches;
  motionListeners.forEach(listener => listener(reduceMotion));
});

interface ChatEntry {
  cwl: number;
  name: string;
  text: string;
}
interface ChatFilter {
  world: string;
}

function chatWorld(entry: ChatEntry): string {
  const at = entry.name.indexOf('@');
  return at >= 0 ? entry.name.slice(at + 1) : '';
}

function loadChatFilter(): ChatFilter {
  return readJSON(CHAT_FILTER_KEY, { world: '' });
}

function chatMatches(entry: ChatEntry, filter: ChatFilter): boolean {
  if (filter.world && chatWorld(entry) !== filter.world) return false;
  return true;
}

function chatWorldOptions(worlds: string[]): string {
  const groups = new Map<DcKey | 'other', string[]>();
  worlds.forEach(world => {
    const dc = worldDc.get(world.toLowerCase()) ?? 'other';
    const list = groups.get(dc) ?? [];
    list.push(world);
    groups.set(dc, list);
  });
  return [...DC_ORDER, 'other' as const]
    .flatMap(dc => {
      const list = groups.get(dc);
      if (!list) return [];
      const label = dc === 'other' ? 'Other worlds' : DC_NAMES[dc];
      return [
        `<optgroup label="${label}">` +
          list
            .sort((a, b) => a.localeCompare(b))
            .map(w => `<option value="${w}">${w}</option>`)
            .join('') +
          '</optgroup>',
      ];
    })
    .join('');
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

export function initChat(): void {
  const config = chatLogs as { minInterval: number; maxInterval: number; entries: ChatEntry[] };
  const entries = Array.isArray(config.entries) ? config.entries : [];
  if (!entries.length) return;

  const minSec = Math.max(1, Math.floor(Number(config.minInterval) || 2));
  const maxSec = Math.max(minSec, Math.floor(Number(config.maxInterval) || 6));
  const maxLines = 6;
  const allWorlds = [...new Set(entries.map(chatWorld).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b)
  );

  const filter = loadChatFilter();
  const syncers: Array<() => void> = [];

  function applyFilter(): void {
    writeJSON(CHAT_FILTER_KEY, filter);
    syncers.forEach(sync => sync());
  }

  document.querySelectorAll<HTMLElement>('[data-log-list]').forEach(container => {
    const card = container.closest<HTMLElement>('.chat-card');
    const worldSelect =
      (card?.querySelector('[data-chat-world]') as HTMLSelectElement | null) ?? null;
    const step = minSec + Math.floor(Math.random() * (maxSec - minSec + 1));

    if (filter.world && !allWorlds.includes(filter.world)) {
      filter.world = '';
      writeJSON(CHAT_FILTER_KEY, filter);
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
      const list = entries.filter(entry => chatMatches(entry, filter));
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
        const pool = entries.filter(entry => chatMatches(entry, filter));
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

    motionListeners.push(reduced => {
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
    const cwlSelect =
      (form.querySelector('[data-chat-cwl-input]') as HTMLSelectElement | null) ?? null;

    function setCwl(n: number): void {
      const cwl = Math.max(1, Math.min(8, n));
      input!.dataset.cwl = String(cwl);
      form!.classList.remove(
        'cwl-1',
        'cwl-2',
        'cwl-3',
        'cwl-4',
        'cwl-5',
        'cwl-6',
        'cwl-7',
        'cwl-8'
      );
      form!.classList.add('cwl-' + cwl);
      if (cwlSelect) cwlSelect.value = String(cwl);
    }
    setCwl(Number(cwlSelect?.value) || 4);
    cwlSelect?.addEventListener('change', () => setCwl(Number(cwlSelect.value)));

    form.addEventListener('submit', e => {
      e.preventDefault();
      const value = (input.value || '').trim();
      if (!value) return;
      const name = filter.world ? `You@${filter.world}` : input.dataset.name || 'You@World';
      push({ cwl: Number(input.dataset.cwl) || 4, name, text: value });
      input.value = '';
    });
  });
}
