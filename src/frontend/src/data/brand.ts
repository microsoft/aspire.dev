// Keep the upstream icon snapshot pinned. Re-export wordmarks with
// scripts/generate-brand-wordmarks.mjs and update their hashes together.
export const brandSource = {
  repository: 'https://github.com/microsoft/aspire-brand',
  revision: 'f9eb464dec47870de23d55dd7b3c00d39122813d',
  wordmarkGenerator: 'scripts/generate-brand-wordmarks.mjs',
} as const;

export const brandLicenseUrl =
  'https://raw.githubusercontent.com/microsoft/aspire-brand/main/LICENSE';

export const brandDeckUrl =
  'https://microsoft.github.io/aspire-brand/slides/intro/Aspire-Spring26-IntroDeck.pptx';

export interface BrandAsset {
  name: string;
  file: string;
  description: string;
  kind: 'logo' | 'icon' | 'developer';
  surface: 'light' | 'dark';
  width: number;
  height: number;
  sha256: string;
  sourceGitBlob?: string;
}

export const brandAssets = [
  {
    name: 'Horizontal logo, dark',
    file: 'aspire-logo-dark-horizontal.svg',
    description: 'Dark lettering for light backgrounds.',
    kind: 'logo',
    surface: 'light',
    width: 512,
    height: 160,
    sha256: '7813da7242cb9794144feff6631d29022f984645183a9a8f11c3cc8c4468fb72',
    sourceGitBlob: '064d526c4e9d47b43bc1c0aa128805300bd9365c',
  },
  {
    name: 'Horizontal logo, light',
    file: 'aspire-logo-light-horizontal.svg',
    description: 'Light lettering for dark backgrounds.',
    kind: 'logo',
    surface: 'dark',
    width: 512,
    height: 160,
    sha256: '16e45720f77c1415f1eea9747e15419c02386f39043126eb6d4cb7baaffb7dab',
    sourceGitBlob: 'ef83cb55ef2629451578bd475a43415727312ac0',
  },
  {
    name: 'Vertical logo, dark',
    file: 'aspire-logo-dark-vertical.svg',
    description: 'Stacked dark lettering for light backgrounds.',
    kind: 'logo',
    surface: 'light',
    width: 400,
    height: 320,
    sha256: '07d9dd8b54ce4378a67d9d7d0da823c3712589a48a23602cff608579c22e842e',
    sourceGitBlob: '157478cce769be1115aab4bc34539b768591c933',
  },
  {
    name: 'Vertical logo, light',
    file: 'aspire-logo-light-vertical.svg',
    description: 'Stacked light lettering for dark backgrounds.',
    kind: 'logo',
    surface: 'dark',
    width: 400,
    height: 320,
    sha256: '69b5326711571f6703a6a1ef2ad14ef031a31859e3c02b68f3873e223fb254c2',
    sourceGitBlob: 'acf74b490883d2842e426952e25ec2cc731d7e41',
  },
  {
    name: 'Aspire icon, 256',
    file: 'aspire-icon-256.svg',
    description: 'Use when the surrounding context already identifies Aspire.',
    kind: 'icon',
    surface: 'light',
    width: 256,
    height: 256,
    sha256: 'dd15191d14957c0781a77e9ce9aea8717c8963cf6a74b547814dcd8c9c69e775',
  },
  {
    name: 'Aspire icon, 32',
    file: 'aspire-icon-32.svg',
    description: 'Small-format artwork for compact placements.',
    kind: 'icon',
    surface: 'light',
    width: 32,
    height: 32,
    sha256: '31ab8ee8f1f0cf041af4ebf68bbdf97e9a27ce300efa4588ddab62a964b9f439',
  },
  {
    name: 'Original developer icon',
    file: 'developer-tools/aspire-original.svg',
    description: 'Full-color derivative for developer tools and icon libraries.',
    kind: 'developer',
    surface: 'light',
    width: 128,
    height: 128,
    sha256: '148484d6e0fa5bbf80b1b5b1dc912ca63c5d69fdd632dbb11079036c3472f9d9',
  },
  {
    name: 'Line developer icon',
    file: 'developer-tools/aspire-line.svg',
    description: 'Outline-style artwork expressed as a filled path.',
    kind: 'developer',
    surface: 'light',
    width: 128,
    height: 128,
    sha256: '5740731c0a7e5a1933fdf56c2abb929bc24b52416e594fe1fb04f149a4d44f39',
  },
  {
    name: 'Plain developer icon',
    file: 'developer-tools/aspire-plain.svg',
    description: 'Monochrome artwork with a rounded enclosing edge.',
    kind: 'developer',
    surface: 'light',
    width: 128,
    height: 128,
    sha256: '4f59138387bcb29fcb7cc1bdd7fec15290c43290ad6000fcef63a63fce8240a7',
  },
] as const satisfies readonly BrandAsset[];

export interface BrandColor {
  name: string;
  token: string;
  value: string;
  description?: string;
}

export const brandColors = [
  {
    name: 'Aspire primary',
    token: '--aspire-color-primary',
    value: '#7455DD',
    description: 'Primary brand accent.',
  },
  {
    name: 'Aspire purple',
    token: '--aspire-color-purple',
    value: '#512BD4',
    description: 'Darker purple for emphasis.',
  },
  {
    name: 'Aspire secondary',
    token: '--aspire-color-secondary',
    value: '#B9AAEE',
    description: 'Light purple for accents and surfaces.',
  },
  {
    name: 'Aspire muted',
    token: '--aspire-color-muted',
    value: '#DCD5F6',
    description: 'Light lavender for fills and backgrounds.',
  },
  {
    name: 'Aspire grey',
    token: '--aspire-color-grey',
    value: '#DCE0E8',
    description: 'Neutral gray for surfaces and separators.',
  },
  {
    name: 'Aspire black',
    token: '--aspire-color-black',
    value: '#1F1E33',
    description: 'Dark background color.',
  },
  {
    name: 'Aspire white',
    token: '--aspire-color-white',
    value: '#FFFFFF',
    description: 'White for backgrounds and clear space.',
  },
] as const satisfies readonly BrandColor[];

export const brandAccents = [
  {
    name: 'Magenta',
    token: '--aspire-accent-magenta',
    value: '#B30F87',
  },
  {
    name: 'Flamingo',
    token: '--aspire-accent-flamingo',
    value: '#F65163',
  },
  {
    name: 'Blue',
    token: '--aspire-accent-blue',
    value: '#0078D7',
  },
  {
    name: 'Cyan',
    token: '--aspire-accent-cyan',
    value: '#0B7E84',
  },
  {
    name: 'Yellow',
    token: '--aspire-accent-yellow',
    value: '#9B8308',
  },
] as const satisfies readonly BrandColor[];

export const brandGradients = [
  {
    name: 'Purple to magenta',
    token: '--aspire-gradient-purple-magenta',
    value: 'linear-gradient(90deg, #7455DD 0%, #B30F87 100%)',
    description: 'Use for hero accents and highlights.',
  },
  {
    name: 'Blue to purple',
    token: '--aspire-gradient-blue-purple',
    value: 'linear-gradient(90deg, #0078D7 0%, #7455DD 100%)',
    description: 'Use for product visuals and diagrams.',
  },
  {
    name: 'Flamingo to purple',
    token: '--aspire-gradient-flamingo-purple',
    value: 'linear-gradient(90deg, #F65163 0%, #7455DD 100%)',
    description: 'Use for campaign visuals and callouts.',
  },
  {
    name: 'Purple to cyan',
    token: '--aspire-gradient-purple-cyan',
    value: 'linear-gradient(90deg, #7455DD 0%, #0B7E84 100%)',
    description: 'Use sparingly for highlights.',
  },
] as const satisfies readonly BrandColor[];

export const brandCssVariables = [
  ':root {',
  ...[...brandColors, ...brandAccents, ...brandGradients].map(
    ({ token, value }) => `  ${token}: ${value.toLowerCase()};`
  ),
  '}',
].join('\n');

export const brandFontWeights = [
  { name: 'Regular', weight: 400 },
  { name: 'Medium', weight: 500 },
  { name: 'Semibold', weight: 600 },
  { name: 'Bold', weight: 700 },
] as const;
