import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import heroImage from '@assets/aspire-hero.png';
import AccessibleCodeButtons from '@components/AccessibleCodeButtons.astro';
import AppHostBuilder from '@components/AppHostBuilder.astro';
import AspireMap from '@components/AspireMap.astro';
import AsciinemaPlayer from '@components/AsciinemaPlayer.astro';
import Breadcrumb from '@components/Breadcrumb.astro';
import CTABanner from '@components/CTABanner.astro';
import CapabilityGrid from '@components/CapabilityGrid.astro';
import CatalogSearchActiveFilters from '@components/CatalogSearchActiveFilters.astro';
import CodespacesButton from '@components/CodespacesButton.astro';
import ContainerImages from '@components/ContainerImages.astro';
import ContainerRuntimeChoices from '@components/ContainerRuntimeChoices.astro';
import CustomSelect from '@components/CustomSelect.astro';
import Expand from '@components/Expand.astro';
import FeatureShowcase from '@components/FeatureShowcase.astro';
import FluidGrid from '@components/FluidGrid.astro';
import BrandAssetGallery from '@components/brand/BrandAssetGallery.astro';
import BrandCopyValue from '@components/brand/BrandCopyValue.astro';
import BrandPalette from '@components/brand/BrandPalette.astro';
import BrandTypography from '@components/brand/BrandTypography.astro';
import BrandDownloadButton from '@components/brand/BrandDownloadButton.astro';
import BrandDownloadGate from '@components/brand/BrandDownloadGate.astro';
import BrandIconDownloads from '@components/brand/BrandIconDownloads.astro';
import BrandExternalLink from '@components/brand/BrandExternalLink.astro';
import BrandUsageGuidance from '@components/brand/BrandUsageGuidance.astro';
import BrandLicenseModal from '@components/brand/BrandLicenseModal.astro';
import BrandCodeTypography from '@components/brand/BrandCodeTypography.astro';
import FooterLegal from '@components/FooterLegal.astro';
import FooterResources from '@components/FooterResources.astro';
import FooterPreferences from '@components/FooterPreferences.astro';
import FooterSocials from '@components/FooterSocials.astro';
import ThemeTransition from '@components/ThemeTransition.astro';
import GitHubRepoStats from '@components/GitHubRepoStats.astro';
import HeroSection from '@components/HeroSection.astro';
import IconAside from '@components/IconAside.astro';
import IconLinkCard from '@components/IconLinkCard.astro';
import InpageSearch from '@components/api-reference/InpageSearch.astro';
import ImageShowcase from '@components/ImageShowcase.astro';
import InstallAspireCLI from '@components/InstallAspireCLI.astro';
import InstallCliModal from '@components/InstallCliModal.astro';
import InstallDotNetPackage from '@components/InstallDotNetPackage.astro';
import InstallPackage from '@components/InstallPackage.astro';
import Integrations from '@components/Integrations.astro';
import IntegrationTotals from '@components/IntegrationTotals.astro';
import LearnMore from '@components/LearnMore.astro';
import LicenseBadge from '@components/LicenseBadge.astro';
import LoopingImage from '@components/LoopingImage.astro';
import LoopingVideo from '@components/LoopingVideo.astro';
import MediaCard from '@components/MediaCard.astro';
import NotFoundPage from '@components/NotFoundPage.astro';
import OsAwareTabs from '@components/OsAwareTabs.astro';
import Pivot from '@components/Pivot.astro';
import PivotSelector from '@components/PivotSelector.astro';
import Placeholder from '@components/Placeholder.astro';
import QuickStartJourney from '@components/QuickStartJourney.astro';
import ReadableText from '@components/ReadableText.astro';
import ReleaseCommunity from '@components/ReleaseCommunity.astro';
import SampleCard from '@components/SampleCard.astro';
import SampleDetail from '@components/SampleDetail.astro';
import SampleGrid from '@components/SampleGrid.astro';
import ScrollToTop from '@components/ScrollToTop.astro';
import SessionCard from '@components/SessionCard.astro';
import SessionGrid from '@components/SessionGrid.astro';
import SimpleAppHostCode from '@components/SimpleAppHostCode.astro';
import SiteTour from '@components/SiteTour.astro';
import StarlightHero from '@components/starlight/Hero.astro';
import ThemeImage from '@components/ThemeImage.astro';
import ThreeTierAspire from '@components/ThreeTierAspire.astro';
import TopicHero from '@components/TopicHero.astro';
import TwitchEmbed from '@components/TwitchEmbed.astro';
import VimeoCard from '@components/VimeoCard.astro';
import VimeoGrid from '@components/VimeoGrid.astro';
import YouTubeCard from '@components/YouTubeCard.astro';
import YouTubeEmbed from '@components/YouTubeEmbed.astro';
import YouTubeGrid from '@components/YouTubeGrid.astro';
import samplesData from '@data/samples.json';
import { brandAssets, brandColors, brandGradients, brandAccents, brandLicenseUrl } from '@data/brand';
import daTranslations from '../../src/content/i18n/da.json';
import deTranslations from '../../src/content/i18n/de.json';
import enTranslations from '../../src/content/i18n/en.json';
import zhCNTranslations from '../../src/content/i18n/zh-CN.json';
import esTranslations from '../../src/content/i18n/es.json';
import frTranslations from '../../src/content/i18n/fr.json';
import hiTranslations from '../../src/content/i18n/hi.json';
import idTranslations from '../../src/content/i18n/id.json';
import itTranslations from '../../src/content/i18n/it.json';
import jaTranslations from '../../src/content/i18n/ja.json';
import koTranslations from '../../src/content/i18n/ko.json';
import ptBrTranslations from '../../src/content/i18n/pt-BR.json';
import ruTranslations from '../../src/content/i18n/ru.json';
import trTranslations from '../../src/content/i18n/tr.json';
import ukTranslations from '../../src/content/i18n/uk.json';
import zhCnTranslations from '../../src/content/i18n/zh-CN.json';
import { normalizeHtml, renderComponent, type StarlightRoute } from './astro-test-utils';
import {
  currentAspireMajorMinorVersion,
  latestAspireReleaseDate,
  latestAspireReleaseVersion,
} from '../../config/aspire-versions.mjs';

type BasicRenderCase = {
  name: string;
  Component: Parameters<typeof renderComponent>[0];
  props?: Record<string, unknown>;
  slots?: Record<string, string>;
  includes: string[];
  excludes?: string[];
  requestUrl?: string;
};

describe('community brand components', () => {
  it('renders local SVGs with explicit dimensions and named downloads', async () => {
    const html = normalizeHtml(await renderComponent(BrandAssetGallery, {
      props: { assets: brandAssets },
    }));
    for (const asset of brandAssets) {
      expect(html).toContain(
        asset.kind === 'logo'
          ? `data-brand-wordmark="${asset.file}"`
          : `src="/brand/${asset.file}"`
      );
      expect(html).toContain(`width="${asset.width}"`);
      expect(html).toContain(`height="${asset.height}"`);
      expect(html).toContain(`aria-label="Download ${asset.name} SVG"`);
    }
    expect(html.match(/data-brand-download="svg"/g)).toHaveLength(9);
    expect(html).toContain('brand-gallery not-content');
    expect(html).toContain('<ul');
    expect(html.match(/<li\b/g)).toHaveLength(9);
    expect(html).not.toContain('https://microsoft.github.io/aspire-brand/logo');
  });

  it('renders visible copyable values and progressive enhancement controls', async () => {
    const html = normalizeHtml(await renderComponent(BrandCopyValue, {
      props: { value: '#7455DD', label: 'Aspire primary' },
    }));
    expect(html).toContain('<code');
    expect(html).toContain('#7455DD');
    expect(html).toContain('aria-label="Copy Aspire primary"');
    expect(html).toMatch(/<button[^>]* hidden/);
    expect(html).toContain('role="status"');
  });

  it('renders core and gradient samples with values and token names', async () => {
    for (const [colors, variant] of [[brandColors, 'colors'], [brandGradients, 'gradients']] as const) {
      const html = normalizeHtml(await renderComponent(BrandPalette, { props: { colors, variant } }));
      for (const { name, token, value } of colors) {
        expect(html).toContain(name);
        expect(html).toContain(token);
        expect(html).toContain(variant === 'gradients'
          ? value.replace('(', '( ').replace(/\)$/, ' )')
          : value);
        expect(html).toContain(`aria-label="Copy ${name}"`);
      }
    }
  });

  it('omits filler descriptions from supporting accent cards', async () => {
    const html = await renderComponent(BrandPalette, {
      props: { colors: brandAccents, variant: 'accents' },
    });
    expect(html).not.toMatch(/<p(?:\s|>)/);
    expect(html).not.toContain('Supporting accent.');
    for (const { name, value } of brandAccents) {
      expect(html).toContain(name);
      expect(html).toContain(value);
    }
  });

  it('renders four local Poppins specimens', async () => {
    const type = await renderComponent(BrandTypography);
    for (const weight of [400, 500, 600, 700]) {
      expect(type).toContain(`font-weight:${weight}`);
    }
  });

  it('points the translated footer brand link at the local page in the same tab', async () => {
    const html = normalizeHtml(await renderComponent(FooterResources, {
      locals: { t: createTestTranslator(enTranslations) },
    }));
    const brandLink = html.match(/<a href="\/community\/brand\/"[^>]*>[^<]+<\/a>/)?.[0];
    expect(brandLink).toContain('Aspire brand');
    expect(brandLink).not.toContain('target=');
    expect(html).not.toContain('https://microsoft.github.io/aspire-brand/');
    expect(html).toContain('href="https://devblogs.microsoft.com/aspire/"');
    expect(html).toContain('>Blog</a>');
  });

  it('groups both standalone icon downloads beside a single preview', async () => {
    const html = normalizeHtml(await renderComponent(BrandIconDownloads));
    expect(html.match(/<img\b/g)).toHaveLength(1);
    expect(html).toContain('Download 256px SVG');
    expect(html).toContain('Download 32px SVG');
    expect(html.match(/data-brand-download="svg"/g)).toHaveLength(2);
  });

  it('renders original guidance in labelled Do and Do not cards', async () => {
    const html = normalizeHtml(await renderComponent(BrandUsageGuidance));
    expect(html).toContain('aria-labelledby="do"');
    expect(html).toContain('aria-labelledby="do-not"');
    expect(html.match(/<li\b/g)).toHaveLength(10);
    expect(html).toContain('Call the product Aspire in brand, editorial, and marketing copy.');
    expect(html).toContain('Do not rely on internal shorthand');
    expect(html).toContain('except as permitted for the provided developer-icon variants below.');
    expect(html).toContain('Recoloring is permitted only under the narrow developer-icon usage permission below.');
  });

  it('adds a new-tab suffix to external resource links', async () => {
    const html = normalizeHtml(await renderComponent(BrandExternalLink, {
      props: { href: 'https://fontsource.org/fonts/poppins' }, slots: { default: 'Poppins' },
    }));
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('resource-link not-content');
    expect(html).toContain('opens in a new tab');
    expect(html).toContain('<svg');
  });

  it('renders an upstream license loader, direct-link fallback, and Fira Code specimen', async () => {
    const html = normalizeHtml(await renderComponent(BrandLicenseModal));
    expect(html).toContain('aria-labelledby="brand-artwork-license-title"');
    expect(html).toMatch(/<textarea[^>]* readonly/);
    expect(html).toContain('CC0 1.0 Universal');
    expect(html).toContain(`data-license-url="${brandLicenseUrl}"`);
    expect(html).toContain('data-license-status');
    expect(html).toContain('Open the original artwork license');
    const code = await renderComponent(BrandCodeTypography);
    expect(code).toContain('Fira Code Variable');
    expect(code).toContain('expressive-code');
  });

  it('renders disabled download triggers and a required, unchecked agreement', async () => {
    const trigger = await renderComponent(BrandDownloadButton, {
      props: { href: '/brand/aspire-icon-32.svg', name: 'Aspire icon, 32', kind: 'svg' },
    });
    expect(trigger).toContain('data-brand-download="svg"');
    expect(trigger).toContain('value="/brand/aspire-icon-32.svg"');
    expect(trigger).toMatch(/<button[^>]* disabled/);
    const dialog = normalizeHtml(await renderComponent(BrandDownloadGate));
    expect(dialog).toContain('aria-labelledby="brand-download-title"');
    expect(dialog).toMatch(/<input[^>]*type="checkbox"[^>]*required/);
    expect(dialog).not.toMatch(/<input[^>]* checked/);
    expect(dialog).toContain('Continue to download');
    expect(dialog).toContain('/community/brand/usage/');
    expect(dialog).toContain(brandLicenseUrl);
    expect(dialog).toContain('When local storage is available');
    const licenseLink = dialog.match(/<a[^>]*data-brand-license[^>]*>artwork license<\/a>/)?.[0];
    expect(licenseLink).toContain(brandLicenseUrl);
    expect(licenseLink).not.toContain('target=');
  });
});

it.each([
  ['ResourceNotificationService', ['Resource', 'Notification', 'Service']],
  ['RedisResource.withModule', ['Redis', 'Resource.', 'with', 'Module']],
  ['SQLServerResource', ['SQL', 'Server', 'Resource']],
  ['IResourceBuilder<RedisResource>', ['I', 'Resource', 'Builder', '<Redis', 'Resource>']],
])('identifiers expose readable wrap boundaries without changing their text: %s', async (text, parts) => {
  const html = await renderComponent(ReadableText, { props: { text } });
  const rendered = html.trim();
  expect(rendered.replaceAll('<wbr>', '')).toBe(text.replaceAll('<', '&lt;').replaceAll('>', '&gt;'));
  expect(rendered.split('<wbr>')).toEqual(parts.map((part) => part.replaceAll('<', '&lt;').replaceAll('>', '&gt;')));
});

it.each(['Install Aspire CLI', 'Aspire 13.6', '日本語', 'plain text <script>'])(
  'readable text preserves ordinary copy and escapes markup: %s',
  async (text) => {
    const html = await renderComponent(ReadableText, { props: { text } });
    expect(html).not.toContain('<script>');
    expect(html.replaceAll('<wbr>', '').trim()).toBe(text.replaceAll('<', '&lt;').replaceAll('>', '&gt;'));
  }
);

it.each([
  { Component: YouTubeEmbed, props: { videoId: 'test', title: null }, name: 'YouTube video player' },
  { Component: TwitchEmbed, props: { channel: 'aspiredotdev', title: ' ' }, name: 'Twitch stream player' },
])('media embeds retain an accessible name when the title is empty: $name', async ({ Component, props, name }) => {
  expect(await renderComponent(Component, { props })).toContain(`aria-label="${name}"`);
});

it('breadcrumbs retain the nearest linked parent and semantic current page', async () => {
  const html = await renderComponent(Breadcrumb, { props: { crumbs: [
    { label: 'Docs', href: '/docs/' }, { label: 'Reference' }, { label: 'Current type' },
  ] } });
  expect(html).toMatch(/class="bc-parent\b[^"]*" href="\/docs\/"/);
  expect(html).toMatch(/<ol class="bc-inline\b/);
  expect(html).not.toContain('<details');
  expect(html.match(/aria-current="page"/g)).toHaveLength(1);
  expect(html).toContain('aria-current="page"');
});

it.each([
  ['ResourceNotificationService', ['Resource', 'Notification', 'Service']],
  ['RedisResource.withModule', ['Redis', 'Resource.', 'with', 'Module']],
  ['SQLServerResource', ['SQL', 'Server', 'Resource']],
  ['IResourceBuilder<RedisResource>', ['I', 'Resource', 'Builder', '<Redis', 'Resource>']],
])('identifiers expose readable wrap boundaries without changing their text: %s', async (text, parts) => {
  const html = await renderComponent(ReadableText, { props: { text } });
  const rendered = html.trim();
  expect(rendered.replaceAll('<wbr>', '')).toBe(text.replaceAll('<', '&lt;').replaceAll('>', '&gt;'));
  expect(rendered.split('<wbr>')).toEqual(parts.map((part) => part.replaceAll('<', '&lt;').replaceAll('>', '&gt;')));
});

it.each(['Install Aspire CLI', 'Aspire 13.6', '日本語', 'plain text <script>'])(
  'readable text preserves ordinary copy and escapes markup: %s',
  async (text) => {
    const html = await renderComponent(ReadableText, { props: { text } });
    expect(html).not.toContain('<script>');
    expect(html.replaceAll('<wbr>', '').trim()).toBe(text.replaceAll('<', '&lt;').replaceAll('>', '&gt;'));
  }
);

it.each([
  { Component: YouTubeEmbed, props: { videoId: 'test', title: null }, name: 'YouTube video player' },
  { Component: TwitchEmbed, props: { channel: 'aspiredotdev', title: ' ' }, name: 'Twitch stream player' },
])('media embeds retain an accessible name when the title is empty: $name', async ({ Component, props, name }) => {
  expect(await renderComponent(Component, { props })).toContain(`aria-label="${name}"`);
});

it('breadcrumbs retain the nearest linked parent and semantic current page', async () => {
  const html = await renderComponent(Breadcrumb, { props: { crumbs: [
    { label: 'Docs', href: '/docs/' }, { label: 'Reference' }, { label: 'Current type' },
  ] } });
  expect(html).toMatch(/class="bc-parent\b[^"]*" href="\/docs\/"/);
  expect(html).toMatch(/<ol class="bc-inline\b/);
  expect(html).not.toContain('<details');
  expect(html.match(/aria-current="page"/g)).toHaveLength(1);
  expect(html).toContain('aria-current="page"');
});

it.each([
  ['en', 'Scroll to top'], ['fr', 'Retour en haut'], ['pt-BR', 'Voltar ao topo'],
  ['zh-CN', '回到顶部'], ['es-ES', 'Ir arriba'], ['unknown', 'Scroll to top'],
])('ScrollToTop renders the existing label for %s', async (lang, label) => {
  const route = {
    lang, editUrl: '',
    entry: { id: 'docs/test', slug: 'docs/test', filePath: '', data: {} },
  };
  const html = await renderComponent(ScrollToTop, { locals: { starlightRoute: route } });
  expect(html).toContain(`aria-label="${label}"`);
  expect(html).toContain('id="scroll-to-top-button"');
  expect(html).toContain('type="button"');
});

const statementPlayerTranslations = {
  da: daTranslations.landing.statementPlayer,
  de: deTranslations.landing.statementPlayer,
  en: enTranslations.landing.statementPlayer,
  es: esTranslations.landing.statementPlayer,
  fr: frTranslations.landing.statementPlayer,
  hi: hiTranslations.landing.statementPlayer,
  id: idTranslations.landing.statementPlayer,
  it: itTranslations.landing.statementPlayer,
  ja: jaTranslations.landing.statementPlayer,
  ko: koTranslations.landing.statementPlayer,
  'pt-BR': ptBrTranslations.landing.statementPlayer,
  ru: ruTranslations.landing.statementPlayer,
  tr: trTranslations.landing.statementPlayer,
  uk: ukTranslations.landing.statementPlayer,
  'zh-CN': zhCnTranslations.landing.statementPlayer,
};

const headerActionTranslations = {
  da: { header: daTranslations.header, tryAspire: daTranslations.home.hero.tryAspire },
  de: { header: deTranslations.header, tryAspire: deTranslations.home.hero.tryAspire },
  en: { header: enTranslations.header, tryAspire: enTranslations.home.hero.tryAspire },
  es: { header: esTranslations.header, tryAspire: esTranslations.home.hero.tryAspire },
  fr: { header: frTranslations.header, tryAspire: frTranslations.home.hero.tryAspire },
  hi: { header: hiTranslations.header, tryAspire: hiTranslations.home.hero.tryAspire },
  id: { header: idTranslations.header, tryAspire: idTranslations.home.hero.tryAspire },
  it: { header: itTranslations.header, tryAspire: itTranslations.home.hero.tryAspire },
  ja: { header: jaTranslations.header, tryAspire: jaTranslations.home.hero.tryAspire },
  ko: { header: koTranslations.header, tryAspire: koTranslations.home.hero.tryAspire },
  'pt-BR': { header: ptBrTranslations.header, tryAspire: ptBrTranslations.home.hero.tryAspire },
  ru: { header: ruTranslations.header, tryAspire: ruTranslations.home.hero.tryAspire },
  tr: { header: trTranslations.header, tryAspire: trTranslations.home.hero.tryAspire },
  uk: { header: ukTranslations.header, tryAspire: ukTranslations.home.hero.tryAspire },
  'zh-CN': { header: zhCnTranslations.header, tryAspire: zhCnTranslations.home.hero.tryAspire },
};

type TestTranslator = ((key: string, values?: Record<string, string | number>) => string) & {
  dir: () => 'ltr';
};

function createTestTranslator(source: Record<string, unknown>): TestTranslator {
  const translator = ((key: string, values: Record<string, string | number> = {}) => {
    const value = key.split('.').reduce<unknown>((current, segment) => {
      if (typeof current !== 'object' || current === null || !(segment in current)) {
        return undefined;
      }

      return (current as Record<string, unknown>)[segment];
    }, source);

    if (typeof value !== 'string') return key;

    return Object.entries(values).reduce(
      (result, [name, replacement]) => result.replaceAll(`{{${name}}}`, String(replacement)),
      value
    );
  }) as TestTranslator;

  translator.dir = () => 'ltr';
  return translator;
}

const featureItems = [
  {
    icon: 'rocket',
    title: 'Deploy anywhere',
    description: 'Ship the same app model to more than one environment.',
    href: '/deployment/',
    label: 'See deployments',
    accent: 'blue',
  },
  {
    icon: 'puzzle',
    title: 'Integrate quickly',
    description: 'Add services without rebuilding your app architecture.',
    href: '/integrations/',
    accent: 'green',
  },
];

const capabilityItems = [
  {
    icon: 'laptop',
    title: 'Model distributed apps',
    description: 'Define services and references in one place.',
    href: '/get-started/app-host/',
  },
  {
    icon: 'rocket',
    title: 'Deploy consistently',
    description: 'Move from local orchestration to deployment artifacts.',
  },
];

const journeySteps = [
  {
    icon: 'download',
    title: 'Install the CLI',
    description: 'Get the Aspire tools onto your machine.',
    href: '/get-started/install-cli/',
  },
  {
    icon: 'open-book',
    title: 'Read the docs',
    description: 'Learn how the AppHost models your stack.',
    href: '/docs/',
    label: 'Browse docs',
  },
];

const basicRenderCases: BasicRenderCase[] = [
  {
    name: 'AsciinemaPlayer renders player options as data attributes',
    Component: AsciinemaPlayer,
    props: {
      src: '/casts/aspire-help.cast',
      rows: 18,
      autoPlay: true,
      controls: 'auto',
    },
    includes: [
      'asciinema-player-container',
      'data-src="/casts/aspire-help.cast"',
      'data-rows="18"',
      'data-autoplay="true"',
      'data-controls="auto"',
    ],
  },
  {
    name: 'ContainerImages renders primary and companion images for a package',
    Component: ContainerImages,
    props: { package: 'Aspire.Hosting.Redis' },
    includes: [
      'Container images for Aspire.Hosting.Redis',
      'Redis Commander',
      'RedisInsight',
      'Companion',
      'ghcr.io',
      'Copy to clipboard',
      'Source',
    ],
  },
  {
    name: 'ContainerImages filters to a single image and renders a title',
    Component: ContainerImages,
    props: {
      package: 'Aspire.Hosting.Redis',
      only: 'Redis Commander',
      title: 'Container image',
    },
    includes: [
      'Container image',
      'Redis Commander',
      'Companion',
      'data-code="ghcr.io/joeferner/redis-commander:latest"',
    ],
  },
  {
    name: 'Expand renders summary and slot content',
    Component: Expand,
    props: { summary: 'Expandable summary' },
    slots: { default: 'Expanded body' },
    includes: ['<details', 'Expandable summary', 'Expanded body'],
  },
  {
    name: 'CatalogSearchActiveFilters preserves the localized label for its bundled renderer',
    Component: CatalogSearchActiveFilters,
    props: { label: 'Filtres actifs' },
    includes: ['<catalog-search-active-filters', 'data-label="Filtres actifs"', 'data-labels="[]"', 'hidden'],
  },
  {
    name: 'InpageSearch keeps its API defaults',
    Component: InpageSearch,
    props: { id: 'api', placeholder: 'Search API', kinds: ['class', 'interface'], defaultStatsText: '20 types' },
    includes: ['id="api-search-input"', '<label class="search-sr-only', 'Search API', 'data-kind="class"', '20 types'],
  },
  {
    name: 'InpageSearch supports labeled discovery search and colored topic toggles',
    Component: InpageSearch,
    props: {
      id: 'glossary', label: 'Find a term', placeholder: 'Try AppHost',
      kinds: ['Foundations', 'Reference'], kindColors: { Foundations: 'var(--sl-color-purple)' },
      defaultStatsText: '32 terms',
    },
    includes: ['<label class="search-field-label', 'Find a term', 'data-kind="Foundations"', '--filter-color: var(--sl-color-purple)', 'aria-pressed="false"'],
  },
  {
    name: 'CTABanner renders calls to action',
    Component: CTABanner,
    props: {
      title: 'Get started with Aspire',
      description: 'Install the CLI and build an AppHost.',
      primaryCta: { label: 'Install now', href: '/get-started/install-cli/' },
      secondaryCta: { label: 'Read docs', href: '/docs/' },
    },
    includes: ['Get started with Aspire', 'Install now', '/get-started/install-cli/', 'Read docs'],
  },
  {
    name: 'CodespacesButton renders repository launch URL',
    Component: CodespacesButton,
    props: { owner: 'dotnet', repo: 'aspire' },
    includes: ['https://codespaces.new/dotnet/aspire', 'github.com/codespaces/badge.svg'],
  },
  {
    name: 'ContainerRuntimeChoices renders localized runtime options and Podman setup',
    Component: ContainerRuntimeChoices,
    props: {
      ariaLabel: 'コンテナーランタイムの選択肢',
      intro: 'ランタイムを 1 つ選択してください。',
      choices: [
        {
          id: 'docker',
          title: 'Docker Desktop',
          href: 'https://www.docker.com/products/docker-desktop',
          linkLabel: 'Docker Desktop をインストール',
          statusLabel: '推奨',
          description: 'Supported container runtime.',
        },
        {
          id: 'podman',
          title: 'Podman',
          href: 'https://podman.io/',
          linkLabel: 'Podman をインストール',
          statusLabel: '代替手段',
          description: 'Daemonless OCI runtime.',
        },
      ],
      podmanSetup: {
        heading: 'Aspire で Podman を使用する',
        body: 'ASPIRE_CONTAINER_RUNTIME を podman に設定します。',
        bashTitle: 'Bash で設定',
        powershellTitle: 'PowerShell で設定',
      },
    },
    includes: [
      'コンテナーランタイムの選択肢',
      'ランタイムを 1 つ選択してください。',
      'Docker Desktop',
      'Docker Desktop をインストール',
      'Podman',
      'ASPIRE_CONTAINER_RUNTIME=podman',
      'PowerShell で設定',
    ],
  },
  {
    name: 'ContainerRuntimeChoices renders per-choice runtime setup',
    Component: ContainerRuntimeChoices,
    props: {
      ariaLabel: 'Container runtime choices',
      intro: 'Pick a runtime.',
      choices: [
        {
          id: 'wslc',
          title: 'WSLc',
          href: 'https://learn.microsoft.com/windows/wsl/tutorials/wsl-containers',
          linkLabel: 'Set up WSLc',
          statusLabel: 'Windows only',
          statusHref: '#wslc-limitations',
          description: 'Built into WSL.',
          setup: {
            heading: 'Use WSLc with Aspire',
            body: 'Run `wsl --update`, then set `ASPIRE_CONTAINER_RUNTIME` to `wslc`.',
            value: 'wslc',
            bashTitle: 'Set WSLc runtime (Bash)',
            powershellTitle: 'Set WSLc runtime (PowerShell)',
          },
        },
      ],
    },
    slots: { wslc: '<p>WSLc limitations</p>' },
    includes: [
      'Use WSLc with Aspire',
      'href="#wslc-limitations"',
      '>wsl --update</code>',
      'ASPIRE_CONTAINER_RUNTIME=wslc',
      '&#x22;wslc&#x22;',
      'Set WSLc runtime (PowerShell)',
      '<p>WSLc limitations</p>',
    ],
  },
  {
    name: 'FluidGrid renders slot content',
    Component: FluidGrid,
    props: { minColumnWidth: '18rem', gap: '1rem' },
    slots: { default: '<div>Alpha</div><div>Beta</div>' },
    includes: ['Alpha', 'Beta', '--minColumnWidth: 18rem'],
  },
  {
    name: 'CapabilityGrid renders linked and static cards',
    Component: CapabilityGrid,
    props: { capabilities: capabilityItems, columns: 2 },
    includes: ['Model distributed apps', 'Learn more', '/get-started/app-host/', '--cap-cols: 2'],
  },
  {
    name: 'ReleaseCommunity renders the Aspire 13.6 core team roster and release contributors',
    Component: ReleaseCommunity,
    props: { version: '13.6' },
    includes: [
      'The Aspire core team is',
      '.png?size=96',
      'Special thanks to everyone whose pull requests shipped in Aspire 13.6',
      'https://github.com/marshalhayes',
      'https://github.com/afscrome',
      'https://github.com/zhiyuanliang-ms',
      '/community/contributors/',
      '/community/contributor-guide/',
    ],
  },
  {
    name: 'ReleaseCommunity renders the core team roster and release contributors',
    Component: ReleaseCommunity,
    props: { version: '13.4' },
    includes: [
      'The Aspire core team is',
      '.png?size=96',
      'Special thanks to everyone whose pull requests shipped in Aspire 13.4',
      'https://github.com/edmondshtogu',
      '/community/contributors/',
      '/community/contributor-guide/',
    ],
  },
  {
    name: 'Breadcrumb renders current location and links',
    Component: Breadcrumb,
    props: {
      crumbs: [
        { label: 'Docs', href: '/docs/', icon: 'docs' },
        { label: 'Reference', href: '/reference/overview/' },
        { label: 'Aspire.Hosting' },
      ],
    },
    includes: ['aria-label="Breadcrumb"', '/docs/', 'Reference', 'Aspire.<wbr>Hosting'],
  },
  {
    name: 'Breadcrumb renders the shared Dev Hub logo',
    Component: Breadcrumb,
    props: {
      crumbs: [
        { label: 'Dev Hub', href: '/hub/', icon: 'dev-hub' },
        { label: 'Glossary' },
      ],
    },
    includes: ['Dev Hub', '/hub/', 'M3.875 22.125', 'bc-inline'],
  },
  {
    name: 'FeatureShowcase renders feature cards',
    Component: FeatureShowcase,
    props: { features: featureItems },
    includes: ['Deploy anywhere', 'See deployments', '/integrations/'],
  },
  {
    name: 'QuickStartJourney renders step links',
    Component: QuickStartJourney,
    props: { steps: journeySteps },
    includes: ['Install the CLI', 'Browse docs', '/docs/'],
  },
  {
    name: 'LearnMore renders slot content',
    Component: LearnMore,
    slots: { default: '<a href="/docs/">Read more in the docs</a>' },
    includes: ['Read more in the docs', '/docs/'],
  },
  {
    name: 'MediaCard renders named and default slots',
    Component: MediaCard,
    props: { href: '/media/demo/' },
    slots: {
      media: '<img src="/example.png" alt="Example media">',
      default: '<p class="title">Media card body</p>',
    },
    includes: ['/media/demo/', 'Example media', 'Media card body'],
  },
  {
    name: 'YouTubeEmbed renders no-cookie iframe URL',
    Component: YouTubeEmbed,
    props: { videoId: 'dQw4w9WgXcQ', autoplay: true, title: 'Video player' },
    includes: ['youtube-nocookie.com/embed/dQw4w9WgXcQ', 'autoplay=1', 'mute=1', 'Video player'],
  },
  {
    name: 'YouTubeEmbed renders a non-autoplaying playlist',
    Component: YouTubeEmbed,
    props: { playlistId: 'UUW_UJkc7RhM_NPcDXnOCfrQ', title: 'Aspire uploads' },
    includes: ['youtube-nocookie.com/embed/videoseries', 'list=UUW_UJkc7RhM_NPcDXnOCfrQ', 'autoplay=0', 'Aspire uploads'],
  },
  {
    name: 'YouTubeEmbed defers the player behind an accessible play button',
    Component: YouTubeEmbed,
    props: { videoId: 'dQw4w9WgXcQ', title: 'Conference replay' },
    includes: ['data-yt-src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ', 'hidden', 'aria-label="Play: Conference replay"', 'href="https://www.youtube.com/watch?v=dQw4w9WgXcQ"', 'i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg'],
    excludes: [' src="https://www.youtube-nocookie.com'],
  },
  {
    name: 'TwitchEmbed defers its URL until the browser hostname is known',
    Component: TwitchEmbed,
    props: { channel: 'aspiredotdev', autoplay: true, title: 'Twitch stream' },
    includes: [
      'player.twitch.tv/?channel=aspiredotdev',
      'data-twitch-src=',
      'autoplay=true',
      'muted=true',
      'picture-in-picture',
      'Twitch stream',
    ],
  },
  {
    name: 'TwitchEmbed preserves an explicitly supplied parent',
    Component: TwitchEmbed,
    props: { channel: 'aspiredotdev', parent: 'embedded.example.com' },
    includes: ['src="https://player.twitch.tv/', 'parent=embedded.example.com'],
  },
  {
    name: 'IconLinkCard renders title, description and href',
    Component: IconLinkCard,
    props: {
      title: 'Explore guides',
      description: 'Helpful description',
      href: '/guides/',
      icon: 'rocket',
    },
    includes: ['Explore guides', 'Helpful description', '/guides/'],
  },
  {
    name: 'LicenseBadge links to extracted external license URL',
    Component: LicenseBadge,
    props: { title: 'MIT License: https://opensource.org/licenses/MIT' },
    includes: [
      'https://opensource.org/licenses/MIT',
      'aria-label="License: MIT License: https://opensource.org/licenses/MIT"',
    ],
  },
  {
    name: 'InstallDotNetPackage renders CLI and project snippets',
    Component: InstallDotNetPackage,
    props: { packageName: 'Aspire.Hosting.Redis' },
    includes: ['dotnet add package Aspire.Hosting.Redis', '#:package Aspire.Hosting.Redis@*'],
  },
  {
    name: 'InstallPackage renders CLI and package reference snippets',
    Component: InstallPackage,
    props: { packageName: 'Aspire.Hosting.Redis' },
    includes: ['aspire add', 'Aspire.Hosting.Redis', 'PackageReference (*.csproj)'],
  },
  {
    name: 'InstallAspireCLI renders both shell variants',
    Component: InstallAspireCLI,
    includes: ['https://aspire.dev/install.sh', 'https://aspire.dev/install.ps1', 'aspire --help'],
  },
  {
    name: 'IconAside renders a translated fallback title',
    Component: IconAside,
    props: { type: 'note' },
    slots: { default: 'Aside content' },
    includes: ['aria-label="aside.note"', 'Aside content'],
  },
  {
    name: 'Placeholder appends the Learn tracking query parameter',
    Component: Placeholder,
    props: {
      name: 'Redis',
      link: 'https://learn.microsoft.com/dotnet/aspire/database/redis',
      icon: 'seti:db',
    },
    includes: [
      'Redis integration docs coming soon',
      'WT.mc_id=aspire.dev',
      'Microsoft Learn: Redis docs',
    ],
  },
  {
    name: 'HeroSection renders the main heading and actions',
    Component: HeroSection,
    props: {
      title: 'Build',
      highlight: 'faster',
      subtitle: 'Model your stack in one place.',
      logo: heroImage,
      primaryCta: { label: 'Get started', href: '/get-started/' },
      secondaryCta: { label: 'Docs', href: '/docs/' },
    },
    includes: ['Build', 'faster', 'Get started', '/get-started/', 'Docs'],
  },
  {
    name: 'TopicHero renders optional CTAs, floating icons, and inline code in subtitles',
    Component: TopicHero,
    props: {
      title: 'Platform',
      highlight: 'overview',
      subtitle: 'Use `aspire publish` for handoff.',
      primaryCta: { label: 'Explore', href: '/docs/' },
      secondaryCta: { label: 'Deploy', href: '/deployment/' },
      icon: 'rocket',
      floatingIcons: ['open-book', 'puzzle'],
    },
    includes: [
      'Platform',
      'overview',
      'Explore',
      '/deployment/',
      'floating-icon',
      '>aspire publish</code>',
    ],
  },
  {
    name: 'ThemeImage renders light and dark sources',
    Component: ThemeImage,
    props: {
      light: heroImage,
      dark: heroImage,
      alt: 'Themed diagram',
      zoomable: false,
    },
    includes: ['theme-image', 'data-light=', 'data-dark=', 'Themed diagram'],
  },
  {
    name: 'ImageShowcase renders image text and CTA',
    Component: ImageShowcase,
    props: {
      title: 'Visualize your app',
      description: 'See resources, traces and endpoints together.',
      image: heroImage,
      imageAlt: 'Zoomed diagram',
      cta: { label: 'Read the guide', href: '/docs/' },
    },
    includes: ['Visualize your app', 'Zoomed diagram', 'Read the guide'],
  },
  {
    name: 'ImageShowcase renders theme-aware images',
    Component: ImageShowcase,
    props: {
      title: 'Debug with agents',
      description: 'Give agents dashboard context.',
      lightImage: heroImage,
      darkImage: heroImage,
      imageAlt: 'Themed dashboard dialog',
    },
    includes: [
      'Debug with agents',
      'theme-image',
      'data-light=',
      'data-dark=',
      'Themed dashboard dialog',
    ],
  },
  {
    name: 'LoopingImage preserves a single animation source and playback controls',
    Component: LoopingImage,
    props: { src: heroImage, alt: 'Animated dashboard' },
    includes: ['looping-image-toggle', 'Pause animation', 'Animated dashboard'],
  },
  {
    name: 'LoopingImage renders paired animation sources and a no-script fallback',
    Component: LoopingImage,
    props: { light: heroImage, dark: heroImage, alt: 'Themed animated dashboard' },
    includes: ['data-light-src=', 'data-dark-src=', 'data-themed-animation', '<noscript>', 'Pause animation'],
  },
  {
    name: 'LoopingVideo renders sources and toggle button state',
    Component: LoopingVideo,
    props: {
      title: 'Demo reel',
      sources: [
        { src: '/dashboard-graph.mp4', type: 'video/mp4', title: 'Demo' },
        { src: '/dashboard-graph.mp4', type: 'video/mp4', title: 'Dark demo', theme: 'dark' },
      ],
    },
    includes: ['data-sources=', 'looping-video-toggle', 'Pause video'],
  },
  {
    name: 'OsAwareTabs renders shell tabs and sync key script',
    Component: OsAwareTabs,
    props: { syncKey: 'terminal' },
    slots: { unix: 'echo unix', windows: 'Write-Host windows' },
    includes: ['Bash', 'PowerShell', 'data-sync-key="terminal"'],
  },
  {
    name: 'Pivot renders a pivot block wrapper',
    Component: Pivot,
    props: { id: 'lang-nodejs' },
    slots: { default: 'Node.js content' },
    includes: ['data-pivot-block="lang-nodejs"', 'Node.js content'],
  },
  {
    name: 'PivotSelector renders buttons and ids for each option',
    Component: PivotSelector,
    props: {
      key: 'lang',
      title: 'Choose a language',
      marginTop: 1,
      options: [
        { id: 'csharp', title: 'C#' },
        { id: 'typescript', title: 'TypeScript' },
        { id: 'java', title: 'Java', disabled: true },
      ],
    },
    includes: [
      'pivot-selector-lang',
      'data-pivot-option="csharp"',
      'Choose a language',
      'pivot-collapse-lang',
    ],
  },
  {
    name: 'SimpleAppHostCode renders both AppHost tabs',
    Component: SimpleAppHostCode,
    props: { lang: 'nodejs', mark: '3-5', collapse: '7-8' },
    includes: ['C#', 'TypeScript', 'builder.Build().Run'],
  },
  {
    name: 'CustomSelect renders a themed combobox and listbox',
    Component: CustomSelect,
    props: {
      id: 'sample-select',
      label: 'Select sample',
      menuWidth: 'content',
      options: [
        { value: 'stable', label: 'Stable', selected: true },
        { value: 'preview', label: 'Preview', description: 'Prerelease builds' },
      ],
    },
    includes: [
      'id="sample-select"',
      'role="combobox"',
      'role="listbox"',
      'data-custom-select-option',
      'Prerelease builds',
    ],
  },
  {
    name: 'InstallCliModal renders the modal controls and variants',
    Component: InstallCliModal,
    includes: [
      'id="install-cli-modal"',
      'id="version-select"',
      'data-version="staging"',
      'More installation options',
      'data-quality="release"',
      `>${latestAspireReleaseVersion}</strong>`,
      `datetime="${latestAspireReleaseDate}"`,
      `href="/whats-new/aspire-${currentAspireMajorMinorVersion.replace('.', '-').replace(/-0$/, '')}/"`,
    ],
  },
  {
    name: 'FooterPreferences renders theme toggle, selectors, and storage keys',
    Component: FooterPreferences,
    includes: [
      'id="footer-theme-toggle"',
      'role="radiogroup"',
      'id="footer-language-select"',
      'id="footer-kbd-select"',
      'data-detector="apple"',
      'Select theme',
      'Select keyboard shortcuts style',
    ],
  },
  {
    name: 'ThemeTransition renders the Aspire reveal controller and mascot hooks',
    Component: ThemeTransition,
    props: {
      sunglassesSrc: '/aspiry-sunglasses.svg',
      nightVisionSrc: '/aspiry-night-vision.svg',
    },
    includes: [
      'id="aspire-theme-transition"',
      'data-sunglasses-src="/aspiry-sunglasses.svg"',
      'data-night-vision-src="/aspiry-night-vision.svg"',
      'ThemeTransition.astro?astro&type=script',
    ],
  },
  {
    name: 'AccessibleCodeButtons renders accessibility enhancement script',
    Component: AccessibleCodeButtons,
    includes: ['AccessibleCodeButtons.astro?astro&type=script'],
  },
  {
    name: 'AppHostBuilder renders both language groups and code display container',
    Component: AppHostBuilder,
    includes: [
      'data-code-lang="csharp"',
      'data-code-lang="typescript"',
      'data-apphost-builder',
      'data-code-stage',
      'data-editor-caret',
      'data-editor-motion-toggle',
      'data-disable-copy',
      'data-pagefind-ignore',
      'data-toggle="database"',
    ],
  },
  {
    name: 'YouTubeCard renders metadata and embed shell',
    Component: YouTubeCard,
    props: {
      href: 'dQw4w9WgXcQ',
      title: 'Guided demo',
      description: 'Walk through the workflow',
      tags: ['demo', 'video'],
    },
    includes: ['Guided demo', 'Walk through the workflow', 'videoid="dQw4w9WgXcQ"'],
  },
  {
    name: 'YouTubeGrid renders each supplied video card',
    Component: YouTubeGrid,
    props: {
      videos: [
        { href: 'dQw4w9WgXcQ', title: 'First video', tags: ['intro'] },
        { href: '9bZkp7q19f0', title: 'Second video', tags: ['advanced'] },
      ],
    },
    includes: ['First video', 'Second video'],
  },
  {
    name: 'VimeoCard renders metadata and embed shell',
    Component: VimeoCard,
    props: {
      href: '76979871',
      title: 'Conference talk',
      description: 'Recorded presentation',
      tags: ['talk'],
    },
    includes: ['Conference talk', 'Recorded presentation', '76979871'],
  },
  {
    name: 'VimeoGrid renders each supplied video card',
    Component: VimeoGrid,
    props: {
      videos: [
        { href: '76979871', title: 'Opening keynote', tags: ['keynote'] },
        { href: '22439234', title: 'Closing session', tags: ['wrap-up'] },
      ],
    },
    includes: ['Opening keynote', 'Closing session'],
  },
  {
    name: 'AspireMap renders the themed community map image',
    Component: AspireMap,
    includes: ['Map showing Aspire community locations around the world', 'theme-image'],
  },
  {
    name: 'ThreeTierAspire renders the comparison slider and code labels',
    Component: ThreeTierAspire,
    includes: [
      'Docker Compose',
      'AppHost',
      'docker-compose.yml',
      'aria-label="Slide to compare Docker Compose and C# AppHost"',
    ],
  },
];

const sampleCardFixture = {
  name: 'redis-sample',
  title: 'Redis sample',
  description: [
    '**This sample** shows how to connect an API and dashboard to Redis for local development.',
    'It also demonstrates configuration, diagnostics, and a longer description so the card renders its read-more behavior when a thumbnail is present.',
  ].join('\n\n'),
  href: 'https://github.com/dotnet/aspire-samples/tree/main/samples/redis-sample',
  readme: '# Redis sample\n\nThis sample shows how to connect an API and dashboard to Redis.',
  tags: ['csharp', 'redis', 'docker', 'metrics', 'postgresql', 'kafka'],
  thumbnail: '~/assets/samples/placeholder.png',
  appHost: 'csproj' as const,
  detailHref: '/reference/samples/redis-sample/',
  resolvedThumbnail: heroImage,
};

const sampleDetailFixture = {
  ...sampleCardFixture,
  appHost: 'typescript' as const,
  appHostPath: 'apphost.ts',
  appHostCode: [
    'import { createBuilder } from "./.modules/aspire.js";',
    '',
    'const builder = await createBuilder();',
    '',
    'await builder.addRedis("cache");',
    '',
    'await builder.build().run();',
  ].join('\n'),
  description: '**This sample** shows how to connect an API and dashboard to Redis.',
  readme: [
    '# Redis sample',
    '',
    'This sample shows how to connect an API and dashboard to Redis.',
    '',
    '![Screenshot of the sample](~/assets/samples/aspire-shop/aspireshop-frontend-complete.png)',
    '',
    '**Theme-aware view**',
    '',
    '![Theme-aware app in light mode](~/assets/samples/aspire-shop/aspireshop-frontend-light.png#gh-light-mode-only)',
    '![Theme-aware app in dark mode](~/assets/samples/aspire-shop/aspireshop-frontend-dark.png#gh-dark-mode-only)',
    '',
    '![Partial theme fallback in light mode](~/assets/samples/aspire-shop/aspireshop-frontend-light.png#gh-light-mode-only)',
    '![Partial theme fallback in dark mode](~/assets/samples/aspire-shop/missing-dark.png#gh-dark-mode-only)',
    '',
    'See the [application project](./src/RedisSample.AppHost) for implementation details.',
    '',
    'A [broken empty link]() must be dropped, not rewritten.',
    '',
    '1. Open the app.',
    '',
    '   ![Screenshot of the sample step](~/assets/samples/volume-mount/volume-mount-frontend-login.png)',
    '',
    '1. Check the Docker volume.',
    '',
    '   ```shell',
    '   > docker volume ls -f name=sqlserver',
    '   DRIVER    VOLUME NAME',
    '   local     volume-data',
    '   ```',
    '',
    '1. Play around inside the dashboard:',
    '',
    '   1. Change the time range.',
    '   1. Enable auto-refresh.',
    '',
    '## Architecture',
    '',
    '```mermaid',
    'flowchart LR',
    '    Browser --> Api',
    '```',
    '',
    '## Running The App',
    '',
    'Run `aspire run` from the sample directory.',
    '',
    '**Angular**',
    '',
    '![Angular app](~/assets/samples/aspire-with-javascript/angular-app.png)',
    '',
    '**React**',
    '',
    '![React app](~/assets/samples/aspire-with-javascript/react-app.png)',
    '',
    '> [!NOTE]',
    '> Run with `--watch` for hot reload during development.',
    '',
    '> [!WARNING]',
    '> Stop the app before deleting the docker volume.',
    '',
    '```csharp title="AppHost.cs"',
    'var builder = DistributedApplication.CreateBuilder(args);',
    'builder.Build().Run();',
    '```',
  ].join('\n'),
};

const sampleGridSamples = [
  {
    name: 'orders',
    title: 'Orders sample',
    description: 'Order processing with Redis and PostgreSQL.',
    href: 'https://github.com/dotnet/aspire-samples/tree/main/samples/orders',
    readme: 'README.md',
    tags: ['csharp', 'redis'],
    thumbnail: null,
  },
  {
    name: 'catalog',
    title: 'Catalog sample',
    description: 'Catalog service with observability.',
    href: 'https://github.com/dotnet/aspire-samples/tree/main/samples/catalog',
    readme: 'README.md',
    tags: ['metrics', 'postgresql'],
    thumbnail: null,
  },
  {
    name: 'aspire-shop',
    title: 'Aspire Shop',
    description: 'Catalog and cart sample.',
    href: 'https://github.com/dotnet/aspire-samples/tree/main/samples/aspire-shop',
    readme: 'README.md',
    tags: ['blazor'],
    thumbnail: {
      light: '~/assets/samples/aspire-shop/aspireshop-frontend-light.png#gh-light-mode-only',
      dark: '~/assets/samples/aspire-shop/aspireshop-frontend-dark.png#gh-dark-mode-only',
    },
  },
];

const sessions = [
  {
    title: 'Shipping distributed apps',
    speakers: [{ name: 'Ada Lovelace', jobTitle: 'Engineer', company: 'Contoso' }],
    abstract: 'A practical session on shipping distributed systems with Aspire.',
    timeslot: '09:00 AM',
    duration: '45 min',
  },
  {
    title: 'Observability by default',
    speakers: [{ name: 'Grace Hopper' }],
    abstract: 'Metrics, logs, and traces out of the box.',
    timeslot: '09:00 AM',
    keynote: true,
  },
];

const integrationsFixture = [
  {
    title: 'Lower Priority Package',
    href: '/integrations/lower/',
    icon: 'seti:db',
    description: 'A package with fewer downloads.',
    downloads: 10,
    tags: ['official'],
  },
  {
    title: 'Higher Priority Package',
    href: '/integrations/higher/',
    icon: 'seti:db',
    description: 'A package with many downloads.',
    downloads: 250,
    tags: ['official', 'hosting'],
  },
];

describe('custom Astro component render coverage', () => {
  it('does not request Twitch with a build-time hostname before client initialization', async () => {
    const html = await renderComponent(TwitchEmbed, {
      props: { channel: 'aspiredotdev' },
      requestUrl: 'https://aspire.dev/community/videos/',
    });
    const iframe = html.match(/<iframe\b[^>]*>/)?.[0];
    expect(iframe).toBeDefined();
    expect(iframe).toContain('data-twitch-src="https://player.twitch.tv/');
    expect(iframe).not.toMatch(/\ssrc=/);
    expect(iframe).not.toContain('parent=');
    expect(html).toContain('<noscript>');
  });

  for (const testCase of basicRenderCases) {
    it(testCase.name, async () => {
      const html = normalizeHtml(
        await renderComponent(testCase.Component, {
          props: testCase.props,
          slots: testCase.slots,
          requestUrl: testCase.requestUrl,
        })
      );

      for (const fragment of testCase.includes) {
        expect(html).toContain(fragment);
      }
      for (const fragment of testCase.excludes ?? []) {
        expect(html).not.toContain(fragment);
      }
    });
  }

  it('pairs Aspire map palette variants with their matching themes', async () => {
    const html = normalizeHtml(await renderComponent(AspireMap));

    expect(html).toMatch(/data-light="[^"]*map-lightdots\.svg/);
    expect(html).toMatch(/data-dark="[^"]*map-darkdots\.svg/);
  });

  it('renders TypeScript first for Aspire language pivots only', async () => {
    const appHostHtml = normalizeHtml(
      await renderComponent(PivotSelector, {
        props: {
          key: 'aspire-lang',
          options: [
            { id: 'csharp', title: 'C#' },
            { id: 'typescript', title: 'TypeScript' },
          ],
        },
      })
    );
    const genericHtml = normalizeHtml(
      await renderComponent(PivotSelector, {
        props: {
          key: 'language',
          options: [
            { id: 'csharp', title: 'C#' },
            { id: 'typescript', title: 'TypeScript' },
          ],
        },
      })
    );

    const typeScriptOption = 'data-pivot-option="typescript"';
    const csharpOption = 'data-pivot-option="csharp"';

    expect(appHostHtml).toContain(typeScriptOption);
    expect(appHostHtml).toContain(csharpOption);
    expect(genericHtml).toContain(csharpOption);
    expect(genericHtml).toContain(typeScriptOption);
    expect(appHostHtml.indexOf(typeScriptOption)).toBeLessThan(appHostHtml.indexOf(csharpOption));
    expect(genericHtml.indexOf(csharpOption)).toBeLessThan(genericHtml.indexOf(typeScriptOption));
  });

  it('renders the canonical TypeScript tab and apphost.mts before C#', async () => {
    const html = normalizeHtml(
      await renderComponent(SimpleAppHostCode, {
        props: { lang: 'nodejs' },
      })
    );

    expect(html).toContain('TypeScript');
    expect(html).toContain('C#');
    expect(html.indexOf('TypeScript')).toBeLessThan(html.indexOf('C#'));
    expect(html).toContain('apphost.mts');
  });

  it('AppHostBuilder omits invalid npm package installation APIs from every code variant', async () => {
    const html = normalizeHtml(await renderComponent(AppHostBuilder));

    expect(html).not.toMatch(/withNpmPackageInstallation/i);
  });

  it('ThemeImage contains non-square artwork via the optimizer, not rendered markup', async () => {
    // The no-crop behavior for non-square theme images must come from the
    // `getImage({ fit: 'contain' })` optimizer options (baked into the
    // pre-generated `data-light`/`data-dark` variants) plus CSS `object-fit` —
    // NOT from a `fit` attribute on the rendered <img>. `fit` is not a valid
    // HTML image attribute, so passing it through would emit inert, invalid
    // markup (see PR #1372 review). `heroImage` is a non-square (2350x1808)
    // asset requested at 100x100, so containment is meaningful here.
    const html = normalizeHtml(
      await renderComponent(ThemeImage, {
        props: {
          light: heroImage,
          dark: heroImage,
          alt: 'Themed diagram',
          width: 100,
          height: 100,
          zoomable: false,
        },
      })
    );

    // Optimizer contract: both themed variants are generated with fit=contain.
    expect(html).toMatch(/data-light="[^"]*fit=contain/);
    expect(html).toMatch(/data-dark="[^"]*fit=contain/);

    // Regression: `fit` must not leak onto the rendered <img> as an attribute.
    expect(html).not.toContain('fit="contain"');
  });

  it('ThemeImage changes development URLs only when image contents change', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'theme-image-'));
    const path = join(directory, 'diagram.png');
    const contents = await readFile(new URL('../../src/assets/aspire-hero.png', import.meta.url));
    const image = { ...heroImage, src: `/@fs/${path.replaceAll('\\', '/')}` };
    const render = async () =>
      normalizeHtml(
        await renderComponent(ThemeImage, {
          props: { light: image, dark: image, alt: 'Versioned diagram', zoomable: false },
        })
      );
    const sources = (html: string) => [
      html.match(/data-light="([^"]+)"/)?.[1],
      html.match(/data-dark="([^"]+)"/)?.[1],
    ];

    try {
      await writeFile(path, contents);
      const first = sources(await render());
      expect(first.every(Boolean)).toBe(true);
      expect(sources(await render())).toEqual(first);

      await writeFile(path, Buffer.concat([contents, Buffer.from('updated')]));
      const updated = sources(await render());
      expect(updated[0]).not.toEqual(first[0]);
      expect(updated[1]).not.toEqual(first[1]);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it('LoopingImage defers themed requests until the page theme is known', async () => {
    const html = normalizeHtml(
      await renderComponent(LoopingImage, {
        props: { light: heroImage, dark: heroImage, alt: 'Themed animation' },
      })
    );
    const animation = [...html.matchAll(/<img\b[^>]*>/g)]
      .map(([tag]) => tag)
      .find((tag) => tag.includes('data-light-src=') && tag.includes('data-dark-src='));

    expect(animation).toBeDefined();
    expect(animation).toContain('data-light-src=');
    expect(animation).toContain('data-dark-src=');
    expect(animation).not.toMatch(/\ssrc=/);
    expect(html).toContain('looping-image-fallback');
  });

  it('keeps every statement-player locale complete and preserves technology names', () => {
    const source = enTranslations.landing.statementPlayer;
    const quoteIds = Object.keys(source.quotes);
    const expectedPlaceholders = ['{{heading}}', '{{index}}', '{{text}}', '{{total}}'];
    const technologyNames = [
      'Aspire',
      'AppHost',
      'OpenTelemetry',
      'Kubernetes',
      'CI/CD',
      'YAML',
      'C#',
      'JavaScript',
      'Python',
      'Java',
      'Go',
    ];

    for (const [locale, player] of Object.entries(statementPlayerTranslations)) {
      expect(Object.keys(player.quotes), `${locale} quote IDs`).toEqual(quoteIds);
      expect(player.regionLabel.trim(), `${locale} region label`).not.toBe('');
      expect(player.controlsLabel.trim(), `${locale} controls label`).not.toBe('');
      expect(player.pauseLabel.trim(), `${locale} pause label`).not.toBe('');
      expect(player.playLabel.trim(), `${locale} play label`).not.toBe('');
      expect(player.randomLabel.trim(), `${locale} random label`).not.toBe('');
      expect(player.learnMoreLabel.trim(), `${locale} Learn more label`).not.toBe('');

      const placeholders = player.announcement.match(/\{\{[^}]+\}\}/g)?.sort() ?? [];
      expect(placeholders, `${locale} announcement placeholders`).toEqual(expectedPlaceholders);

      for (const quoteId of quoteIds) {
        const sourceQuote = source.quotes[quoteId as keyof typeof source.quotes];
        const translatedQuote = player.quotes[quoteId as keyof typeof player.quotes];

        expect(translatedQuote.heading.trim(), `${locale} quote ${quoteId} heading`).not.toBe('');
        expect(translatedQuote.text, `${locale} quote ${quoteId} Aspire prefix`).toMatch(/^Aspire/);

        for (const technologyName of technologyNames) {
          if (sourceQuote.text.includes(technologyName)) {
            expect(
              translatedQuote.text,
              `${locale} quote ${quoteId} must preserve ${technologyName}`
            ).toContain(technologyName);
          }
        }
      }
    }
  });

  it('keeps every header action localized with the shared Try Aspire copy', () => {
    for (const [locale, labels] of Object.entries(headerActionTranslations)) {
      expect(labels.header.docs.trim(), `${locale} Docs label`).not.toBe('');
      expect(labels.header.try.trim(), `${locale} compact Try label`).not.toBe('');
      expect(labels.tryAspire.trim(), `${locale} Try Aspire label`).not.toBe('');
    }
  });

  it('filters GitHubRepoStats by repository name when multiple stats are provided', async () => {
    const html = normalizeHtml(
      await renderComponent(GitHubRepoStats, {
        props: {
          repoName: 'frontend',
          stats: [
            {
              name: 'site',
              repo: 'https://github.com/microsoft/aspire.dev',
              stars: 100,
              license: 'https://opensource.org/licenses/MIT',
              licenseName: 'MIT',
            },
            {
              name: 'frontend',
              repo: 'https://github.com/microsoft/aspire.dev/tree/main/src/frontend',
              stars: 42,
              license: 'https://opensource.org/licenses/MIT',
              licenseName: 'MIT',
            },
          ],
        },
      })
    );

    expect(html).toContain('frontend');
    expect(html).toContain('42');
    expect(html).not.toContain('>100<');
  });

  it('renders SampleCard with read-more content and tag overflow badge', async () => {
    const html = normalizeHtml(
      await renderComponent(SampleCard, { props: { sample: sampleCardFixture } })
    );

    expect(html).toContain('Redis sample');
    expect(html).toContain('has-thumbnail');
    expect(html).toContain('This sample shows how to connect an API and dashboard to Redis');
    expect(html).not.toContain('**This sample**');
    expect(html).toContain('data-sample-detail-href="/reference/samples/redis-sample/"');
    expect(html).toContain('href="/reference/samples/redis-sample/"');
    expect(html).toContain('data-read-more');
    expect(html).toContain('View on GitHub');
    expect(html).toContain(
      'href="https://github.com/dotnet/aspire-samples/tree/main/samples/redis-sample"'
    );
    expect(html).toContain('+1');
    expect(html).toContain('data-apphost="csproj"');
    expect(html).toContain('C# (csproj) AppHost');

    // The AppHost pill must live in the footer next to the "View on GitHub"
    // link rather than higher up in the card body, so the badge sits on the
    // bottom-left opposite the GitHub link on the bottom-right.
    const footerOpen = html.search(/class="footer\b/);
    const apphostInFooter = html.indexOf('apphost-pill');
    const githubLinkInFooter = html.indexOf('View on GitHub');
    expect(footerOpen).toBeGreaterThan(-1);
    expect(apphostInFooter).toBeGreaterThan(footerOpen);
    expect(githubLinkInFooter).toBeGreaterThan(apphostInFooter);
  });

  it('renders SampleGrid controls and sample cards', async () => {
    const html = normalizeHtml(
      await renderComponent(SampleGrid, {
        props: { samples: sampleGridSamples },
        locals: { t: Object.assign((key: string) =>
          enTranslations.catalogSearch[key.replace('catalogSearch.', '') as keyof typeof enTranslations.catalogSearch] ?? key,
          { dir: () => 'ltr' as const }) },
      })
    );

    expect(html).toContain('data-samples-browser');
    expect(html).toContain('Search samples');
    expect(html).toContain('aria-label="1 sample"');
    expect(html).toContain('Orders sample');
    expect(html).toContain('Catalog sample');
    expect(html).toContain('Aspire Shop');
    expect(html).toContain('/reference/samples/orders/');
    expect(html).toContain('/reference/samples/catalog/');
    expect(html).toContain('/reference/samples/aspire-shop/');
    expect(html).toContain('theme-image');
    expect(html).toContain('data-light=');
    expect(html).toContain('data-dark=');
    expect(html).toContain(enTranslations.catalogSearch.guidance);

    expect(html).not.toContain('data-active-filter-bar');
    expect(html).toContain('Clear filters');
    expect(html).toContain('data-clear-all');
    expect(html).toContain('Reset all');
    expect(html).toContain('aria-label="Clear search"');
    expect(html).toContain('aria-live="polite"');

    // The browse view persists the active search and tag filters in the
    // URL so a link like `/reference/samples/?q=redis&tags=cache` lands on a
    // pre-filtered view. The inline script must wire up both directions of
    // that sync — reading the query string on load and rewriting it via
    // `history.replaceState` whenever the filters change.
    expect(html).toContain('readFiltersFromUrl');
    expect(html).toContain('URLSearchParams');
    expect(html).toContain('history.replaceState');
  });

  it('renders SampleDetail with README content and sample actions', async () => {
    const html = normalizeHtml(
      await renderComponent(SampleDetail, {
        props: {
          sample: sampleDetailFixture,
          samplesHref: '/reference/samples/',
        },
      })
    );

    expect(html).toContain('Aspire sample');
    expect(html).toContain('TypeScript AppHost');
    expect(html).toContain('data-apphost="typescript"');
    expect(html).toContain('This sample shows how to connect an API and dashboard to Redis.');
    expect(html).not.toContain('**This sample**');
    expect(html).toContain('Running the app');
    expect(html).not.toContain('Running The App');
    expect(html).toContain('sl-heading-wrapper level-h2');
    expect(html).toContain('sl-steps');
    // Nested ordered lists must NOT be wrapped in another `<Steps>` —
    // Starlight's `<Steps>` is meant for top-level numbered procedures, and
    // nesting it produces double-numbered chrome and a broken visual rhythm.
    // `<Steps>` adds the `sl-steps` class to the inner `<ol>`, so a nested
    // `<Steps>` would produce a second `class="sl-steps"` (or `sl-steps `)
    // occurrence in the rendered output.
    const stepsWrapperCount = (html.match(/class="[^"]*\bsl-steps\b/g) || []).length;
    expect(stepsWrapperCount).toBe(1);
    expect(html).toContain('Change the time range.');
    expect(html).toContain('Enable auto-refresh.');
    expect(html).toContain('data-language="bash"');
    expect(html).toContain('volume-data');
    expect(html).toContain('id="architecture"');
    expect(html).toContain('class="mermaid');
    expect(html).toContain('pele-flowchart');
    expect(html).toContain('data-processed="true"');
    expect(html).toContain('expressive-code');
    expect(html).toContain('AppHost.cs');
    expect(html).toContain('Sample screenshots');
    expect(html).toContain('Screenshot of the sample');
    expect(html).toContain('starlight-image-zoom-zoomable');
    expect(html).toContain('Zoom image: Screenshot of the sample');
    expect(html).toContain('Zoom image: Theme-aware app');
    expect(html).toContain('Zoom image: Partial theme fallback');
    expect(html).toContain('Zoom image: Screenshot of the sample step');
    expect(html).toContain('Select an image to zoom in.');
    expect(html).toContain('theme-image');
    expect(html).toContain('data-light=');
    expect(html).toContain('data-dark=');
    expect(html).toMatch(/<figcaption[^>]*>Theme-aware app<\/figcaption>/);
    expect(html).not.toContain('Theme-aware app in light mode');
    expect(html).not.toContain('Theme-aware app in dark mode');
    expect(html).toMatch(/<figcaption[^>]*>Partial theme fallback<\/figcaption>/);
    expect(html).not.toContain('Partial theme fallback in light mode');
    expect(html).not.toContain('Partial theme fallback in dark mode');
    expect(html).toContain('View on GitHub');
    expect(html).toContain('Browse all samples');
    expect(html).toContain('href="/reference/samples/"');
    expect(html).toContain(
      'href="https://github.com/dotnet/aspire-samples/tree/main/samples/redis-sample/src/RedisSample.AppHost"'
    );

    // A link with an empty destination (`[text]()`) must be dropped entirely —
    // matching the previous marked renderer — rather than being rewritten to a
    // broken sample-relative URL pointing at the sample root (PR #1311 review).
    expect(html).not.toContain('broken empty link');
    expect(html).not.toContain(
      'href="https://github.com/dotnet/aspire-samples/tree/main/samples/redis-sample/"'
    );

    // The AppHost code section renders above the README with the kicker,
    // a short blurb (no <h2>), and a "View on GitHub" link to the raw source.
    expect(html).toContain('id="sample-apphost-kicker"');
    expect(html).toContain('sample-apphost-blurb');
    expect(html).not.toContain('The apphost.ts entry point');
    expect(html).not.toContain('id="sample-apphost-heading"');
    expect(html).toContain('data-language="typescript"');
    expect(html).toContain('createBuilder()');
    expect(html).toContain(
      'href="https://github.com/dotnet/aspire-samples/blob/main/samples/redis-sample/apphost.ts"'
    );

    // GitHub-style alerts (`> [!NOTE]`, `> [!WARNING]`, etc.) in the README
    // must render as Starlight Asides instead of leaking through as plain
    // <blockquote> elements, and the `[!KIND]` marker must be stripped from
    // the rendered body so it never appears as literal text.
    expect(html).toContain('starlight-aside starlight-aside--note');
    expect(html).toContain('starlight-aside starlight-aside--caution');
    expect(html).toContain('Run with');
    expect(html).toContain('hot reload during development');
    expect(html).toContain('Stop the app before deleting the docker volume.');
    expect(html).not.toContain('[!NOTE]');
    expect(html).not.toContain('[!WARNING]');

    // Short label paragraphs like `**Angular**` and `**React**` immediately
    // before a standalone image must be suppressed in the README body so they
    // don't appear as dangling text after the image is extracted into the
    // gallery. The images themselves still surface in the screenshots grid.
    expect(html).toContain('Zoom image: Angular app');
    expect(html).toContain('Zoom image: React app');
    expect(html).not.toMatch(/<p>\s*<strong>\s*Angular\s*<\/strong>\s*<\/p>/);
    expect(html).not.toMatch(/<p>\s*<strong>\s*React\s*<\/strong>\s*<\/p>/);
    expect(html).not.toMatch(/<p>\s*<strong>\s*Theme-aware view\s*<\/strong>\s*<\/p>/);

    // The primary "View on GitHub" CTA in the hero uses the Starlight `github`
    // icon on the left of the label and no longer ships the external-link
    // icon on the right. Match its reference into the shared icon sprite.
    const githubIconPath = '.sprite.svg#i-github';
    expect(html).toContain(githubIconPath);
    const primaryCtaStart = html.search(/class="sample-action primary\b/);
    const primaryCtaEnd = html.indexOf('</a>', primaryCtaStart);
    expect(primaryCtaStart).toBeGreaterThan(-1);
    const primaryCtaHtml = html.slice(primaryCtaStart, primaryCtaEnd);
    expect(primaryCtaHtml).toContain(githubIconPath);
    const ctaIconIndex = primaryCtaHtml.indexOf(githubIconPath);
    const ctaLabelIndex = primaryCtaHtml.indexOf('View on GitHub');
    expect(ctaIconIndex).toBeLessThan(ctaLabelIndex);
  });

  it('strips emphasized first paragraphs and long emphasized labels (paragraphPlainText doubling regression)', async () => {
    // Regression for the marked-token doubling bug in SampleDetail's
    // paragraphPlainText: marked carries both a `text` field and a `tokens`
    // array on `strong`/`em`/`del`. Walking both produced "foofoo" for `**foo**`,
    // which silently broke both consumers of paragraphPlainText:
    //
    //   1. dropLeadingSummaryParagraph compares the first README paragraph's
    //      text against the hero summary via startsWith. Any inline emphasis
    //      in that paragraph doubled its characters, the prefix match failed,
    //      and the duplicated summary sentence leaked into the rendered body.
    //
    //   2. paragraphIsShortLabel bails on paragraphs longer than 60 chars.
    //      Doubling an emphasized 40+ char label pushed it past the cap, so
    //      paragraphIsShortLabel rejected it and the dangling label paragraph
    //      stayed in the body after its image was extracted into the gallery.
    //
    // Both bugs are observable from the rendered HTML, so we exercise the
    // real SampleDetail render rather than reaching for the private helper.
    const distinctiveSummarySentence =
      'Boldy Aspire production monitoring sample with realtime metrics.';
    const longEmphasizedLabel = 'Aspire dashboard production monitoring view label';

    const html = normalizeHtml(
      await renderComponent(SampleDetail, {
        props: {
          sample: {
            ...sampleCardFixture,
            description: '**Boldy** Aspire production monitoring sample with realtime metrics.',
            readme: [
              '# Title',
              '',
              // First README paragraph: same sentence as the summary but
              // with emphasis. dropLeadingSummaryParagraph must still
              // recognize it and remove it from the body.
              '**Boldy** Aspire production monitoring sample with realtime metrics.',
              '',
              // 49-char emphasized label preceding a standalone image.
              // 49 ≤ 60 → paragraphIsShortLabel must classify it as a
              // dangling label and filterDanglingLabels must drop it
              // before the image is extracted into the gallery. With
              // the doubling bug, plain length measures 98 and the
              // label survives as orphan text.
              `**${longEmphasizedLabel}**`,
              '',
              '![Aspire dashboard](~/assets/samples/aspire-shop/aspireshop-frontend-complete.png)',
            ].join('\n'),
          },
          samplesHref: '/reference/samples/',
        },
      })
    );

    // 1. The summary sentence renders exactly once: in the hero block. If
    //    the leading README paragraph isn't dropped, it appears a second
    //    time in the README body and the count rises to 2.
    const escaped = distinctiveSummarySentence.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const summaryMatches = html.match(new RegExp(escaped, 'g')) ?? [];
    expect(summaryMatches.length, 'summary sentence should appear exactly once (hero only)').toBe(
      1
    );

    // 2. The long emphasized label is gone from the body. Its image still
    //    surfaces in the gallery so the screenshot itself is preserved.
    expect(html).not.toContain(longEmphasizedLabel);
    expect(html).toContain('Zoom image: Aspire dashboard');
  });

  it('drops markdown tables from plain-text sample descriptions', async () => {
    const { sampleDescriptionText } = await import('@utils/samples');

    expect(
      sampleDescriptionText(
        'Intro paragraph.\n\n| Sample | AppHost |\n| --- | --- |\n| [C# basics](./basics/) | C# |\n\nClosing paragraph.'
      )
    ).toBe('Intro paragraph.\n\nClosing paragraph.');
  });

  it('drops markdown tables missing leading/trailing pipes', async () => {
    const { sampleDescriptionText } = await import('@utils/samples');

    expect(
      sampleDescriptionText('Intro paragraph.\n\nSample | AppHost\n--- | ---\nC# basics | C#\n\nClosing paragraph.')
    ).toBe('Intro paragraph.\n\nClosing paragraph.');
  });

  it('drops markdown tables with alignment markers', async () => {
    const { sampleDescriptionText } = await import('@utils/samples');

    expect(
      sampleDescriptionText(
        'Intro paragraph.\n\n| Sample | AppHost |\n|:---|---:|\n| C# basics | C# |\n\nClosing paragraph.'
      )
    ).toBe('Intro paragraph.\n\nClosing paragraph.');
  });

  it('builds sample markdown payload with absolute image URLs and metadata preamble', async () => {
    const { appHostLabel, buildSampleMarkdown } = await import('@utils/samples');

    const markdown = buildSampleMarkdown(
      {
        name: 'redis-sample',
        title: 'Redis sample',
        description: 'A short description.',
        href: 'https://github.com/dotnet/aspire-samples/tree/main/samples/redis-sample',
        readme: '# Redis sample\n\n![alt](~/assets/samples/redis-sample/foo.png)',
        readmeRaw:
          '# Redis sample\n\nIntro paragraph.\n\n![Screenshot](./images/screenshot.png)\n\n![External](https://example.com/x.png)\n',
        tags: ['csharp', 'redis'],
        thumbnail: null,
        appHost: 'csproj',
      },
      { appHostLabel }
    );

    expect(markdown).toContain('**Source:** [redis-sample]');
    expect(markdown).toContain('**AppHost:** C# AppHost');
    expect(markdown).toContain('**Tags:** csharp, redis');
    expect(markdown).toContain(
      '![Screenshot](https://raw.githubusercontent.com/dotnet/aspire-samples/main/samples/redis-sample/images/screenshot.png)'
    );
    expect(markdown).toContain('![External](https://example.com/x.png)');
    expect(markdown.endsWith('\n')).toBe(true);
  });

  it('renders SessionCard speaker metadata and time badge', async () => {
    const html = normalizeHtml(
      await renderComponent(SessionCard, { props: { ...sessions[0], index: 1 } })
    );

    expect(html).toContain('Shipping distributed apps');
    expect(html).toContain('Ada Lovelace');
    expect(html).toContain('09:00 AM');
    expect(html).toContain('45 min');
  });

  it('renders SessionGrid grouped by timeslot with search controls', async () => {
    const html = normalizeHtml(await renderComponent(SessionGrid, { props: { sessions } }));

    expect(html).toContain('catalogSearch.sessionsLabel');
    expect(html).toContain('catalogSearch.sessionsEmpty');
    expect(html).toContain('data-session-recover');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('Shipping distributed apps');
    expect(html).toContain('Observability by default');
    expect(html).toContain('09:00 AM');
  });

  it('distinguishes empty gallery datasets from zero search matches', async () => {
    const integrations = await renderComponent(Integrations, {
      props: { integrations: [], availableDocs: [] },
    });
    expect(integrations).toContain('catalogSearch.integrationsUnavailable');
    expect(integrations).not.toMatch(/<button[^>]*data-integration-recover/);
    const samples = await renderComponent(SampleGrid, { props: { samples: [] } });
    expect(samples).toContain('catalogSearch.samplesUnavailable');
    expect(samples).not.toMatch(/<p[^>]*>catalogSearch.samplesEmpty<\/p>/);
    const emptySessions = await renderComponent(SessionGrid, { props: { sessions: [] } });
    expect(emptySessions).toContain('catalogSearch.sessionsUnavailable');
    expect(emptySessions).not.toContain('catalogSearch.sessionsEmpty');
  });

  it('calculates IntegrationTotals targets from package data', async () => {
    const html = normalizeHtml(
      await renderComponent(IntegrationTotals, { props: { integrations: integrationsFixture } })
    );

    expect(html).toContain('data-target="2"');
    expect(html).toContain('data-target="2"');
    expect(html).toContain('data-target="260"');
  });

  it('sorts Integrations by download count before rendering cards', async () => {
    const html = normalizeHtml(
      await renderComponent(Integrations, {
        props: {
          integrations: integrationsFixture.map((integration) => ({ ...integration })),
          availableDocs: [{ match: 'Higher Priority Package', href: '/integrations/higher/docs/' }],
        },
      })
    );

    const higherIndex = html.indexOf('Higher Priority Package');
    const lowerIndex = html.indexOf('Lower Priority Package');

    expect(higherIndex).toBeGreaterThanOrEqual(0);
    expect(lowerIndex).toBeGreaterThanOrEqual(0);
    expect(higherIndex).toBeLessThan(lowerIndex);
    expect(html).toContain('/integrations/higher/docs/');
  });

  it('renders the custom not-found recovery surface', async () => {
    const html = normalizeHtml(await renderComponent(NotFoundPage, {
      locals: { t: createTestTranslator(enTranslations) },
    }));

    expect(html).toContain('404 / Not found');
    expect(html).toContain('>Wrong <span');
    expect(html).toContain('>route?</span>');
    expect(html).toContain('not-found-map.webp');
    expect(html).toContain('Go home');
    expect(html).toContain('Go back');
    expect(html).toContain('href="/"');
  });

  it('localizes the not-found page from locale strings and links to the locale home', async () => {
    const html = normalizeHtml(await renderComponent(NotFoundPage, {
      requestUrl: 'https://aspire.dev/zh-cn/404/',
      locals: { t: createTestTranslator(zhCNTranslations) },
    }));

    expect(html).toContain(zhCNTranslations['404'].eyebrow);
    expect(html).toContain(`>${zhCNTranslations['404'].titleLead}<span`);
    expect(html).toContain(zhCNTranslations['404'].goHome);
    expect(html).toContain('href="/zh-cn/"');
    expect(html).not.toContain('Wrong ');
  });

  it('renders current sample metadata from repository data without throwing', async () => {
    const sampleFromRepo =
      samplesData.find((sample) => Array.isArray(sample.tags) && sample.tags.length > 0) ??
      samplesData[0];

    const html = normalizeHtml(
      await renderComponent(SampleCard, {
        props: {
          sample: {
            ...sampleFromRepo,
            detailHref: `/reference/samples/${sampleFromRepo.name}/`,
            resolvedThumbnail: null,
          },
        },
      })
    );

    expect(html).toContain(sampleFromRepo.title);
    expect(html).toContain('View on GitHub');
  });

  it('preserves localized homepage hero image aspect ratios', async () => {
    const starlightRoute: StarlightRoute = {
      editUrl:
        'https://github.com/microsoft/aspire.dev/edit/main/src/frontend/src/content/docs/index.mdx',
      entry: {
        id: 'index',
        slug: '',
        filePath: 'src/content/docs/index.mdx',
        data: {
          title: 'Aspire',
          hero: {
            title: 'Compose distributed apps in code.',
            tagline:
              'Model, run, observe, and deploy distributed applications from one code-first control plane.',
            image: {
              alt: 'Aspire logo',
              file: heroImage,
            },
          },
        },
      },
    };

    const html = normalizeHtml(
      await renderComponent(StarlightHero, {
        locals: {
          starlightRoute,
        },
        requestUrl: 'https://aspire.dev/fr/',
      })
    );

    const expectedHeight = Math.round((heroImage.height / heroImage.width) * 1000);

    expect(html).toContain('width="1000"');
    expect(html).toContain(`height="${expectedHeight}"`);
    expect(html).toContain(`origWidth%3D${heroImage.width}`);
    expect(html).toContain(`origHeight%3D${heroImage.height}`);
    expect(html).not.toContain('h=1000');
  });

  it('renders the English homepage hero as a product story', async () => {
    const starlightRoute: StarlightRoute = {
      editUrl:
        'https://github.com/microsoft/aspire.dev/edit/main/src/frontend/src/content/docs/index.mdx',
      entry: {
        id: 'index',
        slug: '',
        filePath: 'src/content/docs/index.mdx',
        data: {
          title: 'Aspire',
          hero: {
            title: 'Aspire',
            tagline: 'Compose distributed apps in code.',
            image: {
              alt: 'Aspire logo',
              file: heroImage,
            },
          },
        },
      },
    };

    const html = normalizeHtml(
      await renderComponent(StarlightHero, {
        locals: {
          starlightRoute,
          t: createTestTranslator(enTranslations),
        },
        requestUrl: 'https://aspire.dev/',
      })
    );

    expect(html).toContain('home-hero-story');
    expect(html).toContain('Compose distributed apps in');
    expect(html).toContain('code.');
    expect(html).toContain('home-hero-product');
    expect(html).toContain('The AppHost defines how your resources connect.');
    expect(html).not.toContain('home-apphost-intro');
  });

  it('renders the footer community links used by the shared footer', async () => {
    const translations: Record<string, string> = {
      'footer.community': 'Community',
      'footer.opensInNewTab': 'opens in new tab',
    };
    const t = ((key: string) => translations[key] ?? key) as ((key: string) => string) & {
      dir: () => 'ltr';
    };
    t.dir = () => 'ltr';

    const html = normalizeHtml(
      await renderComponent(FooterSocials, {
        locals: { t },
      })
    );

    for (const label of [
      'BlueSky',
      'GitHub',
      'Discord',
      'Reddit',
      'YouTube',
      'Twitch',
      'Blog',
      'RSS',
    ]) {
      expect(html).toContain(label);
    }

    expect(html).toContain('aria-labelledby="footer-community-heading"');
    expect(html).toContain('aria-label="X (opens in new tab)"');
    expect(html).toContain('aria-label="GitHub (opens in new tab)"');
    expect(html).not.toContain('footer-mobile-tool');
    expect(html).not.toContain('data-cookie-manage-consent');
    expect(html).not.toContain('data-open-install-modal');
  });

  it('links Aspire software to its MIT license without replacing website legal links', async () => {
    const html = normalizeHtml(
      await renderComponent(FooterLegal, {
        locals: { t: createTestTranslator(enTranslations) },
      })
    );

    expect(html).toMatch(
      /<a[^>]*href="https:\/\/github\.com\/microsoft\/aspire\/blob\/main\/LICENSE\.TXT"[^>]*>\s*Aspire software: MIT License\s*<\/a>/
    );
    for (const href of [
      'https://aka.ms/yourcaliforniaprivacychoices',
      'https://go.microsoft.com/fwlink/?LinkId=521839',
      'https://go.microsoft.com/fwlink/?LinkID=206977',
      'https://go.microsoft.com/fwlink/?linkid=2196228',
      '/support/',
    ]) {
      expect(html).toContain(`href="${href}"`);
    }
    expect(html).toContain('Terms of Use');
  });

  it('renders a unique scanner-addressable Manage Cookies action under Legal', async () => {
    const html = normalizeHtml(
      await renderComponent(FooterLegal, {
        locals: { t: createTestTranslator(enTranslations) },
      })
    );

    expect(html).toContain('aria-labelledby="footer-legal-heading"');
    expect(html.match(/id="c-uhff-footer_managecookies"/g)).toHaveLength(1);
    expect(html).toMatch(/<li class="cookie-consent-btn(?: [^"]*)?"[^>]*>\s*<button/);
    expect(html).toMatch(
      /<button[^>]*id="c-uhff-footer_managecookies"[^>]*type="button"[^>]*>\s*Manage Cookies\s*<\/button>/
    );
    expect(html).toContain('data-cookie-manage-consent');
    expect(html).toContain('data-tour-step="cookie-preferences"');
    expect(html).toContain('aria-haspopup="dialog"');
  });

  it('renders OsAwareTabs as a marker for the shared activation module', async () => {
    const html = normalizeHtml(
      await renderComponent(OsAwareTabs, {
        props: { syncKey: 'terminal' },
        slots: { unix: 'echo unix', windows: 'Write-Host windows' },
      })
    );
    const activation = await readFile(
      new URL('../../src/scripts/os-aware-tabs.ts', import.meta.url),
      'utf8'
    );

    expect(html).toContain('data-os-aware-tabs-sync-key="terminal"');
    expect(html).not.toContain('const syncKey = "terminal"');
    expect(activation).toContain('tab.textContent?.trim() === label');
    expect(activation).not.toContain('HTMLAnchorElement');
  });

  it('renders SiteTour bootstrap data with translated copy', async () => {
    const translator = ((key: string) => {
      if (key === 'siteTour.trigger.start') {
        return 'Localized site tour start';
      }

      if (key === 'siteTour.steps.search.title') {
        return 'Localized search title';
      }

      return key;
    }) as ((key: string) => string) & { dir: () => 'ltr' };
    translator.dir = () => 'ltr';

    const html = normalizeHtml(
      await renderComponent(SiteTour, {
        locals: {
          t: translator,
        },
      })
    );

    expect(html).toContain('__aspireSiteTourStrings');
    expect(html).toContain('Localized site tour start');
    expect(html).toContain('Localized search title');
  });
});
