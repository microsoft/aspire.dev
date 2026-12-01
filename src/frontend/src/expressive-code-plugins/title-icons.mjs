/**
 * Code block titles that use a site-specific icon instead of the one
 * starlight-plugin-icons infers from the title or language.
 * Keys are lowercase titles; values are UnoCSS icon classes (see uno.config.ts).
 */
export const TITLE_ICONS = {
  'aspire cli': 'i-aspire:logo',
};

/**
 * Wraps starlight-plugin-icons' Expressive Code plugin so mapped titles get
 * their custom icon, and every other block keeps the plugin's default behavior.
 */
export function pluginTitleIcons(basePlugin) {
  return {
    ...basePlugin,
    hooks: {
      ...basePlugin.hooks,
      async postprocessRenderedBlock(context) {
        const iconClass = TITLE_ICONS[context.codeBlock.props.title?.trim().toLowerCase()];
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
