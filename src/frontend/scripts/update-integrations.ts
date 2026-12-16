import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { fetchWithProxy as fetch } from './fetch-with-proxy';
import {
  NUGET_ORG_SERVICE_INDEX,
  getPinnedReleaseVersion,
  isOfficialAspirePackage,
  resolveOfficialAspirePackageSource,
} from './aspire-package-source';
import { normalizeAspireTerminology } from './aspire-terminology';

const OFFICIAL_NUGET_ORG_QUERIES = ['owner:aspire', 'Aspire.Hosting.'];
const OFFICIAL_RELEASE_FEED_QUERIES = ['Aspire.'];
const COMMUNITY_TOOLKIT_QUERIES = ['CommunityToolkit.Aspire'];
// Third-party packages whose IDs don't start with `Aspire.` or `CommunityToolkit.Aspire`.
// They are fetched by exact package ID and must still be verified and non-deprecated.
export const THIRD_PARTY_PACKAGES = ['Particular.Aspire.Hosting.ServicePlatform'];
// Packages whose docs target a prerelease that is newer than the latest stable release, so
// the newest prerelease is selected instead of the older stable version.
const PRERELEASE_PREFERRED_PACKAGES = new Set([
  'communitytoolkit.aspire.microsoft.entityframeworkcore.sqlite',
]);
const THIRD_PARTY_QUERIES = THIRD_PARTY_PACKAGES.map((id) => `packageid:${id}`);
// Packages no longer built or shipped from microsoft/aspire. They're excluded explicitly so the
// listing doesn't depend on nuget.org deprecation metadata.
export const RETIRED_PACKAGES = [
  'Aspire.Azure.AI.Inference',
  'Aspire.Azure.AI.OpenAI',
  'Aspire.MongoDB.Driver.v2',
  'Aspire.RabbitMQ.Client.v6',
];
const EXCLUDED_PACKAGES = [
  ...RETIRED_PACKAGES,
  'Aspire.Cli',
  'Aspire.Hosting.Azure.AIFoundry',
  'Aspire.Hosting.GitHub.Models',
  'Aspire.Hosting.IncrementalMigration',
  'Aspire.Hosting.NodeJs',
  'Aspire.Hosting.Testing',
  'Aspire.Microsoft.AspNetCore.SystemWebAdapters',
  'Aspire.MongoDB.Driver.v3',
  'Aspire.RabbitMQ.Client.v7',
  'CommunityToolkit.Aspire.Hosting.Azure.StaticWebApps',
  'CommunityToolkit.Aspire.Hosting.Bun',
  'CommunityToolkit.Aspire.Hosting.Dapr.AzureRedis',
  'CommunityToolkit.Aspire.Hosting.Deno',
  'CommunityToolkit.Aspire.Hosting.EventStore',
  'CommunityToolkit.Aspire.Hosting.Golang',
  'CommunityToolkit.Aspire.Hosting.Java',
  'CommunityToolkit.Aspire.Hosting.Minio',
  'CommunityToolkit.Aspire.Hosting.Python.Extensions',
  'CommunityToolkit.Aspire.Hosting.Rust',
  'CommunityToolkit.Aspire.EventStore',
  'CommunityToolkit.Aspire.Minio.Client',
];
const OUTPUT_PATH = './src/data/aspire-integrations.json';
const DOCS_OUTPUT_PATH = './src/data/integration-docs.json';
export const DEFAULT_NUGET_ICON_URL =
  'https://www.nuget.org/Content/gallery/img/default-package-icon.svg';
export const ASPIRE_RELEASE_ICON_URL = 'https://aspire.dev/favicon.svg';

const TAKE = 1000;
const MAX_SKIP = 3000;

interface NuGetResource {
  '@type'?: string;
  '@id'?: string;
}

interface ServiceIndexResponse {
  resources?: NuGetResource[];
}

interface CatalogEntry {
  version?: string;
  description?: string;
  iconUrl?: string;
  tags?: string | string[];
  isPrerelease?: boolean;
  listed?: boolean;
  deprecation?: unknown;
}

interface RegistrationLeafEntry {
  catalogEntry?: CatalogEntry;
  version?: string;
  deprecation?: unknown;
}

interface RegistrationPage {
  items?: RegistrationLeafEntry[];
  '@id'?: string;
}

interface RegistrationIndexResponse {
  items?: RegistrationPage[];
}

export interface PackageRecord {
  id: string;
  version?: string;
  description?: string;
  iconUrl?: string;
  tags?: string[];
  totalDownloads?: number;
  verified?: boolean;
  deprecated?: boolean;
  deprecation?: unknown;
  __registrationBase?: string;
  __trustedSource?: boolean;
  __sourcePriority?: number;
  __iconVersion?: string;
}

interface SearchResponse {
  totalHits?: number;
  data?: PackageRecord[];
}

interface RegistrationLeaf {
  version: string;
  description?: string;
  iconUrl?: string;
  tags?: string[];
  isPrerelease: boolean;
  listed: boolean;
  deprecated: boolean;
}

interface PackageSource {
  label: string;
  priority: number;
  trusted: boolean;
  serviceIndex: string;
  queries: string[];
  optional?: boolean;
}

export interface IntegrationOutput {
  title: string;
  description?: string;
  icon: string;
  href: string;
  tags: string[];
  downloads?: number;
  version?: string;
  // `false` for third-party packages, whose API reference is owned by their authors.
  apiReference?: false;
}

interface IntegrationDoc {
  match: string;
  href: string;
}

type PrereleaseIdentifier = { n: number } | { s: string };

interface ParsedSemVer {
  maj: number;
  min: number;
  pat: number;
  pre: PrereleaseIdentifier[];
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function discoverBase(serviceIndex: string): Promise<string> {
  const res = await fetch(serviceIndex);
  const idx = (await res.json()) as ServiceIndexResponse;
  const svc = idx.resources?.find((resource) =>
    resource['@type']?.startsWith('SearchQueryService')
  );
  if (!svc?.['@id']) {
    throw new Error('SearchQueryService not in service index');
  }
  return svc['@id'];
}

async function discoverRegistrationBase(serviceIndex: string): Promise<string> {
  const res = await fetch(serviceIndex);
  const idx = (await res.json()) as ServiceIndexResponse;
  const registrations = (idx.resources ?? []).filter((resource) =>
    resource['@type']?.startsWith('RegistrationsBaseUrl')
  );

  if (!registrations.length) {
    throw new Error('RegistrationsBaseUrl not in service index');
  }

  const byPreference = [
    (resource: NuGetResource) => /registration5-gz-semver2/i.test(resource['@id'] ?? ''),
    (resource: NuGetResource) => /registration5-semver2/i.test(resource['@id'] ?? ''),
    (resource: NuGetResource) => /registration5-gz/i.test(resource['@id'] ?? ''),
    (resource: NuGetResource) => /registration5/i.test(resource['@id'] ?? ''),
  ];

  let chosen = registrations[0];
  for (const predicate of byPreference) {
    const found = registrations.find(predicate);
    if (found) {
      chosen = found;
      break;
    }
  }

  const id = chosen['@id'];
  if (!id) {
    throw new Error('RegistrationsBaseUrl did not expose an @id');
  }
  return id.endsWith('/') ? id : `${id}/`;
}

async function fetchAllFromQuery(
  base: string,
  query: string,
  sourceLabel: string
): Promise<PackageRecord[]> {
  const all: PackageRecord[] = [];
  let skip = 0;
  let total: number | null = null;

  while (true) {
    const url = `${base}?q=${encodeURIComponent(query)}&prerelease=true&semVerLevel=2.0.0&skip=${skip}&take=${TAKE}`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for ${url}`);
    }

    const json = (await res.json()) as SearchResponse;
    const data = json.data ?? [];

    if (total === null) {
      total = json.totalHits ?? data.length;
    }

    console.debug(`📦 [${sourceLabel}] "${query}" → got ${data.length}/${total} (skip=${skip})`);
    all.push(...data);

    if (skip >= MAX_SKIP) {
      console.warn(`⚠️ Skip reached limit (${skip} ≥ ${MAX_SKIP}), stopping page loop.`);
      if (total > skip + data.length) {
        console.warn(
          `⚠️ Total hits (${total}) > retrieved (${skip + data.length}). Some packages may be missing.`
        );
      }
      break;
    }

    skip += TAKE;
    if (skip >= total) {
      break;
    }
  }

  return all;
}

function buildNuGetIconUrl(
  packageId: string | undefined,
  version: string | undefined
): string | null {
  const normalizedPackageId = packageId?.trim().toLowerCase();
  const normalizedVersion = version?.trim().toLowerCase();

  if (!normalizedPackageId || !normalizedVersion) {
    return null;
  }

  return `https://www.nuget.org/api/v2/package/${encodeURIComponent(normalizedPackageId)}/${encodeURIComponent(normalizedVersion)}?packageIcon=true`;
}

function buildNuGetFlatContainerIconUrl(
  packageId: string | undefined,
  version: string | undefined
): string | null {
  const normalizedPackageId = packageId?.trim().toLowerCase();
  const normalizedVersion = version?.trim().toLowerCase();

  if (!normalizedPackageId || !normalizedVersion) {
    return null;
  }

  return `https://api.nuget.org/v3-flatcontainer/${encodeURIComponent(normalizedPackageId)}/${encodeURIComponent(normalizedVersion)}/icon`;
}

export function resolveIconUrl(pkg: PackageRecord): string {
  const iconVersion = pkg.__iconVersion ?? pkg.version;

  if (isOfficialAspirePackage(pkg.id)) {
    if (pkg.__trustedSource && !pkg.__iconVersion) {
      // Feed icon extraction can require authentication even when metadata is public.
      return ASPIRE_RELEASE_ICON_URL;
    }
    return (
      buildNuGetFlatContainerIconUrl(pkg.id, iconVersion) ||
      buildNuGetIconUrl(pkg.id, iconVersion) ||
      (pkg.iconUrl === DEFAULT_NUGET_ICON_URL ? undefined : pkg.iconUrl) ||
      DEFAULT_NUGET_ICON_URL
    );
  }

  return (
    buildNuGetFlatContainerIconUrl(pkg.id, iconVersion) ||
    buildNuGetIconUrl(pkg.id, iconVersion) ||
    pkg.iconUrl ||
    DEFAULT_NUGET_ICON_URL
  );
}

export function getOfficialAspireDefaultIconPackages(output: IntegrationOutput[]): string[] {
  return output
    .filter((pkg) => isOfficialAspirePackage(pkg.title) && pkg.icon === DEFAULT_NUGET_ICON_URL)
    .map((pkg) => `${pkg.title}@${pkg.version ?? 'unknown'}`);
}

export function reconcileIntegrationDocs(
  docs: IntegrationDoc[],
  integrations: Pick<IntegrationOutput, 'title'>[]
): IntegrationDoc[] {
  const catalogPackages = new Set(integrations.map(({ title }) => title.toLowerCase()));

  return docs.filter(({ match }) => {
    const packageId = match.toLowerCase();
    // Other publishers are curated manually, outside this updater's package sources.
    if (!isOfficialAspirePackage(packageId) && !packageId.startsWith('communitytoolkit.aspire')) {
      return true;
    }
    return catalogPackages.has(packageId);
  });
}

export function filterAndTransform(pkgs: PackageRecord[]): IntegrationOutput[] {
  const excludedLower = EXCLUDED_PACKAGES.map((pkg) => pkg.toLowerCase());
  const thirdPartyLower = THIRD_PARTY_PACKAGES.map((pkg) => pkg.toLowerCase());

  return pkgs
    .filter((pkg) => {
      const id = pkg.id.toLowerCase();
      return (
        (id.startsWith('aspire.') ||
          id.startsWith('communitytoolkit.aspire') ||
          thirdPartyLower.includes(id)) &&
        (pkg.__trustedSource || pkg.verified === true) &&
        pkg.deprecated !== true &&
        !pkg.deprecation &&
        !excludedLower.includes(id) &&
        !['x86', 'x64', 'arm64', 'projecttemplates', 'apphost'].some((token) => id.includes(token))
      );
    })
    .map((pkg) => ({
      title: pkg.id,
      description:
        pkg.description === undefined ? undefined : normalizeAspireTerminology(pkg.description),
      icon: resolveIconUrl(pkg),
      href: `https://www.nuget.org/packages/${pkg.id}`,
      tags: pkg.tags?.map((tag) => tag.toLowerCase()) ?? [],
      downloads: pkg.totalDownloads,
      version: pkg.version,
      ...(thirdPartyLower.includes(pkg.id.toLowerCase()) && { apiReference: false as const }),
    }));
}

async function filterOutDeprecatedWithRegistration(
  pkgs: PackageRecord[],
  releaseVersion?: string
): Promise<{ packages: PackageRecord[]; unavailablePinnedPackages: Set<string> }> {
  const prefiltered = pkgs.filter(
    (pkg) =>
      (releaseVersion && isOfficialAspirePackage(pkg.id)) ||
      (pkg.deprecated !== true && !pkg.deprecation)
  );

  const concurrency = 10;
  const output: PackageRecord[] = [];
  const unavailablePinnedPackages = new Set<string>();
  let nextIndex = 0;

  async function worker(): Promise<void> {
    while (nextIndex < prefiltered.length) {
      const currentIndex = nextIndex++;
      const pkg = prefiltered[currentIndex];

      const registrationBase = pkg.__registrationBase;
      if (!registrationBase) {
        throw new Error(`No registration source is available for ${pkg.id}.`);
      }

      const pin = isOfficialAspirePackage(pkg.id) ? releaseVersion : undefined;
      const preferred = await getPreferredNonDeprecatedVersion(registrationBase, pkg.id, pin);
      if (preferred) {
        output.push({
          ...pkg,
          version: preferred.version,
          ...(pin
            ? {
                deprecated: false,
                deprecation: undefined,
                description: preferred.description ?? pkg.description,
                tags: preferred.tags ?? pkg.tags,
                iconUrl: preferred.iconUrl,
              }
            : {}),
        });
      } else if (pin) {
        unavailablePinnedPackages.add(pkg.id.toLowerCase());
      }
    }
  }

  const workers = Array.from({ length: concurrency }, () => worker());
  await Promise.all(workers);
  return {
    packages: output.sort((a, b) => a.id.localeCompare(b.id)),
    unavailablePinnedPackages,
  };
}

function parseSemVer(version: string): ParsedSemVer {
  const [core = ''] = version.split('+', 1);
  const [numbers = '', preRelease = ''] = core.split('-', 2);
  const [maj, min, pat] = numbers.split('.').map((value) => Number.parseInt(value, 10) || 0);
  const pre =
    preRelease === ''
      ? []
      : preRelease.split('.').map((value): PrereleaseIdentifier => {
          return /^\d+$/.test(value) ? { n: Number.parseInt(value, 10) } : { s: value };
        });

  return { maj, min, pat, pre };
}

function cmpSemVer(a: string, b: string): number {
  const parsedA = parseSemVer(a);
  const parsedB = parseSemVer(b);
  if (parsedA.maj !== parsedB.maj) return parsedA.maj - parsedB.maj;
  if (parsedA.min !== parsedB.min) return parsedA.min - parsedB.min;
  if (parsedA.pat !== parsedB.pat) return parsedA.pat - parsedB.pat;

  const aHasPre = parsedA.pre.length > 0;
  const bHasPre = parsedB.pre.length > 0;
  if (!aHasPre && !bHasPre) return 0;
  if (!aHasPre && bHasPre) return 1;
  if (aHasPre && !bHasPre) return -1;

  const len = Math.max(parsedA.pre.length, parsedB.pre.length);
  for (let index = 0; index < len; index++) {
    const partA = parsedA.pre[index];
    const partB = parsedB.pre[index];
    if (partA == null) return -1;
    if (partB == null) return 1;
    if ('n' in partA && 'n' in partB) {
      if (partA.n !== partB.n) return partA.n - partB.n;
    } else if ('s' in partA && 's' in partB) {
      if (partA.s !== partB.s) return partA.s < partB.s ? -1 : 1;
    } else {
      return 'n' in partA ? -1 : 1;
    }
  }

  return 0;
}

async function getAllRegistrationLeaves(
  registrationBase: string,
  id: string,
  requireAllPages = false
): Promise<RegistrationLeaf[]> {
  const packageIdLower = id.toLowerCase();
  const indexUrl = `${registrationBase}${encodeURIComponent(packageIdLower)}/index.json`;
  const indexResponse = await fetch(indexUrl);
  if (!indexResponse.ok) {
    throw new Error(`Failed reg index for ${id} (${indexResponse.status})`);
  }

  const indexJson = (await indexResponse.json()) as RegistrationIndexResponse;
  const pages = indexJson.items ?? [];
  const leaves: RegistrationLeaf[] = [];

  const normalizePageUrl = (value: string | undefined): string | undefined => {
    if (!value) {
      return value;
    }

    const pageIndex = value.indexOf('#page/');
    if (pageIndex !== -1) {
      const base = value.substring(0, pageIndex);
      const rest = value.substring(pageIndex + '#page/'.length);
      const pageUrl = `${base.replace(/index\.json$/i, '')}page/${rest}`;
      return pageUrl.endsWith('.json') ? pageUrl : `${pageUrl}.json`;
    }

    return value;
  };

  const scanPage = (page: RegistrationPage): void => {
    for (const leaf of page.items ?? []) {
      const catalogEntry = leaf.catalogEntry ?? {};
      const version = (catalogEntry.version ?? leaf.version ?? '').trim();
      if (!version) {
        continue;
      }

      leaves.push({
        version,
        description: catalogEntry.description,
        iconUrl: catalogEntry.iconUrl,
        tags: Array.isArray(catalogEntry.tags)
          ? catalogEntry.tags
          : catalogEntry.tags?.split(/\s+/).filter(Boolean),
        isPrerelease: Boolean(catalogEntry.isPrerelease ?? version.includes('-')),
        listed: catalogEntry.listed !== false,
        deprecated: Boolean(leaf.deprecation || catalogEntry.deprecation),
      });
    }
  };

  for (const page of pages) {
    if (page.items) {
      scanPage(page);
      continue;
    }

    const pageUrl = normalizePageUrl(page['@id']);
    if (!pageUrl) {
      continue;
    }

    const pageResponse = await fetch(pageUrl);
    if (!pageResponse.ok) {
      if (requireAllPages) {
        throw new Error(`Failed registration page for ${id} (${pageResponse.status})`);
      }
      continue;
    }

    const pageJson = (await pageResponse.json()) as RegistrationPage;
    scanPage(pageJson);
  }

  return leaves;
}

async function getPreferredNonDeprecatedVersion(
  registrationBase: string,
  id: string,
  pinnedVersion?: string
): Promise<RegistrationLeaf | null> {
  try {
    const leaves = await getAllRegistrationLeaves(registrationBase, id, Boolean(pinnedVersion));
    const version = selectPreferredPackageVersion(
      leaves,
      pinnedVersion,
      PRERELEASE_PREFERRED_PACKAGES.has(id.toLowerCase())
    );
    return leaves.find((leaf) => leaf.version === version) ?? null;
  } catch (error: unknown) {
    if (pinnedVersion) {
      throw new Error(`Failed to resolve ${id}@${pinnedVersion}: ${getErrorMessage(error)}`, {
        cause: error,
      });
    }
    console.warn(`⚠️ Error selecting preferred version for ${id}:`, getErrorMessage(error));
    return null;
  }
}

export function selectPreferredPackageVersion(
  leaves: RegistrationLeaf[],
  pinnedVersion?: string,
  preferLatestPrerelease = false
): string | null {
  if (pinnedVersion) {
    const match = leaves.find((leaf) => leaf.version.toLowerCase() === pinnedVersion.toLowerCase());
    if (match && (!match.listed || match.deprecated)) {
      throw new Error(`Pinned version ${pinnedVersion} is unlisted or deprecated.`);
    }
    return match?.version ?? null;
  }

  const listed = leaves.filter((leaf) => leaf.listed);
  const pool = listed.length > 0 ? listed : leaves;
  const nonDeprecated = pool.filter((leaf) => !leaf.deprecated);
  const nonDeprecatedStable = nonDeprecated.filter((leaf) => !leaf.isPrerelease);
  if (pool.some((leaf) => !leaf.isPrerelease) && nonDeprecatedStable.length === 0) {
    return null;
  }

  const pickFrom =
    nonDeprecatedStable.length > 0 && !preferLatestPrerelease ? nonDeprecatedStable : nonDeprecated;
  pickFrom.sort((a, b) => cmpSemVer(a.version, b.version));
  return pickFrom.at(-1)?.version ?? null;
}

async function fetchPackagesFromSource(source: PackageSource): Promise<PackageRecord[]> {
  const [searchBase, registrationBase] = await Promise.all([
    discoverBase(source.serviceIndex),
    discoverRegistrationBase(source.serviceIndex),
  ]);

  console.log(`🔗 ${source.label}: ${searchBase}`);

  const results = await Promise.all(
    source.queries.map((query) => fetchAllFromQuery(searchBase, query, source.label))
  );

  return results.flat().map((pkg) => ({
    ...pkg,
    __registrationBase: registrationBase,
    __trustedSource: source.trusted,
    __sourcePriority: source.priority,
  }));
}

async function fetchNuGetOrgMetadata(packageIds: string[]): Promise<Map<string, PackageRecord>> {
  const ids = [...new Set(packageIds.filter(Boolean))];
  const metadataById = new Map<string, PackageRecord>();

  if (ids.length === 0) {
    return metadataById;
  }

  let searchBase: string;
  try {
    searchBase = await discoverBase(NUGET_ORG_SERVICE_INDEX);
  } catch (error: unknown) {
    console.warn(
      `⚠️ Skipping nuget.org metadata backfill (search service unavailable): ${getErrorMessage(error)}`
    );
    return metadataById;
  }
  const concurrency = 10;
  let nextIndex = 0;

  async function findPackageMetadata(packageId: string): Promise<PackageRecord | null> {
    const queries = [`packageid:${packageId}`, `"${packageId}"`, packageId];

    for (const query of queries) {
      const url = `${searchBase}?q=${encodeURIComponent(query)}&prerelease=true&semVerLevel=2.0.0&skip=0&take=20`;
      const res = await fetch(url);

      if (!res.ok) {
        continue;
      }

      const json = (await res.json()) as SearchResponse;
      const match = (json.data ?? []).find(
        (pkg) => pkg.id?.toLowerCase() === packageId.toLowerCase()
      );

      if (match) {
        return match;
      }
    }

    return null;
  }

  async function worker(): Promise<void> {
    while (nextIndex < ids.length) {
      const packageId = ids[nextIndex++];

      try {
        const metadata = await findPackageMetadata(packageId);
        if (metadata) {
          metadataById.set(packageId.toLowerCase(), metadata);
        }
      } catch (error: unknown) {
        console.warn(
          `⚠️ Unable to backfill nuget.org metadata for ${packageId}:`,
          getErrorMessage(error)
        );
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, ids.length) }, () => worker()));
  return metadataById;
}

function mergeFallbackPackageMetadata(
  packages: PackageRecord[],
  metadataById: Map<string, PackageRecord>
): PackageRecord[] {
  return packages.map((pkg) => {
    if (!isOfficialAspirePackage(pkg.id)) {
      return pkg;
    }

    const fallback = metadataById.get(pkg.id.toLowerCase());
    if (!fallback) {
      return pkg;
    }

    return {
      ...pkg,
      totalDownloads: fallback.totalDownloads ?? pkg.totalDownloads,
      description: pkg.description ?? fallback.description,
      tags: pkg.tags?.length ? pkg.tags : fallback.tags,
      iconUrl: fallback.iconUrl ?? pkg.iconUrl,
      __iconVersion: fallback.version ?? pkg.version,
    };
  });
}

function readPreviousCatalog(): IntegrationOutput[] {
  try {
    if (!fs.existsSync(OUTPUT_PATH)) {
      return [];
    }
    const parsed = JSON.parse(fs.readFileSync(OUTPUT_PATH, 'utf8')) as IntegrationOutput[];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error: unknown) {
    console.warn(
      `⚠️ Could not read the previous catalog for release-branch reconciliation: ${getErrorMessage(error)}`
    );
    return [];
  }
}

// On release branches the official Aspire packages resolve from a branch-specific build
// feed that only carries the packages produced by that build. Integrations that ship on a
// separate cadence (and Community Toolkit packages, which never appear on the release feed)
// would otherwise vanish, and freshly built packages have no nuget.org presentation metadata
// (download counts, published icon) yet. Reconcile the freshly generated catalog against the
// previously published one so a release-branch refresh only advances versions and never drops
// or visually regresses previously published integrations. This is a no-op on non-release
// branches, where nuget.org already provides the complete, authoritative catalog.
export function reconcileReleaseBranchCatalog(
  fresh: IntegrationOutput[],
  fetchedIds: ReadonlySet<string>,
  previous: IntegrationOutput[] = readPreviousCatalog()
): IntegrationOutput[] {
  if (previous.length === 0) {
    return fresh;
  }

  const previousByTitle = new Map(
    previous.map((entry) => [entry.title.toLowerCase(), entry] as const)
  );
  const freshTitles = new Set(fresh.map((entry) => entry.title.toLowerCase()));

  const reconciled = fresh.map((entry) => {
    const prior = previousByTitle.get(entry.title.toLowerCase());
    if (!prior) {
      return entry;
    }
    const icon =
      isOfficialAspirePackage(entry.title) &&
      prior.version !== entry.version &&
      prior.icon &&
      prior.icon !== ASPIRE_RELEASE_ICON_URL &&
      prior.icon !== DEFAULT_NUGET_ICON_URL
        ? prior.icon
        : entry.icon;
    const downloads = entry.downloads && entry.downloads > 0 ? entry.downloads : prior.downloads;
    return { ...entry, icon, downloads };
  });

  // Only carry forward integrations that never appeared in any fetched source.
  // A package that was fetched but intentionally dropped by a later filter (e.g.
  // deprecated or unverified) is absent from `fresh` yet present in `fetchedIds`;
  // carrying it forward would silently reintroduce a package we chose to exclude.
  const carriedForward = previous.filter(
    (entry) =>
      !freshTitles.has(entry.title.toLowerCase()) && !fetchedIds.has(entry.title.toLowerCase())
  );
  if (carriedForward.length > 0) {
    console.log(
      `ℹ️ Release-branch reconciliation carried forward ${carriedForward.length} integration(s) absent from the release feed.`
    );
  }

  return [...reconciled, ...carriedForward].sort((a, b) => a.title.localeCompare(b.title));
}

// The nuget.org search replicas lag the package page's download stats, so third-party
// packages take their total from the package page's version history table instead.
export function parseNuGetPageDownloads(html: string): number | null {
  const rows = html.match(/<tr[^>]*\bversion-row\b[\s\S]*?<\/tr>/g) ?? [];
  let total = 0;
  let counted = 0;

  for (const row of rows) {
    const cells = [...row.matchAll(/<td[^>]*>\s*([\d,]+)\s*<\/td>/g)];
    if (cells.length > 0) {
      total += Number(cells[0][1].replace(/,/g, ''));
      counted++;
    }
  }

  return counted > 0 ? total : null;
}

async function applyNuGetPageDownloads(output: IntegrationOutput[]): Promise<IntegrationOutput[]> {
  const thirdPartyLower = new Set(THIRD_PARTY_PACKAGES.map((id) => id.toLowerCase()));

  return Promise.all(
    output.map(async (entry) => {
      if (!thirdPartyLower.has(entry.title.toLowerCase())) {
        return entry;
      }

      try {
        const res = await fetch(
          `https://www.nuget.org/packages/${encodeURIComponent(entry.title)}`
        );
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const downloads = parseNuGetPageDownloads(await res.text());
        return downloads === null ? entry : { ...entry, downloads };
      } catch (error: unknown) {
        console.warn(
          `⚠️ Could not read the nuget.org page download count for ${entry.title}: ${getErrorMessage(error)}`
        );
        return entry;
      }
    })
  );
}

export async function updateIntegrations(): Promise<void> {
  const officialSource = resolveOfficialAspirePackageSource();
  const releaseVersion = getPinnedReleaseVersion(officialSource.branchName);
  if (officialSource.isReleaseBranch) {
    console.log(
      `🌿 Release branch detected (${officialSource.branchName}). Official Aspire packages will resolve from ${officialSource.displayName}.`
    );
  }
  if (releaseVersion) {
    console.log(`📌 Official Aspire packages are pinned to ${releaseVersion}.`);
  }

  const sources: PackageSource[] = [
    {
      label: officialSource.isReleaseBranch
        ? 'official Aspire release feed'
        : 'official Aspire (nuget.org)',
      priority: officialSource.isReleaseBranch ? 2 : 1,
      trusted: officialSource.isReleaseBranch,
      serviceIndex: officialSource.serviceIndex,
      queries: officialSource.isReleaseBranch
        ? OFFICIAL_RELEASE_FEED_QUERIES
        : OFFICIAL_NUGET_ORG_QUERIES,
    },
    {
      label: 'Community Toolkit (nuget.org)',
      priority: 0,
      trusted: false,
      serviceIndex: NUGET_ORG_SERVICE_INDEX,
      queries: COMMUNITY_TOOLKIT_QUERIES,
      optional: true,
    },
    {
      label: 'Third-party integrations (nuget.org)',
      priority: 0,
      trusted: false,
      serviceIndex: NUGET_ORG_SERVICE_INDEX,
      queries: THIRD_PARTY_QUERIES,
      optional: true,
    },
  ];

  const results = await Promise.all(
    sources.map(async (source) => {
      try {
        return await fetchPackagesFromSource(source);
      } catch (error: unknown) {
        if (source.optional) {
          console.warn(
            `⚠️ Skipping optional package source "${source.label}" (unavailable): ${getErrorMessage(error)}`
          );
          return [] as PackageRecord[];
        }
        throw error;
      }
    })
  );
  const merged = results.flat();
  const uniqueById = merged.reduce<Record<string, PackageRecord>>((acc, pkg) => {
    const existing = acc[pkg.id];
    if (!existing || (pkg.__sourcePriority ?? 0) >= (existing.__sourcePriority ?? 0)) {
      acc[pkg.id] = pkg;
    }
    return acc;
  }, {});

  let unique = Object.values(uniqueById).sort((a, b) => a.id.localeCompare(b.id));

  if (officialSource.isReleaseBranch) {
    const nugetOrgMetadata = await fetchNuGetOrgMetadata(
      unique.filter((pkg) => isOfficialAspirePackage(pkg.id)).map((pkg) => pkg.id)
    );
    unique = mergeFallbackPackageMetadata(unique, nugetOrgMetadata);
  }

  // Capture every package id seen across sources before deprecation filtering and
  // transformation, so release-branch reconciliation can tell "shipped on another
  // cadence / never fetched" (carry forward) apart from "fetched then filtered out"
  // (drop, do not reintroduce).
  const fetchedPackageIds = new Set(unique.map((pkg) => pkg.id.toLowerCase()));
  const { packages, unavailablePinnedPackages } = await filterOutDeprecatedWithRegistration(
    unique,
    releaseVersion
  );
  let output = filterAndTransform(packages);
  if (releaseVersion) {
    if (!output.some((pkg) => isOfficialAspirePackage(pkg.title))) {
      throw new Error(`No official Aspire integrations publish ${releaseVersion} in this feed.`);
    }
    for (const id of unavailablePinnedPackages) {
      fetchedPackageIds.delete(id);
    }
    if (unavailablePinnedPackages.size > 0) {
      console.log(
        `ℹ️ ${unavailablePinnedPackages.size} package(s) do not publish ${releaseVersion}; ` +
          'preserving previously cataloged versions only, without importing other release versions.'
      );
    }
  }
  if (officialSource.isReleaseBranch) {
    output = reconcileReleaseBranchCatalog(output, fetchedPackageIds);
  }
  output = await applyNuGetPageDownloads(output);
  const defaultIconPackages = getOfficialAspireDefaultIconPackages(output);
  const releaseIconPackages = output.filter((pkg) => pkg.icon === ASPIRE_RELEASE_ICON_URL);
  if (releaseIconPackages.length > 0) {
    console.log(
      `ℹ️ Using the public Aspire icon for ${releaseIconPackages.length} release package(s) without published nuget.org icon metadata.`
    );
  }
  if (defaultIconPackages.length > 0) {
    console.warn(
      `⚠️ Official Aspire packages resolved to the default NuGet icon: ${defaultIconPackages.join(', ')}`
    );
  }
  const docs = JSON.parse(fs.readFileSync(DOCS_OUTPUT_PATH, 'utf8')) as IntegrationDoc[];
  const reconciledDocs = reconcileIntegrationDocs(docs, output);

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 2));
  console.log(`✅ Saved ${output.length} packages to ${OUTPUT_PATH}`);
  if (reconciledDocs.length !== docs.length) {
    fs.writeFileSync(DOCS_OUTPUT_PATH, `${JSON.stringify(reconciledDocs, null, 2)}\n`);
    console.log(
      `Removed ${docs.length - reconciledDocs.length} stale documentation mapping(s) from ${DOCS_OUTPUT_PATH}`
    );
  }
}

const isMainModule = process.argv[1]
  ? path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
  : false;

if (isMainModule) {
  void updateIntegrations().catch((error: unknown) => {
    console.error('❌ Error:', getErrorMessage(error));
    process.exitCode = 1;
  });
}
