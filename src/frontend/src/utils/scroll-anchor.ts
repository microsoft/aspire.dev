const headingSelector = 'main h1, main h2, main h3, main h4, main h5, main h6';

export type ScrollAnchor = { id: string; text: string | null; offset: number };

export function findScrollAnchor(): ScrollAnchor | undefined {
  let nearest: HTMLElement | undefined;
  let minDistance = Infinity;
  for (const heading of document.querySelectorAll<HTMLElement>(headingSelector)) {
    if (heading.offsetParent === null) continue;
    const distance = -heading.getBoundingClientRect().top;
    if (distance >= -100 && distance < minDistance) {
      minDistance = distance;
      nearest = heading;
    }
  }
  return nearest
    ? { id: nearest.id, text: nearest.textContent, offset: nearest.getBoundingClientRect().top }
    : undefined;
}

export function restoreScrollAnchor(anchor: ScrollAnchor | undefined) {
  if (!anchor) return;
  let heading = document.getElementById(anchor.id);
  if (!heading || heading.offsetParent === null) {
    heading =
      [...document.querySelectorAll<HTMLElement>(headingSelector)].find(
        (candidate) => candidate.offsetParent !== null && candidate.textContent === anchor.text
      ) ?? null;
  }
  if (heading) {
    window.scrollTo({
      top: window.scrollY + heading.getBoundingClientRect().top - anchor.offset,
      behavior: 'instant',
    });
  }
}
