/**
 * Code block titles that use a site-specific icon instead of the one
 * starlight-plugin-icons infers from the title or language.
 * Keys are lowercase titles; values are UnoCSS icon classes (see uno.config.ts).
 */
export const TITLE_ICONS = {
  'aspire cli': 'i-aspire:logo',
};

const SHELL_LANGUAGES = new Set([
  'bash', 'sh', 'shell', 'zsh', 'fish', 'console', 'shellsession',
  'powershell', 'pwsh', 'ps', 'ps1', 'cmd', 'bat',
]);

/**
 * Shell blocks whose first command (ignoring blank lines, comments, and
 * prompts) invokes the Aspire CLI.
 */
export function isAspireCliCommand(code, language) {
  if (!SHELL_LANGUAGES.has(language)) return false;
  const firstCommand = code
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line && !line.startsWith('#') && !line.startsWith('REM '));
  return /^(?:\$\s*|PS[^>]*>\s*|>\s*)?aspire(?:\.exe)?(?:\s|$)/.test(firstCommand ?? '');
}

function resolveIcon({ props, code, language }) {
  const titleIcon = TITLE_ICONS[props.title?.trim().toLowerCase()];
  if (titleIcon) return titleIcon;
  if (props.title && isAspireCliCommand(code, language)) return 'i-aspire:logo';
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
