const ASPIRE_ICON = 'i-aspire:logo';

/**
 * Code block title patterns that use a site-specific icon instead of the one
 * starlight-plugin-icons infers from the title or language.
 * Values are UnoCSS icon classes (see uno.config.ts).
 */
export const TITLE_ICONS = [[/^aspire cli(?:$|[^\p{L}\p{N}])/iu, ASPIRE_ICON]];

const SHELL_LANGUAGES = new Set([
  'bash', 'sh', 'shell', 'zsh', 'fish', 'console', 'shellsession',
  'powershell', 'pwsh', 'ps', 'ps1', 'cmd', 'bat',
]);

// Skips leading blank/comment lines, then matches an optional prompt and `aspire`.
// Anchored and stops at the first command, so long output blocks aren't scanned.
const ASPIRE_COMMAND =
  /^(?:[ \t]*(?:(?:#|REM(?=[ \t\r]|$))[^\r\n]*)?\r?\n)*[ \t]*(?:\$[ \t]*|PS[^>\r\n]*>[ \t]*|>[ \t]*)?aspire(?:\.exe)?(?:\s|$)/;

/**
 * Shell blocks whose first command (ignoring blank lines, comments, and
 * prompts) invokes the Aspire CLI.
 */
export function isAspireCliCommand(code, language) {
  return SHELL_LANGUAGES.has(language) && ASPIRE_COMMAND.test(code);
}

export function resolveIcon({ props, code, language }) {
  const title = props.title?.trim();
  if (!title) return;
  for (const [pattern, icon] of TITLE_ICONS) {
    if (pattern.test(title)) return icon;
  }
  if (isAspireCliCommand(code, language)) return ASPIRE_ICON;
}

/**
 * Wraps starlight-plugin-icons' Expressive Code plugin so mapped titles and
 * titled Aspire CLI command blocks get the Aspire logo, and every other block
 * keeps the plugin's default behavior.
 */
export function pluginTitleIcons(basePlugin) {
  return {
    ...basePlugin,
    hooks: {
      ...basePlugin.hooks,
      async postprocessRenderedBlock(context) {
        const iconClass = resolveIcon(context.codeBlock);
        if (!iconClass) return basePlugin.hooks.postprocessRenderedBlock(context);

        const figcaption = context.renderData?.blockAst?.children?.find(
          (child) => child.type === 'element' && child.tagName === 'figcaption'
        );
        if (!figcaption?.children) return;

        const titleSpan = figcaption.children.find(
          (child) =>
            child.type === 'element' &&
            child.tagName === 'span' &&
            child.properties?.className?.includes('title')
        );
        const target = titleSpan ?? figcaption;
        target.children ??= [];
        target.children.unshift({
          type: 'element',
          tagName: 'span',
          properties: {
            className: [iconClass, 'code-block-icon'],
            dataIcon: iconClass,
            dataLanguage: context.codeBlock.language,
          },
          children: [],
        });
      },
    },
  };
}
