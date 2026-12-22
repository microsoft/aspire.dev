import type { APIRoute } from 'astro';

import { markdownResponse } from '@utils/api-markdown-shared';

export const prerender = true;

export const GET: APIRoute = () => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return markdownResponse(
    [
      '# API reference',
      '',
      'Browse and search the Aspire API reference for TypeScript, C#, and Go AppHosts.',
      '',
      `- [TypeScript API reference](${base}/reference/api/typescript.md) -- Capabilities, handles, and types exported to apphost.mts by each Aspire hosting module.`,
      `- [C# API reference](${base}/reference/api/csharp.md) -- Every public type and member across the Aspire hosting, client, and Community Toolkit NuGet packages.`,
      `- [Go API reference](${base}/reference/api/go.md) -- Functions, resource handles, DTOs, and enums available to apphost.go from the Aspire Go modules.`,
      '',
      'Append `.md` to any API reference URL, or request it with `Accept: text/markdown`, to get Markdown instead of HTML.',
      `Use the [\`aspire docs api\`](${base}/reference/cli/commands/aspire-docs-api.md) commands to search the reference from the terminal.`,
      '',
    ].join('\n')
  );
};
