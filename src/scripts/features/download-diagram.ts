/* Export network diagram as standalone SVG with inlined styles. */
const SVG_NS = 'http://www.w3.org/2000/svg';

export function downloadDiagram(): void {
  const downloadDiagramBtn = document.getElementById(
    'download-diagram'
  ) as HTMLButtonElement | null;
  if (!downloadDiagramBtn) return;

  downloadDiagramBtn.addEventListener('click', () => {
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
      } catch {
        /* cross-origin stylesheet: skip */
      }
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
    const blob = new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n' + source], {
      type: 'image/svg+xml;charset=utf-8',
    });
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
