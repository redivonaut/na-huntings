/* Network diagram decoration: travelling packets, hover/focus
   highlighting, and hunt-type dimming.
   Everything here is progressive enhancement on top of a static SVG that
   is rendered server-side — with JS off (or reduced motion) visitors simply
   see the clean diagram with its CSS dashed flow. */
import { subscribe, getHuntLayers, type HuntLayersState } from './hunt-layers';

const SVG_NS = 'http://www.w3.org/2000/svg';
const HUNT_TYPES = ['srank', 'train', 'boss'] as const;

export function initNetworkDiagram(): void {
  const svg = document.getElementById('network-diagram') as SVGSVGElement | null;
  if (!svg) return;

  const caption = document.getElementById('diagram-caption');
  const defaultCaption = caption?.textContent ?? '';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---- Travelling packets -------------------------------------------------
     SMIL <animateMotion> circles riding each flow path. Only built while
     motion is allowed, and paused while the diagram is off-screen. */
  let packetsBuilt = false;

  function buildPackets(): void {
    const group = svg!.querySelector('.packets');
    if (!group || packetsBuilt) return;
    group.innerHTML = '';
    svg!.querySelectorAll<SVGPathElement>('.link.flow').forEach((path, i) => {
      const packet = document.createElementNS(SVG_NS, 'g');
      packet.setAttribute('class', 'packet');
      if (path.dataset.huntType) packet.dataset.huntType = path.dataset.huntType;
      if (path.dataset.dc) packet.dataset.dc = path.dataset.dc;
      if (path.dataset.from) packet.dataset.from = path.dataset.from;
      if (path.dataset.to) packet.dataset.to = path.dataset.to;

      const halo = document.createElementNS(SVG_NS, 'circle');
      halo.setAttribute('class', 'packet-halo');
      halo.setAttribute('r', '6');
      const core = document.createElementNS(SVG_NS, 'circle');
      core.setAttribute('class', 'packet-core');
      core.setAttribute('r', '3.5');
      packet.appendChild(halo);
      packet.appendChild(core);

      const motion = document.createElementNS(SVG_NS, 'animateMotion');
      motion.setAttribute('dur', `${3 + (i % 4) * 0.7}s`);
      motion.setAttribute('begin', `${-(i * 0.55)}s`);
      motion.setAttribute('repeatCount', 'indefinite');
      motion.setAttribute('rotate', '0');
      const mpath = document.createElementNS(SVG_NS, 'mpath');
      mpath.setAttribute('href', `#${path.id}`);
      motion.appendChild(mpath);
      packet.appendChild(motion);
      group.appendChild(packet);
    });
    packetsBuilt = true;
    applyLayers(getHuntLayers());
  }

  function clearPackets(): void {
    const group = svg!.querySelector('.packets');
    if (group) group.innerHTML = '';
    packetsBuilt = false;
  }

  function syncPackets(): void {
    if (reducedMotion.matches) {
      clearPackets();
      svg!.unpauseAnimations?.();
    } else {
      buildPackets();
    }
  }

  const inView = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) svg.unpauseAnimations?.();
      else svg.pauseAnimations?.();
    },
    { threshold: 0.05 }
  );
  inView.observe(svg);
  syncPackets();
  if (typeof reducedMotion.addEventListener === 'function') {
    reducedMotion.addEventListener('change', syncPackets);
  } else {
    // Pre-14 Safari only has the deprecated listener API.
    reducedMotion.addListener?.(syncPackets);
  }

  /* ---- Hover / focus highlighting + caption ------------------------------ */
  const links = svg.querySelectorAll<SVGPathElement>('.link, .link-base');

  function activate(node: SVGGElement): void {
    const id = node.dataset.node;
    if (!id) return;
    svg!.dataset.activeNode = id;
    const lit = new Set<string>([id]);
    links.forEach(l => {
      const connected = l.dataset.from === id || l.dataset.to === id;
      l.classList.toggle('is-connected', connected);
      if (connected) {
        if (l.dataset.from) lit.add(l.dataset.from);
        if (l.dataset.to) lit.add(l.dataset.to);
      }
    });
    svg!
      .querySelectorAll<SVGGElement>('.node')
      .forEach(n => n.classList.toggle('is-lit', !!n.dataset.node && lit.has(n.dataset.node)));
    svg!
      .querySelectorAll<SVGGElement>('.packet')
      .forEach(p =>
        p.classList.toggle('is-connected', p.dataset.from === id || p.dataset.to === id)
      );
    if (caption) caption.textContent = node.getAttribute('aria-label') || defaultCaption;
  }

  function deactivate(): void {
    delete svg!.dataset.activeNode;
    links.forEach(l => l.classList.remove('is-connected'));
    svg!.querySelectorAll('.node.is-lit').forEach(n => n.classList.remove('is-lit'));
    svg!.querySelectorAll('.packet.is-connected').forEach(p => p.classList.remove('is-connected'));
    if (caption) caption.textContent = defaultCaption;
  }

  svg.querySelectorAll<SVGGElement>('.node').forEach(node => {
    // mouseover/mouseout (not enter/leave): SVG <g> has no geometry of its
    // own, so enter/leave do not fire reliably on it across browsers.
    node.addEventListener('mouseover', e => {
      if (e.relatedTarget instanceof Node && node.contains(e.relatedTarget)) return;
      activate(node);
    });
    node.addEventListener('mouseout', e => {
      if (e.relatedTarget instanceof Node && node.contains(e.relatedTarget)) return;
      deactivate();
    });
    node.addEventListener('focus', () => activate(node));
    node.addEventListener('blur', () => deactivate());
  });

  /* ---- Hunt-type layers: dim in place, never rebuild --------------------- */
  function applyLayers(state: HuntLayersState): void {
    HUNT_TYPES.forEach(type => {
      const off = !state[type];
      svg!
        .querySelectorAll(`[data-hunt-type="${type}"]`)
        .forEach(el => el.classList.toggle('is-off', off));
    });
  }
  subscribe(applyLayers);
  applyLayers(getHuntLayers());
}
