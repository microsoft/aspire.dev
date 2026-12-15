import type { StarlightRouteData } from '@astrojs/starlight/route-data';
import { aspireProject } from '../data/aspire-project';

import {
  getContentBasePath,
  isHomePagePath,
  resolveCanonicalUrl,
  resolveSiteUrl,
} from './page-metadata';

type JsonPrimitive = boolean | number | string | null;
type JsonValue = JsonPrimitive | JsonObject | JsonValue[];

interface JsonObject {
  [key: string]: JsonValue;
}

interface FaqEntry {
  answer: string;
  question: string;
}

const organizationName = 'Aspire';
const organizationAlternateNames = ['.NET Aspire', 'Aspire.dev'];
const organizationDescription = aspireProject.description;
const softwareDescription = aspireProject.description;
const sameAsLinks = [
  aspireProject.repo,
  'https://learn.microsoft.com/dotnet/aspire/',
  'https://devblogs.microsoft.com/aspire',
  'https://x.com/aspiredotdev',
  'https://bsky.app/profile/aspire.dev',
  'https://www.youtube.com/@aspiredotdev',
  'https://www.twitch.tv/aspiredotdev',
] as const;
const codeRepositoryUrl = aspireProject.repo;
const aspireConfName = 'Aspire Conf 2026';
const aspireConfReplayUrl =
  'https://www.youtube.com/playlist?list=PLSi5JsxQ5oNvRCeQj5v6ZYUe1gwzTSUfR';
const aspireConfStartDate = '2026-03-23T09:00:00-07:00';
const aspireConfEndDate = '2026-03-23T16:45:00-07:00';
const escapedJsonCharacters: Record<string, string> = {
  '<': '\\u003c',
  '>': '\\u003e',
  '&': '\\u0026',
  '\u2028': '\\u2028',
  '\u2029': '\\u2029',
};

export function getStructuredData(
  route: StarlightRouteData,
  currentUrl: URL,
  site?: URL
): string | undefined {
  const contentBasePath = getContentBasePath(route);
  if (contentBasePath === '404') {
    return undefined;
  }

  const siteUrl = resolveSiteUrl(site, currentUrl);
  const pageUrl = resolveCanonicalUrl(route, currentUrl, siteUrl);
  const language = route.entryMeta.lang || route.lang;
  const description = route.entry.data.description ?? organizationDescription;
  const structuredData = buildStructuredData(
    route,
    contentBasePath,
    siteUrl,
    pageUrl,
    language,
    description
  );

  return structuredData ? serializeStructuredData(structuredData) : undefined;
}

function isCommunityPagePath(contentBasePath: string): boolean {
  return contentBasePath === 'community' || contentBasePath === 'community/index';
}

function buildHomePageSchema(siteUrl: string, language: string, description: string): JsonObject {
  const organizationId = `${siteUrl}/#org`;
  const applicationId = `${siteUrl}/#app`;
  const sourceCodeId = `${siteUrl}/#source`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': organizationId,
        name: organizationName,
        alternateName: [...organizationAlternateNames],
        url: `${siteUrl}/`,
        logo: `${siteUrl}/og-image.png`,
        description,
        sameAs: [...sameAsLinks],
      },
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        url: `${siteUrl}/`,
        name: organizationName,
        publisher: { '@id': organizationId },
        inLanguage: language,
      },
      {
        ...buildSoftwareApplication(siteUrl),
        '@id': applicationId,
        author: { '@id': organizationId },
        publisher: { '@id': organizationId },
        sameAs: codeRepositoryUrl,
      },
      {
        '@type': 'SoftwareSourceCode',
        '@id': sourceCodeId,
        name: organizationName,
        description: softwareDescription,
        codeRepository: codeRepositoryUrl,
        author: { '@id': organizationId },
        isAccessibleForFree: true,
        targetProduct: { '@id': applicationId },
      },
    ],
  };
}

function buildStructuredData(
  route: StarlightRouteData,
  contentBasePath: string,
  siteUrl: string,
  pageUrl: string,
  language: string,
  description: string
): JsonObject {
  if (isHomePagePath(contentBasePath)) {
    return buildHomePageSchema(siteUrl, language, description);
  }

  if (isCommunityPagePath(contentBasePath)) {
    return buildCommunityPageSchema(route, siteUrl, pageUrl, language, description);
  }

  if (contentBasePath === 'get-started/faq') {
    return (
      buildFaqPageSchema(route, siteUrl, pageUrl, language, description) ??
      buildTechArticleSchema(route, siteUrl, pageUrl, language, description)
    );
  }

  if (contentBasePath === 'aspireconf' || contentBasePath === 'aspireconf/index') {
    return buildAspireConfSchema(siteUrl, pageUrl, language, description);
  }

  const releaseVersion = getReleaseVersion(contentBasePath);
  if (releaseVersion) {
    return buildReleaseNotesSchema(route, siteUrl, pageUrl, language, description, releaseVersion);
  }

  return buildTechArticleSchema(route, siteUrl, pageUrl, language, description);
}

function buildCommunityPageSchema(
  route: StarlightRouteData,
  siteUrl: string,
  pageUrl: string,
  language: string,
  description: string
): JsonObject {
  const organizationId = `${siteUrl}/#org`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': organizationId,
        name: organizationName,
        alternateName: [...organizationAlternateNames],
        url: `${siteUrl}/`,
        logo: `${siteUrl}/og-image.png`,
        description: organizationDescription,
        sameAs: [...sameAsLinks],
      },
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: route.entry.data.title,
        description,
        inLanguage: language,
        isPartOf: { '@id': `${siteUrl}/#website` },
        about: { '@id': organizationId },
      },
    ],
  };
}

function buildFaqPageSchema(
  route: StarlightRouteData,
  siteUrl: string,
  pageUrl: string,
  language: string,
  description: string
): JsonObject | undefined {
  const faqEntries = extractFaqEntries(route.entry.body ?? '');
  if (faqEntries.length === 0) {
    return undefined;
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    name: route.entry.data.title,
    description,
    url: pageUrl,
    inLanguage: language,
    publisher: buildPublisher(siteUrl),
    about: buildSoftwareApplication(siteUrl),
    mainEntity: faqEntries.map((entry) => ({
      '@type': 'Question',
      name: entry.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: entry.answer,
      },
    })),
  };
}

function buildAspireConfSchema(
  siteUrl: string,
  pageUrl: string,
  language: string,
  description: string
): JsonObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: aspireConfName,
    description,
    url: pageUrl,
    inLanguage: language,
    image: `${siteUrl}/og-image.png`,
    organizer: buildPublisher(siteUrl),
    about: buildSoftwareApplication(siteUrl),
    eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventCompleted',
    startDate: aspireConfStartDate,
    endDate: aspireConfEndDate,
    isAccessibleForFree: true,
    location: {
      '@type': 'VirtualLocation',
      url: pageUrl,
    },
    sameAs: aspireConfReplayUrl,
  };
}

function buildTechArticleSchema(
  route: StarlightRouteData,
  siteUrl: string,
  pageUrl: string,
  language: string,
  description: string
): JsonObject {
  return {
    '@context': 'https://schema.org',
    ...buildTechArticleNode(route, siteUrl, pageUrl, language, description),
  };
}

function buildReleaseNotesSchema(
  route: StarlightRouteData,
  siteUrl: string,
  pageUrl: string,
  language: string,
  description: string,
  releaseVersion: string
): JsonObject {
  const releaseId = `${pageUrl}#release`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        ...buildTechArticleNode(route, siteUrl, pageUrl, language, description),
        '@id': `${pageUrl}#article`,
        about: { '@id': releaseId },
      },
      {
        ...buildSoftwareApplication(siteUrl),
        '@id': releaseId,
        softwareVersion: releaseVersion,
      },
    ],
  };
}

function buildTechArticleNode(
  route: StarlightRouteData,
  siteUrl: string,
  pageUrl: string,
  language: string,
  description: string
): JsonObject {
  const publisher = buildPublisher(siteUrl);

  return {
    '@type': 'TechArticle',
    headline: route.entry.data.title,
    description,
    author: publisher,
    publisher,
    url: pageUrl,
    inLanguage: language,
    about: buildSoftwareApplication(siteUrl),
  };
}

function buildPublisher(siteUrl: string): JsonObject {
  return {
    '@type': 'Organization',
    name: organizationName,
    url: `${siteUrl}/`,
  };
}

function buildSoftwareApplication(siteUrl: string): JsonObject {
  return {
    '@type': 'SoftwareApplication',
    name: organizationName,
    alternateName: [...organizationAlternateNames],
    description: softwareDescription,
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Windows, macOS, Linux',
    url: `${siteUrl}/`,
    isAccessibleForFree: true,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
  };
}

function serializeStructuredData(structuredData: JsonObject): string {
  return JSON.stringify(structuredData).replace(
    /[<>&\u2028\u2029]/g,
    (character) => escapedJsonCharacters[character] ?? character
  );
}

function extractFaqEntries(body: string): FaqEntry[] {
  const normalized = body.replace(/\r\n/g, '\n');
  if (/<FaqItem\b/.test(normalized)) {
    return extractFaqItemEntries(normalized);
  }

  const entries: FaqEntry[] = [];
  const lines = normalized.split('\n');
  let currentQuestion: string | undefined;
  let currentAnswerLines: string[] = [];

  for (const line of lines) {
    if (line.startsWith('## ')) {
      appendFaqEntry(entries, currentQuestion, currentAnswerLines);
      currentQuestion = cleanInlineMarkdown(line.slice(3));
      currentAnswerLines = [];
      continue;
    }

    if (currentQuestion) {
      currentAnswerLines.push(line);
    }
  }

  appendFaqEntry(entries, currentQuestion, currentAnswerLines);
  return entries;
}

function extractFaqItemEntries(body: string): FaqEntry[] {
  const entries: FaqEntry[] = [];
  const faqItemPattern = /<FaqItem\b[^>]*?\bquestion=(["'])(.*?)\1[^>]*>([\s\S]*?)<\/FaqItem>/g;

  for (const [, , question, answer] of body.matchAll(faqItemPattern)) {
    appendFaqEntry(entries, cleanInlineMarkdown(question), answer.split('\n'));
  }

  return entries;
}

function appendFaqEntry(
  entries: FaqEntry[],
  question: string | undefined,
  answerLines: string[]
): void {
  if (!question) {
    return;
  }

  const answer = cleanFaqAnswer(answerLines);
  if (!answer) {
    return;
  }

  entries.push({ question, answer });
}

function cleanFaqAnswer(answerLines: string[]): string {
  const cleanedLines: string[] = [];
  let inCodeBlock = false;
  let inLearnMore = false;
  let previousWasBlank = false;

  for (const line of answerLines) {
    const trimmed = line.trim();

    if (trimmed.startsWith('```')) {
      inCodeBlock = !inCodeBlock;
      continue;
    }

    if (inCodeBlock || trimmed.startsWith('Learn more:')) {
      continue;
    }

    if (inLearnMore || /^<LearnMore\b/.test(trimmed)) {
      inLearnMore = !trimmed.includes('</LearnMore>');
      continue;
    }

    if (!trimmed) {
      if (!previousWasBlank && cleanedLines.length > 0) {
        cleanedLines.push('');
      }
      previousWasBlank = true;
      continue;
    }

    const cleanedLine = cleanInlineMarkdown(
      trimmed
        .replace(/^#{3,6}\s+/, '')
        .replace(/^\d+\.\s+/, '')
        .replace(/^[-*]\s+/, '')
    );

    if (!cleanedLine) {
      continue;
    }

    cleanedLines.push(cleanedLine);
    previousWasBlank = false;
  }

  while (cleanedLines[cleanedLines.length - 1] === '') {
    cleanedLines.pop();
  }

  return cleanedLines.join('\n').trim();
}

function cleanInlineMarkdown(value: string): string {
  const codeSpans: string[] = [];
  // Protect code spans while stripping formatting around them.
  return value
    .replace(/`([^`]+)`/g, (_match, code: string) => `\uE000${codeSpans.push(code) - 1}\uE001`)
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\uE000(\d+)\uE001/g, (match, index: string) => codeSpans[Number(index)] ?? match);
}

function getReleaseVersion(contentBasePath: string): string | undefined {
  if (!contentBasePath.startsWith('whats-new/aspire-')) {
    return undefined;
  }

  const version = contentBasePath.slice('whats-new/aspire-'.length);
  return version ? version.replace(/-/g, '.') : undefined;
}
