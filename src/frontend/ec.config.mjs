import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { pluginCollapsibleSections } from '@expressive-code/plugin-collapsible-sections';
import { pluginLineNumbers } from '@expressive-code/plugin-line-numbers';
import ecTwoSlash from 'expressive-code-twoslash';
import { tsImport } from 'tsx/esm/api';
import { pluginDisableCopy } from './src/expressive-code-plugins/disable-copy.mjs';
import { pluginTitleIcons } from './src/expressive-code-plugins/title-icons.mjs';
import {
  TWOSLASH_ENABLED,
  TWOSLASH_LANGUAGES,
  ASPIRE_TYPES_PATH,
  getTwoslashOptions,
  finishTwoslashRun,
  readAspireTypes,
} from './config/twoslash.config.mjs';

// starlight-plugin-icons publishes this EC plugin as TypeScript source.
// Load the package implementation directly so we do not duplicate its icon logic.
//
// Resolve the path from the project root (cwd) rather than `import.meta.url`.
// During the build's prerender phase, Astro bundles this config into
// `dist/.prerender/chunks/`, which moves `import.meta.url` away from the project
// root. A chunk-relative `./node_modules/...` URL then points at a non-existent
// path, the import throws, and the `<Code>` component renderer silently falls
// back to a default Expressive Code config. That mismatched config produces a
// different asset hash than the markdown renderer, so pages reference EC
// stylesheet/script files that are never emitted (404s). A cwd-anchored absolute
// path stays valid in both the integration and bundled prerender contexts.
const pluginIconSource = pathToFileURL(
  path.resolve(process.cwd(), 'node_modules/starlight-plugin-icons/src/lib/expressive-code.ts')
).href;
// Bun imports TypeScript natively and has no Node module hooks, which tsx relies on.
const { pluginIcon } = process.versions.bun
  ? await import(/* @vite-ignore */ pluginIconSource)
  : await tsImport(pluginIconSource, import.meta.url);

if (TWOSLASH_ENABLED && !readAspireTypes().exists) {
  // Non-fatal — twoslash blocks that import the SDK will just show `any`.
  // Run `bun run twoslash-types` to refresh.
  console.warn(`[ec] ${ASPIRE_TYPES_PATH} missing — run \`bun run twoslash-types\``);
}

function cachedTwoslashPlugin() {
  const options = getTwoslashOptions();
  const plugin = ecTwoSlash({
    instanceConfigs: {
      twoslash: { explicitTrigger: true, languages: TWOSLASH_LANGUAGES },
    },
    includeJsDoc: true,
    twoslashOptions: options,
  });
  let pending = Promise.resolve();
  return {
    ...plugin,
    // Use the site's navigation-safe hover lifecycle, not the plugin's handlers.
    jsModules: [],
    hooks: {
      ...plugin.hooks,
      async preprocessCode(context) {
        const enabled = TWOSLASH_LANGUAGES.includes(context.codeBlock.language) &&
          /\btwoslash\b/.test(context.codeBlock.meta);
        if (!enabled) return plugin.hooks.preprocessCode(context);
        // The upstream hook awaits annotation rendering after compilation.
        // Keep other snippets out until an override or crash has been cleaned up.
        const current = pending.then(async () => {
          let failed = true;
          try {
            await plugin.hooks.preprocessCode(context);
            failed = false;
          } finally {
            finishTwoslashRun(options, failed);
          }
        });
        // Recover the scheduling queue; the original rejection still reaches its caller.
        pending = current.then(() => {}, () => {});
        return current;
      },
    },
  };
}

/** @type {import('@astrojs/starlight/expressive-code').StarlightExpressiveCodeOptions} */
export default {
  // https://expressive-code.com/guides/themes/#using-bundled-themes
  // preview themes here: https://textmate-grammars-themes.netlify.app/
  themes: ['laserwave', 'slack-ochin'],
  styleOverrides: { borderRadius: '0.5rem', codeFontSize: '1rem' },
  // Code blocks use the site-wide scrollbar style (site.css) instead of their own.
  useThemedScrollbars: false,
  plugins: [
    pluginCollapsibleSections(),
    pluginLineNumbers(),
    pluginTitleIcons(pluginIcon()),
    pluginDisableCopy(),
    ...(TWOSLASH_ENABLED ? [cachedTwoslashPlugin()] : []),
  ],
  defaultProps: {
    showLineNumbers: false,
  },
};
