import { setStoredPreference } from '@utils/browser-storage';
import { findScrollAnchor, restoreScrollAnchor } from '@utils/scroll-anchor';

export const appHostLanguages = [
  { id: 'typescript', label: 'TypeScript' },
  { id: 'csharp', label: 'C#' },
  { id: 'go', label: 'Go' },
] as const;

export type AppHostLanguage = (typeof appHostLanguages)[number]['id'];

export const appHostLanguageChangeEvent = 'aspire:apphost-lang-change';

type StarlightTabsElement = HTMLElement & {
  tabs?: HTMLElement[];
  switchTab?: (tab: HTMLElement, index: number, shouldSync?: boolean) => void;
};

// Mirrors normalizeAppHostLang in scripts/apphost-preferences.inline.js.
export function normalizeAppHostLanguage(value: string | null | undefined): AppHostLanguage | '' {
  const normalized = (value ?? '').toLowerCase().replace(/\s+/g, '');
  if (normalized.includes('typescript')) return 'typescript';
  if (normalized === 'go' || normalized === 'golang') return 'go';
  if (
    normalized.includes('c#') ||
    normalized.includes('csharp') ||
    normalized.includes('c-sharp')
  ) {
    return 'csharp';
  }
  return '';
}

export function setAppHostLanguage(language: AppHostLanguage) {
  const label = appHostLanguages.find((candidate) => candidate.id === language)?.label;
  if (!label) return;
  const anchor = findScrollAnchor();

  setStoredPreference('aspire-lang', language);
  setStoredPreference('starlight-synced-tabs__aspire-lang', label);
  document.documentElement.dataset.apphostLang = language;

  const url = new URL(window.location.href);
  url.searchParams.set('aspire-lang', language);
  window.history.replaceState(window.history.state, '', url);

  for (const tabs of document.querySelectorAll<StarlightTabsElement>(
    'starlight-tabs[data-sync-key="aspire-lang"]'
  )) {
    const index = tabs.tabs?.findIndex(
      (tab) => normalizeAppHostLanguage(tab.textContent) === language
    );
    if (index !== undefined && index >= 0 && tabs.tabs)
      tabs.switchTab?.(tabs.tabs[index], index, false);
  }

  // PivotSelector applies its own blocks, storage, and URL state for every selector with this key.
  document
    .querySelector<HTMLButtonElement>(
      `aspire-pivot-selector[data-pivot-key="aspire-lang"] button[data-pivot-option="${language}"]:not(:disabled)`
    )
    ?.click();

  document.dispatchEvent(new CustomEvent(appHostLanguageChangeEvent, { detail: language }));
  window.requestAnimationFrame(() => restoreScrollAnchor(anchor));
}

let cleanup: (() => void) | undefined;

export function initializeAppHostLanguageSelector() {
  cleanup?.();
  const select = document.querySelector<HTMLSelectElement>('[data-apphost-lang-select] select');
  if (!select) return;

  const syncFromDocument = () => {
    const current = normalizeAppHostLanguage(document.documentElement.dataset.apphostLang);
    if (!current || select.value === current) return;
    select.value = current;
    select.dispatchEvent(new Event('aspire:custom-select-sync'));
  };
  const handleChange = () => {
    const language = normalizeAppHostLanguage(select.value);
    if (language && language !== document.documentElement.dataset.apphostLang) {
      setAppHostLanguage(language);
    }
  };

  // In-page tabs and pivots also write data-apphost-lang; mirror them in the header.
  const observer = new MutationObserver(syncFromDocument);
  observer.observe(document.documentElement, { attributeFilter: ['data-apphost-lang'] });
  select.addEventListener('change', handleChange);
  syncFromDocument();

  cleanup = () => {
    observer.disconnect();
    select.removeEventListener('change', handleChange);
    cleanup = undefined;
  };
}

export function disposeAppHostLanguageSelector() {
  cleanup?.();
}
