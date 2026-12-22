import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

/**
 * Design token guardrails.
 *
 * Every color the site paints must come from src/styles/aspire-brand.css.
 * Components and stylesheets reference tokens (`var(--aspire-*)`, or the
 * Starlight bridge `var(--sl-color-*)`) and derive variants with
 * `color-mix()` instead of introducing new literals.
 */

const frontendRoot = fileURLToPath(new URL('../../', import.meta.url));
const srcRoot = join(frontendRoot, 'src');
const tokenFile = 'src/styles/aspire-brand.css';

const excludedDirs = new Set(['assets', 'content', 'data']);
const scannedExtensions = /\.(?:css|astro|ts|tsx|js|mjs)$/;

/**
 * Files that legitimately need concrete color values. Keep this list short
 * and justified; prefer tokens everywhere else.
 */
const allowedFiles: Record<string, string> = {
  [tokenFile]: 'Defines the tokens.',
};

/**
 * Individual literals that are not paint colors (for example hex-like URL
 * fragments) or are third-party brand marks that must not be re-themed.
 */
const allowedLiterals: Record<string, string[]> = {
  // YouTube's brand play-button red must not be re-themed.
  'src/components/YouTubeEmbed.astro': ['#f00'],
};

const hexPattern = /(?<![\w&/%-])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/g;
const functionPattern = /\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\(\s*[\d.]/g;

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return listFiles(path);
    return scannedExtensions.test(name) ? [path] : [];
  });
}

function stripComments(source: string): string {
  // Replace comments with same-length whitespace so line numbers stay correct.
  const blank = (match: string) => match.replace(/[^\n]/g, ' ');
  return source
    .replace(/\/\*[\s\S]*?\*\//g, blank)
    .replace(/<!--[\s\S]*?-->/g, blank)
    .replace(/^\s*\/\/.*$/gm, blank);
}

export function findColorLiterals(source: string): { line: number; literal: string }[] {
  const code = stripComments(source);
  const results: { line: number; literal: string }[] = [];
  for (const pattern of [hexPattern, functionPattern]) {
    for (const match of code.matchAll(pattern)) {
      const index = match.index ?? 0;
      const line = code.slice(0, index).split('\n').length;
      const end = code.indexOf(')', index);
      const literal =
        pattern === functionPattern && end !== -1 ? code.slice(index, end + 1) : match[0];
      results.push({ line, literal: literal.replace(/\s+/g, ' ') });
    }
  }
  return results.sort((a, b) => a.line - b.line);
}

describe('design tokens', () => {
  test('raw color literals only appear in the token file', () => {
    const violations: string[] = [];

    const scanned = readdirSync(srcRoot).flatMap((name) => {
      const path = join(srcRoot, name);
      if (statSync(path).isDirectory()) return excludedDirs.has(name) ? [] : listFiles(path);
      return scannedExtensions.test(name) ? [path] : [];
    });

    for (const file of scanned) {
      const rel = relative(frontendRoot, file).split(sep).join('/');
      if (allowedFiles[rel]) continue;
      const allowed = new Set((allowedLiterals[rel] ?? []).map((value) => value.toLowerCase()));
      for (const { line, literal } of findColorLiterals(readFileSync(file, 'utf8'))) {
        if (!allowed.has(literal.toLowerCase())) violations.push(`${rel}:${line} ${literal}`);
      }
    }

    expect(
      violations,
      `Use tokens from ${tokenFile} (or color-mix() with them) instead of raw colors:\n${violations.join('\n')}`
    ).toEqual([]);
  });

  test('scanner ignores comments, entities, and URL fragments', () => {
    const source = [
      '/* #ffffff in a comment */',
      '// rgb(0 0 0) in a line comment',
      '<!-- #000 -->',
      '<a href="/docs/#add">&#123;</a>',
      '.x { color: #7455dd; background: rgb(1 2 3 / 50%); }',
    ].join('\n');

    expect(findColorLiterals(source)).toEqual([
      { line: 5, literal: '#7455dd' },
      { line: 5, literal: 'rgb(1 2 3 / 50%)' },
    ]);
  });

  describe.each(['dark', 'light'] as const)('%s theme contrast', (theme) => {
    const tokens = resolveThemeTokens(theme);

    test.each([
      ['--aspire-text', '--aspire-surface-page', 4.5],
      ['--aspire-text', '--aspire-surface-sunken', 4.5],
      ['--aspire-text', '--aspire-surface-raised', 4.5],
      ['--aspire-text-muted', '--aspire-surface-page', 4.5],
      ['--aspire-text-muted', '--aspire-surface-raised', 4.5],
      ['--aspire-text-subtle', '--aspire-surface-page', 4.5],
      ['--aspire-accent-text', '--aspire-surface-page', 4.5],
      ['--aspire-accent-high', '--aspire-accent-low', 4.5],
      ['--aspire-action-primary-text', '--aspire-action-primary', 4.5],
      ['--aspire-text-on-accent', '--aspire-accent', 4.5],
      // Non-text UI (focus rings, selected indicators) needs 3:1.
      ['--aspire-accent', '--aspire-surface-page', 3],
    ])('%s on %s meets %s:1', (foreground, background, minimum) => {
      expect(contrast(tokens[foreground], tokens[background])).toBeGreaterThanOrEqual(minimum);
    });

    test('muted text stays more prominent than subtle text', () => {
      const page = tokens['--aspire-surface-page'];
      expect(contrast(tokens['--aspire-text-muted'], page)).toBeGreaterThan(
        contrast(tokens['--aspire-text-subtle'], page)
      );
    });
  });
});

/** Resolves every custom property in the token file to a hex value for a theme. */
function resolveThemeTokens(theme: 'dark' | 'light'): Record<string, string> {
  const css = readFileSync(join(frontendRoot, tokenFile), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const block = (selector: string) => {
    const start = css.indexOf(`${selector} {`);
    return css.slice(start, css.indexOf('\n}', start));
  };
  const declarations = (source: string) =>
    Object.fromEntries(
      [...source.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()])
    );
  const raw = {
    ...declarations(block(':root')),
    ...(theme === 'light' ? declarations(block(":root[data-theme='light']")) : {}),
  };

  const resolve = (value: string, depth = 0): string => {
    const reference = /^var\((--[\w-]+)\)$/.exec(value);
    return reference && depth < 10 ? resolve(raw[reference[1]] ?? '', depth + 1) : value;
  };
  return Object.fromEntries(
    Object.keys(raw)
      .map((name) => [name, resolve(raw[name])] as const)
      .filter(([, value]) => /^#[0-9a-f]{6}$/i.test(value))
  );
}

function contrast(foreground: string | undefined, background: string | undefined): number {
  expect(foreground, 'foreground resolves to a hex color').toMatch(/^#[0-9a-f]{6}$/i);
  expect(background, 'background resolves to a hex color').toMatch(/^#[0-9a-f]{6}$/i);
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
      return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [light, dark] = [luminance(foreground!), luminance(background!)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}
