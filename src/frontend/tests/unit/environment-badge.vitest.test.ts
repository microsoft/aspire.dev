import { afterEach, describe, expect, test, vi } from 'vitest';
import { select } from 'hast-util-select';
import rehypeParse from 'rehype-parse';
import { unified } from 'unified';

import EnvironmentBadge from '@components/EnvironmentBadge.astro';
import { renderComponent } from './astro-test-utils';

afterEach(() => vi.unstubAllEnvs());

async function renderBadge() {
  const html = await renderComponent(EnvironmentBadge);
  return { html, tree: unified().use(rehypeParse).parse(html) };
}

describe('Floating environment badge', () => {
  test.each([
    { dev: true, value: undefined, expected: 'localhost' },
    { dev: false, value: undefined, expected: undefined },
    { dev: true, value: '', expected: undefined },
    { dev: false, value: '', expected: undefined },
    { dev: true, value: '   ', expected: undefined },
    { dev: false, value: '   ', expected: undefined },
    { dev: true, value: 'test', expected: 'test' },
    { dev: false, value: 'staging', expected: 'staging' },
    { dev: false, value: ' release/13.6 ', expected: 'release/13.6' },
  ])('renders $expected with DEV=$dev and value=$value', async ({ dev, value, expected }) => {
    vi.stubEnv('DEV', dev);
    vi.stubEnv('PUBLIC_ENVIRONMENT_BADGE', value);

    const { tree } = await renderBadge();
    const badge = select('aspire-environment-badge .sl-badge', tree);
    if (expected) {
      expect(badge?.properties.className).toEqual(
        expect.arrayContaining(['sl-badge', 'tip', 'small'])
      );
      expect(badge?.children).toMatchObject([{ type: 'text', value: expected }]);
    } else {
      expect(select('aspire-environment-badge', tree)).toBeUndefined();
    }
  });

  test('escapes the configured value rather than rendering HTML', async () => {
    vi.stubEnv('PUBLIC_ENVIRONMENT_BADGE', '<img src=x onerror=alert(1)>');

    const { html, tree } = await renderBadge();
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(select('aspire-environment-badge .sl-badge', tree)?.children).toMatchObject([
      { type: 'text', value: '<img src=x onerror=alert(1)>' },
    ]);
  });

});
