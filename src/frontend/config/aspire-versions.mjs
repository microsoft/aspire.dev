export const currentAspireMajorMinorVersion = '17.0';
export const currentAspireVersion = '17.0.0';
// Stable install commands are unpinned, so keep this version and date in sync with
// the stable installer channel as part of every public release.
export const latestAspireReleaseVersion = '17.0.0';
export const latestAspireReleaseDate = '2026-11-17';
export const currentAspirePreviewVersion = '17.0.0-preview.1.26567.5';

export const aspireVersionPlaceholders = Object.freeze({
  '%ASPIRE_VERSION_MAJOR_MINOR%': currentAspireMajorMinorVersion,
  '%ASPIRE_VERSION%': currentAspireVersion,
  '%ASPIRE_VERSION_PREVIEW%': currentAspirePreviewVersion,
});
