import { fromHtml } from 'hast-util-from-html';
import { renderMermaid } from '../src/utils/mermaid.mjs';

/** Render opted-in fences before code highlighting, including nested MDX content. */
export function remarkMermaid() {
  return (tree) => {
    function visit(parent) {
      parent.children = parent.children.flatMap((node) => {
        if (node.type === 'code' && node.lang === 'mermaid') {
          return [
            {
              type: 'paragraph',
              children: [],
              data: {
                hName: 'pre',
                hProperties: { className: ['mermaid'], 'data-processed': 'true' },
                hChildren: fromHtml(renderMermaid(node.value), { fragment: true }).children,
              },
              position: node.position,
            },
            hiddenMermaidSource(node.value),
          ];
        }
        if (Array.isArray(node.children)) visit(node);
        return [node];
      });
    }
    visit(tree);
  };
}

/**
 * The diagram source, hidden on the site but kept in llms*.txt (the rendered
 * SVG is stripped there via `customSelectors`). The trailing empty `<span>`
 * keeps Expressive Code from treating this as a code block to render.
 */
function hiddenMermaidSource(value) {
  return {
    type: 'paragraph',
    children: [],
    data: {
      hName: 'pre',
      hProperties: { hidden: true, style: 'display:none', 'data-pagefind-ignore': '' },
      hChildren: [
        {
          type: 'element',
          tagName: 'code',
          properties: { className: ['language-mermaid'] },
          children: [{ type: 'text', value }],
        },
        { type: 'element', tagName: 'span', properties: {}, children: [] },
      ],
    },
  };
}
