/* Theme management: auto/light/dark toggle with persistence and no-flash on load. */
import { readPref, writePref } from '../utils/storage';

const THEME_KEY = 'nahunts-theme-pref';
const LEGACY_THEME_KEY = 'nahunts-theme';

type ThemePref = 'auto' | 'light' | 'dark';

const systemDark = window.matchMedia?.('(prefers-color-scheme: dark)') ?? null;
const root = document.documentElement;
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
  const nextLabel =
    next === 'auto'
      ? 'Follow the system theme'
      : next === 'light'
        ? 'Switch to light mode'
        : 'Switch to dark mode';

  if (toggle) {
    toggle.setAttribute('aria-label', `Theme: ${current}. ${nextLabel}.`);
    toggle.setAttribute('aria-pressed', String(theme === 'dark'));
    toggle.title = nextLabel;
  }
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#191d14' : '#fefae0');
}

// Initialize from stored preference (new key first, then legacy)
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

/**
 * Initialize theme on a page. Call this early (inline script in <head>)
 * to avoid flash of wrong theme on load.
 */
export function initTheme(): void {
  // Theme is already applied by the module execution above.
  // This export exists so other entry points can ensure the module runs.
}

/**
 * Get current resolved theme ('light' | 'dark').
 */
export function getResolvedTheme(): 'light' | 'dark' {
  return resolvedTheme(themePref);
}

/**
 * Get current theme preference ('auto' | 'light' | 'dark').
 */
export function getThemePref(): ThemePref {
  return themePref;
}
