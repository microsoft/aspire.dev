// Shared WebGL "pixel field": domain-warped noise drawn on a low-resolution canvas, upscaled
// with `image-rendering: pixelated`, and quantised with an ordered (Bayer) dither into four
// Aspire purples. Used by the homepage footer banner and, more quietly, behind the hero.

import { MEDIA, matchesMedia } from '@utils/breakpoints';

export type PixelFieldPlacement = 'footer' | 'hero';

export interface PixelFieldOptions {
  placement: PixelFieldPlacement;
  /** Element whose text the shader redraws so the cursor's ripples can light it (footer only). */
  wordmark?: HTMLElement;
  /** Called after each frame is drawn. */
  onDraw?: () => void;
}

const VERTEX = `
  attribute vec2 a_pos;
  void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

const FRAGMENT = `
  precision highp float;
  uniform vec2 u_res;
  uniform float u_cell;
  uniform float u_time;
  uniform float u_strength;
  uniform float u_placement;
  uniform float u_hasText;
  uniform float u_heroCap;
  uniform vec3 u_tone[4];
  uniform vec3 u_ink[3];
  uniform vec2 u_mouse;
  uniform float u_mouseOn;
  uniform sampler2D u_text;

  float bayer4(vec2 c) {
    vec2 p = mod(floor(c), 4.0);
    int i = int(p.y * 4.0 + p.x);
    float m[16];
    m[0]=0.0;  m[1]=8.0;  m[2]=2.0;  m[3]=10.0;
    m[4]=12.0; m[5]=4.0;  m[6]=14.0; m[7]=6.0;
    m[8]=3.0;  m[9]=11.0; m[10]=1.0; m[11]=9.0;
    m[12]=15.0;m[13]=7.0; m[14]=13.0;m[15]=5.0;
    for (int k = 0; k < 16; k++) { if (k == i) return (m[k] + 0.5) / 16.0; }
    return 0.5;
  }

  float hash(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }

  float fbm(vec2 p) {
    float sum = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 5; i++) {
      sum += amp * noise(p);
      p = mat2(0.8, -0.6, 0.6, 0.8) * p * 2.02 + 7.3;
      amp *= 0.5;
    }
    return sum;
  }

  vec4 shade(float v, vec2 cell) {
    float level = floor(clamp(v, 0.0, 1.2) * 4.0 + bayer4(cell));
    if (level < 1.0) return vec4(0.0);
    vec3 col = level < 2.0 ? u_tone[0] : level < 3.0 ? u_tone[1] : level < 4.0 ? u_tone[2] : u_tone[3];
    return vec4(col, 1.0);
  }

  float cloud(vec2 px, float t) {
    vec2 p = px / 240.0 + vec2(-t * 0.02, t * 0.01);
    vec2 w = vec2(fbm(p + vec2(0.0, t * 0.03)), fbm(p + vec2(4.7, 1.9) - t * 0.025));
    return smoothstep(0.3, 0.8, fbm(p + 2.1 * w));
  }

  // Signed distance to an upward equilateral triangle (y-up), centred on its centroid.
  float sdTriangle(vec2 p, float r) {
    const float k = 1.7320508;
    p.x = abs(p.x) - r;
    p.y = p.y + r / k;
    if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
    p.x -= clamp(p.x, -2.0 * r, 0.0);
    return -length(p) * sign(p.y);
  }

  // Hero: hangs from the top edge, heavier toward the sides so the headline stays calm.
  vec4 hero(vec2 cell, vec2 px, vec2 size, float t) {
    float fromTop = (size.y - px.y) / size.y;
    float reach = 0.42 + 0.12 * noise(vec2(px.x / 180.0 + t * 0.04, 5.1));
    float sides = mix(0.12, 1.0, smoothstep(0.15, 0.7, abs(px.x / size.x * 2.0 - 1.0)));
    float v = cloud(px, t) * (1.0 - smoothstep(0.0, reach, fromTop)) * sides;
    // Capped to the faintest tone(s) (see u_heroCap) so the hero's own glow stays the focus.
    return shade(min(v * u_strength, u_heroCap), cell);
  }

  // Footer: rises from the bottom edge, heavier at both ends, and dithers out over its upper
  // half. The letters are drawn here too (from the text mask) so the cursor's ripples light them.
  vec4 footer(vec2 cell, vec2 px, vec2 size, float t) {
    float edge = 0.8 + 0.3 * noise(vec2(px.x / 160.0 + t * 0.04, 2.3));
    float sides = 0.65 + 0.35 * abs(px.x / size.x * 2.0 - 1.0);
    float v = cloud(px, t) * (1.0 - smoothstep(0.0, edge, px.y / size.y)) * sides;
    float boost = 0.0;
    if (u_mouseOn > 0.5) {
      // Rounding the distance softens the corners, like the logo's triangle.
      float d = sdTriangle(px - u_mouse, 38.0) - 10.0;
      float outside = max(d, 0.0);
      boost = exp(-outside / 70.0) * 0.55 + 0.3 * sin(d / 9.0 - t * 3.0) * exp(-outside / 140.0);
    }
    if (u_hasText > 0.5 && texture2D(u_text, gl_FragCoord.xy / u_res).a > 0.5) {
      float level = floor((0.8 + boost * 1.2) * 4.0 + bayer4(cell));
      return vec4(level >= 5.0 ? u_ink[2] : level >= 4.0 ? u_ink[1] : u_ink[0], 1.0);
    }
    float topFade = 1.0 - smoothstep(size.y * 0.45, size.y, px.y);
    return shade((v + boost) * topFade * u_strength, cell);
  }

  void main() {
    vec2 cell = gl_FragCoord.xy;
    vec2 px = cell * u_cell;
    vec2 size = u_res * u_cell;
    gl_FragColor = u_placement > 0.5 ? hero(cell, px, size, u_time) : footer(cell, px, size, u_time);
  }
`;

// CSS px per dither cell. Mobile type is small enough that 4px cells turn letters blocky and
// muddy their contrast, so phones get a finer grid.
const cellSize = () => (matchesMedia(MEDIA.mobile) ? 2 : 4);
const FRAME_MS = 1000 / 24;

function toRgb(probe: CanvasRenderingContext2D, value: string): [number, number, number] {
  probe.clearRect(0, 0, 1, 1);
  // Reset first: an unparsable value leaves fillStyle unchanged, so this makes it read as black.
  probe.fillStyle = 'transparent';
  probe.fillStyle = value.trim() || 'transparent';
  probe.fillRect(0, 0, 1, 1);
  const d = probe.getImageData(0, 0, 1, 1).data;
  return [d[0] / 255, d[1] / 255, d[2] / 255];
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn('[pixel-field]', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Draws the field into the `<canvas>` inside `root`, sized to `root`. Returns a disposer, or
 * `undefined` when WebGL is unavailable (callers keep their non-WebGL fallback).
 */
export function mountPixelField(
  root: HTMLElement,
  { placement, wordmark, onDraw }: PixelFieldOptions
): (() => void) | undefined {
  const canvas = root.querySelector('canvas');
  const gl = canvas?.getContext('webgl', { alpha: true, antialias: false });
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const textCanvas = document.createElement('canvas');
  const textCtx = textCanvas.getContext('2d');
  if (!canvas || !gl || !probe || !textCtx) return;

  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!vs || !fs || !program) return;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, 'a_pos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const uRes = uniform('u_res');
  const uTime = uniform('u_time');
  const uStrength = uniform('u_strength');
  const uMouse = uniform('u_mouse');
  const uMouseOn = uniform('u_mouseOn');
  const uHasText = uniform('u_hasText');
  const uCell = uniform('u_cell');
  let cell = cellSize();
  gl.uniform1f(uniform('u_placement'), placement === 'hero' ? 1 : 0);
  gl.uniform1i(uniform('u_text'), 0);

  const applyTheme = () => {
    const styles = getComputedStyle(document.documentElement);
    const dark = document.documentElement.dataset.theme !== 'light';
    const tones = dark
      ? ['--aspire-purple-900', '--aspire-purple-800', '--aspire-purple-700', '--aspire-purple-600']
      : [
          '--aspire-purple-100',
          '--aspire-purple-200',
          '--aspire-purple-300',
          '--aspire-purple-500',
        ];
    // The hero only ever uses the faintest tone; in dark mode even 900 reads too strongly.
    if (placement === 'hero' && dark) tones[0] = '--aspire-purple-950';
    gl.uniform3fv(
      uniform('u_tone'),
      tones.flatMap((name) => toRgb(probe, styles.getPropertyValue(name)))
    );
    // The letters have their own ink (matching the CSS fallback) so they keep contrast in light
    // mode, where the field's tones are pale; the ripple highlight is lighter in both themes.
    gl.uniform3fv(
      uniform('u_ink'),
      ['--aspire-purple-700', '--aspire-purple-600', '--aspire-purple-400'].flatMap((name) =>
        toRgb(probe, styles.getPropertyValue(name))
      )
    );
    const base = dark ? 0.95 : 0.85;
    gl.uniform1f(uStrength, placement === 'hero' ? base * (dark ? 0.45 : 0.55) : base);
    // Shade levels are quarters: dark mode's second tone is already saturated, so it keeps one.
    gl.uniform1f(uniform('u_heroCap'), dark ? 0.24 : 0.49);
  };

  // Rasterises the wordmark at cell resolution so the shader can draw (and ripple) the letters.
  const buildTextMask = () => {
    if (!wordmark) return;
    const cs = getComputedStyle(wordmark);
    const fontSize = parseFloat(cs.fontSize);
    const rootRect = root.getBoundingClientRect();
    const wordRect = wordmark.getBoundingClientRect();
    textCanvas.width = canvas.width;
    textCanvas.height = canvas.height;
    textCtx.clearRect(0, 0, textCanvas.width, textCanvas.height);
    textCtx.font = `${cs.fontWeight} ${fontSize / cell}px ${cs.fontFamily}`;
    textCtx.letterSpacing = `${parseFloat(cs.letterSpacing) / cell}px`;
    textCtx.textBaseline = 'alphabetic';
    // Only the mask's alpha is read, so the default (opaque) fillStyle is enough.
    const text = wordmark.textContent?.trim() ?? '';
    const metrics = textCtx.measureText(text);
    const ascent = metrics.fontBoundingBoxAscent * cell;
    const descent = metrics.fontBoundingBoxDescent * cell;
    // The canvas is bottom-anchored and may overhang the field's top by a partial cell.
    const canvasTop = rootRect.height - canvas.height * cell;
    const baseline =
      wordRect.top -
      rootRect.top +
      parseFloat(cs.paddingTop) +
      (fontSize - ascent - descent) / 2 +
      ascent;
    const left = wordRect.left - rootRect.left + parseFloat(cs.paddingLeft);
    textCtx.fillText(text, left / cell, (baseline - canvasTop) / cell);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, textCanvas);
    gl.uniform1f(uHasText, 1);
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const t0 = performance.now() - Math.random() * 60000;
  let raf = 0;
  let last = 0;
  let onScreen = false;
  let sized = '';

  const visible = () => onScreen && !document.hidden && root.clientWidth > 0;

  const resize = () => {
    cell = cellSize();
    const cw = Math.ceil(root.clientWidth / cell);
    const ch = Math.ceil(root.clientHeight / cell);
    if (!cw || !ch) return false;
    // Track size per mount, not via canvas.width: a remount reuses the sized canvas
    // with a fresh program whose u_res would otherwise stay at 0.
    if (sized !== `${cw}x${ch}@${cell}`) {
      sized = `${cw}x${ch}@${cell}`;
      gl.uniform1f(uCell, cell);
      canvas.width = cw;
      canvas.height = ch;
      canvas.style.width = `${cw * cell}px`;
      canvas.style.height = `${ch * cell}px`;
      gl.viewport(0, 0, cw, ch);
      gl.uniform2f(uRes, cw, ch);
      buildTextMask();
    }
    return true;
  };

  const draw = (now: number) => {
    gl.uniform1f(uTime, (now - t0) / 1000);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.classList.add('is-ready');
    onDraw?.();
  };

  const redraw = () => {
    if (visible()) draw(reduceMotion.matches ? t0 + 20000 : performance.now());
  };

  const tick = (now: number) => {
    raf = 0;
    if (!visible() || reduceMotion.matches) return;
    if (now - last >= FRAME_MS) {
      last = now;
      draw(now);
    }
    raf = requestAnimationFrame(tick);
  };

  const update = () => {
    // Cancel up front so a reduced-motion switch mid-animation actually stops the loop.
    if (raf && (reduceMotion.matches || !visible())) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    if (!visible() || !resize()) return;
    if (reduceMotion.matches) {
      draw(t0 + 20000);
    } else if (!raf) {
      raf = requestAnimationFrame(tick);
    }
  };

  const onPointerMove = (event: PointerEvent) => {
    const rect = root.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const inside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;
    gl.uniform1f(uMouseOn, inside ? 1 : 0);
    // Shader space is y-up from the canvas's bottom edge, which sits on the field's bottom edge.
    if (inside) gl.uniform2f(uMouse, x, rect.height - y);
  };

  applyTheme();
  void document.fonts?.ready.then(() => {
    if (sized) buildTextMask();
    redraw();
  });

  const resizeObserver = new ResizeObserver(update);
  resizeObserver.observe(root);
  const intersectionObserver = new IntersectionObserver((entries) => {
    onScreen = entries.some((entry) => entry.isIntersecting);
    update();
  });
  intersectionObserver.observe(root);
  const themeObserver = new MutationObserver(() => {
    applyTheme();
    redraw();
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  if (placement === 'footer') {
    window.addEventListener('pointermove', onPointerMove, { passive: true });
  }
  document.addEventListener('visibilitychange', update);
  reduceMotion.addEventListener('change', update);

  return () => {
    if (raf) cancelAnimationFrame(raf);
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    themeObserver.disconnect();
    window.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('visibilitychange', update);
    reduceMotion.removeEventListener('change', update);
    gl.deleteTexture(texture);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
  };
}

/**
 * Mounts a field on every element matching `selector`, remounting across ClientRouter
 * navigations and disposing before each swap.
 */
export function bindPixelFields(
  selector: string,
  mount: (element: HTMLElement) => (() => void) | undefined
) {
  let disposers: (() => void)[] = [];
  const teardown = () => {
    disposers.forEach((dispose) => dispose());
    disposers = [];
  };
  const setup = () => {
    teardown();
    document.querySelectorAll<HTMLElement>(selector).forEach((element) => {
      const dispose = mount(element);
      if (dispose) disposers.push(dispose);
    });
  };
  setup();
  document.addEventListener('astro:page-load', setup);
  document.addEventListener('astro:before-swap', teardown);
}
