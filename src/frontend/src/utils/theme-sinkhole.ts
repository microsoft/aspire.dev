/**
 * The theme change's sinkhole. The page around the pressed control is drawn in towards it as if
 * by gravity, softening and darkening; the theme turns at the deepest point; then the new theme
 * springs back out past flat, and a ripple with a colour seam runs out of the point.
 *
 * The area around the control is painted into a picture (paint-region) and bent on the GPU by a
 * WebGL2 shader drawn over it. The picture shows only where the page moves: everywhere else, and
 * before and after, the live page is what is seen. The theme turns inside a View Transition whose
 * new view is revealed by a wave (styled in ThemeTransition.astro); the picture is painted again in
 * the new theme so the new page is what springs back out.
 *
 * Loaded on the first theme change. Without WebGL2 the theme turns behind the wave alone.
 */
import { paintRegion, warmPainter, type Region } from './paint-region';

type Point = { x: number; y: number };
type ViewTransitionLike = {
  ready: Promise<void>;
  finished: Promise<void>;
  skipTransition: () => void;
};

/** Timings in ms. */
const TIME = { gather: 480, ripple: 950, release: 1150 };
/** The pull lets go past flat (the page is pushed back out) and settles. */
const LET_GO = { omega: (2 * Math.PI) / 0.62, zeta: 0.34 };

const VERTEX = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uPage;
uniform vec2 uSize;     // the picture, CSS px
uniform vec2 uPoint;    // the sinkhole, CSS px from the picture's top left
uniform float uReach;   // where the pull is strongest, CSS px from the point
uniform float uDpr;
uniform float uPull;    // how far the page is drawn in at uReach, CSS px (negative: pushed out)
uniform float uHaze;    // blur of the ring around the point, CSS px
uniform float uDusk;    // 0..1, how dark the sinkhole is
uniform float uFront;   // the ripple's crest, CSS px from the point
uniform float uSwell;   // how far the crest pushes the page, CSS px
uniform float uSplit;   // how far apart the colours are read at the crest, CSS px

vec4 page(vec2 p, float lod) {
  return textureLod(uPage, clamp(p / uSize, vec2(0.0), vec2(1.0)), lod);
}

// Sixteen reads on a spiral around p: a soft blur of radius r.
vec4 soft(vec2 p, float r) {
  if (r < 0.4) return page(p, 0.0);
  float lod = max(0.0, log2(r * uDpr / 4.0));
  vec4 sum = page(p, lod);
  for (int i = 1; i < 16; i++) {
    float f = float(i);
    float a = f * 2.39996;
    sum += page(p + vec2(cos(a), sin(a)) * sqrt(f / 16.0) * r, lod);
  }
  return sum / 16.0;
}

void main() {
  vec2 p = vUv * uSize;
  vec2 d = p - uPoint;
  float dist = length(d);
  vec2 dir = dist > 0.001 ? d / dist : vec2(0.0);

  // Nothing moves at the picture's edges, so it meets the live page without a seam.
  float edge = min(min(p.x, uSize.x - p.x), min(p.y, uSize.y - p.y));
  float within = smoothstep(0.0, 48.0, edge) * (1.0 - smoothstep(1.5 * uReach, 2.4 * uReach, dist));

  // Gravity: every pixel reads the page further out, so what is around the point falls in.
  float fall = (dist / uReach) * exp(1.0 - dist / uReach);
  vec2 move = dir * fall * uPull;
  float blur = uHaze * smoothstep(0.15 * uReach, 0.7 * uReach, dist);

  // The ripple: a crest that pushes the page out and a softer trough behind that pulls it back.
  float width = max(uReach * 0.22, 1.0);
  float u = (dist - uFront) / width;
  float crest = exp(-u * u);
  float trough = exp(-pow(abs((u + 2.6) / 1.4), 2.0));
  move -= dir * (crest - 0.35 * trough) * uSwell;
  blur += abs(uSwell) * 0.35 * exp(-pow(abs((u * 0.5 + 0.2) / 0.9), 2.0));

  move *= within;
  blur *= within;
  float shade = uDusk * (1.0 - smoothstep(0.0, 1.1 * uReach, dist)) * within;

  // The picture shows only where it differs from the page under it.
  float shown = clamp(smoothstep(0.15, 1.0, length(move) + blur) + shade * 4.0, 0.0, 1.0);
  if (shown <= 0.0) {
    outColor = vec4(0.0);
    return;
  }

  vec2 at = p + move;
  vec4 col = soft(at, blur);
  float split = crest * uSplit * within;
  if (split > 0.3) {
    float lod = max(0.0, log2(blur * uDpr / 4.0));
    col.r = page(at + dir * split, lod).r;
    col.b = page(at - dir * split, lod).b;
  }
  // The well darkens towards a deep Aspire purple.
  col.rgb = mix(col.rgb, vec3(0.06, 0.04, 0.14), shade * 0.65);
  outColor = vec4(col.rgb * shown, shown);
}`;

type Lens = {
  canvas: HTMLCanvasElement;
  draw: (state: {
    pull: number;
    haze: number;
    dusk: number;
    front: number;
    swell: number;
    split: number;
  }) => void;
  upload: (picture: HTMLCanvasElement) => void;
  dispose: () => void;
};

function createLens(region: Region, point: Point, reach: number, dpr: number): Lens | null {
  const canvas = document.createElement('canvas');
  canvas.className = 'aspire-theme-sink';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = Math.round(region.width * dpr);
  canvas.height = Math.round(region.height * dpr);
  Object.assign(canvas.style, {
    left: `${region.left}px`,
    top: `${region.top}px`,
    width: `${region.width}px`,
    height: `${region.height}px`,
  });
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
  });
  if (!gl) return null;

  const shader = (type: number, source: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.bindAttribLocation(program, 0, 'aPos');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const at = (name: string) => gl.getUniformLocation(program, name);
  const u = {
    size: at('uSize'),
    point: at('uPoint'),
    reach: at('uReach'),
    dpr: at('uDpr'),
    pull: at('uPull'),
    haze: at('uHaze'),
    dusk: at('uDusk'),
    front: at('uFront'),
    swell: at('uSwell'),
    split: at('uSplit'),
  };
  gl.uniform1i(at('uPage'), 0);
  gl.uniform2f(u.size, region.width, region.height);
  gl.uniform2f(u.point, point.x - region.left, point.y - region.top);
  gl.uniform1f(u.reach, reach);
  gl.uniform1f(u.dpr, dpr);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.disable(gl.BLEND);

  return {
    canvas,
    upload(picture) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
      gl.generateMipmap(gl.TEXTURE_2D);
    },
    draw({ pull, haze, dusk, front, swell, split }) {
      gl.uniform1f(u.pull, pull);
      gl.uniform1f(u.haze, haze);
      gl.uniform1f(u.dusk, dusk);
      gl.uniform1f(u.front, front);
      gl.uniform1f(u.swell, swell);
      gl.uniform1f(u.split, split);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      canvas.remove();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function removeAll(selector: string) {
  for (const el of document.querySelectorAll(selector)) el.remove();
}

function addBand() {
  const band = document.createElement('div');
  band.className = 'aspire-theme-band';
  band.setAttribute('aria-hidden', 'true');
  document.body.append(band);
}

let stopCurrent: (() => void) | undefined;

/** Fetches what the first sinkhole needs (icon sprites) ahead of it. */
export function warmThemeSink() {
  warmPainter();
}

/** Ends whatever sinkhole is running at once, leaving the page as it is. */
export function stopThemeSink() {
  stopCurrent?.();
}

/**
 * Turns the theme through the sinkhole around `origin` (viewport CSS px). `change` applies the
 * theme; it is called exactly once, at the deepest point of the pull, or at once if stopped.
 */
export async function sinkTheme({
  origin,
  to,
  change,
}: {
  origin: Point;
  to: 'light' | 'dark';
  change: () => void;
}) {
  stopThemeSink();

  const root = document.documentElement;
  const width = innerWidth;
  const height = innerHeight;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const reach = Math.min(180, Math.max(120, Math.min(width, height) * 0.17));
  const radius = reach * 2.4;
  const left = Math.max(0, Math.floor(origin.x - radius));
  const top = Math.max(0, Math.floor(origin.y - radius));
  const region: Region = {
    left,
    top,
    width: Math.min(width, Math.ceil(origin.x + radius)) - left,
    height: Math.min(height, Math.ceil(origin.y + radius)) - top,
  };
  const farthest = Math.hypot(
    Math.max(origin.x, width - origin.x),
    Math.max(origin.y, height - origin.y)
  );

  let changed = false;
  let stopped = false;
  let frame = 0;
  let transition: ViewTransitionLike | undefined;
  let lens: Lens | null = null;
  const turnTheme = () => {
    if (changed) return;
    changed = true;
    change();
  };
  const finish = () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    turnTheme();
    transition?.skipTransition();
    lens?.dispose();
    removeAll('.aspire-theme-band');
    delete root.dataset.aspireThemeTransition;
    if (stopCurrent === finish) stopCurrent = undefined;
  };
  stopCurrent = finish;

  root.style.setProperty('--aspire-theme-origin-x', `${origin.x}px`);
  root.style.setProperty('--aspire-theme-origin-y', `${origin.y}px`);
  root.style.setProperty(
    '--aspire-theme-wave-end',
    `${Math.ceil(farthest + Math.max(width, height) * 0.3)}px`
  );
  root.dataset.aspireThemeTransition = to;

  const skipOwn = (el: Element) => el.classList.contains('aspire-theme-sink');
  // Paints the picture into the lens; if that fails the theme still turns, without the bend.
  const paint = async () => {
    try {
      lens?.upload(await paintRegion(region, dpr, skipOwn));
    } catch {
      lens?.dispose();
      lens = null;
    }
  };
  lens = createLens(region, origin, reach, dpr);
  if (lens) {
    await paint();
    if (stopped) return;
    if (lens) document.body.append(lens.canvas);
  }

  // The pull, the ripple and the haze, drawn on each frame.
  const depth = reach * 0.55;
  const state = { pull: 0, haze: 0, dusk: 0, front: 0, swell: 0, split: 0 };
  const spring = { x: 1, v: 0 };
  let releasing = false;
  let start = performance.now();
  let last = start;

  const release = () => {
    if (stopped) return;
    releasing = true;
    start = last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const turn = () => {
    const update = async () => {
      turnTheme();
      addBand();
      // The new page is what springs back out: the picture is painted again, in the new theme.
      if (lens && !stopped) {
        await paint();
        lens?.draw(state);
      }
    };
    const startViewTransition = (
      document as Document & {
        startViewTransition?: (update: () => Promise<void>) => ViewTransitionLike;
      }
    ).startViewTransition;
    if (!startViewTransition) {
      void update().then(release);
      return;
    }
    try {
      const current = startViewTransition.call(document, update);
      transition = current;
      current.ready.then(release, release);
      void current.finished
        .catch(() => undefined)
        .then(() => {
          if (transition === current) {
            transition = undefined;
            removeAll('.aspire-theme-band');
          }
        });
    } catch {
      void update().then(release);
    }
  };

  function tick(now: number) {
    if (stopped) return;
    const t = now - start;
    if (!releasing) {
      // Like a fall: slow to start, quicker as it goes.
      const p = Math.min(1, t / TIME.gather);
      const amount = p * p * (1.6 - 0.6 * p);
      state.pull = depth * amount;
      state.haze = 7 * amount;
      state.dusk = amount;
      lens?.draw(state);
      if (p >= 1) {
        turn();
        return;
      }
    } else {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      const { omega, zeta } = LET_GO;
      spring.v += (-omega * omega * spring.x - 2 * zeta * omega * spring.v) * dt;
      spring.x += spring.v * dt;
      state.pull = depth * spring.x;
      state.haze = 7 * Math.max(0, spring.x);
      state.dusk = Math.max(0, spring.x);

      // The crest runs out as 1 − (1 − k)^2.4 and fades as (1 − k)^1.2.
      const k = Math.min(1, t / TIME.ripple);
      state.front = radius * 1.1 * (1 - (1 - k) ** 2.4);
      state.swell = reach * 0.16 * (1 - k) ** 1.2 * smoothstep(0, 0.06, k);
      state.split = 4 * (1 - k);
      lens?.draw(state);

      if (t >= TIME.release) {
        finish();
        return;
      }
    }
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
}
