// Adds context to docs pages for the Markdown that `starlight-llms-txt`
// generates (`llms-full.txt` is indexed by `aspire docs` in the Aspire CLI):
//   - a hidden `Source: <url>` paragraph at the end of each page, so pages in
//     llms*.txt can be keyed and cited by URL instead of by title;
//   - page-relative links (`../x/`, `#x`) rewritten to site paths, which
//     resolve to the same targets on the site but stay valid once pages are
//     concatenated.

const SITE = 'https://aspire.dev';
const DOCS_DIR = '/src/content/docs/';

/**
 * The site pathname for a docs source file, or `undefined` for files that
 * aren't standalone pages (partials under `includes/`, non-docs content).
 * @param {string | undefined} filePath
 */
export function docsPagePathname(filePath) {
  const normalized = filePath?.replaceAll('\\', '/');
  const start = normalized?.indexOf(DOCS_DIR) ?? -1;
  if (!normalized || start < 0) return undefined;
  const id = normalized
    .slice(start + DOCS_DIR.length)
    .replace(/\.mdx?$/, '')
    .toLowerCase();
  if (id.split('/').includes('includes')) return undefined;
  const slug = id.replace(/(^|\/)index$/, '');
  return slug ? `/${slug}/` : '/';
}

const isRelative = (url) => !/^(?:[a-z][a-z\d+.-]*:|\/|\?)/i.test(url);

/** @param {any} node @param {(node: any) => void} fn */
function visit(node, fn) {
  fn(node);
  for (const child of node.children ?? []) visit(child, fn);
}

export function remarkLlmsTxtContext() {
  return (tree, file) => {
    const pathname = docsPagePathname(file.path);
    if (!pathname) return;
    const base = new URL(pathname, SITE);

    visit(tree, (node) => {
      if ((node.type === 'link' || node.type === 'definition') && isRelative(node.url)) {
        const url = new URL(node.url, base);
        node.url = url.pathname + url.search + url.hash;
      }
    });

    const source = {
      type: 'paragraph',
      children: [
        { type: 'text', value: 'Source: ' },
        { type: 'link', url: base.href, children: [{ type: 'text', value: base.href }] },
      ],
      data: {
        hName: 'p',
        hProperties: { hidden: true, style: 'display:none', 'data-pagefind-ignore': '' },
      },
    };
    // Last, so no visible element follows it: Starlight's `* + *` content
    // spacing would otherwise give the next block a top margin.
    tree.children.push(source);
  };
}
