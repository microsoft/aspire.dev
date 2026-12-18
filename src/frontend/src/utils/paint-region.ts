/**
 * Paints the part of the page inside a viewport rectangle into a canvas: background and border
 * boxes (with rounded corners), positioned ::before/::after boxes, text, inline SVG icons and
 * images. It is a picture for the theme sinkhole to bend, shown only where the page moves, so it
 * covers what a docs page's chrome is made of rather than every corner of CSS: no shadows,
 * gradients or transforms beyond a translation.
 */

export type Region = { left: number; top: number; width: number; height: number };

type Box = { x: number; y: number; w: number; h: number };

const SVG_NS = 'http://www.w3.org/2000/svg';
const sprites = new Map<string, Promise<Document | null>>();

const isVisibleColor = (color: string) =>
  !!color && color !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(color) && !/\/\s*0\)$/.test(color);

function loadSprite(url: string) {
  let sprite = sprites.get(url);
  if (!sprite) {
    sprite = fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`Icon sprite ${url} returned ${response.status}`);
        return response.text();
      })
      .then((text) => new DOMParser().parseFromString(text, 'image/svg+xml'))
      .catch(() => null);
    sprites.set(url, sprite);
  }
  return sprite;
}

/** Fetches the icon sprites the page uses, so the first picture doesn't wait on them. */
export function warmPainter() {
  for (const use of document.querySelectorAll('svg use[href*=".svg#"]')) {
    const path = use.getAttribute('href')?.split('#')[0];
    if (path) void loadSprite(new URL(path, location.href).href);
  }
}

/** An inline SVG as an image: sprite references (`<use href="sprite.svg#id">`) are inlined. */
async function svgImage(svg: SVGSVGElement, rect: DOMRect) {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  for (const use of Array.from(clone.querySelectorAll('use'))) {
    const href = use.getAttribute('href') ?? use.getAttribute('xlink:href') ?? '';
    const [path, id] = href.split('#');
    if (!id) continue;
    const source = path ? await loadSprite(new URL(path, location.href).href) : document;
    const symbol = source?.getElementById(id);
    if (!symbol) return null;
    const group = document.createElementNS(SVG_NS, 'g');
    group.innerHTML = symbol.innerHTML;
    use.replaceWith(group);
    const viewBox = symbol.getAttribute('viewBox');
    if (viewBox && !clone.getAttribute('viewBox')) clone.setAttribute('viewBox', viewBox);
  }
  clone.setAttribute('xmlns', SVG_NS);
  clone.setAttribute('width', String(rect.width));
  clone.setAttribute('height', String(rect.height));
  clone.removeAttribute('style');
  clone.removeAttribute('class');
  const color = getComputedStyle(svg).color;
  const markup = new XMLSerializer().serializeToString(clone).replaceAll('currentColor', color);
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  return image.decode().then(
    () => image,
    () => null
  );
}

function radii(style: CSSStyleDeclaration, box: Box) {
  const max = Math.min(box.w, box.h) / 2;
  return [
    style.borderTopLeftRadius,
    style.borderTopRightRadius,
    style.borderBottomRightRadius,
    style.borderBottomLeftRadius,
  ].map((value) => Math.min(max, parseFloat(value) || 0));
}

function paintFrame(ctx: CanvasRenderingContext2D, style: CSSStyleDeclaration, box: Box) {
  if (box.w <= 0 || box.h <= 0) return;
  const corners = radii(style, box);
  if (isVisibleColor(style.backgroundColor)) {
    ctx.beginPath();
    ctx.roundRect(box.x, box.y, box.w, box.h, corners);
    ctx.fillStyle = style.backgroundColor;
    ctx.fill();
  }

  const top = parseFloat(style.borderTopWidth) || 0;
  const right = parseFloat(style.borderRightWidth) || 0;
  const bottom = parseFloat(style.borderBottomWidth) || 0;
  const left = parseFloat(style.borderLeftWidth) || 0;
  if (!top && !right && !bottom && !left) return;
  const even =
    top === right &&
    top === bottom &&
    top === left &&
    style.borderTopColor === style.borderRightColor &&
    style.borderTopColor === style.borderBottomColor &&
    style.borderTopColor === style.borderLeftColor;
  if (even) {
    if (style.borderTopStyle === 'none' || !isVisibleColor(style.borderTopColor)) return;
    ctx.beginPath();
    ctx.roundRect(
      box.x + top / 2,
      box.y + top / 2,
      box.w - top,
      box.h - top,
      corners.map((r) => Math.max(0, r - top / 2))
    );
    ctx.lineWidth = top;
    ctx.strokeStyle = style.borderTopColor;
    ctx.stroke();
    return;
  }
  const sides: [number, string, string, Box][] = [
    [top, style.borderTopStyle, style.borderTopColor, { x: box.x, y: box.y, w: box.w, h: top }],
    [
      right,
      style.borderRightStyle,
      style.borderRightColor,
      { x: box.x + box.w - right, y: box.y, w: right, h: box.h },
    ],
    [
      bottom,
      style.borderBottomStyle,
      style.borderBottomColor,
      { x: box.x, y: box.y + box.h - bottom, w: box.w, h: bottom },
    ],
    [left, style.borderLeftStyle, style.borderLeftColor, { x: box.x, y: box.y, w: left, h: box.h }],
  ];
  for (const [width, kind, color, side] of sides) {
    if (!width || kind === 'none' || !isVisibleColor(color)) continue;
    ctx.fillStyle = color;
    ctx.fillRect(side.x, side.y, side.w, side.h);
  }
}

/** A positioned ::before/::after box, placed in its element's padding box. */
function paintPseudo(
  ctx: CanvasRenderingContext2D,
  element: Element,
  rect: DOMRect,
  style: CSSStyleDeclaration,
  which: '::before' | '::after'
) {
  const pseudo = getComputedStyle(element, which);
  if (pseudo.content === 'none' || pseudo.content === 'normal' || pseudo.display === 'none') return;
  if (pseudo.position !== 'absolute') return;
  const width = parseFloat(pseudo.width);
  const height = parseFloat(pseudo.height);
  if (!width || !height) return;
  const padLeft = rect.left + (parseFloat(style.borderLeftWidth) || 0);
  const padTop = rect.top + (parseFloat(style.borderTopWidth) || 0);
  const padRight = rect.right - (parseFloat(style.borderRightWidth) || 0);
  const padBottom = rect.bottom - (parseFloat(style.borderBottomWidth) || 0);
  const x =
    pseudo.left !== 'auto'
      ? padLeft + parseFloat(pseudo.left)
      : padRight - parseFloat(pseudo.right) - width;
  const y =
    pseudo.top !== 'auto'
      ? padTop + parseFloat(pseudo.top)
      : padBottom - parseFloat(pseudo.bottom) - height;
  // Only a translation is followed (`matrix(a, b, c, d, tx, ty)`).
  const matrix = /matrix\(([^)]+)\)/.exec(pseudo.transform)?.[1].split(',').map(Number);
  const tx = matrix?.[4] ?? 0;
  const ty = matrix?.[5] ?? 0;
  ctx.save();
  ctx.globalAlpha *= Number(pseudo.opacity);
  paintFrame(ctx, pseudo, { x: x + tx, y: y + ty, w: width, h: height });
  ctx.restore();
}

function transformText(text: string, transform: string) {
  if (transform === 'uppercase') return text.toUpperCase();
  if (transform === 'lowercase') return text.toLowerCase();
  if (transform === 'capitalize') return text.replace(/\b\p{L}/gu, (c) => c.toUpperCase());
  return text;
}

/**
 * Paints the page inside `region` (viewport CSS px) at `scale` device px per CSS px. Elements for
 * which `skip` returns true are left out with everything inside them.
 */
export async function paintRegion(
  region: Region,
  scale: number,
  skip?: (element: Element) => boolean
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(region.width * scale));
  canvas.height = Math.max(1, Math.round(region.height * scale));
  const ctx = canvas.getContext('2d')!;

  // The page's own background fills every pixel, so nothing read near the picture's edge (where
  // a fractional scale leaves a part-covered row) is empty, which the bend would stretch as black.
  let background = '';
  for (const el of [document.body, document.documentElement]) {
    const color = getComputedStyle(el).backgroundColor;
    if (isVisibleColor(color)) {
      background = color;
      break;
    }
  }
  ctx.fillStyle =
    background ||
    (getComputedStyle(document.documentElement).colorScheme.includes('dark') ? 'black' : 'white');
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.scale(scale, scale);
  ctx.translate(-region.left, -region.top);

  const intersects = (rect: DOMRect) =>
    rect.right > region.left &&
    rect.left < region.left + region.width &&
    rect.bottom > region.top &&
    rect.top < region.top + region.height;

  // Icons are drawn as images, so they are made ready first.
  const icons = new Map<Element, HTMLImageElement>();
  await Promise.all(
    Array.from(document.querySelectorAll('svg'))
      .filter((svg) => !svg.parentElement?.closest('svg'))
      .map(async (svg) => {
        const rect = svg.getBoundingClientRect();
        if (rect.width < 1 || rect.height < 1 || !intersects(rect)) return;
        const image = await svgImage(svg, rect);
        if (image) icons.set(svg, image);
      })
  );
  await document.fonts?.ready;

  const range = document.createRange();
  const deferred: { element: Element; opacity: number; z: number; order: number }[] = [];
  let order = 0;

  const paintText = (node: Text, style: CSSStyleDeclaration) => {
    const text = node.textContent ?? '';
    if (!text.trim()) return;
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ctx.fillStyle = style.webkitTextFillColor || style.color;
    ctx.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
    ctx.textBaseline = 'alphabetic';
    for (const word of text.matchAll(/\S+/g)) {
      range.setStart(node, word.index);
      range.setEnd(node, word.index + word[0].length);
      const rect = range.getClientRects()[0];
      if (!rect || !intersects(rect)) continue;
      const shown = transformText(word[0], style.textTransform);
      const ascent = ctx.measureText(shown).fontBoundingBoxAscent;
      ctx.fillText(shown, rect.left, rect.top + ascent);
    }
  };

  const walk = (element: Element, opacity: number, pinned = false) => {
    if (skip?.(element)) return;
    const style = getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden') return;
    const position = style.position;
    if (!pinned && element !== document.body && /fixed|sticky|absolute/.test(position)) {
      deferred.push({ element, opacity, z: parseInt(style.zIndex, 10) || 0, order: order++ });
      return;
    }
    const alpha = opacity * Number(style.opacity);
    if (alpha < 0.01) return;
    const rect = element.getBoundingClientRect();
    if (style.display !== 'contents' && !intersects(rect)) return;

    ctx.save();
    ctx.globalAlpha = alpha;
    const box = { x: rect.left, y: rect.top, w: rect.width, h: rect.height };
    if (style.display !== 'contents') paintFrame(ctx, style, box);

    const icon = icons.get(element);
    if (icon) {
      ctx.drawImage(icon, rect.left, rect.top, rect.width, rect.height);
      ctx.restore();
      return;
    }
    if (element instanceof SVGElement) {
      ctx.restore();
      return;
    }
    if (
      element instanceof HTMLImageElement &&
      element.complete &&
      element.naturalWidth &&
      // A picture from another origin would taint the canvas, which WebGL then can't read.
      (new URL(element.currentSrc || element.src, location.href).origin === location.origin ||
        element.crossOrigin !== null)
    ) {
      try {
        ctx.drawImage(element, rect.left, rect.top, rect.width, rect.height);
      } catch {
        // An image that can't be decoded is left out.
      }
    }

    paintPseudo(ctx, element, rect, style, '::before');
    if (style.overflow !== 'visible' && style.display !== 'contents') {
      ctx.beginPath();
      ctx.roundRect(box.x, box.y, box.w, box.h, radii(style, box));
      ctx.clip();
    }
    // A closed <details> shows only its summary; `content-visibility: hidden` shows nothing inside.
    const closed = element instanceof HTMLDetailsElement && !element.open;
    if (style.contentVisibility !== 'hidden') {
      for (const child of element.childNodes) {
        if (closed && !(child instanceof HTMLElement && child.tagName === 'SUMMARY')) continue;
        if (child instanceof Element) walk(child, alpha);
        else if (child.nodeType === Node.TEXT_NODE) paintText(child as Text, style);
      }
    }
    paintPseudo(ctx, element, rect, style, '::after');
    ctx.restore();
  };

  walk(document.body, 1);
  // Positioned boxes paint over the flow, in z-index order, and may hold more of their own.
  while (deferred.length) {
    deferred.sort((a, b) => a.z - b.z || a.order - b.order);
    const next = deferred.shift()!;
    walk(next.element, next.opacity, true);
  }

  return canvas;
}
