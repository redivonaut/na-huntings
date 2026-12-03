/* Hunt-type layer toggles: shared state for filtering S-rank, Hunt train, Boss FATE across
   network diagram, stats donut, and relay format tags. */
import { readJSON, writeJSON } from '../utils/storage';

const LAYERS_KEY = 'nahunts-hunt-layers';

export type HuntType = 'srank' | 'train' | 'boss';

export interface HuntLayersState {
  srank: boolean;
  train: boolean;
  boss: boolean;
}

const DEFAULT_STATE: HuntLayersState = { srank: true, train: true, boss: true };

function loadState(): HuntLayersState {
  return readJSON(LAYERS_KEY, DEFAULT_STATE);
}

function saveState(state: HuntLayersState): void {
  writeJSON(LAYERS_KEY, state);
}

let currentState = loadState();
const listeners = new Set<(state: HuntLayersState) => void>();

export function getHuntLayers(): HuntLayersState {
  return { ...currentState };
}

export function isLayerActive(type: HuntType): boolean {
  return currentState[type];
}

export function setHuntLayer(type: HuntType, active: boolean): void {
  currentState = { ...currentState, [type]: active };
  saveState(currentState);
  notify();
}

export function toggleHuntLayer(type: HuntType): void {
  setHuntLayer(type, !currentState[type]);
}

export function subscribe(listener: (state: HuntLayersState) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify(): void {
  const state = { ...currentState };
  listeners.forEach(l => l(state));
  // Dispatch custom event for components not using subscribe()
  window.dispatchEvent(new CustomEvent('hunt-layers-change', { detail: state }));
}

/** Initialize toggle buttons in the UI (called from site.ts). */
export function initHuntLayerToggles(): void {
  document.querySelectorAll<HTMLElement>('[data-hunt-layer]').forEach(btn => {
    const type = btn.dataset.huntLayer as HuntType;
    if (!type) return;

    // Set initial state
    btn.classList.toggle('active', currentState[type]);
    btn.setAttribute('aria-pressed', String(currentState[type]));

    btn.addEventListener('click', () => {
      toggleHuntLayer(type);
    });
  });

  // Subscribe to update all toggle buttons when state changes
  subscribe(state => {
    document.querySelectorAll<HTMLElement>('[data-hunt-layer]').forEach(btn => {
      const type = btn.dataset.huntLayer as HuntType;
      if (!type) return;
      btn.classList.toggle('active', state[type]);
      btn.setAttribute('aria-pressed', String(state[type]));
    });
  });
}
