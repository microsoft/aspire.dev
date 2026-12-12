import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import { expect, test } from 'vitest';
import { docsPagePathname, remarkLlmsTxtContext } from '../../config/remark-llms-txt-context.mjs';

const docs = 'D:\\repo\\src\\frontend\\src\\content\\docs';

test('maps docs source files to page pathnames, skipping partials', () => {
  expect(docsPagePathname(`${docs}\\get-started\\first-app.mdx`)).toBe('/get-started/first-app/');
  expect(docsPagePathname(`${docs}/dashboard/index.mdx`)).toBe('/dashboard/');
  expect(docsPagePathname(`${docs}/index.mdx`)).toBe('/');
  expect(docsPagePathname(`${docs}/reference/cli/includes/table.md`)).toBeUndefined();
  expect(docsPagePathname('D:/repo/README.md')).toBeUndefined();
});

test('appends a hidden Source line and resolves page-relative links', async () => {
  const processor = await createMarkdownProcessor({ remarkPlugins: [remarkLlmsTxtContext] });
  const { code } = await processor.render(
    '[Connect](../redis-connect/) [Abs](/docs/) [Here](#x) [Ext](https://redis.io)',
    {
      fileURL: new URL(
        'file:///D:/repo/src/content/docs/integrations/caching/redis/redis-host.mdx'
      ),
    }
  );
  expect(code).toMatch(
    /<p hidden style="display:none" data-pagefind-ignore="">Source: <a href="https:\/\/aspire\.dev\/integrations\/caching\/redis\/redis-host\/">[^<]+<\/a><\/p>$/
  );
  expect(code).toContain('href="/integrations/caching/redis/redis-connect/"');
  expect(code).toContain('href="/docs/"');
  expect(code).toContain('href="/integrations/caching/redis/redis-host/#x"');
  expect(code).toContain('href="https://redis.io"');
});
