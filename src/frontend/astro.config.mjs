// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import { sidebarTopics } from './config/sidebar/sidebar.topics.ts';
import { redirects } from './config/redirects.mjs';
import { locales } from './config/locales.ts';
import { getTranslatedPaths } from './config/translated-paths.mjs';
import { localeFallbackDevIntegration } from './config/locale-fallback-dev-integration.mjs';
import { isExcludedFromLinkValidation } from './config/links-validator-exclude.mjs';
import { headAttrs } from './config/head.attrs.ts';
import { socialConfig } from './config/socials.config.ts';
import { aspireProject } from './src/data/aspire-project.ts';
import { aspireVersionPlaceholdersIntegration } from './config/aspire-version-placeholders-integration.mjs';
import { remarkAspireVersionPlaceholders } from './config/remark-aspire-version-placeholders.mjs';
import { remarkTypeScriptFirstAppHostTabs } from './config/remark-typescript-first-apphost-tabs.mjs';
import { remarkMermaid } from './config/remark-mermaid.mjs';
import { remarkLlmsTxtContext } from './config/remark-llms-txt-context.mjs';
import { starlightIconSprite } from './config/starlight-icon-sprite.mjs';
import catppuccin from '@catppuccin/starlight';
import lunaria from './config/lunaria-starlight.mjs';
import mdx from '@astrojs/mdx';
import starlightGitHubAlerts from 'starlight-github-alerts';
import starlightImageZoom from 'starlight-image-zoom';
import starlightKbd from 'starlight-kbd';
import starlightLinksValidator from 'starlight-links-validator';
import starlightLlmsTxt from 'starlight-llms-txt';
import starlightSidebarTopics from 'starlight-sidebar-topics';
import starlightPageActions from 'starlight-page-actions';
import buildTiming from './config/build-timing.mjs';
import UnoCSS from 'unocss/astro';
import Icons from 'starlight-plugin-icons';

// Bun resolves `import.meta.env` to `process.env`, so raw-TS Astro plugins that read
// Vite's `BASE_URL` (starlight-links-validator) get `undefined`. The site is served from `/`.
process.env.BASE_URL ??= '/';

const modeArgIndex = process.argv.indexOf('--mode');
const isSkipSearchBuild = modeArgIndex >= 0 && process.argv[modeArgIndex + 1] === 'skip-search';
const outDir = process.env.ASTRO_OUT_DIR;
const isBuildTimingEnabled = process.env.BUILD_TIMING === '1';
const siteDescription = aspireProject.description;

// Under `aspire run` the frontend dev server (Vite) and StaticHost are separate
// origins. The live-status client fetches same-origin `/api/live` and opens a
// WebSocket to `/api/live/ws`, so in dev those must be proxied to StaticHost. The AppHost
// injects its origin as ASPIRE_STATICHOST_URL; unset in CI/production builds
// (where StaticHost serves both the site and the API from one origin), so the
// proxy is simply omitted then.
const staticHostUrl = process.env.ASPIRE_STATICHOST_URL;

// Astro renders pages mostly on the main JS thread. Default `build.concurrency`
// is 1, so a multi-vCPU CI runner is largely idle during the generate phase.
// Internal benchmarks on a 12k-page build showed:
//   concurrency: 1 (default)  baseline
//   concurrency: 2            -11 % wall time
//   concurrency: 4            -16 % wall time  <- chosen default
//   concurrency: 8            -14 % (regresses past 4)
// `build.concurrency` is bounded by available cores and is documented as a
// stable knob, so 4 is a safe default that scales to ubuntu-latest's 4 vCPUs.
// Override via the `ASPIRE_BUILD_CONCURRENCY` env var if a runner has a
// different vCPU count.
const buildConcurrency = Number(process.env.ASPIRE_BUILD_CONCURRENCY) || 4;

// `experimental.parallelPrerender` renders pages in worker threads. Each worker
// loads its own copy of the site modules, so the count is capped to keep memory
// bounded. Override via `ASPIRE_PRERENDER_WORKERS`.
const prerenderWorkers = Number(process.env.ASPIRE_PRERENDER_WORKERS) || 4;

// https://astro.build/config
export default defineConfig({
  cacheDir: './node_modules/.astro',
  ...(outDir ? { outDir } : {}),
  vite: {
    plugins: [starlightIconSprite()],
    build: {
      // Astro inlines processed <script>s (and Vite inlines `?url` scripts as data: URLs) when
      // they're under this limit. Shared scripts are repeated on every one of ~38k pages, so
      // always emit JavaScript (and the shared icon sprite) as cacheable /_astro/ files; other
      // assets keep Vite's default.
      assetsInlineLimit: (filePath) =>
        /\.[cm]?[jt]s(?:\?|$)|\.sprite\.svg(?:\?|$)/.test(filePath) ? false : undefined,
    },
    define: {
      // Resolve filesystem-backed redirects before prerender modules are bundled.
      __ASPIRE_REDIRECT_PATHS__: JSON.stringify(Object.keys(redirects)),
      // Untranslated locale routes aren't built (see the Starlight patch), so
      // hreflang alternates only list localized routes that really exist.
      __ASPIRE_TRANSLATED_PATHS__: JSON.stringify(getTranslatedPaths()),
    },
    ...(staticHostUrl
      ? {
          server: {
            proxy: {
              // Bypass Astro's trailing-slash routing for JSON and the WebSocket.
              '^/api/live(?:/.*)?$': {
                target: staticHostUrl,
                changeOrigin: true,
                secure: false,
                ws: true,
              },
            },
          },
        }
      : {}),
  },
  prefetch: true,
  site: 'https://aspire.dev',
  trailingSlash: 'always',
  // Starlight <0.43 forced `:where(.astro-HASH)` scoping; keep it so component style specificity
  // and class passing to child components behave the same after the upgrade.
  scopedStyleStrategy: 'where',
  markdown: {
    processor: unified({
      remarkPlugins: [
        remarkTypeScriptFirstAppHostTabs,
        remarkAspireVersionPlaceholders,
        remarkMermaid,
        remarkLlmsTxtContext,
      ],
    }),
  },
  redirects: redirects,
  integrations: [
    UnoCSS(),
    Icons({
      extractSafelist: true,
      starlight: {
        pagefind: !isSkipSearchBuild,
        title: 'Aspire',
        description: siteDescription,
        routeMiddleware: ['./src/route-data-middleware'],
        defaultLocale: 'root',
        locales,
        logo: {
          src: './src/assets/aspire-logo-32.svg',
          replacesTitle: false,
        },
        editLink: {
          baseUrl: 'https://github.com/microsoft/aspire.dev/edit/main/src/frontend/',
        },
        favicon: 'favicon.svg',
        head: headAttrs,
        social: socialConfig,
        customCss: [
          'starlight-plugin-icons/styles/main.css',
          './src/styles/site.css',
        ],
        components: {
          Banner: './src/components/starlight/Banner.astro',
          EditLink: './src/components/starlight/EditLink.astro',
          Footer: './src/components/starlight/Footer.astro',
          Head: './src/components/starlight/Head.astro',
          Header: './src/components/starlight/Header.astro',
          Hero: './src/components/starlight/Hero.astro',
          MarkdownContent: './src/components/starlight/MarkdownContent.astro',
          MobileMenuToggle: './src/components/starlight/MobileMenuToggle.astro',
          PageFrame: './src/components/starlight/PageFrame.astro',
          PageSidebar: './src/components/starlight/PageSidebar.astro',
          PageTitle: './src/components/starlight/PageTitle.astro',
          Search: './src/components/starlight/Search.astro',
          Sidebar: './src/components/starlight/Sidebar.astro',
          SkipLink: './src/components/starlight/SkipLink.astro',
          SocialIcons: './src/components/starlight/SocialIcons.astro',
        },
        plugins: [
          starlightPageActions({
            share: true,
            actions: {
              chatgpt: true,
              claude: true,
              githubCopilot: true,
            },
          }),
          lunaria({
            route: '/i18n',
            sync: false,
          }),
          catppuccin(),
          starlightSidebarTopics(sidebarTopics, {
            exclude: [
              '**/includes/**/*',
              '/support',
              '/diagnostics/aspireats001',
              '/**/diagnostics/aspireats001',
              '/reference/api',
              '/reference/api/**',
            ],
          }),
          starlightLinksValidator({
            errorOnRelativeLinks: false,
            errorOnFallbackPages: false,
            exclude: ({ link }) => isExcludedFromLinkValidation(link),
          }),
          starlightGitHubAlerts(),
          starlightLlmsTxt({
            projectName: 'Aspire',
            description: siteDescription,
            // Strip transient annotations injected by expressive-code-twoslash from the
            // rendered HTML before it's converted back to Markdown. Without this, the
            // TypeScript hover popovers (type signatures, JSDoc, error boxes, etc.)
            // leak into the code blocks in llms.txt / llms-full.txt / llms-small.txt
            // and corrupt the source we hand to LLM tooling.
            //
            // Each selector below targets a *popup/annotation* sibling that twoslash
            // injects next to the original token. The wrappers it places *around* the
            // token (e.g. `.twoslash`, `.twoslash-hover`, `.twoslash-error-underline`)
            // are deliberately not included here — they contain the author's actual
            // code, which must survive into the Markdown output verbatim.
            // See: ec.config.mjs (twoslash configuration).
            customSelectors: {
              all: [
                '.twoslash-popup-container',
                '.twoslash-static',
                '.twoslash-completion',
                '.twoslash-error-box',
                '.twoslash-custom-box',
                // Rendered-UI leftovers that are noise for the Aspire CLI (`aspire docs`
                // indexes llms-full.txt): heading anchor stubs (Section titled …),
                // images with build-hashed `/_astro/` URLs, and build-time Mermaid SVGs
                // (`remark-mermaid` keeps a hidden copy of the diagram source instead).
                '.sl-anchor-link',
                'img',
                'pre.mermaid',
              ],
            },
            // https://delucis.github.io/starlight-llms-txt/configuration/#exclude
            exclude: [
              'includes/**',
              'index',
              '404',
              'docs',
              'dashboard/index',
              'deployment/index',
              'community/index',
              'integrations/index',
              'integrations/gallery',
              'reference/overview',
              'community/contributors',
              'community/videos',
              'community/thanks',
              'reference/api/**',
              'da/**',
              'de/**',
              'es/**',
              'fr/**',
              'hi/**',
              'id/**',
              'it/**',
              'ja/**',
              'ko/**',
              'pt-br/**',
              'ru/**',
              'tr/**',
              'uk/**',
              'zh-cn/**',
            ],
          }),
          starlightImageZoom({
            showCaptions: true,
          }),
          starlightKbd({
            globalPicker: false, // We manually place the picker in the footer preferences
            types: [
              { id: 'mac', label: 'macOS', detector: 'apple' },
              { id: 'windows', label: 'Windows', detector: 'windows', default: true },
              { id: 'linux', label: 'Linux', detector: 'linux' },
            ],
          }),
        ],
      },
    }),
    mdx({
      optimize: true,
      gfm: true,
    }),
    ...(isBuildTimingEnabled ? [buildTiming()] : []),
    aspireVersionPlaceholdersIntegration(),
    localeFallbackDevIntegration(),
  ],
  build: {
    concurrency: buildConcurrency,
    // Every docs page shares the same component stylesheets, so ship them as cached files
    // instead of re-inlining the same ~13-18 KB of CSS into each of the ~38k pages.
    inlineStylesheets: 'never',
  },
  experimental: {
    parallelPrerender: { workers: prerenderWorkers },
    // API reference routes return a `cacheKey`, so unchanged pages are reused from
    // `node_modules/.astro` when that cache is restored between builds.
    incrementalBuild: true,
  },
});
