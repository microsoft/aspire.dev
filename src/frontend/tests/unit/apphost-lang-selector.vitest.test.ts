import { afterEach, describe, expect, test, vi } from 'vitest';
import { select, selectAll } from 'hast-util-select';
import rehypeParse from 'rehype-parse';
import { unified } from 'unified';

import Header from '@components/starlight/Header.astro';
import { setAppHostLanguage } from '@components/apphost-lang-selector';
import { renderComponent } from './astro-test-utils';

afterEach(() => vi.unstubAllGlobals());

async function renderHeader(hasSidebar: boolean, requestUrl?: string) {
  const t = Object.assign((key: string) => key, { dir: (): 'ltr' => 'ltr', all: () => ({}) });
  const starlightRoute = {
    siteTitle: 'Aspire',
    siteTitleHref: '/',
    editUrl: '',
    hasSidebar,
    entry: { id: 'test', slug: 'test', filePath: 'test.mdx', data: {} },
  };
  const html = await renderComponent(Header, { locals: { t, starlightRoute }, requestUrl });
  return unified().use(rehypeParse).parse(html);
}

describe('Header AppHost language selector', () => {
  test('renders on docs pages with every AppHost language', async () => {
    const tree = await renderHeader(true);
    expect(select('.title-wrapper [data-apphost-lang-select]', tree)).toBeDefined();
    expect(
      selectAll('#apphost-lang-select option', tree).map((option) => option.properties.value)
    ).toEqual(['typescript', 'csharp', 'go']);
  });

  test.each([
    ['pages without a docs sidebar', false, undefined],
    ['language-scoped API reference routes', true, 'https://aspire.dev/reference/api/csharp/'],
  ])('is omitted on %s', async (_name, hasSidebar, requestUrl) => {
    expect(
      select('[data-apphost-lang-select]', await renderHeader(hasSidebar, requestUrl))
    ).toBeUndefined();
  });
});

describe('setAppHostLanguage', () => {
  test('persists the choice and switches in-page tabs, pivots, and listeners', () => {
    const storage = new Map<string, string>();
    const switchTab = vi.fn();
    const pivotClick = vi.fn();
    const tabs = ['TypeScript', 'C#', 'Go'].map((textContent) => ({ textContent }));
    const html = { dataset: {} as Record<string, string> };
    const events: string[] = [];
    let location = new URL('https://aspire.dev/fundamentals/service-discovery/?keep=1#how');
    const replaceState = vi.fn((_state: unknown, _unused: string, url: URL) => (location = url));
    const queries: string[] = [];

    vi.stubGlobal('localStorage', {
      setItem: (key: string, value: string) => storage.set(key, value),
    });
    vi.stubGlobal('document', {
      documentElement: html,
      querySelectorAll: (query: string) =>
        query.startsWith('starlight-tabs') ? [{ tabs, switchTab }] : [],
      querySelector: (query: string) => {
        queries.push(query);
        return { click: pivotClick };
      },
      getElementById: () => null,
      dispatchEvent: (event: CustomEvent) => events.push(`${event.type}:${event.detail}`),
    });
    vi.stubGlobal('window', {
      location: {
        get href() {
          return location.href;
        },
      },
      history: { state: { index: 1 }, replaceState },
      requestAnimationFrame: (callback: () => void) => callback(),
    });

    setAppHostLanguage('csharp');

    expect(storage.get('aspire-lang')).toBe('csharp');
    expect(storage.get('starlight-synced-tabs__aspire-lang')).toBe('C#');
    expect(html.dataset.apphostLang).toBe('csharp');
    expect(location.search).toBe('?keep=1&aspire-lang=csharp');
    expect(location.hash).toBe('#how');
    expect(replaceState.mock.calls[0][0]).toEqual({ index: 1 });
    expect(switchTab).toHaveBeenCalledExactlyOnceWith(tabs[1], 1, false);
    expect(queries[0]).toContain('[data-pivot-option="csharp"]');
    expect(pivotClick).toHaveBeenCalledOnce();
    expect(events).toEqual(['aspire:apphost-lang-change:csharp']);
  });
});
