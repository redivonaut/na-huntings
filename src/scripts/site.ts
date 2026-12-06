/* NA Hunts Relay Network — main entry point. Initializes all features. */
import { initTheme } from './features/theme';
import { initChat } from './features/chat';
import { initStats } from './features/stats';
import { initDirectory } from './features/directory';
import { initForm } from './features/form';
import { initReveals } from './features/reveals';
import { initMarquee } from './features/marquee';
import { registerSW } from './features/sw-register';
import { initHuntLayerToggles } from './features/hunt-layers';
import { initNetworkDiagram } from './features/network-diagram';

// Initialize theme first (also runs inline in BaseLayout for no-flash)
initTheme();

// Initialize all features
initChat();
initStats();
initDirectory();
initForm();
initReveals();
initMarquee();
registerSW();
initHuntLayerToggles();
initNetworkDiagram();

/* Relay format tag selection (simple, no separate module needed) */
document.querySelectorAll<HTMLElement>('.tag-group').forEach(group => {
  const tags = group.querySelectorAll<HTMLButtonElement>('.tag-option');
  tags.forEach(tag => {
    tag.addEventListener('click', () => {
      // Hunt-layer buttons are multi-toggle and synced by
      // initHuntLayerToggles(); the single-select behaviour below would
      // otherwise fight it and leave the buttons visually inverted.
      if (tag.hasAttribute('data-hunt-layer')) return;
      tags.forEach(t => t.classList.toggle('active', t === tag));
    });
  });
});
