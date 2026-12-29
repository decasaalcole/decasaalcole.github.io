import { createContext, useContext } from 'react';
import { es, type Texts } from './es';
import { va } from './va';

export type Language = 'es' | 'va';

export const LANGUAGES: { value: Language; name: string; short: string }[] = [
  { value: 'es', name: 'Castellano', short: 'ES' },
  { value: 'va', name: 'Valencià', short: 'VA' },
];

export const TEXTS: Record<Language, Texts> = { es, va };

const STORAGE_KEY = 'language';

// The language chosen in the header or, if there is none, the first one of the browser that we
// have. Browsers identify Valencian as Catalan ("ca").
export function getInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'es' || saved === 'va') return saved;
  } catch {
    // Storage may be blocked: use the language of the browser
  }

  for (const tag of navigator.languages) {
    const code = tag.toLowerCase().split('-')[0];
    if (code === 'ca' || code === 'va') return 'va';
    if (code === 'es') return 'es';
  }
  return 'es';
}

export function saveLanguage(language: Language) {
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Storage may be blocked: the choice lasts until the page is closed
  }
}

interface LanguageContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: Texts;
}

export const LanguageContext = createContext<LanguageContextValue>({
  language: 'es',
  setLanguage: () => {},
  t: es,
});

export const useLanguage = () => useContext(LanguageContext);
