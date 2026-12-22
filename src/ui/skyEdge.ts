/**
 * iOS remembers the first colour it saw on a bar at the top edge, so a new colour needs a new bar.
 * `dim` matches the shade behind an open sheet.
 */
export function renewSkyEdge(dim?: boolean) {
  const old = document.querySelector('.sky-edge');
  if (!old) return;
  const edge = old.cloneNode() as Element;
  if (dim !== undefined) edge.classList.toggle('dim', dim);
  old.replaceWith(edge);
}
