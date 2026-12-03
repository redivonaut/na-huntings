/* Scroll reveal animations with reduced-motion support. */
const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null;
let reduceMotion = motionQuery?.matches ?? false;
const motionListeners: Array<(reduced: boolean) => void> = [];

motionQuery?.addEventListener('change', event => {
  reduceMotion = event.matches;
  motionListeners.forEach(listener => listener(reduceMotion));
});

export function initReveals(): void {
  const reveals = document.querySelectorAll<HTMLElement>('.reveal');
  const root = document.documentElement;
  root.classList.add('js-reveal');

  function revealAll(): void {
    reveals.forEach(el => el.classList.add('is-visible'));
  }

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealAll();
  } else {
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );
    reveals.forEach(el => observer.observe(el));
    window.setTimeout(revealAll, 2200);
  }

  motionListeners.push(reduced => {
    if (reduced) revealAll();
  });
}
