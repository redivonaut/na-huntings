/* World tag marquee animation with reduced-motion support. */
const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null;
let reduceMotion = motionQuery?.matches ?? false;
const motionListeners: Array<(reduced: boolean) => void> = [];

motionQuery?.addEventListener('change', event => {
  reduceMotion = event.matches;
  motionListeners.forEach(listener => listener(reduceMotion));
});

export function initMarquee(): void {
  const worldMarquee = document.querySelector<HTMLElement>('[data-world-marquee]');
  const worldTrack = worldMarquee?.querySelector<HTMLElement>('[data-world-track]');
  const worldRun = worldTrack?.querySelector<HTMLElement>('.world-run');
  if (!worldMarquee || !worldTrack || !worldRun) return;

  const tags = [...worldRun.querySelectorAll<HTMLButtonElement>('.tag-option')];
  // Shuffle tags
  for (let i = tags.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tags[i], tags[j]] = [tags[j], tags[i]];
  }
  tags.forEach(tag => worldRun.appendChild(tag));

  function syncMarquee(): void {
    // TypeScript doesn't narrow types from early return in outer function,
    // so we use non-null assertions since the early return guarantees existence.
    const track = worldTrack!;
    const run = worldRun!;
    const marquee = worldMarquee!;

    track.querySelector('.world-run.is-clone')?.remove();
    const animate = !reduceMotion && tags.length > 0;
    if (animate) {
      const clone = run.cloneNode(true) as HTMLElement;
      clone.classList.remove('tag-group');
      clone.classList.add('is-clone');
      clone.setAttribute('aria-hidden', 'true');
      clone.querySelectorAll<HTMLButtonElement>('button').forEach(button => {
        button.tabIndex = -1;
      });
      track.appendChild(clone);
    }
    track.classList.toggle('is-animating', animate);
    marquee.classList.toggle('is-animating', animate);
  }

  syncMarquee();
  motionListeners.push(syncMarquee);
}
